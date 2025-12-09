-- migrate:up
-----------------------------------------------------
-- SALARY TABLE (Hourly-Rate Based)
-----------------------------------------------------
CREATE TABLE salary (
    id SERIAL PRIMARY KEY,
    employee_id INT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,

    -- Salary Month
    month INT NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INT NOT NULL CHECK (year >= 2000),

    -- Hourly Rate
    hourly_rate NUMERIC(10,2) NOT NULL,         -- employee's hourly wage

    -- Final Salary Generated for the Month
    total_hours NUMERIC(10,2) DEFAULT 0,        -- total valid working hours for month
    total_salary NUMERIC(12,2) DEFAULT 0,       -- total_hours * hourly_rate

    -- Salary Status
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'paid')),

    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    -- Unique: 1 salary record per employee per month
    UNIQUE (employee_id, month, year)
);

-- Fast lookups for monthly salary reports
CREATE INDEX idx_salary_emp_month 
ON salary(employee_id, year, month);


-- migrate:down
DROP INDEX IF EXISTS idx_salary_emp_month;
DROP TABLE IF EXISTS salary;
