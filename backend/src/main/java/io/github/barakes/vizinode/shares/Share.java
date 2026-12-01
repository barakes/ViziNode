package io.github.barakes.vizinode.shares;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A shared example: a chain, an operation and its x, behind a short code. */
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

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Share() {
        // for JPA
    }

    public Share(String code, String operationId, String chain, Integer x, Instant createdAt) {
        this.code = code;
        this.operationId = operationId;
        this.chain = chain;
        this.x = x;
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
}
