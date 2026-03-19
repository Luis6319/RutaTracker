import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router';
import {
    Trophy, Clock, Package, CheckCircle2,
    Truck, AlertCircle, ChevronLeft,
    Watch, ArrowUpRight, ArrowRight,
    MapPin, Navigation, FileText,
    Star, X, Camera, Calendar
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { RouteHistory } from '../../../shared/types';
import GlassCard from '../../components/GlassCard';

export default function DriverRouteSummary() {
    const { historyId } = useParams();
    const navigate = useNavigate();
    const [history, setHistory] = useState<RouteHistory | null>(null);
    const [driverInfo, setDriverInfo] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedLog, setSelectedLog] = useState<any>(null);

    useEffect(() => {
        if (historyId) {
            fetchHistory();
        }
    }, [historyId]);

    const fetchHistory = async () => {
        setIsLoading(true);
        try {
            const { data } = await supabase
                .from('historial_rutas')
                .select('*')
                .eq('id', historyId)
                .single();

            if (data) {
                setHistory(data);

                // Fetch driver's full info using the 'driver_id' field (e.g. 'A1')
                const { data: driverData } = await supabase
                    .from('drivers')
                    .select('*')
                    .eq('driver_id', data.driver_id)
                    .maybeSingle();

                if (driverData) {
                    setDriverInfo(driverData);
                } else if (data.driver_name) {
                    // Fallback: search by full_name if driver_id field doesn't match
                    const { data: d2 } = await supabase
                        .from('drivers')
                        .select('*')
                        .ilike('full_name', `%${data.driver_name}%`)
                        .maybeSingle();
                    if (d2) setDriverInfo(d2);
                }
            }
        } catch (error) {
            console.error('Error fetching history:', error);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-[#007bff]/20 border-t-[#007bff] rounded-full animate-spin" />
            </div>
        );
    }

    if (!history) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 text-center">
                <AlertCircle size={64} className="text-slate-300 mb-4" />
                <h1 className="text-xl font-black text-slate-900">Historial no encontrado</h1>
                <p className="text-slate-400 mt-2">No pudimos localizar los datos de esta ruta.</p>
                <button onClick={() => navigate('/driver')} className="mt-8 text-[#007bff] font-black uppercase tracking-widest text-[11px]">Volver al Dashboard</button>
            </div>
        );
    }


    const formatDuration = (seconds: number) => {
        if (!seconds) return '0s';
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        if (mins > 0) return `${mins}m ${secs}s`;
        return `${secs}s`;
    };

    const formatTime = (isoString?: string) => {
        if (!isoString) return '--:--';
        return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const formatToMMSS = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-24 text-slate-900">
            {/* ── HEADER ── */}
            <div className="bg-white/90 backdrop-blur-xl border-b border-slate-200 px-5 pt-14 pb-4 sticky top-0 z-30">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/driver/history')} className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 active:scale-95 transition-all flex-shrink-0">
                        <ChevronLeft size={18} />
                    </button>
                    <div className="flex-1 min-w-0">
                        <h1 className="text-[20px] font-black tracking-tighter leading-none">Resumen de Ruta</h1>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5 truncate">ID: {history.active_route_id}</p>
                    </div>
                </div>
            </div>

            <div className="p-5 space-y-5">

                {/* ── INFO CARD: chofer, unidad, grupos, fecha ── */}
                <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 }}>
                    <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden">
                        {/* Nombre del chofer + unidad */}
                        <div className="flex items-center gap-4 px-5 py-4 border-b border-slate-50">
                            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0">
                                <Star size={16} className="text-[#007bff]" fill="currentColor" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Operador Ejecutivo</p>
                                <p className="text-[15px] font-black text-slate-900 uppercase tracking-tight leading-none">
                                    {driverInfo?.full_name || (history as any).driver_name || 'Sin Nombre'}
                                </p>
                            </div>
                            <div className="text-right flex-shrink-0">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Unidad</p>
                                <p className="text-[13px] font-black text-[#007bff] uppercase tracking-tight">
                                    {(history as any).vehicle_name || 'Sin Asignar'}
                                </p>
                            </div>
                        </div>
                        {/* Grupos de ruta + fecha */}
                        <div className="flex items-center gap-3 px-5 py-3">
                            <div className="flex-1">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Grupos de Ruta</p>
                                <div className="flex flex-wrap gap-1">
                                    {(() => {
                                        const groups: string[] = [];
                                        (history.itinerary || []).forEach((s: any) => {
                                            const g = s.group_name || s.cluster_name || s.group_ref || s.name;
                                            if (g && !groups.includes(g)) groups.push(g);
                                        });
                                        return groups.length > 0 ? groups.map((g, i) => (
                                            <span key={i} className="text-[9px] font-black bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg uppercase tracking-tight">{g}</span>
                                        )) : (
                                            <span className="text-[9px] font-black text-slate-400">—</span>
                                        );
                                    })()}
                                </div>
                            </div>
                            <div className="text-right flex-shrink-0">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Fecha</p>
                                <p className="text-[11px] font-black text-slate-700 uppercase tracking-tight">
                                    {new Date((history as any).completed_at || (history as any).created_at || '').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                                </p>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* ── STATS ── */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="grid grid-cols-2 gap-4"
                >
                    <GlassCard intensity="heavy" className="p-5 relative overflow-hidden group">
                        <Trophy className="absolute -right-4 -bottom-4 text-emerald-500/5 group-hover:scale-110 transition-transform duration-700" size={90} />
                        <div className="relative z-10">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Entregas</p>
                            <p className="text-[32px] font-black text-slate-900 tracking-tighter leading-none">
                                {Object.values(history.summary?.delivered || {}).reduce((a: any, b: any) => a + (Number(b) || 0), 0)}
                            </p>
                            <div className="mt-3 flex items-center gap-1.5 text-emerald-600">
                                <CheckCircle2 size={12} />
                                <span className="text-[10px] font-black uppercase tracking-widest">Éxito Total</span>
                            </div>
                        </div>
                    </GlassCard>

                    <GlassCard intensity="heavy" className="p-5 relative overflow-hidden group text-white bg-[#007bff]">
                        <Clock className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform duration-700" size={90} />
                        <div className="relative z-10">
                            <p className="text-[10px] font-black opacity-60 uppercase tracking-widest mb-2">Duración Ruta</p>
                            <p className="text-[32px] font-black tracking-tighter leading-none">
                                {Math.floor((history.total_duration_seconds || 0) / 60)} <span className="text-sm opacity-60">min</span>
                            </p>
                            <div className="mt-3 flex items-center gap-1.5 opacity-80">
                                <Watch size={12} />
                                <span className="text-[10px] font-black uppercase tracking-widest">Tiempo Neto</span>
                            </div>
                        </div>
                    </GlassCard>
                </motion.div>

                {/* Timeline */}
                <div className="space-y-6">
                    <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Línea de Tiempo de Operación</h2>

                    <div className="relative pl-8 space-y-4">
                        {/* THE VERTICAL LINE */}
                        <div className="absolute left-[-16px] top-4 bottom-4 w-[2px] bg-slate-200" />

                        {[...(history.logs || [])]
                            .sort((a, b) => {
                                const timeA = new Date(a.arrival_time || a.departure_time || 0).getTime();
                                const timeB = new Date(b.arrival_time || b.departure_time || 0).getTime();
                                return timeA - timeB;
                            })
                            .map((log, index) => {
                                const stop = history.itinerary?.find((s: any) => s.store_id === log.store_id);
                                if (!stop) return null;

                                const isSkipped = log?.skipped;
                                const isTM = stop.type === 'ORIGEN';

                                return (
                                    <div key={`${stop.store_id}-${index}`} className="relative space-y-4">
                                        {/* Transit Time Marker (Between cards) */}
                                        {(log.travel_duration_seconds ?? 0) > 0 && (
                                            <div className="flex items-center gap-3 py-2">
                                                <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200 -ml-[44px] z-20">
                                                    <Truck size={12} />
                                                </div>
                                                <div className="bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                                        Trayecto: <span className="text-[#007bff]">{formatDuration(log.travel_duration_seconds ?? 0)}</span>
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        <motion.div
                                            initial={{ x: -20, opacity: 0 }}
                                            animate={{ x: 0, opacity: 1 }}
                                            transition={{ delay: index * 0.1 }}
                                            className="relative"
                                        >
                                            {/* Timeline Node Icon */}
                                            <div className={`absolute -left-[44px] top-0 w-8 h-8 rounded-full border-[3px] border-slate-50 flex items-center justify-center z-10 shadow-sm ${isSkipped ? 'bg-amber-400' : isTM ? 'bg-[#007bff]' : 'bg-emerald-500'
                                                }`}>
                                                {isSkipped ? <AlertCircle size={14} className="text-white" /> : isTM ? <ArrowUpRight size={14} className="text-white" /> : <Package size={14} className="text-white" />}
                                            </div>

                                            <div className="bg-white p-6 rounded-[32px] shadow-lg shadow-slate-200/50 border border-slate-100">
                                                {/* Card Header: Store Info */}
                                                <div className="mb-6">
                                                    <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${isSkipped ? 'text-amber-600' : isTM ? 'text-[#007bff]' : 'text-emerald-500'}`}>
                                                        {isSkipped ? 'Parada Omitida' : isTM ? 'Recolección (TM)' : 'Entrega (BAE)'}
                                                    </p>
                                                    <h3 className="text-[20px] font-black text-slate-900 leading-tight uppercase">{stop.name}</h3>
                                                    <p className="text-[11px] font-bold text-slate-400 tracking-tighter mt-1">{stop.determinant} • {stop.cluster_name}</p>
                                                </div>

                                                {/* Operation Times Grid */}
                                                {!isSkipped && (
                                                    <div className="grid grid-cols-3 gap-2 mb-4 p-4 bg-slate-50 rounded-2xl border border-slate-100/50">
                                                        <div className="text-center">
                                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">Llegada</p>
                                                            <p className="text-[13px] font-black text-slate-900">{formatTime(log.arrival_time).split(':').slice(0, 2).join(':')}</p>
                                                        </div>
                                                        <div className="text-center border-x border-slate-200">
                                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">En Tienda</p>
                                                            <p className="text-[13px] font-black text-[#007bff]">{formatDuration(log.stop_duration_seconds ?? 0)}</p>
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">Salida</p>
                                                            <p className="text-[13px] font-black text-slate-900">{formatTime(log.departure_time).split(':').slice(0, 2).join(':')}</p>
                                                        </div>
                                                    </div>
                                                )}

                                                <button
                                                    onClick={() => setSelectedLog({ log, stop })}
                                                    className="w-full h-12 bg-slate-900 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                                                >
                                                    Ver Detalles de Bitácora
                                                    <ArrowRight size={14} />
                                                </button>
                                            </div>
                                        </motion.div>
                                    </div>
                                );
                            })}
                    </div>
                </div>

                {/* Final Footer Info */}
                <div className="pt-12 pb-8 space-y-6">
                    <div className="text-center">
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full">
                            <Truck size={14} className="text-slate-400" />
                            <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Unidad: {(history as any).vehicle_name || 'Nissan NP300'}</span>
                        </div>
                    </div>

                    <button
                        onClick={() => navigate('/driver/history')}
                        className="w-full h-16 bg-[#007bff] text-white rounded-[24px] font-black shadow-xl shadow-blue-500/30 flex items-center justify-center gap-3 active:scale-95 transition-all text-[15px] uppercase tracking-wider outline-none"
                    >
                        REGRESAR AL HISTORIAL
                        <ArrowRight size={20} />
                    </button>
                </div>
            </div>

            {/* Details Modal (Cloned StopWizard UI) */}
            {selectedLog && (
                <div className="fixed inset-0 z-[100] flex justify-center items-center bg-black/60 backdrop-blur-md animate-in fade-in duration-300 p-8 md:p-4">

                    {/* Modal Shell (Narrowed to match Photo 1 proportions) */}
                    <div className="w-[92%] max-w-[380px] h-[85vh] md:h-[90vh] bg-slate-50 rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.3)] flex flex-col overflow-hidden relative border border-white/20">

                        {/* 1. FIXED HEADER — Compact */}
                        <div className="bg-white/95 backdrop-blur-xl border-b border-slate-100 px-5 pt-5 pb-4 sticky top-0 z-50 shadow-sm">

                            {/* Row 1: icon + name + close */}
                            <div className="flex items-start gap-3 mb-3">
                                <div className={`w-10 h-10 rounded-[14px] flex-shrink-0 flex items-center justify-center text-white shadow-lg ${selectedLog.stop.type === 'ORIGEN' ? 'bg-[#007bff]' : 'bg-emerald-500'}`}>
                                    {selectedLog.stop.type === 'ORIGEN' ? <MapPin size={20} /> : <Navigation size={18} />}
                                </div>
                                <div className="flex-1 min-w-0 pt-0.5">
                                    <h2 className="text-[16px] font-black text-slate-900 uppercase leading-tight tracking-tight">{selectedLog.stop.name}</h2>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Det. #{selectedLog.stop.determinant}</span>
                                        <div className="w-1 h-1 bg-slate-300 rounded-full" />
                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{selectedLog.stop.type === 'ORIGEN' ? 'Origen' : 'Entrega'}</span>
                                    </div>
                                </div>
                                <button onClick={() => setSelectedLog(null)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 active:scale-95 transition-all flex-shrink-0">
                                    <X size={16} />
                                </button>
                            </div>

                            {/* Row 2: all metadata as compact pills */}
                            <div className="flex flex-wrap gap-1.5">
                                <div className="flex items-center gap-1 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1">
                                    <Star size={9} className="text-[#007bff]" fill="currentColor" />
                                    <span className="text-[9px] font-black text-slate-600 uppercase tracking-tight">{driverInfo?.full_name || history.driver_name || 'Sin Nombre'}</span>
                                </div>
                                <div className="flex items-center gap-1 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1">
                                    <Truck size={9} className="text-slate-400" />
                                    <span className="text-[9px] font-black text-[#007bff] uppercase tracking-tight">{(history as any).vehicle_name || 'Sin Asignar'}</span>
                                </div>
                                <div className="flex items-center gap-1 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1">
                                    <Calendar size={9} className="text-slate-400" />
                                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-tight">
                                        {new Date(selectedLog.log.arrival_time || history.created_at || '').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1 bg-blue-50 border border-blue-100 rounded-lg px-2 py-1">
                                    <span className="text-[9px] font-black text-blue-500 uppercase tracking-tight">ID: {history.active_route_id.split('-').pop()}</span>
                                </div>
                            </div>
                        </div>

                        {/* 2. UNIFIED SCROLLABLE FORM */}
                        <div className="flex-1 overflow-y-auto px-6 py-8 pb-40 space-y-6">



                            {/* ═══════════════════════════════════════ */}
                            {/* SECCIÓN 1: TIEMPOS                   */}
                            {/* ═══════════════════════════════════════ */}
                            <section className="space-y-3">
                                <div className="flex items-center gap-2 px-1">
                                    <Clock size={14} className="text-slate-400" />
                                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[2px]">1 · Tiempos de Parada</h4>
                                </div>

                                {/* Arrival */}
                                <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm">
                                    <div className="flex items-center gap-4 p-4">
                                        <button
                                            onClick={() => selectedLog.log.entry_photo_url && window.open(selectedLog.log.entry_photo_url, '_blank')}
                                            className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-emerald-100 shadow-md flex-shrink-0 active:scale-95 transition-all"
                                        >
                                            {selectedLog.log.entry_photo_url ? (
                                                <img src={selectedLog.log.entry_photo_url} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-300"><Camera size={20} /></div>
                                            )}
                                            {selectedLog.log.entry_photo_url && <div className="absolute inset-0 bg-black/10 flex items-end justify-end p-1"><div className="w-4 h-4 rounded-full bg-white/90 flex items-center justify-center"><ArrowRight size={8} className="text-slate-600" /></div></div>}
                                        </button>
                                        <div className="flex-1">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Hora de Llegada</p>
                                            <p className="text-[22px] font-black text-emerald-600 leading-none tracking-tight">{formatTime(selectedLog.log.arrival_time)}</p>
                                            <div className="flex items-center gap-1.5 mt-1">
                                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Check-in registrado</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Departure */}
                                <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm">
                                    <div className="flex items-center gap-4 p-4">
                                        <button
                                            onClick={() => selectedLog.log.exit_photo_url && window.open(selectedLog.log.exit_photo_url, '_blank')}
                                            className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-md flex-shrink-0 active:scale-95 transition-all"
                                        >
                                            {selectedLog.log.exit_photo_url ? (
                                                <img src={selectedLog.log.exit_photo_url} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-300"><Camera size={20} /></div>
                                            )}
                                            {selectedLog.log.exit_photo_url && <div className="absolute inset-0 bg-black/10 flex items-end justify-end p-1"><div className="w-4 h-4 rounded-full bg-white/90 flex items-center justify-center"><ArrowRight size={8} className="text-slate-600" /></div></div>}
                                        </button>
                                        <div className="flex-1">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Hora de Salida</p>
                                            <p className="text-[22px] font-black text-slate-700 leading-none tracking-tight">{formatTime(selectedLog.log.departure_time)}</p>
                                            <div className="flex items-center gap-1.5 mt-1">
                                                <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Check-out oficial</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Time in store — light blue card */}
                                <div className="bg-blue-50 border border-blue-100 rounded-[24px] p-5 flex items-center justify-between">
                                    <div>
                                        <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-1">Tiempo en Tienda</p>
                                        <p className="text-[32px] font-black text-blue-700 leading-none tabular-nums tracking-tighter">{formatToMMSS(selectedLog.log.stop_duration_seconds || 0)}</p>
                                    </div>
                                    <div className="bg-blue-100 px-4 py-2 rounded-2xl border border-blue-200">
                                        <span className="text-[11px] font-black text-blue-600 uppercase">Finalizado</span>
                                    </div>
                                </div>
                            </section>

                            {/* ═══════════════════════════════════════ */}
                            {/* SECCIÓN 2: CONTENEDORES               */}
                            {/* ═══════════════════════════════════════ */}
                            <section className="space-y-3">
                                <div className="flex items-center gap-2 px-1">
                                    <Package size={14} className="text-slate-400" />
                                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[2px]">2 · Contenedores</h4>
                                </div>
                                <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm p-5 space-y-4">
                                    {(['PAN', 'TORTILLAS', 'CARNES'] as const).map(cat => {
                                        const entregados = (selectedLog.log.dropped_off || []).filter((i: any) => i.category?.toUpperCase() === cat);
                                        const recogidos  = (selectedLog.log.picked_up   || []).filter((i: any) => i.category?.toUpperCase() === cat);
                                        const entLlenos  = entregados.find((i: any) =>  i.is_full)?.count || 0;
                                        const entVacios  = entregados.find((i: any) => !i.is_full)?.count || 0;
                                        const recLlenos  = recogidos.find((i: any)  =>  i.is_full)?.count || 0;
                                        const recVacios  = recogidos.find((i: any)  => !i.is_full)?.count || 0;
                                        const isTM       = selectedLog.stop.type === 'ORIGEN';
                                        return (
                                            <div key={cat}>
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">{cat}</p>
                                                <div className="grid grid-cols-2 gap-2">
                                                    {isTM ? (
                                                        <>
                                                            <div className="bg-blue-50 rounded-2xl p-3 border border-blue-100">
                                                                <p className="text-[8px] font-black text-blue-400 uppercase tracking-widest mb-1">Recogidos</p>
                                                                <p className="text-[18px] font-black text-blue-600">{recLlenos} <span className="text-[10px] font-bold text-blue-300">llenos</span></p>
                                                                <p className="text-[12px] font-black text-blue-400">{recVacios} <span className="text-[9px] font-bold text-blue-300">vacíos</span></p>
                                                            </div>
                                                            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100">
                                                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Entregados</p>
                                                                <p className="text-[18px] font-black text-slate-700">{entLlenos} <span className="text-[10px] font-bold text-slate-300">llenos</span></p>
                                                                <p className="text-[12px] font-black text-slate-400">{entVacios} <span className="text-[9px] font-bold text-slate-300">vacíos</span></p>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <div className="bg-emerald-50 rounded-2xl p-3 border border-emerald-100">
                                                                <p className="text-[8px] font-black text-emerald-500 uppercase tracking-widest mb-1">Entregados</p>
                                                                <p className="text-[18px] font-black text-emerald-700">{entLlenos} <span className="text-[10px] font-bold text-emerald-300">llenos</span></p>
                                                                <p className="text-[12px] font-black text-emerald-500">{entVacios} <span className="text-[9px] font-bold text-emerald-300">vacíos</span></p>
                                                            </div>
                                                            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100">
                                                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Recogidos</p>
                                                                <p className="text-[18px] font-black text-slate-700">{recLlenos} <span className="text-[10px] font-bold text-slate-300">llenos</span></p>
                                                                <p className="text-[12px] font-black text-slate-400">{recVacios} <span className="text-[9px] font-bold text-slate-300">vacíos</span></p>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>

                            {/* ═══════════════════════════════════════ */}
                            {/* SECCIÓN 3: MTR + COMENTARIOS          */}
                            {/* ═══════════════════════════════════════ */}
                            <section className="space-y-3">
                                <div className="flex items-center gap-2 px-1">
                                    <FileText size={14} className="text-slate-400" />
                                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[2px]">3 · MTR y Documentación</h4>
                                </div>
                                <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden">
                                    {/* MTR */}
                                    <div className="flex items-center gap-4 p-4">
                                        <button
                                            onClick={() => selectedLog.log.mtr?.photo_url && window.open(selectedLog.log.mtr.photo_url, '_blank')}
                                            className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-slate-100 shadow-md flex-shrink-0 active:scale-95 transition-all"
                                        >
                                            {selectedLog.log.mtr?.photo_url ? (
                                                <img src={selectedLog.log.mtr.photo_url} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-slate-50">
                                                    {selectedLog.log.mtr?.received ? <CheckCircle2 size={24} className="text-emerald-500" /> : <AlertCircle size={24} className="text-slate-300" />}
                                                </div>
                                            )}
                                            {selectedLog.log.mtr?.photo_url && <div className="absolute inset-0 bg-black/10 flex items-end justify-end p-1"><div className="w-4 h-4 rounded-full bg-white/90 flex items-center justify-center"><ArrowRight size={8} className="text-slate-600" /></div></div>}
                                        </button>
                                        <div className="flex-1">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Manifiesto MTR</p>
                                            <p className="text-[15px] font-black text-slate-800 leading-tight uppercase">{selectedLog.log.mtr?.received ? 'Recibido' : 'No Reportado'}</p>
                                            <p className={`text-[10px] font-black uppercase tracking-wider mt-0.5 ${selectedLog.log.mtr?.received ? 'text-emerald-500' : 'text-slate-300'}`}>
                                                {selectedLog.log.mtr?.received ? '✓ Capturado correctamente' : 'Sin registro'}
                                            </p>
                                        </div>
                                    </div>
                                    {/* Bitácora */}
                                    {selectedLog.log.bitacora_photo_url && (
                                        <>
                                            <div className="h-px bg-slate-50 mx-4" />
                                            <div className="flex items-center gap-4 p-4">
                                                <button
                                                    onClick={() => window.open(selectedLog.log.bitacora_photo_url, '_blank')}
                                                    className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-slate-100 shadow-md flex-shrink-0 active:scale-95 transition-all"
                                                >
                                                    <img src={selectedLog.log.bitacora_photo_url} className="w-full h-full object-cover" />
                                                    <div className="absolute inset-0 bg-black/10 flex items-end justify-end p-1"><div className="w-4 h-4 rounded-full bg-white/90 flex items-center justify-center"><ArrowRight size={8} className="text-slate-600" /></div></div>
                                                </button>
                                                <div className="flex-1">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Bitácora de Ruta</p>
                                                    <p className="text-[15px] font-black text-slate-800 leading-tight uppercase">Firma Capturada</p>
                                                    <p className="text-[10px] font-black text-emerald-500 uppercase tracking-wider mt-0.5">✓ Fotografía disponible</p>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                                {/* Comentarios */}
                                {selectedLog.log.notes && (
                                    <div className="bg-amber-50 rounded-[20px] p-4 border border-amber-100">
                                        <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest mb-2">💬 Comentarios</p>
                                        <p className="text-[13px] font-medium text-slate-700 leading-relaxed italic">"{selectedLog.log.notes}"</p>
                                    </div>
                                )}
                            </section>

                        </div>

                        {/* Footer: Close Button */}
                        <div className="p-5 bg-white border-t border-slate-100 pb-10">
                            <button
                                onClick={() => setSelectedLog(null)}
                                className="w-full h-14 bg-slate-900 text-white rounded-full font-black uppercase tracking-[0.2em] text-[12px] shadow-lg active:scale-95 transition-all"
                            >
                                CERRAR DETALLE
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
