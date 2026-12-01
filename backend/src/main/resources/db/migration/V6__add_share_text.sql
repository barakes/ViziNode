-- Stacks and queues are shared as chains are (their values in chain, a second queue in chain2).
-- The balanced-brackets method reads a text instead: "([]{})".
ALTER TABLE shares ADD COLUMN text VARCHAR(20);
