package io.github.barakes.vizinode.stats;

import java.time.Clock;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.barakes.vizinode.BadRequestException;

/**
 * Anonymous answers, to learn which questions are hard and why.
 * The page checks the answer itself (instantly, even when the server sleeps) and reports it here.
 */
@Service
public class StatsService {

    private static final Pattern QUESTION_ID = Pattern.compile("[a-z0-9-]{1,60}");
    /** Answers are numbers, a choice number or a chain of numbers: nothing else is kept. */
    private static final Pattern ANSWER = Pattern.compile("[0-9, \\-]{1,100}");

    public record QuestionStats(String questionId, long attempts, int rightPercent, String commonWrongAnswer,
                                long commonWrongTimes) {
    }

    private final AttemptRepository attempts;
    private final Clock clock;

    public StatsService(AttemptRepository attempts, Clock clock) {
        this.attempts = attempts;
        this.clock = clock;
    }

    @Transactional
    public void record(String questionId, Boolean correct, String answer) {
        if (questionId == null || !QUESTION_ID.matcher(questionId).matches()) {
            throw new BadRequestException("Not a question id");
        }
        if (correct == null || answer == null || !ANSWER.matcher(answer).matches()) {
            throw new BadRequestException("Not an answer");
        }
        // "1,3 , 5" and "1, 3, 5" are the same answer: written one way, so they're counted together.
        String normalized = answer.trim().replaceAll("\\s*,\\s*", ", ").replaceAll("\\s+", " ");
        attempts.save(new Attempt(questionId, correct, normalized, clock.instant()));
    }

    @Transactional(readOnly = true)
    public List<QuestionStats> stats() {
        Map<String, AttemptRepository.WrongAnswer> mostCommonWrong = new HashMap<>();
        for (AttemptRepository.WrongAnswer wrong : attempts.wrongAnswers()) {
            // Sorted by how often, so the first one for each question is its most common.
            mostCommonWrong.putIfAbsent(wrong.getQuestionId(), wrong);
        }
        return attempts.totals().stream().map(totals -> {
            AttemptRepository.WrongAnswer wrong = mostCommonWrong.get(totals.getQuestionId());
            int percent = (int) Math.round(100.0 * totals.getRightCount() / totals.getTotal());
            return new QuestionStats(totals.getQuestionId(), totals.getTotal(), percent,
                    wrong == null ? null : wrong.getAnswer(), wrong == null ? 0 : wrong.getTimes());
        }).toList();
    }
}
