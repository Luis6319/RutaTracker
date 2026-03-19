
-- Revertir: proteger registros predeterminados específicos
UPDATE vehicles SET is_protected = 1 WHERE vehicle_number = 'UL77001';

UPDATE stores SET is_protected = 1 WHERE determinant_number IN ('4823', '4827', '8401', '8402', '8403', '8404', '8405', '8406', '8407', '8408', '8409', '8410');

UPDATE routes SET is_protected = 1 WHERE name IN ('Ruta Los Mochis Default', 'Ruta Hospital Default');
