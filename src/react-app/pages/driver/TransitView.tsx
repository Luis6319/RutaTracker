import { useState, useEffect, useRef } from 'react';
import { GoogleMap, useJsApiLoader, Marker, DirectionsRenderer } from '@react-google-maps/api';
import { motion } from 'framer-motion';
import { 
    Flag, ChevronRight, 
    Clock
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { useRouteExecution } from '../../lib/hooks/useRouteExecution';

const mapContainerStyle = {
    width: '100%',
    height: '100%'
};

const mapOptions = {
    disableDefaultUI: true,
    zoomControl: false,
    styles: [
        {
            "featureType": "poi",
            "elementType": "labels",
            "stylers": [{ "visibility": "off" }]
        }
    ]
};

const GlassCard = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
    <div className={`bg-white/90 backdrop-blur-xl border border-white/60 rounded-[28px] shadow-xl ${className}`}>
        {children}
    </div>
);

export default function TransitView() {
    const navigate = useNavigate();
    const { 
        activeRoute, currentStopIndex, 
        vehicleLocation,
        timers, onBoardInventory
    } = useRouteExecution();
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [directions, setDirections] = useState<google.maps.DirectionsResult | null>(null);
    const mapRef = useRef<google.maps.Map | null>(null);

    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY
    });

    // Browser Geolocation for fallback
    useEffect(() => {
        const watchId = navigator.geolocation.watchPosition(
            (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            (err) => console.error(err),
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    const nextStop = activeRoute?.itinerary[currentStopIndex];
    if (!nextStop) return null;

    // Prioritize Telemetry location over browser GPS
    const unitPosition = vehicleLocation || userLocation;

    // Use actual store coordinates from the itinerary stop
    const destLat = Number(nextStop.latitude);
    const destLng = Number(nextStop.longitude);
    const hasValidDest = !isNaN(destLat) && !isNaN(destLng) && (destLat !== 0 || destLng !== 0);
    const destination = hasValidDest ? { lat: destLat, lng: destLng } : { lat: 25.792, lng: -108.995 };

    useEffect(() => {
        if (unitPosition && destination && isLoaded) {
            const service = new google.maps.DirectionsService();
            service.route(
                {
                    origin: unitPosition,
                    destination: destination,
                    travelMode: google.maps.TravelMode.DRIVING,
                },
                (result, status) => {
                    if (status === "OK") {
                        setDirections(result);
                    }
                }
            );
        }
    }, [unitPosition?.lat, unitPosition?.lng, destination.lat, destination.lng, isLoaded]);

    // Fit bounds
    useEffect(() => {
        if (mapRef.current && unitPosition && destination) {
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(unitPosition);
            bounds.extend(destination);
            mapRef.current.fitBounds(bounds, { top: 180, bottom: 250, left: 60, right: 60 });
        }
    }, [isLoaded, unitPosition?.lat, unitPosition?.lng, destination.lat, destination.lng]);

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const getTravelSeconds = () => {
        if (!timers.trayecto_start) return 0;
        return Math.floor((new Date().getTime() - new Date(timers.trayecto_start).getTime()) / 1000);
    };

    const [travelTime, setTravelTime] = useState("00:00");
    useEffect(() => {
        const i = setInterval(() => {
            setTravelTime(formatTime(getTravelSeconds()));
        }, 1000);
        return () => clearInterval(i);
    }, [timers.trayecto_start]);

    const handleArrival = () => {
        navigate('/driver/stop-wizard');
    };

    const onMapLoad = (map: google.maps.Map) => {
        mapRef.current = map;
    };

    return (
        <div className="h-full flex flex-col bg-slate-50 relative overflow-hidden">
            {/* Main Map Container */}
            <div className="flex-1 relative">
                {isLoaded ? (
                    <GoogleMap
                        mapContainerStyle={mapContainerStyle}
                        center={unitPosition || destination}
                        zoom={15}
                        options={mapOptions}
                        onLoad={onMapLoad}
                    >
                        {directions && (
                            <DirectionsRenderer
                                directions={directions}
                                options={{
                                    polylineOptions: {
                                        strokeColor: '#007bff',
                                        strokeWeight: 6,
                                        strokeOpacity: 0.8
                                    },
                                    preserveViewport: true,
                                    suppressMarkers: true
                                }}
                            />
                        )}

                        {unitPosition && (
                            <Marker
                                position={unitPosition}
                                icon={{
                                    path: "M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm13.5-8.5l1.96 2.5H17V9.5h2.5zM18 18c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z",
                                    fillColor: "#007bff",
                                    fillOpacity: 1,
                                    strokeWeight: 1,
                                    strokeColor: "#ffffff",
                                    scale: 1.5,
                                    anchor: new google.maps.Point(12, 12)
                                }}
                            />
                        )}

                        <Marker
                            position={destination}
                            label={{
                                text: nextStop.name.charAt(0).toUpperCase(),
                                color: 'white',
                                fontWeight: 'black'
                            }}
                        />
                    </GoogleMap>
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100">
                        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-500 border-t-transparent" />
                    </div>
                )}

                {/* Compact Floating Header */}
                <div className="absolute top-12 left-0 right-0 z-10 pointer-events-none flex justify-center">
                    <motion.div 
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="bg-white/95 backdrop-blur-md px-4 py-2 rounded-2xl border border-white shadow-xl flex items-center gap-3"
                    >
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                            <span className="text-blue-500 font-black text-[9px] uppercase tracking-widest">En Trayecto</span>
                        </div>
                        <div className="w-[1px] h-3 bg-slate-200" />
                        <h1 className="text-[13px] font-black text-slate-800 leading-none uppercase tracking-tight">
                            Hacia: <span className="text-blue-600">{nextStop.name}</span>
                        </h1>
                    </motion.div>
                </div>

                {/* Overlays on Map - Compact Version */}
                <div className="absolute top-[94px] left-4 right-4 space-y-2 pointer-events-none">
                    <div className="flex gap-2 justify-center">
                        {/* Travel Clock - Ultra Compact */}
                        <GlassCard className="px-3 py-2 flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-xl bg-blue-50 text-[#007bff] flex items-center justify-center shrink-0">
                                <Clock size={14} />
                            </div>
                            <div className="pr-1">
                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter leading-tight">Cronómetro</p>
                                <p className="text-[16px] font-black text-slate-900 tabular-nums leading-none">{travelTime}</p>
                            </div>
                        </GlassCard>

                        {/* Inventory - Compact Pills */}
                        <div className="flex items-center gap-2">
                            <GlassCard className="px-3 py-2 flex items-center gap-3">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Llenos</span>
                                </div>
                                <span className="text-[14px] font-black text-slate-900 leading-none">
                                    {onBoardInventory.filter(i => i.is_full).reduce((a, b) => a + b.count, 0)}
                                </span>
                            </GlassCard>
                            <GlassCard className="px-3 py-2 flex items-center gap-3">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Vacíos</span>
                                </div>
                                <span className="text-[14px] font-black text-slate-900 leading-none">
                                    {onBoardInventory.filter(i => !i.is_full).reduce((a, b) => a + b.count, 0)}
                                </span>
                            </GlassCard>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Panel - Compact */}
            <div className="bg-white px-6 pt-4 pb-8 rounded-t-[40px] shadow-[0_-10px_30px_rgba(0,0,0,0.05)] z-20">
                <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleArrival}
                    className="w-full h-16 bg-[#007bff] text-white rounded-[22px] font-black text-[16px] uppercase tracking-widest flex items-center justify-center gap-3 shadow-lg shadow-blue-500/20"
                >
                    <Flag size={20} />
                    Registrar Llegada
                    <ChevronRight size={20} />
                </motion.button>
            </div>
        </div>
    );
}
