import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LogOut, Fuel, Wrench, Package,
  ChevronRight,
  Navigation, Truck, Star, ChevronDown
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router';
import { toast } from 'react-hot-toast';
import { useRouteExecution } from '../../lib/hooks/useRouteExecution';
import type { InventoryItem } from '../../../shared/types';
import LiveInventoryDrawer from '../../components/driver/LiveInventoryDrawer';
import RouteLog from '../../components/driver/RouteLog';
import { 
  CheckCircle2, 
  FileText, 
  ArrowRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

export default function DriverDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { 
    status, startJourney, activeRoute, resetJourney, onBoardInventory, 
    calculateSummary, finalizeJourney, currentStopIndex, logs 
  } = useRouteExecution();

  const [driverInfo, setDriverInfo] = useState<any>(null);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  
  // New State for Multiple Vehicles
  const [assignedVehicles, setAssignedVehicles] = useState<any[]>([]);
  const [activeVehicle, setActiveVehicle] = useState<any | null>(null);
  const [showVehicleSelector, setShowVehicleSelector] = useState(false);
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(true);

  useEffect(() => {
    // Sync with Routes.tsx storage for mockup purposes
    if (user?.username) {
        fetchDriverVehicles();
    }
  }, [user]);

  useEffect(() => {
    const handleGroupsSelected = (event: any) => {
      const selectedClusters = event.detail;
      startJourney(selectedClusters);
      navigate('/driver/log');
    };
    window.addEventListener('groups-selected', handleGroupsSelected);
    return () => window.removeEventListener('groups-selected', handleGroupsSelected);
  }, [navigate, startJourney]);

  const fetchDriverVehicles = async () => {
    setIsLoadingVehicles(true);
    try {
        // 1. Get driver ID first
        const { data: driverData } = await supabase
            .from('drivers')
            .select('*')
            .eq('driver_id', user?.username)
            .single();

        if (driverData) {
            setDriverInfo(driverData);
            // 2. Get assignments
            const { data: assignments } = await supabase
                .from('driver_vehicles')
                .select(`
                    is_primary,
                    vehicle:vehicles(*)
                `)
                .eq('driver_id', driverData.id);

            if (assignments) {
                const vehicles = assignments.map((a: any) => ({
                    ...a.vehicle,
                    is_primary: a.is_primary
                }));
                setAssignedVehicles(vehicles);
                
                // Set primary as active
                const primary = vehicles.find(v => v.is_primary) || vehicles[0];
                setActiveVehicle(primary);
            }
        }
    } catch (error) {
        console.error('Error fetching driver vehicles:', error);
    } finally {
        setIsLoadingVehicles(false);
    }
  };

  const totalOnBoard = onBoardInventory
    .filter((i: InventoryItem) => i.is_full)
    .reduce((acc: number, curr: InventoryItem) => acc + curr.count, 0);

  const handleFinalize = async () => {
    if (totalOnBoard > 0) {
        if (!confirm('Aún tienes mercancía en la unidad. ¿Deseas finalizar la ruta de todos modos?')) {
            return;
        }
    }
    
    setIsFinalizing(true);
    try {
        const history = await finalizeJourney(driverInfo, activeVehicle);
        toast.success('Ruta finalizada y guardada exitosamente');
        navigate(`/driver/route-summary/${history.id}`);
    } catch (error) {
        toast.error('Error al finalizar la ruta');
    } finally {
        setIsFinalizing(false);
    }
  };


  const summary = activeRoute ? calculateSummary() : null;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900">
      {/* Header Profile Area (Premium Light Style) */}
      <div className="bg-white/60 backdrop-blur-md px-6 pt-16 pb-8 border-b border-slate-200 shadow-sm sticky top-0 z-20">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-black text-emerald-600 tracking-tighter uppercase">SISTEMA ONLINE</span>
            </div>
            <h1 className="text-[34px] font-black text-slate-900 tracking-tighter leading-none">
              Hola, {driverInfo?.full_name?.split(' ')[0] || user?.username || 'Chofer'}
            </h1>
            
            {/* Multi-Vehicle Selector */}
            <div className="relative mt-2">
                <button 
                  onClick={() => assignedVehicles.length > 1 && setShowVehicleSelector(!showVehicleSelector)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border transition-all ${
                    assignedVehicles.length > 1 
                      ? 'bg-slate-50 border-slate-200 active:scale-95' 
                      : 'bg-transparent border-transparent cursor-default'
                  }`}
                >
                  <p className="text-[14px] text-slate-500 font-medium">
                    Unidad: <span className="text-[#007bff] font-black">
                      {activeVehicle ? (activeVehicle.unit_identifier || activeVehicle.economic_number || activeVehicle.vehicle_number) : (isLoadingVehicles ? 'Cargando...' : 'Ninguna')}
                    </span>
                  </p>
                  {assignedVehicles.length > 1 && <ChevronDown size={14} className={`text-[#007bff] transition-transform ${showVehicleSelector ? 'rotate-180' : ''}`} />}
                  {activeVehicle?.is_primary && (
                    <div className="flex h-4 w-4 rounded-full bg-yellow-400 items-center justify-center">
                        <Star size={8} fill="white" className="text-white" />
                    </div>
                  )}
                </button>

                <AnimatePresence>
                  {showVehicleSelector && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute left-0 mt-2 w-56 bg-white/95 backdrop-blur-xl border border-slate-200 rounded-3xl shadow-2xl p-2 z-50 overflow-hidden"
                    >
                      <div className="px-3 py-2 border-b border-slate-100 mb-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cambiar Unidad</p>
                      </div>
                      {assignedVehicles.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => {
                            setActiveVehicle(v);
                            setShowVehicleSelector(false);
                          }}
                          className={`w-full flex items-center justify-between p-3 rounded-2xl transition-all ${
                            activeVehicle?.id === v.id ? 'bg-blue-50 text-[#007bff]' : 'hover:bg-slate-50 text-slate-600'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${activeVehicle?.id === v.id ? 'bg-[#007bff] text-white' : 'bg-slate-100 text-slate-400'}`}>
                                <Truck size={14} />
                            </div>
                            <div className="text-left">
                                <p className="text-xs font-black uppercase leading-none">
                                    {v.unit_identifier || v.economic_number || v.vehicle_number}
                                </p>
                                <p className="text-[9px] font-bold opacity-60 mt-1 uppercase tracking-tighter">
                                    {v.brand} {v.model}
                                </p>
                            </div>
                          </div>
                          {v.is_primary && <Star size={12} fill="currentColor" className="text-yellow-400" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setIsInventoryOpen(true)}
              className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center border border-black/5 text-gray-400 active:scale-90 transition-all"
            >
              <Package size={20} />
            </button>
            <button 
              onClick={logout}
              className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-[#FF3B30]"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Vehicle Health Widgets */}
        {!activeRoute && (
          <div className="grid grid-cols-2 gap-4 mt-8">
            <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-3 backdrop-blur-md">
              <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-500">
                <Fuel size={20} />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Combustible</p>
                <p className="text-[15px] font-bold text-slate-900">75%</p>
              </div>
            </div>
            <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-3 backdrop-blur-md">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-[#007bff]">
                <Wrench size={20} />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Servicio</p>
                <p className="text-[15px] font-bold text-slate-900">1.2k km</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="px-6 mt-8 space-y-8">
        {activeRoute && (status === 'in_progress' || status === 'completed') ? (
          /* Active Mission Resume */
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="space-y-6"
          >
            <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 mb-4">Misión en Curso</h2>
            
            <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-xl relative overflow-hidden backdrop-blur-md group">
              <div className="absolute top-0 right-0 p-8 text-blue-500/5 group-hover:scale-110 transition-transform duration-700">
                <Navigation size={140} />
              </div>
              
              <div className="relative z-10">
                <div className="flex justify-between items-center mb-6">
                  <div className="bg-emerald-100 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest text-emerald-700 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                    En Ruta
                  </div>
                  <div className="text-[11px] font-black text-slate-300 tracking-widest">{activeRoute.route_id}</div>
                </div>
                
                <h3 className="text-[28px] font-black text-slate-900 leading-[1.1] tracking-tighter">{activeRoute.name}</h3>
                
                <div className="grid grid-cols-2 gap-4 mt-8">
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Carga a Bordo</p>
                    <p className="text-[20px] font-black text-slate-900">{totalOnBoard} <span className="text-[12px] text-slate-400 font-bold">PZA</span></p>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Capacidad</p>
                    <p className="text-[20px] font-black text-slate-900">82%</p>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    if (!activeRoute?.itinerary) return;
                    const idx = currentStopIndex >= 0 ? currentStopIndex : 0;
                    const currentStop = activeRoute.itinerary[idx];
                    if (!currentStop) return;
                    
                    const log = logs[currentStop.store_id];
                    if (log?.arrival_time) {
                        navigate('/driver/stop-wizard');
                    } else {
                        navigate('/driver/transit');
                    }
                  }}
                  className={`mt-4 w-full bg-[#007bff] text-white h-16 rounded-2xl flex items-center justify-center gap-3 font-black shadow-lg shadow-blue-500/30 active:scale-95 transition-all text-[15px] uppercase tracking-wider ${status === 'completed' ? 'hidden' : ''}`}
                >
                  Continuar Ruta
                  <ChevronRight size={20} />
                </button>

                {status === 'completed' && (
                  <button 
                    onClick={handleFinalize}
                    className="mt-4 w-full bg-emerald-500 text-white h-16 rounded-2xl flex items-center justify-center gap-3 font-black shadow-lg shadow-emerald-500/30 active:scale-95 transition-all text-[15px] uppercase tracking-wider"
                  >
                    Finalizar Ruta y Liquidar
                    <CheckCircle2 size={20} />
                  </button>
                )}
              </div>
            </div>

            <RouteLog />

            <div className="pt-4 pb-8 flex justify-center">
              <button 
                onClick={() => {
                  resetJourney();
                  toast.success('Ruta cancelada exitosamente');
                }}
                className="text-[13px] text-red-500 font-bold flex items-center gap-2"
              >
                Reiniciar Jornada
              </button>
            </div>
          </motion.div>
        ) : (
          /* Group & Route Selection - CLEANED UP */
          <div className="py-24 text-center space-y-6">
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-[#007bff]">
              <Navigation size={40} />
            </div>
            <div className="space-y-2">
              <h3 className="text-[22px] font-black text-slate-900 tracking-tight">Listo para la Jornada</h3>
              <p className="text-sm text-slate-400 font-medium max-w-[240px] mx-auto">Presiona el botón central para seleccionar tu grupo de trabajo e iniciar tu ruta.</p>
            </div>
          </div>
        )}
      </div>

      <LiveInventoryDrawer 
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
      />
    </div>
  );
}
