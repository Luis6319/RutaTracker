import { motion } from 'framer-motion';
import { ArrowLeft, Map as MapIcon, Gauge, Fuel, Navigation, Settings, Hash, Activity } from 'lucide-react';
import { useParams } from 'react-router';
import { useEffect, useState } from 'react';

interface TelemetryDashboardProps {
    onBack: () => void;
}

export default function TelemetryDashboard({ onBack }: TelemetryDashboardProps) {
    const { id } = useParams();
    const [vehicle, setVehicle] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/vehicles')
            .then(res => res.json())
            .then(result => {
                const found = result.data?.find((v: any) => v.id.toString() === id);
                setVehicle(found || null);
            })
            .catch(() => setVehicle(null))
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div className="h-full flex items-center justify-center bg-[#F2F2F7]">
                <div className="animate-spin w-8 h-8 border-4 border-[#007AFF] border-t-transparent rounded-full"></div>
            </div>
        );
    }

    if (!vehicle) {
        return (
            <div className="h-full flex flex-col items-center justify-center bg-[#F2F2F7]">
                <p className="text-gray-500 mb-4">No se encontró la unidad seleccionada.</p>
                <button onClick={onBack} className="px-4 py-2 bg-white rounded-lg shadow-sm font-medium text-[#007AFF]">Volver</button>
            </div>
        );
    }

    // Dynamic data matching the dashboard layout
    const deviceData = {
        imei: vehicle.device_id || 'S/N',
        unit: vehicle.name || `UNIDAD-${vehicle.vehicle_number}`,
        model: `${vehicle.brand} ${vehicle.model} ${vehicle.year}`,
        status: 'online',
        speed: '0',
        fuel: '98', // Simulado
        odometer: (vehicle.odometer_km || 0).toLocaleString('en-US'),
        vin: vehicle.vin || 'Desconocido',
        location: vehicle.city && vehicle.state ? `${vehicle.city}, ${vehicle.state}` : 'Ubicación Desconocida',
        lastUpdate: 'Transmitiendo...'
    };

    return (
        <div className="h-full flex flex-col p-4 sm:p-6 bg-[#F2F2F7] gap-4 sm:gap-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={onBack}
                        className="p-2 bg-white rounded-full shadow-sm hover:shadow-md transition-all text-gray-500 hover:text-[#007AFF]"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                            {deviceData.unit}
                            <span className="flex h-3 w-3 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10b981] opacity-40"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#10b981] shadow-[0_0_8px_#10b981]"></span>
                            </span>
                        </h1>
                        <p className="text-sm text-gray-500 font-mono mt-1">IMEI: {deviceData.imei} • {deviceData.model}</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button className="p-2 bg-white text-gray-500 rounded-xl shadow-sm hover:text-[#007AFF] transition-colors">
                        <Settings className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 min-h-0">
                {/* Left Column: Metrics Grid */}
                <div className="lg:col-span-1 flex flex-col gap-4 sm:gap-6 overflow-y-auto pr-2 pb-2">

                    {/* Primary Metric - Speed */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 relative overflow-hidden group"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-[#007AFF]/5 rounded-bl-full -z-10 group-hover:bg-[#007AFF]/10 transition-colors"></div>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-gray-500 font-medium flex items-center gap-2">
                                <Gauge className="w-5 h-5 text-[#007AFF]" /> Velocidad Actual
                            </h3>
                            <span className="text-xs font-semibold px-2 py-1 bg-[#10b981]/10 text-[#10b981] rounded-lg">En Movimiento</span>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-6xl font-bold text-gray-900 font-mono tracking-tighter">{deviceData.speed}</span>
                            <span className="text-xl text-gray-400 font-semibold">km/h</span>
                        </div>
                        <div className="mt-4 w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                            <div className="bg-[#007AFF] h-2 rounded-full" style={{ width: '70%' }}></div>
                        </div>
                    </motion.div>

                    {/* Secondary Metrics Grid 2x2 */}
                    <div className="grid grid-cols-2 gap-4">
                        {/* Fuel */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between"
                        >
                            <Fuel className="w-6 h-6 text-orange-500 mb-3" />
                            <div>
                                <div className="text-3xl font-bold text-gray-900 font-mono">{deviceData.fuel}%</div>
                                <div className="text-xs text-gray-500 mt-1 uppercase tracking-wider font-semibold">Combustible</div>
                            </div>
                        </motion.div>

                        {/* Odometer */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between"
                        >
                            <Navigation className="w-6 h-6 text-purple-500 mb-3" />
                            <div>
                                <div className="text-2xl font-bold text-gray-900 font-mono">{deviceData.odometer}</div>
                                <div className="text-xs text-gray-500 mt-1 uppercase tracking-wider font-semibold">Odómetro (km)</div>
                            </div>
                        </motion.div>

                        {/* Status */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between"
                        >
                            <Activity className="w-6 h-6 text-[#10b981] mb-3" />
                            <div>
                                <div className="text-lg font-bold text-gray-900">Transmitiendo</div>
                                <div className="text-xs text-gray-500 mt-1 flex gap-1 items-center">
                                    <span className="w-2 h-2 rounded-full bg-[#10b981]"></span>
                                    {deviceData.lastUpdate}
                                </div>
                            </div>
                        </motion.div>

                        {/* VIN */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 }}
                            className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between"
                        >
                            <Hash className="w-6 h-6 text-gray-400 mb-3" />
                            <div>
                                <div className="text-sm font-bold text-gray-900 font-mono overflow-hidden text-ellipsis">{deviceData.vin}</div>
                                <div className="text-xs text-gray-500 mt-1 uppercase tracking-wider font-semibold">VIN</div>
                            </div>
                        </motion.div>
                    </div>
                </div>

                {/* Right Column: Fake Map / Visualization */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2, type: 'spring' }}
                    className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden relative flex flex-col min-h-[400px]"
                >
                    {/* Map Header Overlay */}
                    <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-start pointer-events-none">
                        <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl shadow-lg border border-white/50 pointer-events-auto flex items-center gap-2">
                            <MapIcon className="w-4 h-4 text-[#007AFF]" />
                            <span className="text-sm font-medium text-gray-800">{deviceData.location}</span>
                        </div>
                    </div>

                    {/* FAKE MAP AREA */}
                    <div className="flex-1 bg-[#e5e7eb] relative overflow-hidden flex items-center justify-center border-b border-gray-100">
                        {/* Placeholder Map styling */}
                        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(#9ca3af 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

                        {/* Route Line Simulation */}
                        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                            <path d="M 100 300 Q 250 250, 400 150 T 700 100" fill="none" stroke="#007AFF" strokeWidth="4" strokeDasharray="8 8" className="opacity-50" />
                        </svg>

                        {/* Location Pin */}
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                            <div className="relative">
                                {/* Pulsing rings */}
                                <div className="absolute -inset-4 bg-[#007AFF]/20 rounded-full animate-ping"></div>
                                <div className="absolute -inset-2 bg-[#007AFF]/40 rounded-full animate-pulse"></div>
                                {/* Pin */}
                                <div className="w-8 h-8 bg-[#007AFF] rounded-full border-4 border-white shadow-xl flex items-center justify-center relative z-10">
                                    <div className="w-2 h-2 bg-white rounded-full"></div>
                                </div>
                            </div>
                        </div>

                        {/* Map Watermark Text */}
                        <span className="absolute bottom-4 right-4 text-xs font-medium text-gray-400 bg-white/50 px-2 py-1 rounded-md backdrop-blur-sm">Mapa Base Simulado</span>
                    </div>

                    {/* Timeline / Bottom Controls */}
                    <div className="p-4 bg-white">
                        <div className="flex items-center justify-between text-sm text-gray-500 font-medium">
                            <span>08:00 AM</span>
                            <span>Recorrido de hoy</span>
                            <span>Ahora</span>
                        </div>
                        <div className="mt-2 h-2 bg-gray-100 rounded-full relative overflow-hidden">
                            <div className="absolute left-0 top-0 h-full bg-[#007AFF] w-2/3 rounded-full"></div>
                            {/* Stop markers */}
                            <div className="absolute left-1/4 top-0 h-full w-1 bg-white"></div>
                            <div className="absolute left-1/2 top-0 h-full w-1 bg-white"></div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
