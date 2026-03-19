
-- Create junction table for driver-vehicle assignments
CREATE TABLE driver_vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  driver_id INTEGER NOT NULL,
  vehicle_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(driver_id, vehicle_id)
);

-- Remove vehicle_id from routes table since vehicles are now assigned to drivers
-- We'll keep the column for now to avoid data loss, but mark it as nullable and deprecated
-- Future cleanup can remove this column entirely
