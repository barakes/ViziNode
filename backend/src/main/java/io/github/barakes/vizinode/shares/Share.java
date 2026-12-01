package io.github.barakes.vizinode.shares;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A shared example: a chain, an operation and its x (and k, for a place), behind a short code. */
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

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Share() {
        // for JPA
    }

    public Share(String code, String operationId, String chain, Integer x, Integer k, Instant createdAt) {
        this.code = code;
        this.operationId = operationId;
        this.chain = chain;
        this.x = x;
        this.k = k;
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
}
