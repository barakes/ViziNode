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
    public static final int MAX_VALUE = 999;
    static final int CODE_LENGTH = 8;
    private static final String CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    private static final Pattern OPERATION_ID = Pattern.compile("[A-Za-z]{1,40}");
    private static final Pattern CODE = Pattern.compile("[A-Za-z0-9]{1,12}");

    /**
     * k is a place in the chain (insert after the k-th node), and chain2 a second chain (merge, concat, equals),
     * only for the operations that need them.
     */
    public record Example(String operationId, List<Integer> chain, Integer x, Integer k, List<Integer> chain2) {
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
        // 57^8 possible codes: a repeat is practically impossible, but checked anyway.
        String code;
        do {
            code = newCode();
        } while (shares.existsById(code));
        shares.save(new Share(code, example.operationId(), chain, example.x(), example.k(), chain2, clock.instant()));
        return code;
    }

    @Transactional(readOnly = true)
    public Optional<Example> find(String code) {
        if (code == null || !CODE.matcher(code).matches()) {
            return Optional.empty();
        }
        return shares.findById(code).map(share -> new Example(share.getOperationId(),
                asList(share.getChain()), share.getX(), share.getK(),
                share.getChain2() == null ? null : asList(share.getChain2())));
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
    }

    private static boolean drawable(List<Integer> chain) {
        return chain != null && chain.size() <= MAX_NODES
                && chain.stream().allMatch(v -> v != null && Math.abs(v) <= MAX_VALUE);
    }

    /** [3,7,2] -> "3,7,2" */
    private static String asText(List<Integer> chain) {
        return chain.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    /** "3,7,2" -> [3,7,2], and "" -> [] */
    private static List<Integer> asList(String chain) {
        return chain.isEmpty() ? List.of() : Arrays.stream(chain.split(",")).map(Integer::valueOf).toList();
    }

    private String newCode() {
        StringBuilder code = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(CODE_LETTERS.charAt(random.nextInt(CODE_LETTERS.length())));
        }
        return code.toString();
    }
}
