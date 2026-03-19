
-- Quitar protección de todos los vehículos  
UPDATE vehicles SET is_protected = 0 WHERE is_protected = 1;

-- Quitar protección de todas las tiendas
UPDATE stores SET is_protected = 0 WHERE is_protected = 1;

-- Quitar protección de todas las rutas
UPDATE routes SET is_protected = 0 WHERE is_protected = 1;
