import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Camera, CheckCircle2, ChevronRight, 
  MapPin, Clock, FileText, 
  X, Star, Truck,
  Navigation,
  Package,
  Trash2,
  AlertTriangle,
  Calendar
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { useRouteExecution } from '../../lib/hooks/useRouteExecution';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import CameraCapture from '../../components/CameraCapture';
import ContainerManager from '../../components/driver/ContainerManager';

export default function StopWizard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    activeRoute, currentStopIndex, completedStops,
    registerArrival, registerDeparture, 
    updateInventory, updateMTR, setNextStop,
    updateCargoPhoto, updateBitacoraPhoto, updateStopNotes,
    onBoardInventory, timers, logs, start_time, resetJourney
  } = useRouteExecution();

  const [showCamera, setShowCamera] = useState(false);
  const [cameraPurpose, setCameraPurpose] = useState<'arrival' | 'departure' | 'cargo' | 'mtr' | 'bitacora' | null>(null);
  const [showNextStopSelector, setShowNextStopSelector] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [activeVehicle, setActiveVehicle] = useState<any>(null);
  const [driverInfo, setDriverInfo] = useState<any>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getElapsedSeconds = (startTime?: string) => {
    if (!startTime) return 0;
    return (now.getTime() - new Date(startTime).getTime()) / 1000;
  };

  useEffect(() => {
    if (user?.username) {
        supabase.from('vehicle_assignments')
            .select('vehicles(*)')
            .eq('driver_id', user.username)
            .eq('is_primary', true)
            .single()
            .then(({ data }) => {
                if (data?.vehicles) setActiveVehicle(data.vehicles);
            });
        
        supabase.from('drivers')
            .select('*')
            .eq('username', user.username)
            .single()
            .then(({ data }) => {
                if (data) setDriverInfo(data);
            });
    }
  }, [user]);

  const currentStop = activeRoute?.itinerary[currentStopIndex];
  const stopLog = currentStop ? logs[currentStop.store_id] : null;
  const isArrived = !!stopLog?.entry_photo_url;

  if (!activeRoute || !currentStop) {
    return (
      <div className="h-full bg-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center text-[#007bff] mb-6">
            <CheckCircle2 size={48} />
        </div>
        <h2 className="text-[24px] font-black text-slate-900 tracking-tighter">¡Jornada Completada!</h2>
        <p className="text-slate-400 font-medium mt-2 max-w-[240px]">Has visitado todas las tiendas programadas para hoy.</p>
        <button 
            onClick={() => navigate('/driver/summary')} 
            className="mt-8 bg-[#007bff] text-white px-8 h-14 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-blue-500/20"
        >
            Ver Resumen Final
        </button>
      </div>
    );
  }

  const handleCapture = (photoFile: File) => {
    const photoUrl = URL.createObjectURL(photoFile);
    if (cameraPurpose === 'arrival') {
      registerArrival(photoUrl);
    } else if (cameraPurpose === 'mtr') {
      const currentMtr = stopLog?.mtr || { received: true };
      updateMTR(currentStop.store_id, { ...currentMtr, photo_url: photoUrl, received: true });
    } else if (cameraPurpose === 'departure') {
      registerDeparture(photoUrl, stopLog?.notes);
      setShowNextStopSelector(true);
    } else if (cameraPurpose === 'cargo') {
      updateCargoPhoto(currentStop.store_id, photoUrl);
    } else if (cameraPurpose === 'bitacora') {
      updateBitacoraPhoto(currentStop.store_id, photoUrl);
    }
    setShowCamera(false);
    setCameraPurpose(null);
  };

  const totalOnBoard = onBoardInventory
    .filter((i: any) => i.is_full)
    .reduce((acc: number, curr: any) => acc + curr.count, 0);

  return (
    <div className="h-full bg-slate-50 flex flex-col overflow-hidden relative">
      {/* 1. FIXED HEADER */}
      <div className="bg-white/80 backdrop-blur-xl border-b border-slate-100 px-6 pt-10 pb-6 sticky top-0 z-30 shadow-sm">
        
        {/* Top Info Bar (Date & Global Timer) */}
        <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
                <Calendar size={12} className="text-slate-400" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {now.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
            </div>
            <div className="bg-blue-50 px-3 py-1 rounded-full border border-blue-100 flex items-center gap-1.5 font-sans">
                <span className="text-[8px] font-black text-[#007bff] uppercase tracking-tighter">Total Ruta</span>
                <span className="text-[10px] font-black text-[#007bff] tabular-nums">{formatTime(getElapsedSeconds(start_time))}</span>
            </div>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className={`w-14 h-14 rounded-[20px] flex items-center justify-center text-white shadow-xl transition-all ${currentStop.type === 'ORIGEN' ? 'bg-[#007bff] shadow-blue-500/20' : 'bg-emerald-500 shadow-emerald-500/20'}`}>
            {currentStop.type === 'ORIGEN' ? <MapPin size={28} /> : <Navigation size={26} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{currentStop.type === 'ORIGEN' ? 'Origen' : 'Entrega'}</span>
                <div className="w-1 h-1 bg-slate-300 rounded-full" />
                <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">#{currentStop.determinant}</span>
            </div>
            <h2 className="text-[22px] font-black text-slate-900 truncate tracking-tight uppercase leading-none">{currentStop.name}</h2>
          </div>
          <div className="flex gap-2">
            <button 
                onClick={() => setShowCancelConfirm(true)} 
                className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-400 active:scale-90 transition-all border border-red-100/50"
            >
                <Trash2 size={18} />
            </button>
            <button onClick={() => navigate('/driver')} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 active:scale-95 transition-all">
                <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex gap-2 items-center mb-6">
            <div className="flex-[1.5] bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[#007bff] shadow-sm">
                    <Star size={12} fill="currentColor" />
                </div>
                <div className="min-w-0">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Operador Ejecutivo</p>
                    <p className="text-[11px] font-black text-slate-700 uppercase tracking-tighter truncate">{driverInfo?.full_name || user?.username || 'Chofer Ruta'}</p>
                </div>
            </div>
            <div className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 flex items-center gap-3 font-sans overflow-hidden">
                <Truck size={18} className="text-slate-400 flex-shrink-0" />
                <div className="min-w-0">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Unidad</p>
                    <p className="text-[11px] font-black text-[#007bff] uppercase tracking-tighter truncate">{activeVehicle?.name || activeVehicle?.unit_identifier || 'S/U'}</p>
                </div>
            </div>
        </div>

        {/* BigStay Timer Card (Walmart Style) */}
        <div className="bg-slate-950 rounded-[32px] px-6 py-5 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 text-white/5 pointer-events-none rotate-12 group-hover:rotate-0 transition-transform duration-700">
                <Clock size={160} />
            </div>
            
            <div className="flex items-center justify-between relative z-10">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${isArrived ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                        <span className={`text-[10px] font-black uppercase tracking-[3px] ${isArrived ? 'text-emerald-400' : 'text-white/40'}`}>
                            {isArrived ? 'En Tienda' : 'En Trayecto'}
                        </span>
                    </div>
                    <p className="text-[42px] font-black text-white leading-none tabular-nums tracking-tighter">
                        {isArrived ? formatTime(getElapsedSeconds(timers.estancia_start)) : '00:00'}
                    </p>
                </div>
                <div className="text-right">
                    <p className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-2">Estado de Jornada</p>
                    <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/5">
                        <span className="text-[12px] font-black text-white uppercase">{isArrived ? 'Trabajando' : 'Viajando'}</span>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* 2. UNIFIED SCROLLABLE FORM */}
      <div className="flex-1 overflow-y-auto px-6 py-8 pb-40 space-y-6">
        
        {/* SECTION: ARRIVAL */}
        <section className="space-y-4">
            <div className={`p-6 rounded-[32px] border transition-all ${isArrived ? 'bg-emerald-50 border-emerald-100' : 'bg-white border-slate-100 shadow-sm'}`}>
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isArrived ? 'bg-emerald-500 text-white' : 'bg-[#007bff] text-white shadow-lg shadow-blue-500/20'}`}>
                            {isArrived ? <CheckCircle2 size={20} /> : <Camera size={20} />}
                        </div>
                        <div>
                            <h3 className="text-[18px] font-black text-slate-900 tracking-tight leading-none uppercase">Registro de Arribo</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1.5">Foto de Reloj o Fachada</p>
                        </div>
                    </div>
                    {isArrived && (
                        <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-white shadow-md">
                            <img src={stopLog.entry_photo_url} className="w-full h-full object-cover" />
                        </div>
                    )}
                </div>

                {!isArrived ? (
                    <button 
                        onClick={() => { setCameraPurpose('arrival'); setShowCamera(true); }}
                        className="w-full h-16 bg-[#007bff] text-white rounded-[20px] flex items-center justify-center gap-3 font-black shadow-lg shadow-blue-500/20 active:scale-95 transition-all text-sm uppercase tracking-widest"
                    >
                        <Camera size={20} />
                        TOMAR FOTO ARRIBO
                    </button>
                ) : (
                    <div className="flex items-center gap-2 text-emerald-600">
                        <Star size={12} fill="currentColor" />
                        <span className="text-[11px] font-black uppercase tracking-widest">Arribo registrado a las {new Date(stopLog.arrival_time!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                )}
            </div>
        </section>

        {/* MASK / OVERLAY IF NOT ARRIVED */}
        <div className={!isArrived ? 'opacity-30 pointer-events-none' : ''}>
            
            {/* SECTION: MERCHANDISE */}
            <section className="space-y-4 mb-10">
                <div className="flex items-center gap-2 px-1 mb-2">
                    <Package size={16} className="text-slate-400" />
                    <h4 className="text-[12px] font-black text-slate-400 uppercase tracking-[2px]">Gestión de Mercancía</h4>
                </div>
                <div className="bg-white p-2 rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                    <ContainerManager 
                        onSave={(p, d) => {
                            updateInventory(currentStop.store_id, 'picked_up', p);
                            updateInventory(currentStop.store_id, 'dropped_off', d);
                        }}
                        onEvidenceRequest={() => {
                            setCameraPurpose('cargo');
                            setShowCamera(true);
                        }}
                    />
                    {stopLog?.cargo_photo_url && (
                        <div className="px-6 pb-6 mt-4">
                             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Evidencia de Carga</p>
                             <div className="relative w-24 h-24 rounded-2xl overflow-hidden border border-slate-100 group">
                                <img src={stopLog.cargo_photo_url} className="w-full h-full object-cover" />
                                <button 
                                    onClick={() => { setCameraPurpose('cargo'); setShowCamera(true); }}
                                    className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                                >
                                    <Camera size={16} className="text-white" />
                                </button>
                             </div>
                        </div>
                    )}
                </div>
            </section>

            {/* SECTION: DOCUMENTATION */}
            <section className="space-y-4 mb-10">
                <div className="flex items-center gap-2 px-1 mb-2">
                    <FileText size={16} className="text-slate-400" />
                    <h4 className="text-[12px] font-black text-slate-400 uppercase tracking-[2px]">Documentación legal</h4>
                </div>
                <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-6">
                    {/* Bitácora (Mandatory) */}
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-[14px] font-black text-slate-900 uppercase">Bitácora de Ruta</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Firma obligatoria</p>
                        </div>
                        {stopLog?.bitacora_photo_url ? (
                            <div className="relative w-16 h-16 rounded-2xl overflow-hidden shadow-md group">
                                <img src={stopLog.bitacora_photo_url} className="w-full h-full object-cover" />
                                <button 
                                    onClick={() => { setCameraPurpose('bitacora'); setShowCamera(true); }}
                                    className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                                >
                                    <Camera size={16} className="text-white" />
                                </button>
                            </div>
                        ) : (
                            <button 
                                onClick={() => { setCameraPurpose('bitacora'); setShowCamera(true); }}
                                className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center active:scale-95 shadow-lg shadow-slate-900/10"
                            >
                                <Camera size={20} />
                            </button>
                        )}
                    </div>

                    <div className="h-px bg-slate-50" />

                    {/* MTR (Conditional) */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-[14px] font-black text-slate-900 uppercase">¿Recibió MTR?</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Manifiesto de Traspaso</p>
                            </div>
                            <button 
                                onClick={() => {
                                    const currentMtr = stopLog?.mtr || { received: false };
                                    updateMTR(currentStop.store_id, { ...currentMtr, received: !currentMtr.received });
                                }}
                                className={`w-14 h-8 rounded-full transition-all relative ${stopLog?.mtr?.received ? 'bg-emerald-500' : 'bg-slate-100'}`}
                            >
                                <div className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow-md transition-transform ${stopLog?.mtr?.received ? 'left-7' : 'left-1'}`} />
                            </button>
                        </div>

                        <AnimatePresence>
                            {stopLog?.mtr?.received ? (
                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="pt-2">
                                    {stopLog.mtr.photo_url ? (
                                        <div className="relative rounded-2xl overflow-hidden aspect-video bg-slate-50 border border-slate-100 group">
                                            <img src={stopLog.mtr.photo_url} className="w-full h-full object-cover" />
                                            <button 
                                                onClick={() => { setCameraPurpose('mtr'); setShowCamera(true); }}
                                                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-black uppercase tracking-widest text-[10px]"
                                            >
                                                Cambiar Foto MTR
                                            </button>
                                        </div>
                                    ) : (
                                        <button 
                                            onClick={() => { setCameraPurpose('mtr'); setShowCamera(true); }}
                                            className="w-full h-14 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-2xl flex items-center justify-center gap-3 font-black text-[12px] uppercase tracking-widest"
                                        >
                                            <Camera size={18} />
                                            FOTO MANIFIESTO MTR
                                        </button>
                                    )}
                                </motion.div>
                            ) : (
                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="pt-2 space-y-2">
                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Razón de Omisión</label>
                                    <input 
                                        type="text"
                                        value={stopLog?.mtr?.reason || ''}
                                        onChange={(e) => {
                                            const currentMtr = stopLog?.mtr || { received: false };
                                            updateMTR(currentStop.store_id, { ...currentMtr, reason: e.target.value });
                                        }}
                                        placeholder="Ej. Personal ausente..."
                                        className="w-full h-12 bg-red-50/20 border border-red-100 rounded-xl px-4 text-[13px] font-bold text-slate-900 placeholder:text-red-200 outline-none"
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </section>

            {/* SECTION: CLOSING */}
            <section className="space-y-4 mb-10 pb-10">
                <div className="flex items-center gap-2 px-1 mb-2">
                    <CheckCircle2 size={16} className="text-slate-400" />
                    <h4 className="text-[12px] font-black text-slate-400 uppercase tracking-[2px]">Cierre de Parada</h4>
                </div>
                
                <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-6 text-center">
                    <div className="space-y-2 text-left">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Observaciones Finales</label>
                        <textarea 
                            value={stopLog?.notes || ''}
                            onChange={(e) => updateStopNotes(currentStop.store_id, e.target.value)}
                            className="w-full h-24 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-[14px] font-bold text-slate-900 outline-none focus:ring-4 focus:ring-blue-500/5 transition-all resize-none"
                            placeholder="Notas opcionales sobre la entrega..."
                        />
                    </div>

                    <div className="bg-slate-900 rounded-[28px] p-8 text-white relative overflow-hidden shadow-xl shadow-slate-900/20">
                        <div className="absolute top-0 right-0 p-8 text-white/5 pointer-events-none rotate-12">
                            <Clock size={120} />
                        </div>
                        <h4 className="relative z-10 text-[20px] font-black uppercase tracking-tighter leading-none mb-3">Check-out Salida</h4>
                        <p className="relative z-10 text-[11px] text-white/50 font-medium leading-relaxed mb-6">Capture el reloj de salida para liberar el siguiente trayecto.</p>
                        
                        <button 
                            onClick={() => { setCameraPurpose('departure'); setShowCamera(true); }}
                            disabled={!stopLog?.bitacora_photo_url || (stopLog?.mtr?.received && !stopLog?.mtr?.photo_url)}
                            className="relative z-10 w-full bg-[#007bff] text-white h-16 rounded-[20px] flex items-center justify-center gap-4 font-black shadow-xl shadow-blue-500/20 active:scale-95 transition-all uppercase tracking-widest text-[14px] disabled:opacity-20"
                        >
                            <Camera size={20} />
                            FOTO SALIDA (RELOJ)
                        </button>
                    </div>
                </div>
            </section>
        </div>
      </div>

      {/* 3. GLOBAL LIVE INVENTORY FOOTER */}
      {!showNextStopSelector && (
        <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-100 px-8 py-5 flex justify-between items-center z-40 pb-8">
            <div className="flex gap-6">
                <div className="flex flex-col">
                    <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-1">Cajas Llenas</span>
                    <span className="text-[20px] font-black text-slate-900 leading-none tabular-nums">{totalOnBoard}</span>
                </div>
                <div className="w-px h-8 bg-slate-100 self-center" />
                <div className="flex flex-col">
                    <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-1">Cajas Vacías</span>
                    <span className="text-[20px] font-black text-slate-900 leading-none tabular-nums">
                        {onBoardInventory.filter((i: any) => !i.is_full).reduce((acc: number, curr: any) => acc + curr.count, 0)}
                    </span>
                </div>
            </div>
            <div className="text-right">
                <div className="flex items-center gap-2 justify-end mb-1">
                    <span className="text-[10px] font-black text-[#007bff] uppercase tracking-widest">Capacidad</span>
                    <Package size={12} className="text-[#007bff]" />
                </div>
                <div className="h-2 w-32 bg-slate-100 rounded-full overflow-hidden border border-slate-50">
                    <div className="bg-[#007bff] h-full" style={{ width: `${Math.min((totalOnBoard / 50) * 100, 100)}%` }} />
                </div>
            </div>
        </div>
      )}

      {/* 4. OVERLAYS (Camera & Next Stop) */}
      <AnimatePresence>
        {showNextStopSelector && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[100] bg-slate-900/60 backdrop-blur-xl flex flex-col justify-end p-6">
                <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} className="bg-white rounded-[40px] p-8 max-h-[85vh] overflow-y-auto shadow-2xl space-y-8">
                    <div className="text-center space-y-2">
                        <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mx-auto mb-4">
                            <CheckCircle2 size={40} />
                        </div>
                        <h2 className="text-[24px] font-black text-slate-900 tracking-tighter uppercase">¡Entrega Exitosa!</h2>
                        <p className="text-[13px] text-slate-400 font-bold uppercase tracking-widest">Seleccione su siguiente destino</p>
                    </div>

                    <div className="space-y-4">
                        {activeRoute.itinerary.map((stop, idx) => {
                            const isCompleted = completedStops.includes(stop.store_id);
                            if (isCompleted || idx === currentStopIndex) return null;
                            
                            return (
                                <button 
                                    key={idx}
                                    onClick={() => {
                                        setNextStop(idx);
                                        setShowNextStopSelector(false);
                                    }}
                                    className="w-full flex items-center justify-between p-6 rounded-[32px] bg-slate-50 border border-slate-100 active:scale-95 transition-all group hover:bg-blue-50 hover:border-blue-100"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${stop.type === 'ORIGEN' ? 'bg-[#007bff] text-white' : 'bg-emerald-500 text-white'}`}>
                                            {stop.type === 'ORIGEN' ? <MapPin size={22} /> : <Navigation size={20} />}
                                        </div>
                                        <div className="text-left">
                                            <p className="text-[14px] font-black text-slate-900 uppercase group-hover:text-[#007bff]">{stop.name}</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">#{stop.determinant} · {stop.cluster_name}</p>
                                        </div>
                                    </div>
                                    <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-[#007bff]">
                                        <ChevronRight size={20} />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                    <button onClick={() => navigate('/driver')} className="w-full py-4 text-slate-400 font-black uppercase tracking-[0.2em] text-[11px]">Finalizar Jornada</button>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      {/* Cancel Confirmation Modal */}
      <AnimatePresence>
        {showCancelConfirm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[200] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-8">
                <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-white rounded-[40px] p-8 w-full max-w-[340px] shadow-2xl text-center space-y-6">
                    <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center text-red-500 mx-auto shadow-inner">
                        <AlertTriangle size={40} />
                    </div>
                    <div>
                        <h2 className="text-[24px] font-black text-slate-900 tracking-tighter uppercase leading-tight">¿Cancelar Ruta?</h2>
                        <p className="text-[13px] text-slate-400 font-bold uppercase tracking-widest mt-2 px-4">Se perderá todo el progreso actual de la jornada.</p>
                    </div>

                    <div className="space-y-3">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block text-left ml-2">Motivo de Cancelación</label>
                        <textarea 
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Ej. Falla mecánica, emergencia..."
                            className="w-full h-24 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-[13px] font-bold text-slate-900 outline-none resize-none placeholder:text-slate-300"
                        />
                    </div>

                    <div className="flex flex-col gap-3 py-2">
                        <button 
                            onClick={() => {
                                if (!cancelReason) return alert('Por favor, indica un motivo.');
                                resetJourney(cancelReason);
                            }}
                            className="w-full h-16 bg-red-500 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-red-500/20 active:scale-95 transition-all text-[12px]"
                        >
                            Confirmar Cancelación
                        </button>
                        <button 
                            onClick={() => setShowCancelConfirm(false)}
                            className="w-full h-14 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-all text-[11px]"
                        >
                            Volver a la Ruta
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      {showCamera && (
        <div className="absolute inset-0 z-[100]">
          <CameraCapture 
            isOpen={showCamera}
            onCapture={handleCapture}
            onClose={() => { setShowCamera(false); setCameraPurpose(null); }}
          />
        </div>
      )}
    </div>
  );
}
