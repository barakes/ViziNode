-- A shared example: a chain, an operation and its x, behind a short code (?s=a7Kx9Q).
CREATE TABLE shares (
    code         VARCHAR(12)  PRIMARY KEY,
    operation_id VARCHAR(40)  NOT NULL,
    -- The values, as text: "3,7,2".
    chain        VARCHAR(100) NOT NULL,
    x            INTEGER,
    created_at   TIMESTAMPTZ  NOT NULL
);
