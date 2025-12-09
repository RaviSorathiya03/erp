-- migrate:up
ALTER TABLE salary
  ADD COLUMN IF NOT EXISTS leaves_count INT DEFAULT 0;

-- migrate:down
ALTER TABLE salary
  DROP COLUMN IF EXISTS leaves_count;
