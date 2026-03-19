import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Camera, CheckCircle2, ChevronRight, 
  MapPin, Clock, FileText, 
  X, Truck,
  Navigation,
  Package,
  Trash2,
  AlertTriangle,
  Calendar,
  Star
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'react-hot-toast';
import { useRouteExecution } from '../../lib/hooks/useRouteExecution';
import CameraCapture from '../../components/CameraCapture';

export default function UnifiedStopForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const viewParam = searchParams.get('view');

  const {
    activeRoute, currentStopIndex,
    registerArrival, registerDeparture,
    updateInventory, updateMTR, skipStop,
    updateCollectionPhoto, updateDeliveryPhoto,
    updateStopNotes, finalizeStoreInventories,
    timers, logs, start_time, resetJourney,
    onBoardInventory, storeInventories
  } = useRouteExecution();

  const [showCamera, setShowCamera] = useState(false);
  const [cameraPurpose, setCameraPurpose] = useState<{ type: string, category?: string } | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [now, setNow] = useState(new Date());
  const [showRetakeClockConfirm, setShowRetakeClockConfirm] = useState<{ type: string, category?: string } | null>(null);

  // Audio Context for the alert
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const viewingIndex = viewParam !== null ? parseInt(viewParam) : currentStopIndex;
  const currentStop = activeRoute?.itinerary[viewingIndex];
  const stopLog = currentStop ? logs[currentStop.store_id] : null;
  const isCurrent = viewingIndex === currentStopIndex;
  const isReadOnly = viewParam !== null && !isCurrent;
  const isArrived = !!stopLog?.entry_photo_url;

  // 10-minute alert logic
  useEffect(() => {
    if (isArrived && timers.estancia_start && isCurrent) {
        const elapsed = (now.getTime() - new Date(timers.estancia_start).getTime()) / 1000;
        if (Math.floor(elapsed) === 600) {
            playAlertSound();
        }
    }
  }, [now, isArrived, timers.estancia_start, isCurrent]);

  const playAlertSound = () => {
    if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const ctx = audioCtxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 1);
  };

  const formatTIme = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getElapsedSeconds = (startTime?: string) => {
    if (!startTime) return 0;
    return (now.getTime() - new Date(startTime).getTime()) / 1000;
  };

  const handleCapture = (photoFile: File) => {
    const photoUrl = URL.createObjectURL(photoFile);
    if (!cameraPurpose || !currentStop) return;

    switch (cameraPurpose.type) {
        case 'arrival':
            registerArrival(photoUrl);
            break;
        case 'collection':
            if (cameraPurpose.category) {
                updateCollectionPhoto(currentStop.store_id, cameraPurpose.category, photoUrl);
            }
            break;
        case 'delivery':
            updateDeliveryPhoto(currentStop.store_id, photoUrl);
            break;
        case 'mtr':
            const currentMtr = stopLog?.mtr || { received: true };
            updateMTR(currentStop.store_id, { ...currentMtr, photo_url: photoUrl, received: true });
            break;
        case 'departure':
            registerDeparture(photoUrl, stopLog?.notes);
            finalizeStoreInventories(currentStop.store_id);
            navigate('/driver/log');
            break;
    }

    setShowCamera(false);
    setCameraPurpose(null);
  };

  const confirmRetakeClock = () => {
    if (showRetakeClockConfirm) {
        setCameraPurpose(showRetakeClockConfirm);
        setShowCamera(true);
        setShowRetakeClockConfirm(null);
    }
  };

  const updateCount = (section: 'picked_up' | 'dropped_off', category: string, delta: number, isFullContext: boolean) => {
    if (!currentStop) return;
    const currentItems = (stopLog?.[section] || []) as any[];
    const item = currentItems.find(i => i.category === category) || { category, count: 0, is_full: isFullContext };
    let newCount = Math.max(0, (item.count || 0) + delta);

    if (currentStop.type === 'DESTINO' && section === 'picked_up') {
        const prevInStore = storeInventories[currentStop.store_id]?.[category] || 0;
        const currentDropped = (stopLog?.dropped_off || []).find((i: any) => i.category === category)?.count || 0;
        const maxAllowed = prevInStore + currentDropped;
        if (newCount > maxAllowed && delta > 0) {
            newCount = maxAllowed;
            toast.error(`Máximo recuperable: ${maxAllowed} unidades`, { icon: '⚠️', style: { borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' } });
        }
    }

    if (currentStop.type === 'DESTINO' && section === 'dropped_off') {
        const onBoardCategory = onBoardInventory.find(i => i.category === category && i.is_full);
        const currentAlreadyDropped = (stopLog?.dropped_off || []).find((i: any) => i.category === category)?.count || 0;
        const available = (onBoardCategory?.count || 0) + currentAlreadyDropped;

        if (newCount > available && delta > 0) {
            newCount = available;
            toast.error(`Atención: Estás intentando entregar más de lo que cargaste en la Tienda Madre (${available} disponibles)`, { icon: '⚠️', style: { borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' } });
        }
    }

    const updatedItems = currentItems.map(i => i.category === category ? { ...i, count: newCount } : i);
    if (!updatedItems.find(i => i.category === category)) {
        updatedItems.push({ category, count: newCount, is_full: isFullContext });
    }
    updateInventory(currentStop.store_id, section, updatedItems as any);
  };

  if (!activeRoute || !currentStop) {
    return (
        <div className="h-full flex items-center justify-center p-8 text-center bg-slate-50">
            <div className="animate-pulse space-y-4">
                <div className="w-16 h-16 bg-slate-200 rounded-full mx-auto" />
                <p className="text-slate-400 font-black uppercase tracking-widest text-[12px]">Cargando Bitácora...</p>
            </div>
        </div>
    );
  }

  return (
    <div className="h-full bg-slate-50 flex flex-col overflow-hidden relative">
      <div className={`bg-white/80 backdrop-blur-xl border-b border-slate-100 sticky top-0 z-30 shadow-sm transition-all ${!isReadOnly && currentStop ? 'border-l-4 border-[#007bff]' : ''}`}>
        <div className="px-5 pt-8 pb-1 flex justify-between items-center">
            <button onClick={() => navigate('/driver/log')} className="flex items-center gap-1.5 text-slate-400 active:scale-95 transition-all py-2">
                <ChevronRight className="rotate-180 w-4 h-4" />
                <span className="text-[9px] font-black uppercase tracking-[1px]">Itinerario</span>
            </button>
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                    <Calendar size={10} className="text-slate-300" />
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{now.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}</span>
                </div>
                {!isReadOnly && (
                    <div className="bg-blue-50/50 px-2 py-0.5 rounded-lg border border-blue-100 flex items-center gap-1">
                        <span className="text-[8px] font-black text-[#007bff]/50 uppercase tracking-tighter">Ruta</span>
                        <span className="text-[9px] font-black text-[#007bff] tabular-nums">{formatTIme(getElapsedSeconds(start_time))}</span>
                    </div>
                )}
            </div>
        </div>

        <div className="px-5 pb-3 pt-1">
            {currentStop && (
                <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-lg transition-all ${currentStop.type === 'ORIGEN' ? 'bg-[#007bff]' : 'bg-emerald-500'}`}>
                        {currentStop.type === 'ORIGEN' ? <MapPin size={20} /> : <Navigation size={18} />}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{currentStop.type === 'ORIGEN' ? 'Origen' : 'Entrega'}</span>
                            <span className="text-[9px] font-black text-blue-500">#{currentStop.determinant}</span>
                        </div>
                        <h2 className="text-[16px] font-black text-slate-900 truncate uppercase leading-none mt-0.5">{currentStop.name}</h2>
                    </div>
                    <div className="flex gap-1.5">
                        {!isReadOnly && (
                            <button onClick={() => setShowCancelConfirm(true)} className={`w-9 h-9 rounded-full flex items-center justify-center transition-all border ${isArrived ? 'bg-red-50 text-red-400 border-red-100/50' : 'bg-orange-50 text-orange-400 border-orange-100/50'} active:scale-90`}>
                                <Trash2 size={16} />
                            </button>
                        )}
                        <button onClick={() => navigate('/driver')} className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 active:scale-95 transition-all">
                            <X size={18} />
                        </button>
                    </div>
                </div>
            )}

            <div className="bg-slate-950 rounded-2xl px-4 py-2 mt-3 shadow-xl flex items-center justify-between border border-white/5">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${isArrived ? 'bg-emerald-500 animate-pulse' : 'bg-blue-400'}`} />
                        <span className="text-[9px] font-black uppercase text-white/40 tracking-widest">{isArrived ? 'En Tienda' : 'En Trayecto'}</span>
                    </div>
                    <p className="text-[20px] font-black text-white leading-none tabular-nums">
                        {isArrived 
                            ? (isReadOnly ? formatTIme(stopLog?.stop_duration_seconds || 0) : formatTIme(getElapsedSeconds(timers.estancia_start))) 
                            : formatTIme(getElapsedSeconds(timers.trayecto_start))
                        }
                    </p>
                </div>
                {isCurrent && !isReadOnly && (
                    <div className="bg-white/5 px-3 py-1.5 rounded-xl flex items-center gap-2">
                        <div className="w-1 h-1 bg-white/40 rounded-full animate-ping" />
                        <span className="text-[9px] font-black text-white/70 uppercase tracking-widest">{isArrived ? 'Trabajando' : 'Viajando'}</span>
                    </div>
                )}
            </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-8 pb-10 space-y-12">
        <section className="space-y-4">
            <div className={`p-6 rounded-[32px] border transition-all ${isArrived ? 'bg-emerald-50/50 border-emerald-100' : 'border-slate-100 bg-white shadow-sm'}`}>
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isArrived ? 'bg-emerald-500 text-white' : 'bg-[#007bff] text-white shadow-lg shadow-blue-500/20'}`}>
                            {isArrived ? <CheckCircle2 size={20} /> : <Camera size={20} />}
                        </div>
                        <div>
                            <h3 className="text-[18px] font-black text-slate-900 tracking-tight leading-none uppercase">Reloj de Arribo</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1.5 font-sans">Click para registrar hora</p>
                        </div>
                    </div>
                    {isArrived && (
                        <div className="flex items-center gap-4">
                            <button onClick={() => { setCameraPurpose({ type: 'arrival' }); setShowCamera(true); }} className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-white shadow-md active:scale-95 transition-all">
                                <img src={stopLog?.entry_photo_url} className="w-full h-full object-cover" />
                            </button>
                            {!isReadOnly && (
                                <button onClick={() => setShowRetakeClockConfirm({ type: 'arrival' })} className="text-[10px] font-black text-[#007bff] bg-blue-50 px-3 py-2 rounded-xl uppercase tracking-widest">Re-tomar</button>
                            )}
                        </div>
                    )}
                </div>
                {!isArrived ? (
                    <button disabled={isReadOnly} onClick={() => { setCameraPurpose({ type: 'arrival' }); setShowCamera(true); }} className="w-full h-16 bg-[#007bff] text-white rounded-[24px] flex items-center justify-center gap-3 font-black shadow-lg shadow-blue-500/20 active:scale-95 transition-all text-sm uppercase tracking-widest disabled:opacity-30">Registrar Arribo</button>
                ) : (
                    <div className="bg-white/60 p-4 rounded-2xl border border-emerald-100/50">
                        <div className="flex items-center gap-2 text-emerald-600 font-sans">
                             <Clock size={14} />
                             <span className="text-[11px] font-black uppercase tracking-widest">Llegada: {new Date(stopLog?.arrival_time!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                    </div>
                )}
            </div>
        </section>

        <section className={`space-y-6 transition-all duration-500 ${!isArrived ? 'opacity-30 pointer-events-none grayscale' : ''}`}>
            <div className="flex items-center justify-between px-6">
                <div className="flex items-center gap-2">
                    <Truck size={14} className="text-[#007bff]" />
                    <span className="text-[10px] font-black text-[#007bff] uppercase tracking-[2px]">{currentStop.type === 'ORIGEN' ? 'Recolección de Mercancía' : 'Entrega de Mercancía'}</span>
                </div>
            </div>

            <div className="mx-6 p-6 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-[40px] shadow-2xl shadow-blue-500/20 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 text-white/5 pointer-events-none rotate-12 group-hover:rotate-0 transition-transform duration-700"><Truck size={120} /></div>
                <div className="relative z-10 space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20"><Truck size={28} /></div>
                        <div className="flex flex-col">
                            <p className="text-[10px] font-black text-white/40 uppercase tracking-[3px] mb-1">Carga Actual</p>
                            <div className="flex items-baseline gap-2">
                                <p className="text-[36px] font-black text-white leading-none tabular-nums">{onBoardInventory.filter(i => i.is_full).reduce((a, b) => a + (Number(b.count) || 0), 0)}</p>
                                <span className="text-[11px] text-blue-400 font-bold uppercase tracking-widest">Llenos</span>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                        {['PAN', 'TORTILLAS', 'CARNES'].map(cat => (
                            <div key={cat} className="bg-white/5 backdrop-blur-md rounded-2xl p-3 border border-white/10 flex flex-col items-center justify-center text-center">
                                <p className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1.5">{cat}</p>
                                <p className="text-[20px] font-black text-white leading-none">{onBoardInventory.find(i => i.category === cat && i.is_full)?.count || 0}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 mx-2 rounded-[32px] border border-slate-100 shadow-sm space-y-6">
                {['PAN', 'TORTILLAS', 'CARNES'].map((cat) => {
                    const sectionType = currentStop.type === 'ORIGEN' ? 'picked_up' : 'dropped_off';
                    const item = (stopLog?.[sectionType] || []).find((i: any) => i.category === cat) || { count: 0 };
                    const photo = stopLog?.collection_photos?.[cat];
                    const needsIndividualPhoto = currentStop.type === 'ORIGEN';
                    return (
                        <div key={cat} className="space-y-4">
                            <div className="flex items-center justify-between px-2 gap-3">
                                <div className="flex flex-col flex-1 min-w-0">
                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{cat}</span>
                                    <span className="text-[13px] font-black text-slate-800 uppercase tracking-tight truncate">{needsIndividualPhoto ? 'Cargar' : 'Entregar'}</span>
                                </div>
                                <div className="flex items-center gap-4 bg-slate-50 p-1 rounded-[22px] border border-slate-100 shrink-0">
                                    <button disabled={isReadOnly} onClick={() => updateCount(sectionType, cat, -1, true)} className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-400 disabled:opacity-30 active:scale-90 transition-all text-xl font-bold">-</button>
                                    <span className="min-w-[32px] text-center font-black text-[18px] text-slate-900 tabular-nums">{item.count}</span>
                                    <button disabled={isReadOnly} onClick={() => updateCount(sectionType, cat, 1, true)} className="w-10 h-10 rounded-full bg-[#007bff] text-white shadow-md flex items-center justify-center disabled:opacity-30 active:scale-90 transition-all text-xl font-bold">+</button>
                                </div>
                            </div>
                            {item.count > 0 && needsIndividualPhoto && (
                                <button disabled={isReadOnly} onClick={() => { setCameraPurpose({ type: 'collection', category: cat }); setShowCamera(true); }} className={`w-full h-14 rounded-2xl flex items-center justify-center gap-3 border transition-all ${photo ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-400'} disabled:opacity-50`}>
                                    {photo ? (
                                        <>
                                            <div className="w-8 h-8 rounded-lg overflow-hidden mr-1 shadow-md"><img src={photo} className="w-full h-full object-cover" /></div>
                                            <span className="text-[10px] font-black uppercase tracking-widest">{isReadOnly ? 'Ver Evidencia' : 'Cambiar Foto'}</span>
                                        </>
                                    ) : (
                                        <><Camera size={18} /><span className="text-[10px] font-black uppercase tracking-widest">Evidencia Sugerida</span></>
                                    )}
                                </button>
                            )}
                        </div>
                    );
                })}

                {currentStop.type === 'DESTINO' && (
                    <button disabled={isReadOnly} onClick={() => { setCameraPurpose({ type: 'delivery' }); setShowCamera(true); }} className={`w-full h-16 rounded-[28px] flex items-center justify-center gap-4 border transition-all ${stopLog?.delivery_photo_url ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-400'} disabled:opacity-50 shadow-sm`}>
                        {stopLog?.delivery_photo_url ? (
                            <>
                                <div className="w-10 h-10 rounded-xl overflow-hidden mr-1 shadow-md"><img src={stopLog.delivery_photo_url} className="w-full h-full object-cover" /></div>
                                <span className="text-[11px] font-black uppercase tracking-widest">{isReadOnly ? 'Foto Entrega Global' : 'Cambiar Foto Global'}</span>
                            </>
                        ) : (
                            <><Camera size={20} /><span className="text-[11px] font-black uppercase tracking-widest">Foto Global de Entrega</span></>
                        )}
                    </button>
                )}
            </div>
        </section>

        <section className={`space-y-6 transition-all duration-500 ${!isArrived ? 'opacity-30 pointer-events-none grayscale' : ''}`}>
            <div className="flex items-center justify-between px-6">
                <div className="flex items-center gap-2">
                    <Package size={14} className="text-emerald-500" />
                    <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[2px]">{currentStop.type === 'ORIGEN' ? 'Entrega de Vacíos' : 'Recolección de Vacíos'}</span>
                </div>
            </div>

            <div className="mx-6 p-6 bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 rounded-[40px] shadow-2xl shadow-emerald-500/20 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 text-white/5 pointer-events-none -rotate-12 group-hover:rotate-0 transition-transform duration-700"><Package size={120} /></div>
                <div className="relative z-10 space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20"><Package size={28} /></div>
                        <div className="flex flex-col">
                            <p className="text-[10px] font-black text-white/40 uppercase tracking-[3px] mb-1">Inventario Activo</p>
                            <div className="flex items-baseline gap-2">
                                <p className="text-[36px] font-black text-white leading-none tabular-nums">{onBoardInventory.filter(i => !i.is_full).reduce((a, b) => a + (Number(b.count) || 0), 0)}</p>
                                <span className="text-[11px] text-emerald-400 font-bold uppercase tracking-widest">Vacíos</span>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                        {['PAN', 'TORTILLAS', 'CARNES'].map(cat => (
                            <div key={cat} className="bg-white/5 backdrop-blur-md rounded-2xl p-3 border border-white/10 flex flex-col items-center justify-center text-center">
                                <p className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1.5">{cat}</p>
                                <p className="text-[20px] font-black text-white leading-none">{onBoardInventory.find(i => i.category === cat && !i.is_full)?.count || 0}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {currentStop.type === 'DESTINO' && (
                <div className="mx-6 bg-emerald-50/50 border border-emerald-100 rounded-[32px] p-6 space-y-4 shadow-inner">
                    <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center"><Star size={14} fill="currentColor" /></div>
                         <h4 className="text-[12px] font-black text-emerald-900 uppercase tracking-tight">En Tienda: {currentStop.name}</h4>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        {['PAN', 'TORTILLAS', 'CARNES'].map(cat => {
                            const prevCount = storeInventories[currentStop.store_id]?.[cat] || 0;
                            const currentLlenos = (stopLog?.dropped_off || []).find((i: any) => i.category === cat)?.count || 0;
                            return (
                                <div key={cat} className="bg-white/80 p-3 rounded-2xl border border-emerald-100 text-center">
                                    <p className="text-[8px] font-black text-emerald-400 uppercase tracking-widest mb-1">{cat}</p>
                                    <p className="text-[16px] font-black text-emerald-700 tabular-nums">{prevCount + currentLlenos}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="bg-white p-6 mx-2 rounded-[32px] border border-slate-100 shadow-sm space-y-6">
                {['PAN', 'TORTILLAS', 'CARNES'].map((cat) => {
                    const sectionType = currentStop.type === 'ORIGEN' ? 'dropped_off' : 'picked_up';
                    const item = (stopLog?.[sectionType] || []).find((i: any) => i.category === cat) || { count: 0 };
                    const photo = stopLog?.collection_photos?.[cat];
                    const needsIndividualPhoto = currentStop.type === 'DESTINO';
                    return (
                        <div key={cat} className="space-y-4">
                            <div className="flex items-center justify-between px-2 gap-3">
                                <div className="flex flex-col flex-1 min-w-0">
                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{cat}</span>
                                    <span className="text-[13px] font-black text-slate-800 uppercase tracking-tight truncate">{needsIndividualPhoto ? 'Recoger' : 'Entregar'}</span>
                                </div>
                                <div className="flex items-center gap-4 bg-slate-50 p-1 rounded-[22px] border border-slate-100 shrink-0">
                                    <button disabled={isReadOnly} onClick={() => updateCount(sectionType, cat, -1, false)} className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-400 disabled:opacity-30 active:scale-95 text-xl font-bold">-</button>
                                    <span className="text-[18px] font-black text-slate-900 tabular-nums min-w-[30px] text-center">{item.count}</span>
                                    <button disabled={isReadOnly} onClick={() => updateCount(sectionType, cat, 1, false)} className={`w-10 h-10 rounded-full ${needsIndividualPhoto ? 'bg-emerald-500' : 'bg-slate-800'} text-white shadow-sm flex items-center justify-center disabled:opacity-30 active:scale-95 text-xl font-bold`}>+</button>
                                </div>
                            </div>
                            {item.count > 0 && currentStop.type === 'ORIGEN' && (
                                 <button disabled={isReadOnly} onClick={() => { setCameraPurpose({ type: 'collection', category: cat }); setShowCamera(true); }} className={`w-full h-14 rounded-2xl flex items-center justify-center gap-3 border transition-all ${photo ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-400'} disabled:opacity-50`}>
                                    {photo ? (
                                        <>
                                            <div className="w-8 h-8 rounded-lg overflow-hidden mr-1 shadow-md"><img src={photo} className="w-full h-full object-cover" /></div>
                                            <span className="text-[10px] font-black uppercase tracking-widest">{isReadOnly ? 'Ver Evidencia' : 'Foto Recuperación'}</span>
                                        </>
                                    ) : (
                                        <><Camera size={18} /><span className="text-[10px] font-black uppercase tracking-widest">Evidencia de Activo</span></>
                                    )}
                                </button>
                            )}
                        </div>
                    );
                })}

                {currentStop.type === 'DESTINO' && (
                    <button disabled={isReadOnly} onClick={() => { setCameraPurpose({ type: 'collection', category: 'GLOBAL_EMPTIES' }); setShowCamera(true); }} className={`w-full h-16 rounded-[28px] flex items-center justify-center gap-4 border transition-all ${stopLog?.collection_photos?.['GLOBAL_EMPTIES'] ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-400'} disabled:opacity-50 shadow-sm`}>
                        {stopLog?.collection_photos?.['GLOBAL_EMPTIES'] ? (
                            <>
                                <div className="w-10 h-10 rounded-xl overflow-hidden mr-1 shadow-md"><img src={stopLog.collection_photos['GLOBAL_EMPTIES']} className="w-full h-full object-cover" /></div>
                                <span className="text-[11px] font-black uppercase tracking-widest">{isReadOnly ? 'Ver Evidencia Vacíos' : 'Cambiar Foto Vacíos'}</span>
                            </>
                        ) : (
                            <><Camera size={20} /><span className="text-[11px] font-black uppercase tracking-widest">Foto Global de Vacíos Recuperados</span></>
                        )}
                    </button>
                )}

                {currentStop.type === 'ORIGEN' && (
                    <button disabled={isReadOnly} onClick={() => { setCameraPurpose({ type: 'delivery' }); setShowCamera(true); }} className={`w-full h-16 rounded-[28px] flex items-center justify-center gap-4 border transition-all ${stopLog?.delivery_photo_url ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-400'} disabled:opacity-50`}>
                        {stopLog?.delivery_photo_url ? (
                            <>
                                <div className="w-10 h-10 rounded-xl overflow-hidden mr-1 shadow-md"><img src={stopLog.delivery_photo_url} className="w-full h-full object-cover" /></div>
                                <span className="text-[11px] font-black uppercase tracking-widest">{isReadOnly ? 'Foto Vacíos Entregados' : 'Cambiar Foto Global'}</span>
                            </>
                        ) : (
                            <><Camera size={20} /><span className="text-[11px] font-black uppercase tracking-widest">Foto Global Vacíos Devueltos</span></>
                        )}
                    </button>
                )}
            </div>
        </section>

        <section className={`space-y-6 pb-20 transition-all duration-500 ${!isArrived ? 'opacity-30 pointer-events-none grayscale' : ''}`}>
             <div className="flex items-center gap-2 px-6"><FileText size={14} className="text-slate-500" /><span className="text-[10px] font-black text-slate-500 uppercase tracking-[2px]">Cierre de Operación</span></div>
             <div className="bg-white p-7 rounded-[40px] border border-slate-100 shadow-sm space-y-8">
                <div className="flex items-center justify-between">
                    {(() => {
                        const isMtrOmitted = stopLog?.mtr?.received === false;
                        return (
                            <>
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${!isMtrOmitted ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'bg-slate-100 text-slate-400'}`}><FileText size={20} /></div>
                                    <div>
                                         <p className="font-black text-[14px] text-slate-900 leading-none">{isMtrOmitted ? 'MTR OMITIDO' : (currentStop.type === 'ORIGEN' ? 'RECOGER MTR' : 'ENTREGAR MTR')}</p>
                                         <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{isMtrOmitted ? 'PENDIENTE VALIDACIÓN' : 'DOC. DE DEVOLUCIÓN'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                     {!isReadOnly && <span className="text-[9px] font-black text-slate-400 uppercase tracking-[1px]">{isMtrOmitted ? 'Habilitar' : 'Omitir'}</span>}
                                    <button disabled={isReadOnly} onClick={() => updateMTR(currentStop!.store_id, { ...stopLog?.mtr, received: isMtrOmitted })} className={`w-14 h-8 rounded-full p-1 transition-all ${!isMtrOmitted ? 'bg-blue-500' : 'bg-slate-200'} disabled:opacity-30 shadow-inner`}>
                                        <div className={`w-6 h-6 bg-white rounded-full shadow-md transition-transform ${!isMtrOmitted ? 'translate-x-6' : 'translate-x-0'}`} />
                                    </button>
                                </div>
                            </>
                        );
                    })()}
                </div>
                {stopLog?.mtr?.received !== false && (
                    <motion.button disabled={isReadOnly} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} onClick={() => { setCameraPurpose({ type: 'mtr' }); setShowCamera(true); }} className={`w-full h-14 rounded-2xl flex items-center justify-center gap-3 border transition-all ${stopLog?.mtr?.photo_url ? 'bg-blue-50 border-blue-100 text-[#007bff]' : 'bg-red-50 border-red-100 text-red-500'} disabled:opacity-50 shadow-sm`}>
                        {stopLog?.mtr?.photo_url ? (<div className="w-8 h-8 rounded-lg overflow-hidden mr-1 shadow-sm"><img src={stopLog.mtr.photo_url} className="w-full h-full object-cover" /></div>) : <Camera size={18} />}
                        <span className="text-[10px] font-black uppercase tracking-widest">{stopLog?.mtr?.photo_url ? (isReadOnly ? 'Ver MTR' : 'Cambiar MTR') : 'FOTO MTR OBLIGATORIA'}</span>
                    </motion.button>
                )}
                <div className="space-y-3">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">Observaciones</label>
                    <textarea readOnly={isReadOnly} value={stopLog?.notes || ''} onChange={(e) => updateStopNotes(currentStop!.store_id, e.target.value)} placeholder="Escriba aquí cualquier reporte..." className="w-full h-24 bg-slate-50 border border-slate-100 rounded-3xl p-4 text-[13px] font-bold text-slate-900 outline-none resize-none placeholder:text-slate-300 disabled:opacity-50" />
                </div>
                {!isReadOnly && (
                    <div className="space-y-4">
                        <button disabled={stopLog?.mtr?.received && !stopLog?.mtr?.photo_url} onClick={() => stopLog?.exit_photo_url ? setShowRetakeClockConfirm({ type: 'departure' }) : (setCameraPurpose({ type: 'departure' }), setShowCamera(true))} className={`w-full h-20 bg-slate-900 text-white rounded-[28px] flex items-center justify-center gap-4 font-black shadow-2xl active:scale-95 transition-all disabled:opacity-40`}>
                            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center"><Clock size={22} className="text-emerald-400" /></div>
                            <div className="text-left">
                                <p className="text-[15px] leading-none uppercase">{stopLog?.exit_photo_url ? 'RE-TOMAR SALIDA' : 'FOTO SALIDA (RELOJ)'}</p>
                                <p className="text-[10px] opacity-40 uppercase tracking-widest mt-1">{stopLog?.exit_photo_url ? 'Registrada ' + new Date(stopLog.departure_time!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Detener Cronómetro'}</p>
                            </div>
                        </button>
                        {stopLog?.exit_photo_url && (
                             <button onClick={() => navigate('/driver/log')} className="w-full h-16 bg-emerald-500 text-white rounded-2xl flex items-center justify-center gap-3 font-black shadow-xl"><CheckCircle2 size={18} /><span className="uppercase tracking-widest text-[12px]">Finalizar y Salir</span></button>
                        )}
                    </div>
                )}
            </div>
        </section>
      </div>

      <AnimatePresence>
        {showCancelConfirm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[200] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-8">
                <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-white rounded-[40px] p-8 w-full max-w-[340px] shadow-2xl text-center space-y-6">
                    <div className={`w-20 h-20 ${isArrived ? 'bg-red-50 text-red-500' : 'bg-orange-50 text-orange-500'} rounded-full flex items-center justify-center mx-auto shadow-inner`}><AlertTriangle size={40} /></div>
                    <div>
                        <h2 className="text-[24px] font-black text-slate-900 tracking-tighter uppercase leading-tight">{isArrived ? '¿Cancelar Ruta?' : '¿Omitir Parada?'}</h2>
                        <p className="text-[13px] text-slate-400 font-bold uppercase tracking-widest mt-2 px-4">{isArrived ? 'Se perderá todo el progreso actual de la jornada.' : 'Esta parada quedará registrada como no visitada.'}</p>
                    </div>
                    <div className="space-y-3">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block text-left ml-2">Motivo</label>
                        <textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Ej. Falla mecánica, emergencia..." className="w-full h-24 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-[13px] font-bold text-slate-900 outline-none resize-none placeholder:text-slate-300" />
                    </div>
                    <div className="flex flex-col gap-3 py-2">
                        <button onClick={() => { if (!cancelReason) return toast.error('Por favor, indica un motivo.'); if (isArrived) { resetJourney(cancelReason); toast.success('Ruta cancelada exitosamente'); navigate('/driver'); } else { skipStop(currentStop!.store_id, cancelReason); toast.success('Parada omitida'); setShowCancelConfirm(false); navigate('/driver/log'); } }} className={`w-full h-16 ${isArrived ? 'bg-red-500 shadow-red-500/20' : 'bg-orange-500 shadow-orange-500/20'} text-white rounded-2xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all text-[12px]`}>{isArrived ? 'Confirmar Cancelación' : 'Confirmar Omisión'}</button>
                        <button onClick={() => setShowCancelConfirm(false)} className="w-full h-14 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-all text-[11px]">Volver a la Ruta</button>
                    </div>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRetakeClockConfirm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[600] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-8">
                <motion.div initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} className="bg-white rounded-[40px] p-8 w-full max-w-[340px] shadow-2xl text-center space-y-6">
                    <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center text-orange-500 mx-auto border-4 border-orange-100"><Clock size={40} /></div>
                    <div>
                        <h2 className="text-[20px] font-black text-slate-900 tracking-tighter uppercase leading-tight">¿Re-tomar Reloj?</h2>
                        <p className="text-[12px] text-slate-400 font-bold uppercase tracking-widest mt-3 px-2">Al cambiar esta foto, se actualizará el registro con la hora actual. <span className="text-red-500">Esta acción es irreversible.</span></p>
                    </div>
                    <div className="flex flex-col gap-3">
                         <button onClick={confirmRetakeClock} className="w-full h-16 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all text-[12px]">Confirmar Cambio</button>
                         <button onClick={() => setShowRetakeClockConfirm(null)} className="w-full h-14 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-all text-[11px]">Cancelar</button>
                    </div>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      {showCamera && (
        <div className="absolute inset-0 z-[500]">
          <CameraCapture isOpen={showCamera} onCapture={handleCapture} onClose={() => { setShowCamera(false); setCameraPurpose(null); }} />
        </div>
      )}
    </div>
  );
}
