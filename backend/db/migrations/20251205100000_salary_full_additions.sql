-- migrate:up

-- Add missing professional payroll columns if they do not exist
ALTER TABLE salary
  ADD COLUMN IF NOT EXISTS total_salary NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gross_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS deductions NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS taxes NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS net_pay NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS payment_reference TEXT,
  ADD COLUMN IF NOT EXISTS note TEXT,
  ADD COLUMN IF NOT EXISTS created_by INT NULL,
  ADD COLUMN IF NOT EXISTS approved_by INT NULL,
  ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS paid_by INT NULL,
  ADD COLUMN IF NOT EXISTS overtime_hours NUMERIC(10,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS overtime_pay NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS late_minutes INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS late_penalty NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS overtime_rate_multiplier NUMERIC(5,2) DEFAULT 1.5,
  ADD COLUMN IF NOT EXISTS late_penalty_per_minute NUMERIC(8,4) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS grace_period_minutes INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_salary_paid_at ON salary(paid_at);
CREATE INDEX IF NOT EXISTS idx_salary_status ON salary(status);

-- migrate:down (best-effort: do NOT auto-drop columns in prod)
-- This migration intentionally does not drop columns on down to avoid data loss.