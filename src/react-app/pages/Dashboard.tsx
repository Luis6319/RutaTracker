import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
    Users, Truck, Store, Map as RouteIcon, Loader2,
    MapPin, ChevronRight, TrendingUp, Activity
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────
interface RouteRow {
    id: number;
    name: string;
    created_at?: string;
    driver_names: string[] | null;
    stop_count: number;
}
interface StoreStat { total: number; tm: number; bae: number; }

// ── Widget sub-components ─────────────────────────────────────────────────────

/** Small metric widget — iOS home screen size */
function MetricWidget({
    label, value, icon: Icon, accent, sublabel
}: {
    label: string; value: number | string; icon: React.ElementType;
    accent: string; sublabel?: string;
}) {
    return (
        <div
            className="rounded-3xl p-5 flex flex-col justify-between min-h-[140px] border transition-colors"
            style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-separator)' }}
        >
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${accent} mb-3`}>
                <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
                <p className="text-3xl font-bold leading-none" style={{ color: 'var(--color-text)' }}>{value}</p>
                <p className="text-sm font-medium mt-1" style={{ color: 'var(--color-secondary)' }}>{label}</p>
                {sublabel && <p className="text-xs mt-0.5" style={{ color: 'var(--color-secondary)' }}>{sublabel}</p>}
            </div>
        </div>
    );
}

/** Wide route card inside the large widget */
function RouteCard({ route }: { route: RouteRow }) {
    const drivers = route.driver_names?.join(', ') || 'Sin asignar';
    return (
        <div className="flex items-center gap-3 py-2.5 ios-divider last:border-0">
            <div className="w-8 h-8 rounded-xl bg-[#007AFF]/10 flex items-center justify-center flex-none">
                <RouteIcon className="w-4 h-4 text-[#007AFF]" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text)' }}>{route.name}</p>
                <p className="text-xs truncate mt-0.5" style={{ color: 'var(--color-secondary)' }}>
                    {drivers} · {route.stop_count} paradas
                </p>
            </div>
            <ChevronRight className="w-4 h-4 flex-none" style={{ color: 'var(--color-secondary)' }} />
        </div>
    );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
    const [loading, setLoading] = useState(true);
    const [driverCount, setDriverCount] = useState(0);
    const [vehicleCount, setVehicleCount] = useState(0);
    const [storeStat, setStoreStat] = useState<StoreStat>({ total: 0, tm: 0, bae: 0 });
    const [routes, setRoutes] = useState<RouteRow[]>([]);

    useEffect(() => {
        async function fetchAll() {
            setLoading(true);
            const [dRes, vRes, sRes, rRes] = await Promise.all([
                supabase.from('drivers').select('*', { count: 'exact', head: true }),
                supabase.from('vehicles').select('*', { count: 'exact', head: true }),
                supabase.from('stores').select('id, type'),
                // Rich route query: driver names + stop counts
                supabase.from('routes').select(`
                    id, name, created_at,
                    route_drivers ( drivers ( full_name ) ),
                    route_stops ( id )
                `).order('created_at', { ascending: false }).limit(8)
            ]);

            setDriverCount(dRes.count || 0);
            setVehicleCount(vRes.count || 0);

            const stores = (sRes.data || []) as { type: string }[];
            setStoreStat({
                total: stores.length,
                tm: stores.filter(s => s.type === 'TM').length,
                bae: stores.filter(s => s.type === 'BAE').length,
            });

            // Normalize route data (handle both nested and flat response)
            const rawRoutes = (rRes.data || []) as any[];
            const normalized: RouteRow[] = rawRoutes.map(r => ({
                id: r.id,
                name: r.name,
                created_at: r.created_at,
                driver_names: r.route_drivers
                    ? r.route_drivers.map((rd: any) => rd.drivers?.full_name).filter(Boolean)
                    : null,
                stop_count: Array.isArray(r.route_stops) ? r.route_stops.length : 0,
            }));
            setRoutes(normalized);
            setLoading(false);
        }
        fetchAll();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-ios-blue" />
            </div>
        );
    }

    const now = new Date();
    const greeting =
        now.getHours() < 12 ? 'Buenos días' :
            now.getHours() < 18 ? 'Buenas tardes' : 'Buenas noches';

    return (
        <div className="space-y-6 pb-10">

            {/* ── Greeting header ──────────────────────────────────── */}
            <div>
                <h1 className="text-2xl font-bold text-[#1C1C1E] dark:text-white tracking-tight">
                    {greeting} 👋
                </h1>
                <p className="text-sm text-ios-gray dark:text-[#EBEBF5]/60 mt-0.5">
                    {now.toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
            </div>

            {/* ── Row 1: 4 small metric widgets ────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricWidget
                    label="Choferes" value={driverCount}
                    icon={Users} accent="bg-[#007AFF]"
                />
                <MetricWidget
                    label="Unidades" value={vehicleCount}
                    icon={Truck} accent="bg-[#5856D6]"
                />
                <MetricWidget
                    label="Tiendas" value={storeStat.total}
                    icon={Store} accent="bg-[#34C759]"
                    sublabel={`${storeStat.tm} TM · ${storeStat.bae} BAE`}
                />
                <MetricWidget
                    label="Rutas Maestras" value={routes.length}
                    icon={Activity} accent="bg-[#FF9500]"
                />
            </div>

            {/* ── Row 2: Large routes widget + store breakdown ──────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                {/* Routes widget — 2/3 width */}
                <div
                    className="lg:col-span-2 rounded-3xl p-5 shadow-sm border transition-colors"
                    style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-separator)' }}
                >
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-[#007AFF] flex items-center justify-center">
                                <RouteIcon className="w-4 h-4 text-white" />
                            </div>
                            <h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>Rutas Activas</h2>
                        </div>
                        <span className="text-xs font-semibold text-ios-blue bg-[#007AFF]/10 px-2.5 py-1 rounded-full">
                            {routes.length} total
                        </span>
                    </div>

                    {routes.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 text-ios-gray dark:text-[#EBEBF5]/40">
                            <RouteIcon className="w-10 h-10 mb-2 opacity-30" />
                            <p className="text-sm">No hay rutas registradas</p>
                        </div>
                    ) : (
                        <div className="space-y-0">
                            {routes.map(r => <RouteCard key={r.id} route={r} />)}
                        </div>
                    )}
                </div>

                {/* Store breakdown widget — 1/3 width */}
                <div className="flex flex-col gap-4">

                    {/* TM count */}
                    <div className="flex-1 bg-[#007AFF] rounded-3xl p-5 flex flex-col justify-between min-h-[140px]
                                    shadow-sm shadow-[#007AFF]/20">
                        <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center mb-3">
                            <Store className="w-4.5 h-4.5 text-white" />
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-white leading-none">{storeStat.tm}</p>
                            <p className="text-sm font-medium text-white/80 mt-1">Tiendas Madre</p>
                            <p className="text-xs text-white/60 mt-0.5">Puntos de origen (TM)</p>
                        </div>
                    </div>

                    {/* BAE count */}
                    <div className="flex-1 bg-[#34C759] rounded-3xl p-5 flex flex-col justify-between min-h-[140px]
                                    shadow-sm shadow-[#34C759]/20">
                        <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center mb-3">
                            <MapPin className="w-4.5 h-4.5 text-white" />
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-white leading-none">{storeStat.bae}</p>
                            <p className="text-sm font-medium text-white/80 mt-1">BAE Registradas</p>
                            <p className="text-xs text-white/60 mt-0.5">Puntos de entrega (BAE)</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Row 3: System status banner ──────────────────────── */}
            <div
                className="rounded-3xl px-5 py-4 shadow-sm border transition-colors flex items-center gap-4"
                style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-separator)' }}
            >
                <div className="w-2 h-2 rounded-full bg-[#34C759] animate-pulse flex-none" />
                <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Sistema Operativo</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-secondary)' }}>
                        RutaTracker conectado a Supabase · Sincronización en tiempo real activa
                    </p>
                </div>
                <div className="ml-auto">
                    <TrendingUp className="w-5 h-5 text-[#34C759]" />
                </div>
            </div>
        </div>
    );
}
