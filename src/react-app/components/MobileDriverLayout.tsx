import { Outlet, NavLink, useLocation, useNavigate } from 'react-router';
import { Home, ClipboardList, CheckCircle2, User, Smartphone, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useRouteExecution } from '../lib/hooks/useRouteExecution';
import type { SupplyCluster } from '../../shared/types';
import { supabase } from '../lib/supabase';

export default function MobileDriverLayout() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { activeRoute, status, logs, currentStopIndex } = useRouteExecution();
    const [isMobileSim, setIsMobileSim] = useState(false);
    const [isGroupDrawerOpen, setIsGroupDrawerOpen] = useState(false);
    const [clusters, setClusters] = useState<SupplyCluster[]>([]);
    const [driverCity, setDriverCity] = useState<string | null>(null);

    const isScrollable = location.pathname.includes('/log') || 
                        location.pathname.includes('/history') || 
                        location.pathname.includes('/route-summary') ||
                        location.pathname === '/driver'; // Dashboard should also scroll if needed
    const isWizard = location.pathname.includes('/stop-wizard');

    const [selectedGroups, setSelectedGroups] = useState<string[]>([]);

    useEffect(() => {
        const fetchClusters = async () => {
            // First try to get from DB to have fresh coords
            const { data: stores } = await supabase.from('stores').select('*');
            const savedClustersRaw = localStorage.getItem('rta_clusters');
            
            if (savedClustersRaw && stores) {
                const savedClusters = JSON.parse(savedClustersRaw) as SupplyCluster[];
                // Refresh store data within clusters
                const refreshed = savedClusters.map(c => ({
                    ...c,
                    tm: stores.find(s => s.id === c.tm.id) || c.tm,
                    baes: c.baes.map(b => stores.find(s => s.id === b.id) || b)
                }));
                setClusters(refreshed);
            } else if (savedClustersRaw) {
                setClusters(JSON.parse(savedClustersRaw));
            }
        };

        fetchClusters();

        if (user?.username) {
            supabase.from('drivers')
                .select('city')
                .eq('driver_id', user.username)
                .single()
                .then(({ data }) => {
                    if (data) setDriverCity(data.city);
                });
        }
    }, [user]);

    useEffect(() => {
        const handleOpen = () => {
            setSelectedGroups([]);
            setIsGroupDrawerOpen(true);
        };
        window.addEventListener('open-group-drawer', handleOpen);
        return () => window.removeEventListener('open-group-drawer', handleOpen);
    }, []);

    const toggleGroupSelection = (id: string) => {
        setSelectedGroups(prev => 
            prev.includes(id) ? prev.filter(gid => gid !== id) : [...prev, id]
        );
    };

    const confirmSelection = () => {
        if (selectedGroups.length === 0) return;
        const selectedClustersData = clusters.filter(c => selectedGroups.includes(c.id));
        window.dispatchEvent(new CustomEvent('groups-selected', { detail: selectedClustersData }));
        setIsGroupDrawerOpen(false);
    };

    return (
        <div className={`flex flex-col h-[100dvh] bg-[#F8FAFC] text-[#0F172A] overflow-hidden relative font-sans transition-all duration-500 ${isMobileSim ? 'items-center justify-center bg-slate-900 p-8' : ''}`}>
            
            {/* Top Bar for Simulator Toggle & Logout */}
            <div className={`fixed top-0 left-0 right-0 z-[60] px-6 py-4 flex justify-between items-center ${isMobileSim ? 'max-w-[390px] mx-auto rounded-t-[40px] bg-white/10' : ''}`}>
                <div /> {/* Spacer */}
                <div className="flex gap-2">
                    <button 
                        onClick={() => setIsMobileSim(!isMobileSim)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isMobileSim ? 'bg-[#007bff] text-white' : 'bg-white shadow-sm border border-slate-100 text-slate-400'}`}
                    >
                        <Smartphone size={20} />
                    </button>
                </div>
            </div>

            <div className={`flex flex-col h-full bg-[#F8FAFC] relative overflow-hidden transition-all duration-500 ${isMobileSim ? 'w-[390px] h-[844px] rounded-[48px] shadow-[0_0_100px_rgba(0,0,0,0.5)] border-[8px] border-slate-800' : 'w-full'}`}>
                
                {/* Main Content Area */}
                <main className={`flex-1 relative z-10 ${isScrollable ? 'overflow-y-auto' : 'overflow-hidden'} ${isWizard ? '' : 'pb-24'}`}>
                    <Outlet />
                </main>

                {/* Premium Glassmorphism Navigation Bar */}
                <AnimatePresence>
                    {!isWizard && (
                        <motion.nav 
                            initial={{ y: 100 }}
                            animate={{ y: 0 }}
                            exit={{ y: 100 }}
                            className="absolute bottom-0 left-0 right-0 z-50 rounded-t-[40px] bg-white/95 backdrop-blur-xl border-t border-slate-100 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] flex justify-around items-center h-24 px-4 pb-4"
                        >
                            <NavLink to="/driver" end className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-1 transition-all ${isActive ? 'text-[#007bff] scale-110' : 'text-slate-300'}`}>
                                <Home className="w-6 h-6" />
                                <span className="text-[9px] font-black uppercase tracking-widest text-center">Inicio</span>
                            </NavLink>

                            <NavLink to="/driver/history" className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-1 transition-all ${isActive ? 'text-[#007bff] scale-110' : 'text-slate-300'}`}>
                                <div className="relative">
                                    <ClipboardList className="w-6 h-6" />
                                    {activeRoute && status === 'in_progress' && (
                                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
                                    )}
                                </div>
                                <span className="text-[9px] font-black uppercase tracking-widest text-center">Historial</span>
                            </NavLink>

                            {/* Central Active Button */}
                            <div className="flex-1 flex flex-col items-center justify-center relative -mt-8">
                                <button 
                                    onClick={() => {
                                        if (status === 'in_progress' && activeRoute?.itinerary) {
                                            const idx = currentStopIndex >= 0 ? currentStopIndex : 0;
                                            const currentStop = activeRoute.itinerary[idx];
                                            if (currentStop) {
                                                const log = logs[currentStop.store_id];
                                                if (log?.arrival_time) {
                                                    navigate('/driver/stop-wizard');
                                                } else {
                                                    navigate('/driver/transit');
                                                }
                                            }
                                        } else {
                                            setIsGroupDrawerOpen(true);
                                        }
                                    }}
                                    className="w-16 h-16 rounded-full bg-[#007bff] text-white flex items-center justify-center shadow-lg shadow-blue-500/40 active:scale-95 transition-all border-4 border-white mb-1"
                                >
                                    <Play size={24} fill="currentColor" />
                                </button>
                                <span className="text-[9px] font-black text-[#007bff] uppercase tracking-widest text-center">
                                    {status === 'in_progress' ? 'En Ruta' : status === 'completed' ? 'Finalizar' : 'Iniciar'}
                                </span>
                            </div>

                            <div className="flex-1 flex flex-col items-center justify-center gap-1 text-slate-300 opacity-40">
                                <CheckCircle2 className="w-6 h-6" />
                                <span className="text-[9px] font-black uppercase tracking-widest text-center">Éxito</span>
                            </div>

                            <button className="flex-1 flex flex-col items-center justify-center gap-1 text-slate-300">
                                <User className="w-6 h-6" />
                                <span className="text-[9px] font-black uppercase tracking-widest text-center">Perfil</span>
                            </button>
                        </motion.nav>
                    )}
                </AnimatePresence>

                {/* Drawer de Selección de Grupo */}
                <AnimatePresence>
                    {isGroupDrawerOpen && (
                        <>
                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsGroupDrawerOpen(false)}
                                className="absolute inset-0 bg-black/40 backdrop-blur-sm z-[70]"
                            />
                            <motion.div 
                                initial={{ y: '100%' }}
                                animate={{ y: 0 }}
                                exit={{ y: '100%' }}
                                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                                className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[40px] z-[80] p-8 pb-12 shadow-2xl"
                            >
                                <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-8" />
                                <div className="flex justify-between items-center mb-2">
                                    <h2 className="text-2xl font-black text-slate-900">Configurar Ruta</h2>
                                    <span className="text-[10px] font-black bg-blue-50 text-[#007bff] px-3 py-1 rounded-full uppercase tracking-widest">{selectedGroups.length} SELECCIONADOS</span>
                                </div>
                                <p className="text-sm text-slate-400 font-bold mb-8 uppercase tracking-widest">Zona: {driverCity || 'Buscando...'}</p>
                                
                                <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2 mb-8">
                                    {clusters
                                        .filter(c => !driverCity || c.tm?.city?.toLowerCase() === driverCity.toLowerCase())
                                        .map(cluster => (
                                        <button 
                                            key={cluster.id}
                                            onClick={() => toggleGroupSelection(cluster.id)}
                                            className={`w-full flex items-center justify-between p-5 rounded-3xl transition-all border ${
                                                selectedGroups.includes(cluster.id) 
                                                    ? 'bg-blue-50 border-[#007bff] shadow-md shadow-blue-500/10' 
                                                    : 'bg-slate-50 border-slate-100'
                                            } group`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                                                    selectedGroups.includes(cluster.id) 
                                                        ? 'bg-[#007bff] text-white' 
                                                        : 'bg-white shadow-sm text-slate-400'
                                                }`}>
                                                    <Play size={20} fill="currentColor" />
                                                </div>
                                                <div className="text-left">
                                                    <p className={`text-sm font-black transition-all uppercase ${
                                                        selectedGroups.includes(cluster.id) ? 'text-[#007bff]' : 'text-slate-900'
                                                    }`}>{cluster.name}</p>
                                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-1">{cluster.tm?.name}</p>
                                                </div>
                                            </div>
                                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                                selectedGroups.includes(cluster.id) 
                                                    ? 'bg-[#007bff] border-[#007bff]' 
                                                    : 'border-slate-200'
                                            }`}>
                                                {selectedGroups.includes(cluster.id) && <CheckCircle2 size={14} className="text-white" />}
                                            </div>
                                        </button>
                                    ))}
                                    
                                    {clusters.filter(c => !driverCity || c.tm?.city?.toLowerCase() === driverCity.toLowerCase()).length === 0 && (
                                        <div className="py-12 text-center">
                                            <p className="text-slate-400 font-bold uppercase text-[11px] tracking-widest">No hay grupos disponibles en tu zona</p>
                                        </div>
                                    )}
                                </div>

                                <button 
                                    onClick={confirmSelection}
                                    disabled={selectedGroups.length === 0}
                                    className="w-full h-16 bg-[#007bff] text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none"
                                >
                                    Iniciar Ruta Combinada
                                </button>
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>

                <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-[#007AFF]/5 to-transparent pointer-events-none z-0" />
            </div>
        </div>
    );
}
