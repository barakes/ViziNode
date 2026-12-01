-- One row per answer to a question. Anonymous on purpose: no account, no address, no device.
-- Enough to see which questions are hard, and which wrong answer is the common one.
CREATE TABLE attempts (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    question_id VARCHAR(60)  NOT NULL,
    correct     BOOLEAN      NOT NULL,
    -- What was answered, as text: "3", "1, 3, 5", or a choice number. Only digits, commas, spaces and minus.
    answer      VARCHAR(100) NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL
);

CREATE INDEX attempts_question ON attempts (question_id);
