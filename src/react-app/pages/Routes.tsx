import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
    Plus, Trash2, Map as MapIcon, Layers, GripVertical,
    MapPin, X, ArrowRight, Settings2, ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- Interfaces ---
interface StoreData {
    id: number;
    name: string;
    type: 'TM' | 'BAE';
    city: string;
    state: string;
    determinant_number: string;
    latitude?: number | null;
    longitude?: number | null;
}

interface SupplyCluster {
    id: string;
    name: string;
    tm: StoreData;
    baes: StoreData[];
}

interface RouteStop {
    id: string; // "TM-04", "BAE-401"
    type: 'ORIGEN' | 'DESTINO';
    name: string;
    order?: number;
    // Internal reference
    store_id: number;
    determinant: string;
    latitude?: number | null;
    longitude?: number | null;
}

interface BuiltRoute {
    route_id: string;
    name: string;
    group_refs: string[];
    group_ref?: string; // TBD Fallback para rutas anteriores cargadas del LocalStorage
    itinerary: RouteStop[];
    assignment: {
        driver_id: string | null;
        unit_id: string | null;
    };
    created_at: string;
}

export default function RoutesPage() {
    const [activeTab, setActiveTab] = useState<'CLUSTERS' | 'ROUTES'>('CLUSTERS');
    const [stores, setStores] = useState<StoreData[]>([]);

    // Local Storage Data for the iOS Mockup
    const [clusters, setClusters] = useState<SupplyCluster[]>(() => {
        const saved = localStorage.getItem('rta_clusters');
        return saved ? JSON.parse(saved) : [];
    });
    const [routes, setRoutes] = useState<BuiltRoute[]>(() => {
        const saved = localStorage.getItem('rta_built_routes');
        return saved ? JSON.parse(saved) : [];
    });

    useEffect(() => {
        localStorage.setItem('rta_clusters', JSON.stringify(clusters));
    }, [clusters]);

    useEffect(() => {
        localStorage.setItem('rta_built_routes', JSON.stringify(routes));
    }, [routes]);

    useEffect(() => {
        const fetchStores = async () => {
            const { data } = await supabase.from('stores').select('*');
            if (data) setStores(data);
        };
        fetchStores();
    }, []);

    const tms = stores.filter(s => s.type === 'TM');
    const baes = stores.filter(s => s.type === 'BAE');

    // --- Cluster Builder State ---
    const [showClusterModal, setShowClusterModal] = useState(false);
    const [clusterName, setClusterName] = useState('');
    const [selectedTM, setSelectedTM] = useState<number | ''>('');
    const [selectedBAEs, setSelectedBAEs] = useState<number[]>([]);
    const [filterState, setFilterState] = useState('');
    const [filterCity, setFilterCity] = useState('');

    const uniqueStates = Array.from(new Set(stores.map(s => s.state))).sort();
    const availableCities = Array.from(new Set(stores.filter(s => !filterState || s.state === filterState).map(s => s.city))).sort();

    const assignedTMs = new Set(clusters.map(c => c.tm.id));
    const assignedBAEs = new Set(clusters.flatMap(c => c.baes.map(b => b.id)));

    const filteredTMs = tms.filter(t =>
        !assignedTMs.has(t.id) &&
        (!filterState || t.state === filterState) &&
        (!filterCity || t.city === filterCity)
    );

    const filteredBAEs = baes.filter(b =>
        !assignedBAEs.has(b.id) &&
        (!filterState || b.state === filterState) &&
        (!filterCity || b.city === filterCity)
    );

    const handleSaveCluster = () => {
        if (!clusterName || !selectedTM || selectedBAEs.length === 0) return alert('Completa todos los campos del clúster.');
        const tmObj = tms.find(t => t.id === Number(selectedTM));
        if (!tmObj) return;

        const newCluster: SupplyCluster = {
            id: `CLUSTER-${Date.now().toString().slice(-6)}`,
            name: clusterName,
            tm: tmObj,
            baes: baes.filter(b => selectedBAEs.includes(b.id))
        };
        setClusters([...clusters, newCluster]);
        setShowClusterModal(false);
        setClusterName(''); setSelectedTM(''); setSelectedBAEs([]);
    };

    const handleDeleteCluster = (id: string) => {
        if (confirm('¿Eliminar Grupo de Tiendas?')) {
            setClusters(clusters.filter(c => c.id !== id));
        }
    };

    // --- Route Builder / Editor State ---
    const [showRouteModal, setShowRouteModal] = useState(false);
    const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
    const [routeName, setRouteName] = useState('');
    const [selectedClusterIds, setSelectedClusterIds] = useState<string[]>([]);
    const [routeFilterState, setRouteFilterState] = useState('');
    const [routeFilterCity, setRouteFilterCity] = useState('');
    const [itinerary, setItinerary] = useState<RouteStop[]>([]);

    const clusterStates = Array.from(new Set(clusters.map(s => s.tm.state))).sort();
    const clusterCities = Array.from(new Set(clusters.filter(s => !routeFilterState || s.tm.state === routeFilterState).map(s => s.tm.city))).sort();

    const filteredClusters = clusters.filter(c =>
        (!routeFilterState || c.tm.state === routeFilterState) &&
        (!routeFilterCity || c.tm.city === routeFilterCity)
    );

    // Drag & Drop
    const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

    const updateItineraryFromClusters = (cIds: string[]) => {
        const selected = clusters.filter(c => cIds.includes(c.id));
        let newItinerary: RouteStop[] = [];

        selected.forEach((cl, gIdx) => {
            const origin: RouteStop = {
                id: `TM-${cl.tm.id}-${gIdx}`,
                type: 'ORIGEN',
                name: cl.tm.name,
                store_id: cl.tm.id,
                determinant: cl.tm.determinant_number,
                latitude: cl.tm.latitude,
                longitude: cl.tm.longitude
            };
            const dests: RouteStop[] = cl.baes.map((b, i) => ({
                id: `BAE-${b.id}-${gIdx}`,
                type: 'DESTINO',
                name: b.name,
                store_id: b.id,
                order: i + 1,
                determinant: b.determinant_number,
                latitude: b.latitude,
                longitude: b.longitude
            }));
            newItinerary = [...newItinerary, origin, ...dests];
        });
        setItinerary(newItinerary);
    };

    const toggleClusterSelection = (cId: string) => {
        const updated = selectedClusterIds.includes(cId)
            ? selectedClusterIds.filter(id => id !== cId)
            : [...selectedClusterIds, cId];
        setSelectedClusterIds(updated);
        updateItineraryFromClusters(updated);
    };

    const handleOpenEditRoute = (r: BuiltRoute) => {
        setEditingRouteId(r.route_id);
        setRouteName(r.name);
        setSelectedClusterIds(r.group_refs || (r.group_ref ? [r.group_ref] : []));
        setItinerary(r.itinerary);
        setRouteFilterState('');
        setRouteFilterCity('');
        setShowRouteModal(true);
    };

    const handleSaveRoute = () => {
        if (!routeName || selectedClusterIds.length === 0 || itinerary.length < 2) return alert('Datos de ruta incompletos.');

        const finalItinerary = itinerary.map((stop, i) => {
            const out: any = { 
                ...stop,
                id: stop.id, 
                type: stop.type, 
                name: stop.name,
                latitude: (stop as any).latitude,
                longitude: (stop as any).longitude
            };
            if (stop.type === 'DESTINO') { out.order = i; }
            return out;
        });

        const newRoute: BuiltRoute = {
            route_id: `RT-${Date.now().toString().slice(-4)}`,
            name: routeName,
            group_refs: selectedClusterIds,
            itinerary: finalItinerary,
            assignment: {
                driver_id: null,
                unit_id: null
            },
            created_at: new Date().toISOString()
        };

        if (editingRouteId) {
            newRoute.route_id = editingRouteId;
            setRoutes(routes.map(r => r.route_id === editingRouteId ? newRoute : r));
        } else {
            setRoutes([newRoute, ...routes]);
        }

        setShowRouteModal(false);
        setEditingRouteId(null);
        setRouteName(''); setSelectedClusterIds([]); setItinerary([]);
    };

    // Drag and Drop reordering logic for itinerary
    const handleDragStart = (e: React.DragEvent, index: number) => {
        setDraggedIdx(index);
        e.dataTransfer.effectAllowed = 'move';
        // Add a class temporarily to ghost image
        const target = e.target as HTMLElement;
        const rect = target.getBoundingClientRect();
        e.dataTransfer.setDragImage(target, rect.width - 20, rect.height / 2);
    };

    const handleDragEnter = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedIdx === null || draggedIdx === index) return;

        const newItin = [...itinerary];
        const draggedItem = newItin[draggedIdx];
        newItin.splice(draggedIdx, 1);
        newItin.splice(index, 0, draggedItem);

        setDraggedIdx(index);
        setItinerary(newItin);
    };

    return (
        <div className="min-h-full bg-[#F2F2F7] font-sans pb-12">

            {/* iOS Top Nav / Header */}
            <div className="bg-white/70 backdrop-blur-xl border-b-[0.5px] border-black/5 sticky top-0 z-30 px-6 py-4 flex justify-between items-center shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
                <div>
                    <h1 className="text-[28px] font-bold tracking-tight text-[#1C1C1E] leading-tight">Itinerarios y Clústeres</h1>
                    <p className="text-[13px] text-gray-500 font-medium">Arquitectura de Suministro</p>
                </div>

                {/* Segmented Control iOS */}
                <div className="bg-[#E5E5EA] p-1 rounded-lg flex items-center shadow-inner">
                    <button
                        onClick={() => setActiveTab('CLUSTERS')}
                        className={`px-5 py-1.5 rounded-md text-[14px] font-semibold transition-all ${activeTab === 'CLUSTERS' ? 'bg-white text-[#1C1C1E] shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        Grupos de Tiendas
                    </button>
                    <button
                        onClick={() => setActiveTab('ROUTES')}
                        className={`px-5 py-1.5 rounded-md text-[14px] font-semibold transition-all ${activeTab === 'ROUTES' ? 'bg-white text-[#1C1C1E] shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        Constructor de Rutas
                    </button>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-6 pt-8">

                {activeTab === 'CLUSTERS' && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="flex justify-between items-end">
                            <h2 className="text-[20px] font-bold text-[#1C1C1E]">Catálogo de Grupos</h2>
                            <button
                                onClick={() => {
                                    setClusterName(''); setSelectedTM(''); setSelectedBAEs([]);
                                    setFilterState(''); setFilterCity('');
                                    setShowClusterModal(true);
                                }}
                                className="bg-[#007AFF] hover:bg-[#0066D6] text-white px-5 py-2 rounded-full text-[14px] font-semibold flex items-center gap-2 shadow-sm transition-transform active:scale-95"
                            >
                                <Plus className="w-4 h-4" /> Crear Grupo
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {clusters.length === 0 ? (
                                <div className="col-span-full py-16 text-center text-gray-400">Ningún grupo creado todavía.</div>
                            ) : clusters.map(c => (
                                <div key={c.id} className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border-[0.5px] border-black/5 shadow-[0_8px_30px_rgba(0,0,0,0.04)] relative group">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="bg-[#007AFF]/10 p-2.5 rounded-xl text-[#007AFF]">
                                            <Layers className="w-5 h-5" />
                                        </div>
                                        <button onClick={() => handleDeleteCluster(c.id)} className="w-7 h-7 rounded-full bg-black/5 text-gray-400 hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-tight">{c.name}</h3>
                                    <p className="text-[12px] text-gray-500 mb-4 font-mono">{c.id}</p>

                                    <div className="bg-[#F2F2F7] rounded-xl p-3 mb-3 border-[0.5px] border-black/5">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Tienda Madre</span>
                                        <div className="flex items-center gap-2 text-[#1C1C1E] text-[14px] font-semibold">
                                            <MapPin className="w-3.5 h-3.5 text-[#007AFF]" /> {c.tm.name}
                                        </div>
                                    </div>

                                    <div>
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2 pl-1">Destinos Incluidos</span>
                                        <div className="flex flex-wrap gap-2">
                                            {c.baes.map(b => (
                                                <span key={b.id} className="bg-white border-[0.5px] border-black/10 text-[#1C1C1E] text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
                                                    {b.name}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {activeTab === 'ROUTES' && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="flex justify-between items-end">
                            <div>
                                <h2 className="text-[20px] font-bold text-[#1C1C1E]">Rutas Generadas</h2>
                                <p className="text-[13px] text-gray-500 font-medium">Sistemas en estado Pendiente de Asignación</p>
                            </div>
                            <button
                                onClick={() => setShowRouteModal(true)}
                                className="bg-[#007AFF] hover:bg-[#0066D6] text-white px-5 py-2 rounded-full text-[14px] font-semibold flex items-center gap-2 shadow-sm transition-transform active:scale-95"
                            >
                                <Plus className="w-4 h-4" /> Construir Ruta
                            </button>
                        </div>

                        <div className="space-y-4">
                            {routes.length === 0 ? (
                                <div className="py-16 text-center text-gray-400">Aún no has generado ninguna ruta.</div>
                            ) : routes.map(r => (
                                <div key={r.route_id} className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border-[0.5px] border-black/5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5 transition-transform hover:-translate-y-0.5">
                                    <div className="flex items-start gap-4">
                                        <div className="w-12 h-12 rounded-[14px] bg-[#007AFF]/10 flex items-center justify-center shrink-0">
                                            <MapIcon className="w-6 h-6 text-[#007AFF]" />
                                        </div>
                                        <div>
                                            <h3 className="text-[18px] font-bold text-[#1C1C1E]">{r.name}</h3>
                                            <div className="flex items-center gap-3 mt-1 text-[13px] text-gray-500 font-medium">
                                                <span className="bg-[#F2F2F7] px-2 py-0.5 rounded-md font-mono text-[#007AFF]">{r.route_id}</span>
                                                <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {(r.group_refs || (r.group_ref ? [r.group_ref] : [])).length} {(r.group_refs || (r.group_ref ? [r.group_ref] : [])).length === 1 ? 'Grupo' : 'Grupos'}</span>
                                                <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-orange-500" /> Pendiente de Asignación</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 text-[14px] font-semibold text-gray-600 bg-[#F2F2F7] border border-black/5 rounded-xl py-2 px-4">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 uppercase">TIENDA MADRE</span>
                                            <span className="text-[#007AFF]">{r.itinerary.find(i => i.type === 'ORIGEN')?.name}</span>
                                        </div>
                                        <ArrowRight className="w-4 h-4 text-gray-300 mx-2" />
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 uppercase">DESTINOS</span>
                                            <span className="text-[#1C1C1E]">{r.itinerary.filter(i => i.type === 'DESTINO').length} BAEs</span>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <button onClick={() => handleOpenEditRoute(r)} className="w-8 h-8 rounded-full hover:bg-[#007AFF]/10 text-gray-400 hover:text-[#007AFF] flex items-center justify-center transition-colors">
                                            <Settings2 className="w-4 h-4" />
                                        </button>
                                        <button onClick={() => setRoutes(routes.filter(rt => rt.route_id !== r.route_id))} className="w-8 h-8 rounded-full hover:bg-red-50 text-gray-400 hover:text-red-500 flex items-center justify-center transition-colors">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </div>

            {/* --- Modals --- */}
            <AnimatePresence>
                {showClusterModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-[#F2F2F7] rounded-3xl w-full max-w-lg shadow-[0_20px_60px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col max-h-[90vh]">

                            <div className="bg-white px-5 py-4 flex justify-between items-center border-b border-black/5">
                                <h3 className="text-[17px] font-bold text-[#1C1C1E]">Nuevo Grupo de Tiendas</h3>
                                <button onClick={() => setShowClusterModal(false)} className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-gray-500"><X className="w-4 h-4" /></button>
                            </div>

                            <div className="p-5 overflow-y-auto flex-1 space-y-5">
                                <div className="space-y-2">
                                    <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider pl-1">Nombre del Grupo</label>
                                    <input type="text" value={clusterName} onChange={e => setClusterName(e.target.value)} placeholder="Ej. Cluster Central" className="w-full bg-white border-black/5 rounded-xl px-4 py-3 text-[15px] font-medium focus:ring-2 focus:ring-[#007AFF]/20 transition-shadow outline-none shadow-sm" />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider pl-1">Estado</label>
                                        <select value={filterState} onChange={e => { setFilterState(e.target.value); setFilterCity(''); }} className="w-full bg-white border-black/5 rounded-xl px-4 py-3 text-[15px] font-medium outline-none shadow-sm text-[#1C1C1E]">
                                            <option value="">Todos los Estados</option>
                                            {uniqueStates.map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider pl-1">Ciudad</label>
                                        <select value={filterCity} onChange={e => setFilterCity(e.target.value)} disabled={!filterState} className="w-full bg-white border-black/5 rounded-xl px-4 py-3 text-[15px] font-medium outline-none shadow-sm text-[#1C1C1E] disabled:opacity-50">
                                            <option value="">Todas las Ciudades</option>
                                            {availableCities.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider pl-1">Seleccionar Origen (TM)</label>
                                    <select value={selectedTM} onChange={e => setSelectedTM(Number(e.target.value))} className="w-full bg-white border-black/5 rounded-xl px-4 py-3 text-[15px] font-medium outline-none shadow-sm text-[#1C1C1E]">
                                        <option value="">Selecciona una Tienda Madre...</option>
                                        {filteredTMs.map(t => <option key={t.id} value={t.id}>{t.name} (Det: {t.determinant_number})</option>)}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider pl-1 flex justify-between">
                                        Elegir Destinos (BAEs) <span className="text-[#007AFF]">{selectedBAEs.length} Seleccionados</span>
                                    </label>
                                    <div className="bg-white rounded-2xl border border-black/5 overflow-hidden shadow-sm max-h-[250px] overflow-y-auto">
                                        {filteredBAEs.length === 0 ? (
                                            <div className="p-4 text-center text-[13px] text-gray-400 font-medium">No hay BAEs en esta ubicación</div>
                                        ) : filteredBAEs.map((b, i) => (
                                            <label key={b.id} className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${i !== filteredBAEs.length - 1 ? 'border-b border-black/5' : ''} ${selectedBAEs.includes(b.id) ? 'bg-[#007AFF]/5' : 'hover:bg-gray-50'}`}>
                                                <input type="checkbox" checked={selectedBAEs.includes(b.id)} onChange={(e) => {
                                                    if (e.target.checked) setSelectedBAEs([...selectedBAEs, b.id]);
                                                    else setSelectedBAEs(selectedBAEs.filter(id => id !== b.id));
                                                }} className="w-5 h-5 rounded-full border-gray-300 text-[#007AFF] focus:ring-[#007AFF]/20" />
                                                <div>
                                                    <span className={`block text-[14px] font-semibold ${selectedBAEs.includes(b.id) ? 'text-[#007AFF]' : 'text-[#1C1C1E]'}`}>{b.name}</span>
                                                    <span className="block text-[11px] text-gray-400">Det: {b.determinant_number} · {b.city}</span>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-4 border-t border-black/5">
                                <button onClick={handleSaveCluster} className="w-full bg-[#007AFF] text-white font-bold py-3.5 rounded-xl shadow-[0_4px_14px_rgba(0,122,255,0.3)] hover:opacity-90 transition-opacity active:scale-[0.98]">
                                    Guardar Grupo ID
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showRouteModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-[#F2F2F7] rounded-3xl w-full max-w-2xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col max-h-[90vh]">

                            <div className="bg-white px-5 py-4 flex justify-between items-center border-b border-black/5">
                                <h3 className="text-[17px] font-bold text-[#1C1C1E]">Constructor de Ruta</h3>
                                <button onClick={() => setShowRouteModal(false)} className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-gray-500"><X className="w-4 h-4" /></button>
                            </div>

                            <div className="p-5 overflow-y-auto flex-1 flex flex-col md:flex-row gap-6">
                                {/* Left Settings */}
                                <div className="space-y-4 flex-1">
                                    <div className="space-y-2">
                                        <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider pl-1">Identificador de Vuelo</label>
                                        <input type="text" value={routeName} onChange={e => setRouteName(e.target.value)} placeholder="Ej. Ruta Centro 01" className="w-full bg-white border-black/5 rounded-xl px-4 py-3 text-[15px] font-medium outline-none shadow-sm text-[#1C1C1E] focus:ring-2 focus:ring-[#007AFF]/20" />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-2">
                                            <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider pl-1">Estado</label>
                                            <select value={routeFilterState} onChange={e => { setRouteFilterState(e.target.value); setRouteFilterCity(''); }} className="w-full bg-white border-black/5 rounded-xl px-4 py-3 text-[14px] font-medium outline-none shadow-sm text-[#1C1C1E]">
                                                <option value="">Todos los Estados</option>
                                                {clusterStates.map(s => <option key={s} value={s}>{s}</option>)}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider pl-1">Ciudad</label>
                                            <select value={routeFilterCity} onChange={e => setRouteFilterCity(e.target.value)} disabled={!routeFilterState} className="w-full bg-white border-black/5 rounded-xl px-4 py-3 text-[14px] font-medium outline-none shadow-sm text-[#1C1C1E] disabled:opacity-50">
                                                <option value="">Todas las Ciudades</option>
                                                {clusterCities.map(c => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[12px] font-bold text-[#007AFF] uppercase tracking-wider pl-1 flex justify-between">
                                            1. Seleccionar Grupos <span className="text-[#007AFF]">{selectedClusterIds.length} Sel.</span>
                                        </label>
                                        <div className="bg-white rounded-2xl border border-black/5 overflow-hidden shadow-sm max-h-[220px] overflow-y-auto">
                                            {filteredClusters.length === 0 ? (
                                                <div className="p-4 text-center text-[13px] text-gray-400 font-medium">No hay grupos en esta ubicación</div>
                                            ) : filteredClusters.map((c, i) => (
                                                <label key={c.id} className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${i !== filteredClusters.length - 1 ? 'border-b border-black/5' : ''} ${selectedClusterIds.includes(c.id) ? 'bg-[#007AFF]/5' : 'hover:bg-gray-50'}`}>
                                                    <input type="checkbox" checked={selectedClusterIds.includes(c.id)} onChange={() => toggleClusterSelection(c.id)} className="w-5 h-5 rounded-full border-gray-300 text-[#007AFF] focus:ring-[#007AFF]/20" />
                                                    <div>
                                                        <span className={`block text-[14px] font-semibold ${selectedClusterIds.includes(c.id) ? 'text-[#007AFF]' : 'text-[#1C1C1E]'}`}>{c.name}</span>
                                                        <span className="block text-[11px] text-gray-400 font-medium">TM: {c.tm.name} · {c.baes.length} BAEs</span>
                                                    </div>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Right Itinerary Canvas */}
                                <div className="flex-1 flex flex-col bg-white rounded-2xl border border-black/5 shadow-sm p-4 overflow-hidden relative">
                                    <label className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-3">2. Visualizador / Orden final</label>

                                    {!selectedClusterIds.length ? (
                                        <div className="flex-1 border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center text-[12px] font-medium text-gray-400 text-center px-4">
                                            Selecciona uno o más grupos para interactuar con la ruta
                                        </div>
                                    ) : (
                                        <div className="flex-1 overflow-y-auto space-y-2 relative pr-1">
                                            {/* Apple Native Path Line */}
                                            {itinerary.length > 1 && (
                                                <div className="absolute left-[33px] top-6 bottom-6 w-[2px] bg-gray-100 z-0" />
                                            )}

                                            {itinerary.map((stop, i) => (
                                                <div
                                                    key={stop.store_id}
                                                    className={`relative z-10 flex items-center gap-3 p-3 rounded-xl border transition-all ${draggedIdx === i ? 'opacity-30 scale-95' : 'opacity-100'} ${stop.type === 'ORIGEN' ? 'bg-[#007AFF]/5 border-[#007AFF]/20' : 'bg-white border-black/10 shadow-[0_2px_8px_rgba(0,0,0,0.04)] cursor-grab active:cursor-grabbing'}`}
                                                    draggable={stop.type !== 'ORIGEN'}
                                                    onDragStart={e => handleDragStart(e, i)}
                                                    onDragEnter={e => handleDragEnter(e, i)}
                                                    onDragEnd={() => setDraggedIdx(null)}
                                                    onDragOver={e => e.preventDefault()}
                                                >
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 font-bold text-[13px] shadow-sm ${stop.type === 'ORIGEN' ? 'bg-[#007AFF]' : 'bg-[#1C1C1E]'}`}>
                                                        {stop.type === 'ORIGEN' ? <MapPin className="w-4 h-4" /> : i}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h4 className={`text-[14px] font-bold truncate leading-tight ${stop.type === 'ORIGEN' ? 'text-[#007AFF]' : 'text-[#1C1C1E]'}`}>{stop.name}</h4>
                                                        <p className="text-[11px] text-gray-400 mt-0.5 font-medium">{stop.type} - #{stop.determinant}</p>
                                                    </div>
                                                    {stop.type !== 'ORIGEN' && (
                                                        <GripVertical className="w-4 h-4 text-gray-300" />
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                            </div>

                            <div className="bg-white p-4 border-t border-black/5">
                                <button onClick={handleSaveRoute} className="w-full bg-[#007AFF] text-white font-bold py-3.5 rounded-xl shadow-[0_4px_14px_rgba(0,122,255,0.3)] hover:opacity-90 transition-opacity active:scale-[0.98]">
                                    Guardar Constructor JSON
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

        </div >
    );
}
