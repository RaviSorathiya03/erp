-- migrate:up

-- Clean all old attendance records
TRUNCATE TABLE attendance CASCADE;

-- Clean all old employee records (optional - uncomment if needed)
-- TRUNCATE TABLE employees CASCADE;

-- migrate:down
-- This migration cannot be rolled back as data is deleted
-- If you need to restore, use a database backup

