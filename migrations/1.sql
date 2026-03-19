
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'driver')),
  driver_number TEXT UNIQUE,
  mocha_user_id TEXT UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE drivers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  driver_number TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  password TEXT NOT NULL,
  address TEXT,
  city TEXT,
  state TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_number TEXT NOT NULL UNIQUE,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  vin TEXT NOT NULL UNIQUE,
  odometer_km INTEGER DEFAULT 0,
  odometer_miles INTEGER DEFAULT 0,
  is_protected BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE stores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('TM', 'BAE')),
  determinant_number TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT,
  state TEXT,
  is_protected BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE routes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  driver_id INTEGER,
  vehicle_id INTEGER,
  is_protected BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE route_stops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  route_id INTEGER NOT NULL,
  store_id INTEGER NOT NULL,
  stop_order INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE route_executions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  route_id INTEGER NOT NULL,
  driver_id INTEGER NOT NULL,
  round_number INTEGER NOT NULL CHECK (round_number IN (1, 2)),
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed', 'paused')),
  start_time DATETIME,
  end_time DATETIME,
  total_duration_seconds INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE stop_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  route_execution_id INTEGER NOT NULL,
  store_id INTEGER NOT NULL,
  arrival_time DATETIME,
  departure_time DATETIME,
  stop_duration_seconds INTEGER,
  travel_duration_seconds INTEGER,
  entry_photo_url TEXT,
  exit_photo_url TEXT,
  bread_containers INTEGER DEFAULT 0,
  meat_containers INTEGER DEFAULT 0,
  tortilla_containers INTEGER DEFAULT 0,
  extra_merchandise INTEGER DEFAULT 0,
  empty_boxes_left INTEGER DEFAULT 0,
  delivery_containers INTEGER DEFAULT 0,
  empty_boxes_collected INTEGER DEFAULT 0,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_mocha_user_id ON users(mocha_user_id);
CREATE INDEX idx_drivers_number ON drivers(driver_number);
CREATE INDEX idx_vehicles_number ON vehicles(vehicle_number);
CREATE INDEX idx_routes_driver ON routes(driver_id);
CREATE INDEX idx_route_stops_route ON route_stops(route_id);
CREATE INDEX idx_route_executions_route ON route_executions(route_id);
CREATE INDEX idx_stop_logs_execution ON stop_logs(route_execution_id);
