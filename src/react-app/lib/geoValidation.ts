export interface BoundingBox {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
}

// Limites geográficos aproximados de los estados de México elaborados con Bounding Boxes simples.
export const mexicoStateBounds: Record<string, BoundingBox> = {
    "Aguascalientes": { minLat: 21.6, maxLat: 22.5, minLng: -102.8, maxLng: -101.8 },
    "Baja California": { minLat: 27.9, maxLat: 32.8, minLng: -118.4, maxLng: -112.7 },
    "Baja California Sur": { minLat: 22.8, maxLat: 28.0, minLng: -115.1, maxLng: -109.3 },
    "Campeche": { minLat: 17.8, maxLat: 20.9, minLng: -92.5, maxLng: -89.1 },
    "Chiapas": { minLat: 14.5, maxLat: 18.0, minLng: -94.1, maxLng: -90.3 },
    "Chihuahua": { minLat: 25.5, maxLat: 31.8, minLng: -109.1, maxLng: -103.2 },
    "Ciudad de México": { minLat: 19.1, maxLat: 19.6, minLng: -99.4, maxLng: -98.9 },
    "Coahuila": { minLat: 24.5, maxLat: 30.0, minLng: -104.0, maxLng: -99.7 },
    "Colima": { minLat: 18.6, maxLat: 19.5, minLng: -104.8, maxLng: -103.5 },
    "Durango": { minLat: 22.3, maxLat: 26.8, minLng: -107.3, maxLng: -102.4 },
    "Guanajuato": { minLat: 19.9, maxLat: 21.8, minLng: -102.1, maxLng: -99.6 },
    "Guerrero": { minLat: 16.1, maxLat: 18.9, minLng: -102.3, maxLng: -98.0 },
    "Hidalgo": { minLat: 19.5, maxLat: 21.4, minLng: -99.9, maxLng: -97.9 },
    "Jalisco": { minLat: 18.8, maxLat: 22.8, minLng: -105.7, maxLng: -101.5 },
    "Estado de México": { minLat: 18.3, maxLat: 20.3, minLng: -100.6, maxLng: -98.5 },
    "Michoacán": { minLat: 17.9, maxLat: 20.4, minLng: -103.8, maxLng: -100.0 },
    "Morelos": { minLat: 18.3, maxLat: 19.1, minLng: -99.5, maxLng: -98.6 },
    "Nayarit": { minLat: 20.6, maxLat: 23.1, minLng: -105.8, maxLng: -103.7 },
    "Nuevo León": { minLat: 23.1, maxLat: 27.8, minLng: -101.2, maxLng: -98.4 },
    "Oaxaca": { minLat: 15.6, maxLat: 18.6, minLng: -98.5, maxLng: -93.8 },
    "Puebla": { minLat: 17.8, maxLat: 20.8, minLng: -99.1, maxLng: -96.7 },
    "Querétaro": { minLat: 20.0, maxLat: 21.7, minLng: -100.6, maxLng: -99.0 },
    "Quintana Roo": { minLat: 17.8, maxLat: 21.6, minLng: -89.3, maxLng: -86.7 },
    "San Luis Potosí": { minLat: 21.1, maxLat: 24.6, minLng: -102.3, maxLng: -98.3 },
    "Sinaloa": { minLat: 22.5, maxLat: 27.0, minLng: -109.5, maxLng: -105.2 },
    "Sonora": { minLat: 26.2, maxLat: 32.5, minLng: -115.1, maxLng: -108.4 },
    "Tabasco": { minLat: 17.2, maxLat: 18.7, minLng: -94.1, maxLng: -90.9 },
    "Tamaulipas": { minLat: 22.2, maxLat: 27.7, minLng: -100.1, maxLng: -97.1 },
    "Tlaxcala": { minLat: 19.1, maxLat: 19.7, minLng: -98.7, maxLng: -97.6 },
    "Veracruz": { minLat: 17.1, maxLat: 22.5, minLng: -98.7, maxLng: -93.6 },
    "Yucatán": { minLat: 19.5, maxLat: 21.6, minLng: -90.4, maxLng: -87.5 },
    "Zacatecas": { minLat: 21.0, maxLat: 25.1, minLng: -104.3, maxLng: -100.7 }
};

export const validateCoordinatesWithState = (lat: number, lng: number, state: string): boolean => {
    const bounds = mexicoStateBounds[state];
    if (!bounds) return false; // Fail safe

    // Check if lat/lng is roughly inside bounding box.
    // Not pixel perfect but definitely catches major outlier errors ("Nuevo León" in "Puebla").
    return (
        lat >= bounds.minLat &&
        lat <= bounds.maxLat &&
        lng >= bounds.minLng &&
        lng <= bounds.maxLng
    );
};
