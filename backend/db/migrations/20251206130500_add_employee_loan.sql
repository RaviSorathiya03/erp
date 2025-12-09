-- migrate:up

-- Add outstanding loan column to employees (default 0)
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS loan NUMERIC(12,2) DEFAULT 0;

-- Backfill existing rows just-in-case
UPDATE employees
SET loan = 0
WHERE loan IS NULL;

-- migrate:down
ALTER TABLE employees
  DROP COLUMN IF EXISTS loan;