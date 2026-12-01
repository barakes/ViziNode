package io.github.barakes.vizinode.stats;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One anonymous answer to one question. */
@Entity
@Table(name = "attempts")
public class Attempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "question_id", nullable = false, length = 60)
    private String questionId;

    @Column(nullable = false)
    private boolean correct;

    @Column(nullable = false, length = 100)
    private String answer;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Attempt() {
        // for JPA
    }

    public Attempt(String questionId, boolean correct, String answer, Instant createdAt) {
        this.questionId = questionId;
        this.correct = correct;
        this.answer = answer;
        this.createdAt = createdAt;
    }

    public String getQuestionId() {
        return questionId;
    }

    public boolean isCorrect() {
        return correct;
    }

    public String getAnswer() {
        return answer;
    }
}
