package io.github.barakes.vizinode.shares;

import java.security.SecureRandom;
import java.time.Clock;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.barakes.vizinode.BadRequestException;

/** Short links to an example. The codes are random, so nobody can walk through other people's examples. */
@Service
public class ShareService {

    public static final int MAX_NODES = 8;
    public static final int MAX_TREE_NODES = 15;
    /** A tree's levels hold its nodes and the nulls between them: at most one more than twice the nodes. */
    static final int MAX_TREE_ENTRIES = 2 * MAX_TREE_NODES + 1;
    public static final int MAX_VALUE = 999;
    static final int CODE_LENGTH = 8;
    private static final String CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    private static final Pattern OPERATION_ID = Pattern.compile("[A-Za-z]{1,40}");
    private static final Pattern CODE = Pattern.compile("[A-Za-z0-9]{1,12}");
    private static final Pattern BRACKETS = Pattern.compile("[()\\[\\]{}]{0,12}");
    private static final List<String> STRUCTURES = List.of("chain", "tree", "stack", "queue");

    /**
     * k is a place in the chain (insert after the k-th node), and chain2 a second chain (merge, concat, equals),
     * only for the operations that need them. structure is "chain" (also when it's missing), "tree", "stack"
     * or "queue": a tree comes as its levels, with null where there's no node; a stack or a queue comes in chain
     * (a second queue in chain2), and the balanced-brackets method on a stack reads text.
     */
    public record Example(String operationId, List<Integer> chain, Integer x, Integer k, List<Integer> chain2,
                          String structure, List<Integer> tree, String text) {
    }

    private final ShareRepository shares;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public ShareService(ShareRepository shares, Clock clock) {
        this.shares = shares;
        this.clock = clock;
    }

    @Transactional
    public String create(Example example) {
        check(example);
        String chain = asText(example.chain());
        String chain2 = example.chain2() == null ? null : asText(example.chain2());
        String structure = structureOf(example);
        String tree = example.tree() == null ? null : asText(example.tree());
        String text = example.text();
        // 57^8 possible codes: a repeat is practically impossible, but checked anyway.
        String code;
        do {
            code = newCode();
        } while (shares.existsById(code));
        shares.save(new Share(code, example.operationId(), chain, example.x(), example.k(), chain2,
                structure, tree, text, clock.instant()));
        return code;
    }

    @Transactional(readOnly = true)
    public Optional<Example> find(String code) {
        if (code == null || !CODE.matcher(code).matches()) {
            return Optional.empty();
        }
        return shares.findById(code).map(share -> new Example(share.getOperationId(),
                asList(share.getChain()), share.getX(), share.getK(),
                share.getChain2() == null ? null : asList(share.getChain2()),
                share.getStructure(), share.getTree() == null ? null : asList(share.getTree()), share.getText()));
    }

    private static void check(Example example) {
        if (example == null || example.operationId() == null || !OPERATION_ID.matcher(example.operationId()).matches()) {
            throw new BadRequestException("Not an operation");
        }
        List<Integer> chain = example.chain();
        if (!drawable(chain) || (example.chain2() != null && !drawable(example.chain2()))) {
            throw new BadRequestException("A chain is up to 8 whole numbers between -999 and 999");
        }
        if (example.x() != null && Math.abs(example.x()) > MAX_VALUE) {
            throw new BadRequestException("x is between -999 and 999");
        }
        if (example.k() != null && (example.k() < 0 || example.k() > chain.size())) {
            throw new BadRequestException("k is a place in the chain: between 0 and its length");
        }
        String structure = structureOf(example);
        if (!STRUCTURES.contains(structure)) {
            throw new BadRequestException("The structure is chain, tree, stack or queue");
        }
        if (structure.equals("tree") != (example.tree() != null)) {
            throw new BadRequestException("A tree, and only a tree, comes with its levels");
        }
        if (example.tree() != null && !drawableTree(example.tree())) {
            throw new BadRequestException("A tree is up to 15 whole numbers between -999 and 999, with null where there's no node");
        }
        if (example.text() != null && (!structure.equals("stack") || !BRACKETS.matcher(example.text()).matches())) {
            throw new BadRequestException("A text is up to 12 brackets, for a stack");
        }
    }

    private static boolean drawable(List<Integer> chain) {
        return chain != null && chain.size() <= MAX_NODES
                && chain.stream().allMatch(v -> v != null && Math.abs(v) <= MAX_VALUE);
    }

    private static String structureOf(Example example) {
        return example.structure() == null ? "chain" : example.structure();
    }

    private static boolean drawableTree(List<Integer> levels) {
        if (levels.size() > MAX_TREE_ENTRIES || (!levels.isEmpty() && levels.get(0) == null)) {
            return false;
        }
        long nodes = levels.stream().filter(v -> v != null).count();
        return nodes <= MAX_TREE_NODES && levels.stream().allMatch(v -> v == null || Math.abs(v) <= MAX_VALUE);
    }

    /** [3,7,2] -> "3,7,2" (and a null -> "null", in a tree's levels) */
    private static String asText(List<Integer> chain) {
        return chain.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    /** "3,7,2" -> [3,7,2], "" -> [], and "null" -> null (in a tree's levels) */
    private static List<Integer> asList(String chain) {
        if (chain.isEmpty()) {
            return List.of();
        }
        // Not toList() of Stream: a tree's levels hold nulls, and List.of doesn't allow them.
        return Arrays.stream(chain.split(",")).map(v -> v.equals("null") ? null : Integer.valueOf(v))
                .collect(Collectors.toList());
    }

    private String newCode() {
        StringBuilder code = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(CODE_LETTERS.charAt(random.nextInt(CODE_LETTERS.length())));
        }
        return code.toString();
    }
}
