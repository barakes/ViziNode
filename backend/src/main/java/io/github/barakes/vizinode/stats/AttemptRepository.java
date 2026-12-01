package io.github.barakes.vizinode.stats;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AttemptRepository extends JpaRepository<Attempt, Long> {

    interface QuestionTotals {
        String getQuestionId();

        Long getTotal();

        Long getRightCount();
    }

    interface WrongAnswer {
        String getQuestionId();

        String getAnswer();

        Long getTimes();
    }

    /** How many answered each question, and how many of them got it right. The counting happens in the database. */
    @Query("""
            select a.questionId as questionId, count(a) as total,
                   sum(case when a.correct = true then 1L else 0L end) as rightCount
            from Attempt a group by a.questionId order by a.questionId""")
    List<QuestionTotals> totals();

    /** Every wrong answer and how often it was given, the most common first. */
    @Query("""
            select a.questionId as questionId, a.answer as answer, count(a) as times
            from Attempt a where a.correct = false
            group by a.questionId, a.answer order by count(a) desc""")
    List<WrongAnswer> wrongAnswers();
}
