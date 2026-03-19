
ALTER TABLE drivers ADD COLUMN full_name TEXT;
ALTER TABLE drivers ADD COLUMN phone TEXT;
ALTER TABLE drivers ADD COLUMN start_date DATE DEFAULT (date('now'));
