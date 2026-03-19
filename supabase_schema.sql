-- Script de creación de tablas para Supabase (PostgreSQL) - RutaTracker v2

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de Usuarios (Admins / Acceso base)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'driver')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de Choferes
CREATE TABLE IF NOT EXISTS drivers (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  driver_number TEXT NOT NULL UNIQUE,
  credential_id UUID DEFAULT uuid_generate_v4() UNIQUE, -- ID único para gafete/QR
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  password TEXT, -- Para login si es que acceden directamente, si no, se puede omitir o usar auth de SB
  address TEXT,
  city TEXT,
  state TEXT,
  start_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de Vehículos / Unidades
CREATE TABLE IF NOT EXISTS vehicles (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  vehicle_number TEXT NOT NULL UNIQUE,
  device_id TEXT, -- ID para integración futura con Teltonika FMc003
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  color TEXT,
  plates TEXT,
  vin TEXT NOT NULL UNIQUE,
  fuel_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de Tiendas (Locaciones)
CREATE TABLE IF NOT EXISTS stores (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('TM', 'BAE')),
  determinant_number TEXT NOT NULL UNIQUE,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de Rutas (Maestro de Rutas)
CREATE TABLE IF NOT EXISTS routes (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Relación Ruta -> Múltiples Choferes
CREATE TABLE IF NOT EXISTS route_drivers (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  route_id BIGINT REFERENCES routes(id) ON DELETE CASCADE,
  driver_id BIGINT REFERENCES drivers(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(route_id, driver_id)
);

-- Relación Ruta -> Múltiples Unidades
CREATE TABLE IF NOT EXISTS route_vehicles (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  route_id BIGINT REFERENCES routes(id) ON DELETE CASCADE,
  vehicle_id BIGINT REFERENCES vehicles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(route_id, vehicle_id)
);

-- Paradas de la Ruta (Flujo Origen -> Destino)
CREATE TABLE IF NOT EXISTS route_stops (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  route_id BIGINT REFERENCES routes(id) ON DELETE CASCADE,
  store_id BIGINT REFERENCES stores(id) ON DELETE CASCADE,
  stop_order INTEGER NOT NULL,
  -- Puedes indicar explicitamente si actúa como origen o destino, aunque el tipo en 'stores' (TM vs BAE) lo dictamine
  role TEXT CHECK (role IN ('origen', 'destino')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ejecución de Rutas (Viajes) - Estructura Básica
CREATE TABLE IF NOT EXISTS route_executions (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  route_id BIGINT REFERENCES routes(id),
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed', 'paused')),
  start_time TIMESTAMPTZ DEFAULT NOW(),
  end_time TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_drivers_number ON drivers(driver_number);
CREATE INDEX IF NOT EXISTS idx_vehicles_number ON vehicles(vehicle_number);
CREATE INDEX IF NOT EXISTS idx_stores_determinant ON stores(determinant_number);
CREATE INDEX IF NOT EXISTS idx_route_drivers_route ON route_drivers(route_id);
CREATE INDEX IF NOT EXISTS idx_route_vehicles_route ON route_vehicles(route_id);
CREATE INDEX IF NOT EXISTS idx_route_stops_route ON route_stops(route_id);
