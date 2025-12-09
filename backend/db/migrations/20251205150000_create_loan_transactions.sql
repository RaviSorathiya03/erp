-- migrate:up

-- Create loan_transactions table to track all loan activities
CREATE TABLE IF NOT EXISTS loan_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL,
  salary_id UUID,
  transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('disbursement', 'repayment')),
  amount NUMERIC(12,2) NOT NULL,
  balance_before NUMERIC(12,2) NOT NULL DEFAULT 0,
  balance_after NUMERIC(12,2) NOT NULL DEFAULT 0,
  note TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups by employee
CREATE INDEX IF NOT EXISTS idx_loan_transactions_employee_id ON loan_transactions(employee_id);
CREATE INDEX IF NOT EXISTS idx_loan_transactions_salary_id ON loan_transactions(salary_id);
CREATE INDEX IF NOT EXISTS idx_loan_transactions_created_at ON loan_transactions(created_at DESC);

-- migrate:down
DROP TABLE IF EXISTS loan_transactions;
