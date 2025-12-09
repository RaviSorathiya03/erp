-- migrate:up
ALTER TABLE salary
  ADD COLUMN IF NOT EXISTS loan_deduction NUMERIC(12,2) DEFAULT 0;

UPDATE salary
SET loan_deduction = 0
WHERE loan_deduction IS NULL;

-- migrate:down
ALTER TABLE salary
  DROP COLUMN IF EXISTS loan_deduction;