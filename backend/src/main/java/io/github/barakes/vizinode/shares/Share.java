package io.github.barakes.vizinode.shares;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * A shared example behind a short code: a chain (or two), a tree, a stack or a queue (or two),
 * or a text of brackets; an operation, and its x or k.
 */
@Entity
@Table(name = "shares")
public class Share {

    @Id
    @Column(length = 12)
    private String code;

    @Column(name = "operation_id", nullable = false, length = 40)
    private String operationId;

    @Column(nullable = false, length = 100)
    private String chain;

    private Integer x;

    private Integer k;

    /** null when the operation works on one chain. */
    @Column(length = 100)
    private String chain2;

    /** "chain", "tree", "stack" or "queue". */
    @Column(nullable = false, length = 10)
    private String structure;

    /** The tree's levels, "5,3,8,null,4"; null for a chain. */
    @Column(length = 200)
    private String tree;

    /** The brackets text, "([]{})"; null for everything else. */
    @Column(length = 20)
    private String text;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Share() {
        // for JPA
    }

    public Share(String code, String operationId, String chain, Integer x, Integer k, String chain2,
                 String structure, String tree, String text, Instant createdAt) {
        this.code = code;
        this.operationId = operationId;
        this.chain = chain;
        this.x = x;
        this.k = k;
        this.chain2 = chain2;
        this.structure = structure;
        this.tree = tree;
        this.text = text;
        this.createdAt = createdAt;
    }

    public String getCode() {
        return code;
    }

    public String getOperationId() {
        return operationId;
    }

    public String getChain() {
        return chain;
    }

    public Integer getX() {
        return x;
    }

    public Integer getK() {
        return k;
    }

    public String getChain2() {
        return chain2;
    }

    public String getStructure() {
        return structure;
    }

    public String getTree() {
        return tree;
    }

    public String getText() {
        return text;
    }
}
