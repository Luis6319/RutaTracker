import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';
import { MapPin, Navigation, ChevronRight } from 'lucide-react';
import { useRouteExecution } from '../../lib/hooks/useRouteExecution';

export default function BitacoraFlow() {
  const navigate = useNavigate();
  const { activeRoute, status, setNextStop, selectedClusters } = useRouteExecution();
  const [showTMSelection, setShowTMSelection] = useState(false);

  useEffect(() => {
    if (status === 'idle' || !activeRoute) {
        navigate('/driver');
        return;
    }

    // Si hay más de un grupo seleccionado y es el inicio de la ruta
    if (selectedClusters && selectedClusters.length > 1 && activeRoute.itinerary.length > 0) {
        // Mostramos la selección si aún no se ha "arribado" a ninguna parada o si explícitamente queremos elegir el inicio
        setShowTMSelection(true);
    } else {
        // Si es solo un grupo, vamos directo al formulario de la primera parada
        navigate('/driver/stop-wizard');
    }
  }, [activeRoute, status, selectedClusters, navigate]);

  const selectStartingTM = (itineraryIndex: number) => {
    setNextStop(itineraryIndex);
    navigate('/driver/stop-wizard');
  };

  if (showTMSelection && activeRoute) {
    const tms = activeRoute.itinerary.filter(stop => stop.type === 'ORIGEN');

    return (
        <div className="h-full bg-slate-50 flex flex-col p-8 overflow-y-auto">
            <div className="mt-12 mb-12 text-center space-y-4">
                <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-[#007bff] shadow-inner">
                    <MapPin size={40} />
                </div>
                <div>
                    <h1 className="text-[32px] font-black text-slate-900 tracking-tighter leading-tight uppercase">Punto de Partida</h1>
                    <p className="text-[13px] text-slate-400 font-bold uppercase tracking-widest mt-2">Seleccione la Tienda Madre (TM) para iniciar la ruta combinada</p>
                </div>
            </div>

            <div className="space-y-4">
                {tms.map((tm, idx) => {
                    const originalIndex = activeRoute.itinerary.findIndex(s => s.id === tm.id);
                    return (
                        <motion.button
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            key={tm.id}
                            onClick={() => selectStartingTM(originalIndex)}
                            className="w-full bg-white p-6 rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between group active:scale-95 transition-all"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 rounded-[20px] bg-[#007bff] text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
                                    <Navigation size={24} fill="currentColor" />
                                </div>
                                <div className="text-left">
                                    <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1">Tienda Madre</p>
                                    <h3 className="text-[18px] font-black text-slate-900 leading-none uppercase">{tm.name}</h3>
                                    <p className="text-[11px] font-bold text-slate-400 mt-1.5 uppercase tracking-tighter">{tm.cluster_name}</p>
                                </div>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-blue-50 group-hover:text-[#007bff] transition-all">
                                <ChevronRight size={20} />
                            </div>
                        </motion.button>
                    );
                })}
            </div>

            <div className="mt-auto py-8">
                <button 
                    onClick={() => navigate('/driver')}
                    className="w-full py-4 text-slate-400 font-black uppercase tracking-[0.2em] text-[11px]"
                >
                    Cancelar y Volver
                </button>
            </div>
        </div>
    );
  }

  return (
    <div className="h-full bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#007bff]" />
    </div>
  );
}
