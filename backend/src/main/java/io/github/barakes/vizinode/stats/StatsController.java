package io.github.barakes.vizinode.stats;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import io.github.barakes.vizinode.limits.AttemptLimiter;
import io.github.barakes.vizinode.limits.ClientAddress;
import io.github.barakes.vizinode.limits.TooManyAttemptsException;

/**
 * POST /api/attempts  {"questionId","correct","answer"} -> 204; 400; 429
 * GET  /api/stats     header X-Admin-Token -> the statistics; 404 without the right token
 */
@RestController
public class StatsController {

    public record AttemptRequest(String questionId, Boolean correct, String answer) {
    }

    private final StatsService stats;
    private final ClientAddress clientAddress;
    private final AttemptLimiter limiter;
    private final byte[] adminToken;

    public StatsController(StatsService stats, ClientAddress clientAddress,
                           @Qualifier("answerLimiter") AttemptLimiter limiter,
                           @Value("${app.admin-token:}") String adminToken) {
        this.stats = stats;
        this.clientAddress = clientAddress;
        this.limiter = limiter;
        this.adminToken = adminToken.getBytes(StandardCharsets.UTF_8);
    }

    @PostMapping("/api/attempts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void record(@RequestBody AttemptRequest request, HttpServletRequest http) {
        String address = clientAddress.of(http);
        if (limiter.isBlocked(address)) {
            throw new TooManyAttemptsException();
        }
        limiter.record(address);
        stats.record(request.questionId(), request.correct(), request.answer());
    }

    @GetMapping("/api/stats")
    public List<StatsService.QuestionStats> stats(@RequestHeader(value = "X-Admin-Token", required = false) String token) {
        // Without a configured token, or with a wrong one: as if there were nothing here.
        // Compared in constant time, so the answer's timing gives nothing away.
        boolean allowed = adminToken.length > 0 && token != null
                && MessageDigest.isEqual(adminToken, token.getBytes(StandardCharsets.UTF_8));
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return stats.stats();
    }
}
