import { useNavigate } from 'react-router';
import { CheckCircle2, MapPin, Clock, ChevronRight, Navigation } from 'lucide-react';
import { motion } from 'framer-motion';
import { useRouteExecution } from '../../lib/hooks/useRouteExecution';
import GlassCard from '../GlassCard';

export default function RouteLog() {
  const { activeRoute, logs, currentStopIndex, setNextStop, completedStops, status } = useRouteExecution();
  const navigate = useNavigate();

  if (!activeRoute) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pl-1">
        <h3 className="text-[14px] font-bold text-gray-400 uppercase tracking-widest">Línea de Tiempo</h3>
        <p className="text-[12px] font-medium text-gray-400">Progreso: {Math.round((currentStopIndex / activeRoute.itinerary.length) * 100)}%</p>
      </div>

      <div className="relative pl-8 space-y-8">
        {activeRoute.itinerary.map((stop, idx) => {
          const log = logs[stop.store_id];
          const isCompleted = completedStops.includes(stop.store_id);
          const isCurrent = idx === currentStopIndex && !isCompleted;
          const isPending = !isCompleted && !isCurrent;

          return (
            <div key={`${stop.store_id}-${idx}`} className="relative">
              <div className={`absolute -left-[33px] top-4 w-8 h-8 rounded-full border-4 border-[#F2F2F7] flex items-center justify-center z-10 transition-all ${
                isCompleted ? 'bg-[#34C759] text-white' : 
                isCurrent ? 'bg-[#007AFF] text-white shadow-lg shadow-blue-500/20' : 
                'bg-white text-gray-300'
              }`}>
                {isCompleted ? <CheckCircle2 size={16} /> : <MapPin size={16} />}
              </div>

              <button 
                onClick={() => {
                   if (isCompleted) {
                       navigate(`/driver/stop-wizard?view=${idx}`);
                       return;
                   }
                   setNextStop(idx);
                   navigate('/driver/transit');
                }}
                className="w-full text-left active:scale-[0.98] transition-all"
              >
                <GlassCard intensity={isCurrent ? 'heavy' : 'light'} className={`p-5 relative overflow-hidden transition-all ${isCurrent ? 'ring-2 ring-[#007AFF]/30 shadow-xl' : isPending ? 'opacity-90' : 'opacity-60'}`}>
                    {isCurrent && (
                        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full -mr-12 -mt-12 pointer-events-none" />
                    )}

                    <div className="flex justify-between items-center">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                stop.type === 'ORIGEN' ? 'bg-blue-50 text-blue-500' : 'bg-emerald-50 text-emerald-500'
                            }`}>
                                {stop.type}
                            </span>
                             {isCurrent && (
                                <span className="bg-blue-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest animate-pulse">
                                    En Curso
                                </span>
                            )}
                            {isPending && (
                                <span className="bg-slate-100 text-slate-400 text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest">
                                    Pendiente
                                </span>
                            )}
                        </div>
                        <h4 className={`text-[17px] font-black truncate uppercase tracking-tight ${isCurrent ? 'text-slate-900' : isCompleted ? 'text-slate-400 line-through decoration-emerald-500/30' : 'text-slate-600'}`}>
                        {stop.name}
                        </h4>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">#{stop.determinant}</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        {isCompleted ? (
                            <div className="text-right">
                                <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Completado</p>
                                <div className="flex justify-end mt-1 text-slate-300">
                                    <Clock size={12} className="mr-1" />
                                    <span className="text-[10px] font-bold">
                                        {log?.arrival_time ? new Date(log.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isCurrent ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-100 text-slate-300'}`}>
                                <ChevronRight size={20} />
                            </div>
                        )}
                    </div>
                    </div>

                    {isCurrent && (
                        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                             <div className="flex items-center gap-2 text-blue-600">
                                <Navigation size={14} />
                                <span className="text-[11px] font-black uppercase tracking-widest">Iniciar Trayecto</span>
                            </div>
                            <div className="flex -space-x-2">
                                {['PAN', 'TORTILLAS', 'CARNES'].map((_, i) => (
                                    <div key={i} className="w-6 h-6 rounded-full bg-blue-50 border-2 border-white flex items-center justify-center text-[8px] font-black text-blue-400">
                                        {i+1}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </GlassCard>
              </button>
            </div>
          );
        })}
      </div>

      {status === 'completed' && (
        <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="pt-4"
        >
            <button 
                onClick={() => navigate('/driver')} // Navigate to dashboard where they can confirm liquidation
                className="w-full h-16 bg-emerald-500 text-white rounded-[24px] font-black shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 active:scale-95 transition-all text-[14px] uppercase tracking-widest"
            >
                <CheckCircle2 size={20} />
                Finalizar Jornada y Ver Resumen
            </button>
            <p className="text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-4 px-8 opacity-60">
                Todas las paradas han sido completadas. Presiona para realizar la liquidación final.
            </p>
        </motion.div>
      )}
    </div>
  );
}
