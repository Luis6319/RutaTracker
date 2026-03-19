import { useEffect, useState, useMemo, Fragment } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Fuel, Navigation, Hash, Cpu, MapPin, AlertTriangle, Loader2, Play, ChevronRight, Zap, X, ChevronLeft, Calendar } from 'lucide-react';
import { GoogleMap, useJsApiLoader, Polyline, Marker } from '@react-google-maps/api';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

interface Trip {
    id: string;
    label: string;
    startAddress?: string;
    endAddress?: string;
    points: { lat: number, lng: number }[];
    startTime: string;
    endTime: string;
    distanceKm: number;
    maxSpeed: number;
    rawPoints: any[];
}

const MAP_DARK_STYLE = [
    { elementType: "geometry", stylers: [{ color: "#242f3e" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
    { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
    { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#263c3f" }] },
    { featureType: "poi.park", elementType: "labels.text.fill", stylers: [{ color: "#6b9a76" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#38414e" }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#212a37" }] },
    { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#9ca5b3" }] },
    { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#746855" }] },
    { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#1f2835" }] },
    { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#f3d19c" }] },
    { featureType: "transit", elementType: "geometry", stylers: [{ color: "#2f3948" }] },
    { featureType: "transit.station", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#17263c" }] },
    { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#515c6d" }] },
    { featureType: "water", elementType: "labels.text.stroke", stylers: [{ color: "#17263c" }] },
];



// ============================================
// 1. UTILITIES FOR GOOGLE SERVICES
// ============================================

const snapToRoads = async (points: { lat: number, lng: number }[]) => {
    if (points.length < 2) return points;
    
    // Divide into chunks of 100 points (API limit)
    const chunks = [];
    for (let i = 0; i < points.length; i += 100) {
        chunks.push(points.slice(i, i + 100));
    }

    const snappedPoints: { lat: number, lng: number }[] = [];
    
    for (const chunk of chunks) {
        const path = chunk.map(p => `${p.lat},${p.lng}`).join('|');
        const url = `https://roads.googleapis.com/v1/snapToRoads?path=${path}&interpolate=true&key=${GOOGLE_MAPS_API_KEY}`;
        
        try {
            const res = await fetch(url);
            const data = await res.json();
            if (data.snappedPoints) {
                data.snappedPoints.forEach((sp: any) => {
                    snappedPoints.push({
                        lat: sp.location.latitude,
                        lng: sp.location.longitude
                    });
                });
            } else {
                snappedPoints.push(...chunk);
            }
        } catch (e) {
            console.error("Roads API Error:", e);
            snappedPoints.push(...chunk);
        }
    }
    return snappedPoints;
};

const fetchAddress = async (lat: number, lng: number) => {
    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.results && data.results.length > 0) {
            // Find a good address (street_number + route or just route)
            const addr = data.results[0].address_components;
            const street = addr.find((c: any) => c.types.includes("route"))?.long_name || "Calle desconocida";
            const number = addr.find((c: any) => c.types.includes("street_number"))?.long_name || "";
            return `${street} ${number}`.trim();
        }
    } catch (e) {
        console.error("Geocoding Error:", e);
    }
    return "Ubicación desconocida";
};

const getDynamicIcon = (course: number = 0) => {
    return {
        path: "M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z",
        fillColor: "#4F46E5",
        fillOpacity: 1,
        strokeWeight: 2,
        strokeColor: "#FFFFFF",
        scale: 1.5,
        rotation: course,
        anchor: typeof google !== 'undefined' ? new google.maps.Point(12, 12) : undefined
    };
};



// ============================================
// 3. MAIN COMPONENT (TELEMETRY DASHBOARD)
// ============================================
interface PanelTelemetriaRealProps {
    onBack: () => void;
}

export default function PanelTelemetriaReal({ onBack }: PanelTelemetriaRealProps) {
    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: GOOGLE_MAPS_API_KEY,
        libraries: ['places'] as any
    });

    const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
    const [loading, setLoading] = useState(true);
    const [isReconnecting, setIsReconnecting] = useState(false);
    const [authError, setAuthError] = useState(false);
    const [noDataError, setNoDataError] = useState(false);
    const [selectedDate, setSelectedDate] = useState(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    const [routeCoords, setRouteCoords] = useState<{lat: number, lng: number}[]>([]);

    const [trips, setTrips] = useState<Trip[]>([]);
    const [activeTripId, setActiveTripId] = useState<string | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Filter/Utility to segment cleaning history into trips
    const processTrips = async (data: any[]) => {
        const segments: Trip[] = [];
        let currentGroup: any[] = [];
        let tripId = 1;

        data.forEach((p) => {
            const ignition = p.attributes?.ignition === true;
            const speed = (p.speed || 0) * 1.852;

            if (ignition || speed > 2) {
                currentGroup.push(p);
            } else {
                if (currentGroup.length > 3) {
                    const startP = currentGroup[0];
                    const endP = currentGroup[currentGroup.length - 1];
                    const dist = (p.attributes?.totalDistance - startP.attributes?.totalDistance) / 1000 || 0;
                    
                    segments.push({
                        id: `trip-${tripId}`,
                        label: `Rastro ${tripId}`,
                        points: currentGroup.map(pt => ({ lat: pt.latitude, lng: pt.longitude })),
                        startTime: new Date(startP.fixTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        endTime: new Date(endP.fixTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        distanceKm: Number(dist.toFixed(2)),
                        maxSpeed: Math.round(Math.max(...currentGroup.map(pt => pt.speed * 1.852))),
                        rawPoints: currentGroup
                    });
                    tripId++;
                }
                currentGroup = [];
            }
        });

        if (currentGroup.length > 5) {
            const startP = currentGroup[0];
            const endP = currentGroup[currentGroup.length - 1];
            segments.push({
                id: `trip-${tripId}`,
                label: `Rastro ${tripId}`,
                points: currentGroup.map(pt => ({ lat: pt.latitude, lng: pt.longitude })),
                startTime: new Date(startP.fixTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                endTime: new Date(endP.fixTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                distanceKm: Number(((endP.attributes?.totalDistance - startP.attributes?.totalDistance) / 1000 || 0).toFixed(2)),
                maxSpeed: Math.round(Math.max(...currentGroup.map(pt => pt.speed * 1.852))),
                rawPoints: currentGroup
            });
        }

        // Snap and Geocode Trips
        const enrichedSegments = await Promise.all(segments.map(async (trip) => {
            const [startAddr, endAddr, snappedPoints] = await Promise.all([
                fetchAddress(trip.points[0].lat, trip.points[0].lng),
                fetchAddress(trip.points[trip.points.length - 1].lat, trip.points[trip.points.length - 1].lng),
                snapToRoads(trip.points)
            ]);
            return {
                ...trip,
                startAddress: startAddr,
                endAddress: endAddr,
                points: snappedPoints
            };
        }));

        return enrichedSegments;
    };


    const activeTrip = useMemo(() => trips.find(t => t.id === activeTripId), [trips, activeTripId]);

    // Inicial Odómetro (Simulado/Fake data as per prompt config)
    const unidad = {
        odometroInicialKm: 167049,
        tipoVehiculo: 'van'
    };


    // Real Data State
    const [telemetry, setTelemetry] = useState({
        kmH: '0',
        odometro: '0.0',
        odometroMi: '0.0',
        gasolina: '0',
        gasolinaUnidad: '%',
        ignicion: false,
        vin: 'Buscando...',
        coordenadas: { lat: 25.82655, lng: -109.01133 }, // Default Los Mochis
        course: 0,
        lastUpdate: new Date().toLocaleTimeString()
    });

    useEffect(() => {
        if (mapInstance && telemetry.coordenadas && !activeTripId) {
            mapInstance.panTo(telemetry.coordenadas);
        }
    }, [telemetry.coordenadas, mapInstance, activeTripId]);

    useEffect(() => {
        if (mapInstance && activeTrip) {
            const bounds = new google.maps.LatLngBounds();
            activeTrip.points.forEach(p => bounds.extend(p));
            mapInstance.fitBounds(bounds, { top: 100, bottom: 100, left: 300, right: 100 });
        }
    }, [activeTrip, mapInstance]);


    useEffect(() => {
        let isActive = true;
        let intervalId: any;

        const isToday = selectedDate === new Date().toISOString().split('T')[0];

        const fetchLiveOrHistory = async () => {
            try {
                if (!isToday) setLoading(true); // Solo mostramos loader bloqueante si es histórico

                const headers = {
                    'Accept': 'application/json',
                    'Authorization': 'Bearer SDBGAiEAyV96vP5euIYLfeJKtEtkc6o0SOVssnHN2OIcD78o-O8CIQCe1Ut7QuRitLWpJq0-ZRz6A31epuxm7uZGjiYXgCrAOHsiaSI6NDA0MzQxNjQ1MjM1MjcxMTI2NywidSI6MzU2NiwiZSI6IjIwMzAtMTItMzFUMDA6MDA6MDAuMDAwKzAwOjAwIn0'
                };

                if (isToday) {
                    // LIVE TELEMETRY
                    const response = await fetch('https://server.traccar.org/api/positions', { headers });
                    if (response.status === 401) { if (isActive) setAuthError(true); throw new Error('Unauthorized'); }
                    if (!response.ok) throw new Error(`Error: ${response.status}`);

                    const data = await response.json();
                    if (!isActive) return;

                    const nissan = data.find((p: any) => String(p.deviceId) === "10949");
                    if (!nissan) {
                        setNoDataError(true);
                        setIsReconnecting(false);
                        return;
                    }

                    // Limpiamos historial
                    setRouteCoords([]);
                    setNoDataError(false);

                    const odometroTotalKm = unidad.odometroInicialKm + ((nissan.attributes.totalDistance ?? 0) / 1000);
                    const isIgnitionOn = nissan.attributes.ignition === true;
                    let gasVal = nissan.attributes.io390 !== undefined ? Number((nissan.attributes.io390 * 0.1).toFixed(1)) : (nissan.attributes.fuelLevel ?? nissan.attributes.fuel ?? 0);

                    setTelemetry({
                        kmH: String(Math.round(nissan.speed * 1.852)),
                        odometro: odometroTotalKm.toFixed(1),
                        odometroMi: (odometroTotalKm * 0.621371).toFixed(1),
                        gasolina: String(gasVal),
                        gasolinaUnidad: nissan.attributes.io390 !== undefined ? 'L' : '%',
                        ignicion: isIgnitionOn,
                        vin: nissan.attributes['82'] || nissan.attributes.vin || 'Desconocido',
                        coordenadas: { lat: nissan.latitude, lng: nissan.longitude },
                        course: nissan.course || 0,
                        lastUpdate: new Date(nissan.fixTime).toLocaleTimeString()
                    });
                    setIsReconnecting(false);


                } else {
                    // HISTORY ROUTE
                    const from = `${selectedDate}T00:00:00Z`;
                    const to = `${selectedDate}T23:59:59Z`;
                    const url = `https://server.traccar.org/api/reports/route?deviceId=10949&from=${from}&to=${to}`;

                    const response = await fetch(url, { headers });
                    if (response.status === 401) { if (isActive) setAuthError(true); throw new Error('Unauthorized'); }
                    if (!response.ok) throw new Error(`Error: ${response.status}`);

                    const data: any[] = await response.json();
                    if (!isActive) return;

                    // 1. Filtro de Precisión: Purga de derivas satelitales y puntos inválidos
                    const cleanHistory = data.filter(point => {
                        // Excluir puntos inválidos o coordenadas en cero
                        if (!point.valid || point.latitude === 0 || point.longitude === 0) return false;
                        
                        // Excluir puntos "saltarines" (deriva mientras está estacionado)
                        if (point.attributes && point.attributes.motion === false && point.speed < 2) return false;
                        
                        return true;
                    });

                    if (cleanHistory.length === 0) {
                        setNoDataError(true);
                        setRouteCoords([]);
                        setTrips([]);
                        return;
                    }

                    setNoDataError(false);
                    const rawCoords = cleanHistory.map(p => ({ lat: p.latitude, lng: p.longitude }));
                    const snappedMaster = await snapToRoads(rawCoords);
                    setRouteCoords(snappedMaster);

                    // Segmentación en viajes (Rastros)
                    const processedTrips = await processTrips(cleanHistory);
                    setTrips(processedTrips);
                    setActiveTripId(null);
                    if (processedTrips.length > 0) setIsSidebarOpen(true);


                    // Toma el último punto del historial filtrado o del último viaje
                    const lastPoint = cleanHistory[cleanHistory.length - 1];
                    const odometroTotalKm = unidad.odometroInicialKm + ((lastPoint.attributes.totalDistance ?? 0) / 1000);


                    setTelemetry({
                        kmH: String(Math.round(lastPoint.speed * 1.852)),
                        odometro: odometroTotalKm.toFixed(1),
                        odometroMi: (odometroTotalKm * 0.621371).toFixed(1),
                        gasolina: 'N/A',
                        gasolinaUnidad: '',
                        ignicion: lastPoint.attributes.ignition === true,
                        vin: 'Histórico',
                        coordenadas: { lat: lastPoint.latitude, lng: lastPoint.longitude },
                        course: lastPoint.course || 0,
                        lastUpdate: new Date(lastPoint.fixTime).toLocaleTimeString()
                    });

                }
            } catch (error) {
                console.error("Error fetching telemetry:", error);
                if (isActive && isToday) setIsReconnecting(true);
            } finally {
                if (isActive) setLoading(false);
            }
        };

        fetchLiveOrHistory();

        if (isToday) {
            intervalId = setInterval(fetchLiveOrHistory, 5000);
        }

        return () => {
            isActive = false;
            if (intervalId) clearInterval(intervalId);
        };
    }, [selectedDate]);

    if (authError) {
        return (
            <div className="h-screen w-full flex flex-col items-center justify-center bg-[#F2F2F7]">
                <div className="bg-white/60 backdrop-blur-3xl border border-white/50 p-8 rounded-[32px] shadow-2xl flex flex-col items-center relative overflow-hidden text-center max-w-sm">
                    <AlertTriangle className="w-14 h-14 text-orange-500 mb-4 drop-shadow-sm" />
                    <h2 className="text-xl font-bold text-gray-900 tracking-tight">Error de sesión: Revisa la configuración del Token</h2>
                    <button
                        onClick={onBack}
                        className="mt-6 px-6 py-2.5 bg-indigo-600/90 text-white font-semibold rounded-2xl shadow-lg hover:bg-indigo-600 transition-all w-full flex items-center justify-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Regresar
                    </button>
                </div>
            </div>
        );
    }

    if (!telemetry || !telemetry.coordenadas || telemetry.coordenadas.lat === 0) {
        return (
            <div className="h-screen w-full flex justify-center items-center bg-gray-900 text-white">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                    <p className="font-semibold">Conectando con vehículo...</p>
                </div>
            </div>
        );
    }


    return (
        <div className="relative w-full h-screen">
            {/* El MapContainer se monta UNA SOLA VEZ, siempre renderizado para evitar reciclar DOM en StrictMode */}
            <div className="absolute inset-0 z-0">
                {isLoaded ? (
                    <GoogleMap
                        mapContainerStyle={{ width: '100%', height: '100%' }}
                        center={telemetry.coordenadas}
                        zoom={16}
                        onLoad={setMapInstance}
                        options={{
                            disableDefaultUI: true,
                            styles: MAP_DARK_STYLE,
                            gestureHandling: 'greedy'
                        }}
                    >
                        {/* Unit Marker */}
                        <Marker 
                            position={telemetry.coordenadas} 
                            icon={getDynamicIcon(telemetry.course)}
                        />

                        {/* All Route (Dotted) */}
                        {routeCoords.length > 0 && !activeTripId && (
                            <Polyline 
                                path={routeCoords}
                                options={{
                                    strokeColor: "#6366F1",
                                    strokeOpacity: 0.3,
                                    strokeWeight: 4,
                                    icons: [{
                                        icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 2 },
                                        offset: '0',
                                        repeat: '20px'
                                    }]
                                }}
                            />
                        )}

                        {/* Active Trip Polyline */}
                        {activeTrip && (
                            <>
                                <Polyline 
                                    path={activeTrip.points}
                                    options={{
                                        strokeColor: "#4F46E5",
                                        strokeOpacity: 1,
                                        strokeWeight: 6,
                                    }}
                                />
                                {/* Start (Green) and End (Red) Nodes */}
                                <Marker 
                                    position={activeTrip.points[0]} 
                                    icon={{
                                        path: google.maps.SymbolPath.CIRCLE,
                                        fillColor: "#22c55e",
                                        fillOpacity: 1,
                                        strokeColor: "#166534",
                                        strokeWeight: 2,
                                        scale: 7
                                    }}
                                />
                                <Marker 
                                    position={activeTrip.points[activeTrip.points.length - 1]} 
                                    icon={{
                                        path: google.maps.SymbolPath.CIRCLE,
                                        fillColor: "#ef4444",
                                        fillOpacity: 1,
                                        strokeColor: "#991b1b",
                                        strokeWeight: 2,
                                        scale: 7
                                    }}
                                />
                            </>
                        )}

                        {/* If showing "Todo el recorrido", show all trips segments */}
                        {!activeTrip && trips.length > 0 && trips.map(t => (
                            <Fragment key={t.id}>
                                <Polyline 
                                    path={t.points}
                                    options={{
                                        strokeColor: "#4F46E5",
                                        strokeOpacity: 0.6,
                                        strokeWeight: 5
                                    }}
                                />
                                <Marker position={t.points[0]} icon={{ path: google.maps.SymbolPath.CIRCLE, fillColor: "#22c55e", fillOpacity: 0.8, strokeColor: "#166534", strokeWeight: 1, scale: 4 }} />
                                <Marker position={t.points[t.points.length - 1]} icon={{ path: google.maps.SymbolPath.CIRCLE, fillColor: "#ef4444", fillOpacity: 0.8, strokeColor: "#991b1b", strokeWeight: 1, scale: 4 }} />
                            </Fragment>
                        ))}
                    </GoogleMap>
                ) : (
                    <div className="w-full h-full bg-[#242f3e] flex items-center justify-center">
                        <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
                    </div>
                )}
            </div>

            {/* SIDEBAR DE HISTORIAL (RASTROS) */}
            <AnimatePresence>
                {selectedDate !== new Date().toISOString().split('T')[0] && isSidebarOpen && (
                    <motion.div
                        initial={{ x: 400, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: 400, opacity: 0 }}
                        className="absolute right-0 top-0 h-screen w-80 bg-white/80 backdrop-blur-2xl border-l border-white/40 shadow-2xl z-[1000] flex flex-col"
                    >
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 tracking-tight">Historial</h2>
                                <p className="text-xs text-gray-500 font-medium">{trips.length} rastros encontrados</p>
                            </div>
                            <button 
                                onClick={() => setIsSidebarOpen(false)}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5 text-gray-400" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                            {trips.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-center p-8">
                                    <AlertTriangle className="w-12 h-12 text-gray-300 mb-4" />
                                    <p className="text-gray-400 text-sm">No se detectaron movimientos significativos en esta fecha.</p>
                                </div>
                            ) : (
                                <>
                                    <motion.button
                                        onClick={() => setActiveTripId(null)}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        className={`w-full p-4 rounded-2xl border transition-all text-left flex items-center gap-4 ${
                                            !activeTripId 
                                            ? 'bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-200 text-white' 
                                            : 'bg-white border-gray-100 text-gray-900 hover:border-indigo-200'
                                        }`}
                                    >
                                        <div className={`p-2 rounded-xl ${!activeTripId ? 'bg-white/20' : 'bg-indigo-50'}`}>
                                            <Navigation className={`w-4 h-4 ${!activeTripId ? 'text-white' : 'text-indigo-600'}`} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-bold truncate">Todo el recorrido</h3>
                                            <p className={`text-[10px] font-bold ${!activeTripId ? 'text-indigo-200' : 'text-gray-400'}`}>Visión global del día</p>
                                        </div>
                                    </motion.button>

                                    {trips.map((trip) => (
                                        <motion.button
                                            key={trip.id}
                                            onClick={() => setActiveTripId(trip.id === activeTripId ? null : trip.id)}
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                            className={`w-full p-4 rounded-2xl border transition-all text-left flex items-center gap-4 ${
                                                activeTripId === trip.id 
                                                ? 'bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-200 text-white' 
                                                : 'bg-white border-gray-100 text-gray-900 hover:border-indigo-200'
                                            }`}
                                        >
                                            <div className={`p-2 rounded-xl ${activeTripId === trip.id ? 'bg-white/20' : 'bg-indigo-50'}`}>
                                                <Play className={`w-4 h-4 ${activeTripId === trip.id ? 'text-white' : 'text-indigo-600'}`} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start mb-1 gap-2">
                                                    <div className="flex-1">
                                                        <h3 className="font-bold text-xs truncate uppercase opacity-60">Origen</h3>
                                                        <p className="text-[10px] font-bold truncate">{trip.startAddress}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className={`text-[10px] uppercase tracking-wider font-bold ${activeTripId === trip.id ? 'text-indigo-200' : 'text-gray-400'}`}>
                                                            {trip.startTime}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="mb-2">
                                                    <h3 className="font-bold text-xs truncate uppercase opacity-60">Destino</h3>
                                                    <p className="text-[10px] font-bold truncate">{trip.endAddress}</p>
                                                </div>
                                                <div className="flex items-center gap-3 text-[10px] font-bold">
                                                    <span className="flex items-center gap-1">
                                                        <Navigation className="w-3 h-3" /> {trip.distanceKm} KM
                                                    </span>
                                                    <span className="flex items-center gap-1">
                                                        <Zap className="w-3 h-3" /> {trip.maxSpeed} KM/H
                                                    </span>
                                                </div>
                                            </div>
                                            <ChevronRight className={`w-4 h-4 shrink-0 ${activeTripId === trip.id ? 'text-white' : 'text-gray-300'}`} />
                                        </motion.button>
                                    ))}
                                </>
                            )}
                        </div>

                        <div className="p-6 bg-gray-50/50 border-t border-gray-100">
                            <button 
                                onClick={onBack}
                                className="w-full py-3 bg-white border border-gray-200 rounded-2xl text-gray-600 font-bold text-sm shadow-sm hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                            >
                                <ArrowLeft className="w-4 h-4" /> Cerrar Telemetría
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Botón para re-abrir sidebar si está cerrado */}
            {!isSidebarOpen && selectedDate !== new Date().toISOString().split('T')[0] && (
                <button 
                    onClick={() => setIsSidebarOpen(true)}
                    className="absolute right-6 top-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-xl p-3 rounded-2xl shadow-2xl border border-white/50 z-50 hover:bg-indigo-600 hover:text-white transition-all"
                >
                    <ChevronLeft className="w-6 h-6" />
                </button>
            )}


            {/* Overlays */}
            {loading && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm text-[#007AFF]">
                    Obteniendo telemetría del FMC003...
                </div>
            )}

            {/* Aviso Flotante Si No Hay Datos Fresh */}
            <AnimatePresence>
                {noDataError && !loading && (
                    <div className="absolute top-[88px] left-0 w-full flex justify-center z-10 pointer-events-none px-6">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-yellow-500/90 backdrop-blur-xl px-5 py-3 rounded-2xl shadow-xl flex items-center justify-center gap-3 drop-shadow-md border border-yellow-300/40"
                        >
                            <Loader2 className="w-5 h-5 text-white animate-spin drop-shadow-sm" />
                            <span className="text-sm font-semibold text-gray-900 tracking-tight">Esperando primera coordenada GPS de la unidad...</span>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* 2. Top Navigation Glassmorphism */}
            <div className="absolute top-6 left-6 right-6 z-10 flex justify-between items-start pointer-events-none">
                <button
                    onClick={onBack}
                    className="p-3 bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-xl hover:bg-white/90 transition-all text-gray-700 hover:text-indigo-600 pointer-events-auto flex items-center gap-2 font-medium"
                >
                    <ArrowLeft className="w-5 h-5" />
                    <span className="hidden sm:inline">Regresar</span>
                </button>

                <div className="flex flex-col items-end gap-2">
                    <div className="bg-indigo-600/90 backdrop-blur-xl px-4 py-2 flex items-center gap-3 rounded-2xl shadow-xl border border-indigo-400/30 text-white pointer-events-auto">
                        <Calendar className="w-5 h-5 text-indigo-200" />
                        <input
                            type="date"
                            className="bg-transparent text-white border-b border-indigo-400 focus:outline-none placeholder-indigo-300 font-semibold focus:border-white transition-colors cursor-pointer"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            max={new Date().toISOString().split('T')[0]} // No permitir futuro
                        />
                    </div>

                    <div className="bg-white/90 backdrop-blur-xl px-5 py-3 rounded-2xl shadow-xl border border-white/40 flex text-gray-900 pointer-events-auto items-center gap-3">
                        {selectedDate === new Date().toISOString().split('T')[0] ? (
                            <span className="flex h-3 w-3 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                            </span>
                        ) : (
                            <span className="flex h-3 w-3 rounded-full bg-gray-400"></span>
                        )}
                        <div>
                            <h1 className="text-base font-bold leading-none tracking-tight">Nissan NV200 2015</h1>
                            <p className="text-xs text-gray-500 mt-1 font-mono font-medium">FMC003 • ID 10949</p>
                        </div>
                    </div>

                    <AnimatePresence>
                        {isReconnecting && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="bg-orange-500/90 backdrop-blur-md px-4 py-2 rounded-xl shadow-lg border border-orange-400/50 flex items-center gap-2 text-white pointer-events-none"
                            >
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span className="text-xs font-semibold">Reconectando con satélite...</span>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* 3. Left Widgets Dashboard (Compact Vertical style) */}
            <div className="absolute top-32 left-8 z-10 pointer-events-none">
                <motion.div
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 20 }}
                    className="w-64 flex flex-col gap-3"
                >
                    {/* Tarjeta Principal: Velocímetro Compacto */}
                    <div className="bg-white/60 backdrop-blur-3xl border border-white/50 rounded-[28px] p-4 shadow-xl pointer-events-auto relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-bl-full -z-10 group-hover:bg-indigo-500/20 transition-all duration-700"></div>
                        <h3 className="text-gray-500 tracking-wide font-bold text-[10px] uppercase flex items-center gap-2 mb-1">
                            <MapPin className="w-3 h-3 text-indigo-600" /> Velocidad
                        </h3>
                        <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-black text-gray-900 font-mono tracking-tighter drop-shadow-sm tabular-nums">
                                {telemetry.kmH}
                            </span>
                            <span className="text-xs text-indigo-600 font-bold uppercase">km/h</span>
                        </div>
                        <div className="mt-2 w-full bg-white/50 rounded-full h-1.5 overflow-hidden border border-white/40">
                            <motion.div
                                className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min((Number(telemetry.kmH) / 160) * 100, 100)}%` }}
                                transition={{ type: 'spring', bounce: 0, duration: 2 }}
                            />
                        </div>
                    </div>

                    {/* Fila Doble de Widgets Compactos */}
                    <div className="grid grid-cols-2 gap-3">
                        {/* Combustible */}
                        <div className="bg-white/60 backdrop-blur-3xl border border-white/50 rounded-[24px] p-3 shadow-xl pointer-events-auto relative overflow-hidden flex flex-col justify-between h-24">
                            <Fuel className="w-5 h-5 text-orange-500 drop-shadow-sm" />
                            <div>
                                <div className="text-xl font-bold text-gray-900 font-mono tracking-tight">{telemetry.gasolina}{telemetry.gasolinaUnidad}</div>
                                <div className="text-[9px] text-gray-500 uppercase tracking-wider font-extrabold">Fuel</div>
                            </div>
                            <div className="absolute bottom-0 left-0 h-1 bg-orange-400 transition-all duration-1000" style={{ width: telemetry.gasolinaUnidad === '%' ? `${telemetry.gasolina}%` : '100%' }}></div>
                        </div>

                        {/* Odómetro */}
                        <div className="bg-white/60 backdrop-blur-3xl border border-white/50 rounded-[24px] p-3 shadow-xl pointer-events-auto flex flex-col justify-between h-24">
                            <Navigation className="w-5 h-5 text-indigo-500 drop-shadow-sm" />
                            <div>
                                <div className="text-sm font-bold text-gray-900 font-mono tracking-tight">{telemetry.odometro} <span className="text-[9px] text-gray-400">KM</span></div>
                                <div className="text-[9px] text-gray-600 uppercase tracking-wider font-extrabold mt-1">Odometer</div>
                            </div>
                        </div>

                        {/* Ignición */}
                        <div className="bg-white/60 backdrop-blur-3xl border border-white/50 rounded-[24px] p-3 shadow-xl pointer-events-auto flex flex-col justify-between h-24">
                            <Cpu className={`w-5 h-5 drop-shadow-sm ${telemetry.ignicion ? 'text-[#34C759]' : 'text-[#8E8E93]'}`} />
                            <div>
                                <div className="text-xs font-bold text-gray-900 leading-tight">Motor<br />{telemetry.ignicion ? 'ON' : 'OFF'}</div>
                                <div className="text-[9px] text-gray-400 font-mono uppercase mt-1">Status</div>
                            </div>
                        </div>

                        {/* VIN / ID */}
                        <div className="bg-white/60 backdrop-blur-3xl border border-white/50 rounded-[24px] p-3 shadow-xl pointer-events-auto flex flex-col justify-between h-24">
                            <Hash className="w-5 h-5 text-gray-400 drop-shadow-sm" />
                            <div>
                                <div className="text-[10px] font-bold text-gray-900 font-mono truncate">{telemetry.vin}</div>
                                <div className="text-[9px] text-gray-600 uppercase tracking-wider font-extrabold mt-1">Unit ID</div>
                            </div>
                        </div>
                    </div>

                    {/* Botón de cierre de sesión / Regresar si es necesario en móvil */}
                    <div className="bg-indigo-600/10 backdrop-blur-lg border border-indigo-500/20 rounded-2xl p-3 flex items-center justify-center gap-2 text-indigo-700 font-bold text-[10px] uppercase tracking-widest pointer-events-auto">
                        Telemetría Activa
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
