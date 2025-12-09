-- migrate:up

-----------------------------------------------------
-- ADMINS TABLE
-----------------------------------------------------
CREATE TABLE admins (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-----------------------------------------------------
-- EMPLOYEES TABLE
-----------------------------------------------------
CREATE TABLE employees (
    id SERIAL PRIMARY KEY,
    admin_id INT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    emp_code TEXT UNIQUE,                                -- NEW → safer unique ID
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT UNIQUE,                                   -- changed to UNIQUE to ensure no duplicates
    position TEXT,
    is_active BOOLEAN DEFAULT TRUE,                      -- NEW → soft-disable employees
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Index to speed up admin → employees lookups
CREATE INDEX idx_employees_admin_id ON employees(admin_id);

-----------------------------------------------------
-- ATTENDANCE TABLE
-----------------------------------------------------
CREATE TABLE attendance (
    id SERIAL PRIMARY KEY,
    employee_id INT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,

    -- IMPORTANT: avoid storing full datetime twice
    date DATE NOT NULL,                                  -- normalized attendance date (from DateString)

    in_time TIME,                                        -- INTime from API (e.g., "09:02")
    out_time TIME,                                       -- OUTTime from API (e.g., "20:33")
    work_time TEXT,                                      -- WorkTime from API (e.g., "10:06")
    over_time TEXT,                                      -- OverTime from API (e.g., "00:00")
    break_time TEXT,                                     -- BreakTime from API (e.g., "01:25")
    status TEXT DEFAULT 'P',                             -- Status from API (P, A, etc.)
    remark TEXT,                                         -- Remark from API (e.g., "LT")
    erl_out TEXT,                                        -- Erl_Out from API (Early Out, e.g., "00:00")
    late_in TEXT,                                        -- Late_In from API (e.g., "00:32")
    
    -- Legacy fields for backward compatibility
    check_in TIMESTAMP,                                  -- can be derived from date + in_time
    check_out TIMESTAMP,                                 -- can be derived from date + out_time
    working_hours INT,                                   -- can be derived from work_time

    UNIQUE (employee_id, date)                           -- one record per day
);

-- Useful index for monthly reporting
CREATE INDEX idx_attendance_emp_date ON attendance(employee_id, date);

-----------------------------------------------------
-- migrate:down
-----------------------------------------------------
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS admins;
