package io.github.barakes.vizinode.shares;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * A shared example behind a short code: a chain (or two) or a tree, an operation, and its x or k.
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

    /** "chain" or "tree". */
    @Column(nullable = false, length = 10)
    private String structure;

    /** The tree's levels, "5,3,8,null,4"; null for a chain. */
    @Column(length = 200)
    private String tree;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Share() {
        // for JPA
    }

    public Share(String code, String operationId, String chain, Integer x, Integer k, String chain2,
                 String structure, String tree, Instant createdAt) {
        this.code = code;
        this.operationId = operationId;
        this.chain = chain;
        this.x = x;
        this.k = k;
        this.chain2 = chain2;
        this.structure = structure;
        this.tree = tree;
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
}
