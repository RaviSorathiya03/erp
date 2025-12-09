-- migrate:up

--------------------------------------------------------------------------------
-- ENHANCED SALARY TABLE: add payroll fields for gross/deductions/taxes/net_pay etc.
--------------------------------------------------------------------------------
ALTER TABLE salary
  ADD COLUMN gross_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN deductions NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN taxes NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN net_pay NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN currency TEXT DEFAULT 'INR',
  ADD COLUMN payment_method TEXT,
  ADD COLUMN paid_at TIMESTAMP NULL,
  ADD COLUMN payment_reference TEXT,
  ADD COLUMN note TEXT,
  ADD COLUMN created_by INT NULL,
  ADD COLUMN approved_by INT NULL,
  ADD COLUMN approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','rejected')),
  ADD COLUMN approved_at TIMESTAMP NULL,
  ADD COLUMN paid_by INT NULL,
  -- Overtime / Late fields
  ADD COLUMN overtime_hours NUMERIC(10,2) DEFAULT 0,
  ADD COLUMN overtime_pay NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN late_minutes INT DEFAULT 0,
  ADD COLUMN late_penalty NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN overtime_rate_multiplier NUMERIC(5,2) DEFAULT 1.5,
  ADD COLUMN late_penalty_per_minute NUMERIC(8,4) DEFAULT 0.0,
  ADD COLUMN grace_period_minutes INT DEFAULT 0;

-- Backfill basic values (preserve existing totals)
UPDATE salary
SET gross_amount = COALESCE(total_salary, 0), net_pay = COALESCE(total_salary, 0)
WHERE gross_amount IS NULL OR gross_amount = 0;

-- Indexes for reporting / lookups
CREATE INDEX IF NOT EXISTS idx_salary_paid_at ON salary(paid_at);
CREATE INDEX IF NOT EXISTS idx_salary_approval_status ON salary(approval_status);

-- migrate:down
-- revert changes
ALTER TABLE salary
  DROP COLUMN IF EXISTS gross_amount,
  DROP COLUMN IF EXISTS deductions,
  DROP COLUMN IF EXISTS taxes,
  DROP COLUMN IF EXISTS net_pay,
  DROP COLUMN IF EXISTS currency,
  DROP COLUMN IF EXISTS payment_method,
  DROP COLUMN IF EXISTS paid_at,
  DROP COLUMN IF EXISTS payment_reference,
  DROP COLUMN IF EXISTS note,
  DROP COLUMN IF EXISTS created_by,
  DROP COLUMN IF EXISTS approved_by,
  DROP COLUMN IF EXISTS approval_status,
  DROP COLUMN IF EXISTS approved_at,
  DROP COLUMN IF EXISTS paid_by,
  DROP COLUMN IF EXISTS overtime_hours,
  DROP COLUMN IF EXISTS overtime_pay,
  DROP COLUMN IF EXISTS late_minutes,
  DROP COLUMN IF EXISTS late_penalty,
  DROP COLUMN IF EXISTS overtime_rate_multiplier,
  DROP COLUMN IF EXISTS late_penalty_per_minute,
  DROP COLUMN IF EXISTS grace_period_minutes;

DROP INDEX IF EXISTS idx_salary_paid_at;
DROP INDEX IF EXISTS idx_salary_approval_status;