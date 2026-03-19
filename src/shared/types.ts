import z from "zod";
import type { MochaUser } from '@getmocha/users-service/shared';

// User and Authentication Types
export const UserSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  role: z.enum(['admin', 'driver']),
  driver_number: z.string().optional(),
  mocha_user_id: z.string().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type User = z.infer<typeof UserSchema>;

// Extended MochaUser with app_user
export interface ExtendedMochaUser extends MochaUser {
  app_user?: User;
}

// Driver Schema
export const DriverSchema = z.object({
  id: z.number(),
  driver_number: z.string(),
  email: z.string().email(),
  password: z.string(),
  full_name: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  start_date: z.string().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Driver = z.infer<typeof DriverSchema>;

export const CreateDriverSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  address: z.string().min(1),
});

export type CreateDriver = z.infer<typeof CreateDriverSchema>;

// Vehicle Schema
export const VehicleSchema = z.object({
  id: z.number(),
  vehicle_number: z.string(),
  name: z.string().optional(),
  brand: z.string(),
  model: z.string(),
  year: z.number().min(1900).max(new Date().getFullYear() + 1),
  color: z.string().optional(),
  plates: z.string().optional(),
  vin: z.string(),
  vehicle_type: z.enum(['car', 'truck', 'van', 'pickup']).default('car').optional(),
  fuel_type: z.string().optional(),
  odometer_km: z.number().default(0),
  odometer_miles: z.number().default(0),
  odometer_unit: z.enum(['km', 'mi']).default('km').optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  is_protected: z.boolean().default(false),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Vehicle = z.infer<typeof VehicleSchema>;

export const CreateVehicleSchema = z.object({
  brand: z.string().min(1),
  model: z.string().min(1),
  year: z.number().min(1900).max(new Date().getFullYear() + 1),
  vin: z.string().min(1),
  vehicle_type: z.enum(['car', 'truck', 'van', 'pickup']).default('car').optional(),
  odometer_km: z.number().default(0),
  odometer_miles: z.number().default(0),
  odometer_unit: z.enum(['km', 'mi']).default('km').optional(),
});

export type CreateVehicle = z.infer<typeof CreateVehicleSchema>;

// Store Schema
export const StoreSchema = z.object({
  id: z.number(),
  name: z.string(),
  type: z.enum(['TM', 'BAE']),
  determinant_number: z.string(),
  address: z.string(),
  city: z.string().optional(),
  state: z.string().optional(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  maps_url: z.string().optional().nullable(),
  plus_code: z.string().optional().nullable(),
  is_protected: z.boolean().default(false),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Store = z.infer<typeof StoreSchema>;

export const CreateStoreSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['TM', 'BAE']),
  determinant_number: z.string().min(1),
  address: z.string().min(1),
  city: z.string().optional(),
  state: z.string().optional(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  maps_url: z.string().optional().nullable(),
  plus_code: z.string().optional().nullable(),
});

export type CreateStore = z.infer<typeof CreateStoreSchema>;

// Route Schema
export const RouteStopSchema = z.object({
  id: z.number(),
  route_id: z.number(),
  store_id: z.number(),
  stop_order: z.number(),
  store: StoreSchema.optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type RouteStop = z.infer<typeof RouteStopSchema>;

export const RouteSchema = z.object({
  id: z.number(),
  name: z.string(),
  driver_id: z.number().optional(),
  vehicle_id: z.number().optional(),
  is_protected: z.boolean().default(false),
  driver: DriverSchema.optional(),
  vehicle: VehicleSchema.optional(),
  stops: z.array(RouteStopSchema).optional(),
  // Additional fields from JOIN queries
  driver_number: z.string().optional(),
  driver_email: z.string().optional(),
  vehicle_number: z.string().optional(),
  brand: z.string().optional(),
  model: z.string().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Route = z.infer<typeof RouteSchema>;

export const CreateRouteSchema = z.object({
  name: z.string().min(1),
  driver_id: z.number(),
  vehicle_id: z.number(),
  store_ids: z.array(z.number()).min(1),
});

export type CreateRoute = z.infer<typeof CreateRouteSchema>;

// Route Execution Schema
export const RouteExecutionSchema = z.object({
  id: z.number(),
  route_id: z.number(),
  driver_id: z.number(),
  vehicle_id: z.number().optional(),
  round_number: z.number().min(1).max(2),
  status: z.enum(['in_progress', 'completed', 'paused']),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  total_duration_seconds: z.number().optional(),
  route: RouteSchema.optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type RouteExecution = z.infer<typeof RouteExecutionSchema>;

// Logistics Types
export const CargoCategorySchema = z.enum(['PAN', 'TORTILLAS', 'CARNES']);
export type CargoCategory = z.infer<typeof CargoCategorySchema>;

export const InventoryItemSchema = z.object({
  category: CargoCategorySchema,
  count: z.number().default(0),
  is_full: z.boolean().default(true),
  gels_count: z.number().optional().default(0), // Only for CARNES
});

export type InventoryItem = z.infer<typeof InventoryItemSchema>;

export const MTRDocumentationSchema = z.object({
  received: z.boolean().default(false),
  photo_url: z.string().optional(),
  reason: z.string().optional(),
});

export type MTRDocumentation = z.infer<typeof MTRDocumentationSchema>;

// Cluster/Group Schema
export const SupplyClusterSchema = z.object({
  id: z.string(),
  name: z.string(),
  tm: StoreSchema,
  baes: z.array(StoreSchema),
});

export type SupplyCluster = z.infer<typeof SupplyClusterSchema>;

export const BuiltRouteSchema = z.object({
  route_id: z.string(),
  name: z.string(),
  group_refs: z.array(z.string()),
  itinerary: z.array(z.object({
    id: z.string(),
    type: z.enum(['ORIGEN', 'DESTINO']),
    name: z.string(),
    store_id: z.number(),
    order: z.number().optional(),
    determinant: z.string(),
    cluster_name: z.string().optional(),
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable(),
  })),
  assignment: z.object({
    driver_id: z.number().nullable(),
    vehicle_id: z.number().nullable(),
  }),
  created_at: z.string(),
});

export type BuiltRoute = z.infer<typeof BuiltRouteSchema>;

// Stop Log Schema
export const StopLogSchema = z.object({
  id: z.number(),
  route_execution_id: z.number(),
  store_id: z.number(),
  arrival_time: z.string().optional(),
  departure_time: z.string().optional(),
  stop_duration_seconds: z.number().optional(),
  travel_duration_seconds: z.number().optional(),
  entry_photo_url: z.string().optional(),
  exit_photo_url: z.string().optional(),
  cargo_photo_url: z.string().optional(),
  bitacora_photo_url: z.string().optional(),
  
  // New Photo fields
  collection_photos: z.record(z.string(), z.string()).optional().default({}), // Category -> URL
  delivery_photo_url: z.string().optional(),
  
  // Telemetry
  odometer_start: z.number().optional(),
  odometer_end: z.number().optional(),
  
  // Dynamic Inventory
  picked_up: z.array(InventoryItemSchema).optional().default([]),
  dropped_off: z.array(InventoryItemSchema).optional().default([]),
  
  // Documentation
  mtr: MTRDocumentationSchema.optional(),
  
  notes: z.string().optional(),
  skipped: z.boolean().default(false),
  store: StoreSchema.optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type StopLog = z.infer<typeof StopLogSchema>;

// Route History Schema
export const RouteHistorySchema = z.object({
  id: z.string(),
  active_route_id: z.string(),
  driver_id: z.string(),
  driver_name: z.string().optional(),
  vehicle_id: z.string().nullable(),
  vehicle_name: z.string().optional(),
  start_time: z.string(),
  end_time: z.string(),
  total_duration_seconds: z.number(),
  summary: z.object({
    loaded: z.record(z.string(), z.number()), // Category -> Count
    delivered: z.record(z.string(), z.number()), // Category -> Count
    empties_recovered: z.number(),
    differences: z.record(z.string(), z.number()),
    route_name: z.string().optional(),
  }),
  logs: z.array(StopLogSchema),
  itinerary: z.array(z.any()),
  completed_at: z.string().optional(),
  created_at: z.string(),
});

export type RouteHistory = z.infer<typeof RouteHistorySchema>;

// API Response Types
export const ApiResponse = <T>(dataSchema: z.ZodSchema<T>) => z.object({
  success: z.boolean(),
  data: dataSchema.optional(),
  error: z.string().optional(),
});

// Common vehicle brands for the search functionality
export const VEHICLE_BRANDS = [
  'Chevrolet', 'Ford', 'GMC', 'Isuzu', 'Mercedes-Benz', 'Volvo', 'Freightliner',
  'Peterbilt', 'Kenworth', 'Mack', 'International', 'Hino', 'Mitsubishi Fuso',
  'UD Trucks', 'Scania', 'MAN', 'DAF', 'Iveco', 'Renault Trucks'
] as const;
