import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import { 
    ChevronRight, Search, Award, RefreshCw, Info, Calendar
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type { RouteHistory } from '../../../shared/types';
import GlassCard from '../../components/GlassCard';

export default function DriverHistoryPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [histories, setHistories] = useState<RouteHistory[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (user) {
            fetchHistories();
        }
    }, [user]);

    const fetchHistories = async () => {
        setIsLoading(true);
        try {
            let query = supabase
                .from('historial_rutas')
                .select('*')
                .order('created_at', { ascending: false });

            // Filter by driver using username (now used as driver_id) or driver_name
            if (user?.username && user?.driverName) {
                query = query.or(`driver_id.eq.${user.username},driver_name.ilike.%${user.driverName}%`);
            } else if (user?.username) {
                query = query.eq('driver_id', user.username);
            } else if (user?.driverName) {
                query = query.ilike('driver_name', `%${user.driverName}%`);
            }

            const { data, error } = await query;

            if (data) {
                setHistories(data);
            } else if (error) {
                console.error('Error fetching histories:', error);
            }
        } catch (error) {
            console.error('Error in fetchHistories:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const formatDateTime = (isoString?: string) => {
        if (!isoString) return '--/--';
        return new Date(isoString).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Reconstruct route title from itinerary when summary.route_name is missing
    const getRouteTitle = (history: RouteHistory, allHistories: RouteHistory[]) => {
        if (history.summary?.route_name) return history.summary.route_name;
        
        // Get unique cluster names from ORIGEN stops in the itinerary
        const itinerary = (history.itinerary || []) as any[];
        const clusterNames = [...new Set(
            itinerary
                .filter((s: any) => s.type === 'ORIGEN')
                .map((s: any) => s.cluster_name || s.name)
                .filter(Boolean)
        )].join(' + ');
        
        // Format date from start_time or created_at 
        const dateRef = history.start_time || history.created_at;
        const dateStr = dateRef
            ? new Date(dateRef).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' }).replace('/', '/')
            : '';
        
        // Determine vuelta number: count how many records from the same day exist before this one
        const dayKey = dateRef ? new Date(dateRef).toDateString() : '';
        const sameDay = allHistories
            .filter(h => {
                const hDay = (h.start_time || h.created_at) ? new Date(h.start_time || h.created_at || '').toDateString() : '';
                return hDay === dayKey && h.driver_id === history.driver_id;
            })
            .sort((a, b) => new Date(a.start_time || a.created_at || 0).getTime() - new Date(b.start_time || b.created_at || 0).getTime());
        
        const vueltaNum = sameDay.findIndex(h => h.id === history.id) + 1;
        
        const parts = [clusterNames, dateStr, vueltaNum > 0 ? `VUELTA ${vueltaNum}` : ''].filter(Boolean);
        return parts.join(' ') || history.active_route_id || 'RUTA FINALIZADA';
    };

    const filteredHistories = histories.filter(h => 
        (h.summary?.route_name || h.active_route_id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (h.vehicle_name?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
    );

    return (
        <div className="min-h-screen bg-[#F2F2F7] pt-16 px-6 pb-24">
            <div className="max-w-xl mx-auto space-y-8">
                {/* Header */}
                <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-between items-end"
                >
                    <div>
                        <h1 className="text-[32px] font-black text-slate-900 tracking-tighter leading-none">Mi Historial</h1>
                        <p className="text-[12px] font-black text-slate-400 uppercase tracking-widest mt-2 flex items-center gap-2">
                            <Award size={14} className="text-emerald-500" />
                            {histories.length} Rutas Guardadas
                        </p>
                    </div>
                    <button 
                        onClick={fetchHistories}
                        className={`w-10 h-10 rounded-full flex items-center justify-center bg-white border border-slate-200 text-slate-400 active:rotate-180 transition-all ${isLoading ? 'animate-spin pointer-events-none opacity-50' : ''}`}
                    >
                        <RefreshCw size={18} />
                    </button>
                </motion.div>

                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                        type="text"
                        placeholder="Buscar rutas..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-white border border-slate-200 h-14 pl-12 pr-4 rounded-3xl text-[14px] font-medium focus:ring-2 focus:ring-[#007bff]/10 focus:border-[#007bff] transition-all outline-none shadow-sm"
                    />
                </div>

                {isLoading ? (
                    <div className="py-20 flex flex-col items-center justify-center space-y-4">
                        <div className="w-10 h-10 border-4 border-blue-100 border-t-[#007bff] rounded-full animate-spin" />
                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Sincronizando...</p>
                    </div>
                ) : filteredHistories.length === 0 ? (
                    <div className="py-20 text-center space-y-4 bg-white rounded-[40px] border border-dashed border-slate-200">
                        <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-[#007bff]">
                            <Info size={32} />
                        </div>
                        <p className="font-black text-slate-900 uppercase text-[13px] tracking-widest">Sin registros</p>
                        <button 
                            onClick={fetchHistories}
                            className="text-[10px] font-black text-[#007bff] uppercase tracking-widest underline underline-offset-4"
                        >
                            Reintentar Sincronización
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredHistories.map((history, idx) => (
                            <motion.div
                                key={history.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                            >
                                <GlassCard 
                                    onClick={() => navigate(`/driver/route-summary/${history.id}`)}
                                    className="p-6 border border-slate-100 active:scale-[0.98] transition-all group relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-4 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity">
                                        <Calendar size={80} />
                                    </div>
                                    
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                    {formatDateTime(history.completed_at || history.created_at || history.end_time)}
                                                </span>
                                            </div>
                                            <h3 className="text-[20px] font-black text-slate-900 tracking-tighter leading-tight uppercase group-hover:text-[#007bff] transition-colors">
                                                {getRouteTitle(history, filteredHistories)}
                                            </h3>
                                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-tight">
                                                Unidad: {history.vehicle_name && !['Unidad Nissan', 'Unidad Nissan NP300', ' Nissan NP300'].includes(history.vehicle_name) ? history.vehicle_name : 'Sin Registro'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Duración</p>
                                            <p className="text-[14px] font-black text-slate-900">
                                                {Math.floor((history.total_duration_seconds || 0) / 3600)}h {Math.floor(((history.total_duration_seconds || 0) % 3600) / 60)}m
                                            </p>
                                        </div>
                                        <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Entregas</p>
                                            <p className="text-[14px] font-black text-slate-900">
                                                {history.summary ? Object.values(history.summary.delivered).reduce((a: any, b: any) => a + (Number(b) || 0), 0) : 0}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Vacíos</p>
                                            <p className="text-[14px] font-black text-slate-900">
                                                {history.summary?.empties_recovered || 0}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-50">
                                        <span className="text-[9px] font-black text-[#007bff] uppercase tracking-widest">Ver Bitácora Detallada</span>
                                        <ChevronRight size={14} className="text-[#007bff]" />
                                    </div>
                                </GlassCard>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
