import { motion } from 'framer-motion';
import { useRouteExecution } from '../../lib/hooks/useRouteExecution';
import RouteLog from '../../components/driver/RouteLog';
import GlassCard from '../../components/GlassCard';
import { ChevronRight, Award, Search, RefreshCw, Info, CheckCircle2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type { RouteHistory } from '../../../shared/types';

export default function DriverRouteLog() {
    const { activeRoute, status, completedStops } = useRouteExecution();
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

            if (user?.id && user?.driverName) {
                query = query.or(`driver_id.eq.${user.id},driver_name.eq."${user.driverName}"`);
            } else if (user?.id) {
                query = query.eq('driver_id', user.id);
            } else if (user?.driverName) {
                query = query.eq('driver_name', user.driverName);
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

    const formatDateTime = (isoString: string) => {
        return new Date(isoString).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const filteredHistories = histories.filter(h => 
        (h.summary?.route_name || h.active_route_id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (h.vehicle_name?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
    );

    // IF STATUS IS IDLE OR COMPLETED, SHOW THE HISTORY LIST
    if (!activeRoute || status === 'completed' || status === 'idle') {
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
                                {histories.length} Rutas Completadas
                            </p>
                        </div>
                        <button 
                            onClick={fetchHistories}
                            className={`w-10 h-10 rounded-full flex items-center justify-center bg-white border border-slate-200 text-slate-400 active:rotate-180 transition-all ${isLoading ? 'animate-spin pointer-events-none opacity-50' : ''}`}
                        >
                            <RefreshCw size={18} />
                        </button>
                    </motion.div>

                    {/* Pending Route Card */}
                    {status === 'completed' && activeRoute && (
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="bg-emerald-500 rounded-[32px] p-6 text-white shadow-xl shadow-emerald-500/20"
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-1">Misión Finalizada</p>
                                    <h2 className="text-[20px] font-black leading-none uppercase">{activeRoute.name}</h2>
                                </div>
                                <div className="bg-white/20 p-2 rounded-xl">
                                    <CheckCircle2 size={24} />
                                </div>
                            </div>
                            <p className="text-[12px] font-bold opacity-90 mb-6">Todas las paradas completadas. Es necesario liquidar para guardar permanentemente en el historial.</p>
                            <button 
                                onClick={() => navigate('/driver')}
                                className="w-full h-14 bg-white text-emerald-600 rounded-2xl font-black uppercase tracking-widest text-[12px] active:scale-95 transition-all outline-none"
                            >
                                Ir a Liquidación
                            </button>
                        </motion.div>
                    )}

                    {/* Search Bar */}
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                            type="text"
                            placeholder="Buscar en historial..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white border border-slate-200 h-14 pl-12 pr-4 rounded-2xl text-[14px] font-medium focus:ring-2 focus:ring-[#007bff]/10 focus:border-[#007bff] transition-all outline-none shadow-sm"
                        />
                    </div>

                    {isLoading ? (
                        <div className="py-20 flex flex-col items-center justify-center space-y-4">
                            <div className="w-10 h-10 border-4 border-blue-100 border-t-[#007bff] rounded-full animate-spin" />
                            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Cargando registros...</p>
                        </div>
                    ) : (filteredHistories.length === 0) ? (
                        <div className="py-20 text-center space-y-4 bg-white rounded-[32px] border border-dashed border-slate-200">
                            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-[#007bff]">
                                <Info size={32} />
                            </div>
                            <div className="px-8 space-y-2">
                                <p className="font-black text-slate-900 uppercase text-[13px] tracking-widest">Sin registros que coincidan</p>
                                <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                                    Las rutas finalizadas aparecerán aquí automáticamente una vez que confirmes la liquidación final.
                                </p>
                            </div>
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
                                            <Award size={80} />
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
                                                    {history.summary?.route_name || history.active_route_id || 'RUTA SIN NOMBRE'}
                                                </h3>
                                                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-tight">{history.vehicle_name || 'Unidad No Registrada'}</p>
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
                                            <span className="text-[9px] font-black text-[#007bff] uppercase tracking-widest">Ver Detalles de Ruta</span>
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

    // This section only shows if status is exactly 'in_progress' and has activeRoute
    const totalStops = activeRoute.itinerary.length;

    return (
        <div className="min-h-screen bg-[#F2F2F7] pt-16 px-6 pb-24">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
            >
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-black text-[#007bff] uppercase tracking-[0.2em]">Bitácora en Curso</span>
                    <div className="w-1.5 h-1.5 bg-[#007bff] rounded-full animate-pulse" />
                </div>
                <h1 className="text-[34px] font-black text-slate-900 tracking-tighter leading-none uppercase">{activeRoute.name}</h1>
            </motion.div>

            <div className="grid grid-cols-2 gap-3 mb-8">
                <GlassCard intensity="light" className="p-5 border-white/40">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Paradas</p>
                    <p className="text-[24px] font-black text-slate-900">{completedStops.length} <span className="text-sm text-slate-300">/ {totalStops}</span></p>
                </GlassCard>
                <GlassCard intensity="light" className="p-5 border-white/40">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Estado</p>
                    <p className="text-[14px] font-black text-[#007bff] uppercase mt-1 tracking-tighter">
                        Misión Activa
                    </p>
                </GlassCard>
            </div>

            <RouteLog />
        </div>
    );
}
