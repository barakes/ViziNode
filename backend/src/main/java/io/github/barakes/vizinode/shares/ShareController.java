package io.github.barakes.vizinode.shares;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import io.github.barakes.vizinode.limits.AttemptLimiter;
import io.github.barakes.vizinode.limits.ClientAddress;
import io.github.barakes.vizinode.limits.TooManyAttemptsException;

/**
 * POST /api/shares        {"operationId","chain":[...],"x","k","chain2":[...],"structure","tree":[...],"text"} -> 201 {"code"}; 400; 429
 * GET  /api/shares/{code} -> the same example; 404
 */
@RestController
public class ShareController {

    private final ShareService shares;
    private final ClientAddress clientAddress;
    private final AttemptLimiter limiter;

    public ShareController(ShareService shares, ClientAddress clientAddress,
                           @Qualifier("shareLimiter") AttemptLimiter limiter) {
        this.shares = shares;
        this.clientAddress = clientAddress;
        this.limiter = limiter;
    }

    @PostMapping("/api/shares")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> create(@RequestBody ShareService.Example example, HttpServletRequest http) {
        String address = clientAddress.of(http);
        if (limiter.isBlocked(address)) {
            throw new TooManyAttemptsException();
        }
        limiter.record(address);
        return Map.of("code", shares.create(example));
    }

    @GetMapping("/api/shares/{code}")
    public ShareService.Example find(@PathVariable String code) {
        return shares.find(code).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
