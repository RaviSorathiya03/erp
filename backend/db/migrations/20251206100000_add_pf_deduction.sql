-- migrate:up
ALTER TABLE salary
  ADD COLUMN IF NOT EXISTS pf_deduction NUMERIC(12,2) DEFAULT 0;

-- migrate:down
ALTER TABLE salary
  DROP COLUMN IF EXISTS pf_deduction;
