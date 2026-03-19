export interface TiendaBAE {
    nombre: string;
    det: string;
}

export interface TiendaMadre {
    nombre: string;
    id: string;
}

export interface RutaData {
    id: string;
    nombre: string;
    tm: TiendaMadre;
    baes: TiendaBAE[];
}

export const ASIGNACIONES: Record<string, RutaData[]> = {
    "A1": [
        {
            id: "RT-004",
            nombre: "DELICIAS",
            tm: { nombre: "Tienda Madre Delicias", id: "TM-D04" },
            baes: [{ nombre: "BAE Delicias Sur", det: "401" }, { nombre: "BAE Delicias Norte", det: "402" }]
        },
        {
            id: "RT-003",
            nombre: "SANTA FE",
            tm: { nombre: "Tienda Madre Santa Fe", id: "TM-S03" },
            baes: [{ nombre: "BAE Santa Fe 1", det: "301" }, { nombre: "BAE Santa Fe 2", det: "302" }]
        }
    ],
    "A2": [
        {
            id: "RT-001",
            nombre: "RUTA CENTRO",
            tm: { nombre: "Tienda Madre Principal", id: "TM-P01" },
            baes: [{ nombre: "BAE Centro 1", det: "101" }]
        }
    ],
    "u1": [
        {
            id: "RT-002",
            nombre: "RUTA NORTE",
            tm: { nombre: "Tienda Madre Norte", id: "TM-N01" },
            baes: [{ nombre: "BAE N1", det: "201" }]
        }
    ]
};
