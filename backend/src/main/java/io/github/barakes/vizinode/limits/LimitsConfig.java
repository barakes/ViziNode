package io.github.barakes.vizinode.limits;

import java.time.Clock;
import java.time.Duration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.Scheduled;

/** How much one address may send. Far above what a student does, far below what floods the statistics. */
@Configuration
public class LimitsConfig {

    private final AttemptLimiter answers;
    private final AttemptLimiter shares;

    public LimitsConfig(Clock clock) {
        this.answers = new AttemptLimiter(120, Duration.ofHours(1), clock);
        this.shares = new AttemptLimiter(30, Duration.ofHours(1), clock);
    }

    @Bean
    public AttemptLimiter answerLimiter() {
        return answers;
    }

    @Bean
    public AttemptLimiter shareLimiter() {
        return shares;
    }

    @Scheduled(fixedRate = 15 * 60 * 1000)
    public void forgetOld() {
        answers.forgetOld();
        shares.forgetOld();
    }
}
