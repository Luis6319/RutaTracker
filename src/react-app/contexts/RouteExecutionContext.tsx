import { createContext, useContext, useState, useEffect, useCallback, ReactNode, useMemo } from 'react';
import { useAuth } from './AuthContext';
import type { BuiltRoute, StopLog, InventoryItem, MTRDocumentation, SupplyCluster } from '../../shared/types';
import { supabase } from '../lib/supabase';

interface RouteExecutionState {
  activeRoute: BuiltRoute | null;
  selectedClusters: SupplyCluster[];
  currentStopIndex: number;
  completedStops: number[]; // store_ids
  status: 'idle' | 'in_progress' | 'completed';
  logs: Record<number, Partial<StopLog>>;
  start_time?: string;
  end_time?: string;
  timers: {
    estancia_start?: string;
    trayecto_start?: string;
    last_trayecto_duration?: number;
    last_estancia_duration?: number;
    odometer_start?: number;
  };
  currentOdometer?: number;
  storeInventories: Record<number, Record<string, number>>;
  vehicleLocation?: { lat: number; lng: number };
  lastHistoryId?: string;
}

interface RouteExecutionContextValue extends RouteExecutionState {
  onBoardInventory: any[];
  startJourney: (clusters: SupplyCluster[]) => void;
  registerArrival: (photoUrl: string) => Promise<void>;
  updateInventory: (storeId: number, type: 'picked_up' | 'dropped_off', items: InventoryItem[]) => void;
  updateMTR: (storeId: number, mtr: MTRDocumentation) => void;
  updateCollectionPhoto: (storeId: number, category: string, photoUrl: string) => void;
  updateDeliveryPhoto: (storeId: number, photoUrl: string) => void;
  updateCargoPhoto: (storeId: number, photoUrl: string) => void;
  updateBitacoraPhoto: (storeId: number, photoUrl: string) => void;
  updateStopNotes: (storeId: number, notes: string) => void;
  registerDeparture: (photoUrl: string, notes?: string) => Promise<void>;
  finalizeStoreInventories: (storeId: number) => void;
  setNextStop: (index: number) => void;
  skipStop: (storeId: number, reason: string) => void;
  resetJourney: (reason?: string) => void;
  calculateSummary: () => any;
  finalizeJourney: (driverData: any, vehicleData: any) => Promise<any>;
}

const STORAGE_KEY = 'rta_active_execution_v3'; // Incremented version to clear old cache

const RouteExecutionContext = createContext<RouteExecutionContextValue | null>(null);

export function RouteExecutionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<RouteExecutionState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.activeRoute && parsed.completedStops) {
            const currentStore = parsed.activeRoute.itinerary[parsed.currentStopIndex];
            if (currentStore && parsed.completedStops.includes(currentStore.store_id)) {
                const nextIdx = parsed.activeRoute.itinerary.findIndex((s: any) => !parsed.completedStops.includes(s.store_id));
                if (nextIdx !== -1) parsed.currentStopIndex = nextIdx;
            }
        }
        return parsed;
      } catch (e) {
        console.error('Failed to parse route execution state', e);
      }
    }
    return {
      activeRoute: null,
      selectedClusters: [],
      currentStopIndex: -1,
      completedStops: [],
      status: 'idle',
      logs: {},
      timers: {},
      storeInventories: {},
    };
  });

  useEffect(() => {
    if (state.status !== 'idle') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } else {
        localStorage.removeItem(STORAGE_KEY);
    }
  }, [state]);

  const fetchCurrentOdometer = useCallback(async (): Promise<number> => {
    try {
        const headers = {
            'Accept': 'application/json',
            'Authorization': 'Bearer SDBGAiEAyV96vP5euIYLfeJKtEtkc6o0SOVssnHN2OIcD78o-O8CIQCe1Ut7QuRitLWpJq0-ZRz6A31epuxm7uZGjiYXgCrAOHsiaSI6NDA0MzQxNjQ1MjM1MjcxMTI2NywidSI6MzU2NiwiZSI6IjIwMzAtMTItMzFUMDA6MDA6MDAuMDAwKzAwOjAwIn0'
        };
        const response = await fetch('https://server.traccar.org/api/positions', { headers });
        if (!response.ok) return state.currentOdometer || 0;
        const data = await response.json();
        const nissan = data.find((p: any) => String(p.deviceId) === "10949");
        if (nissan) {
            const baseKm = 167049;
            const currentKm = baseKm + ((nissan.attributes.totalDistance ?? 0) / 1000);
            const location = { lat: nissan.latitude, lng: nissan.longitude };
            setState(prev => ({ 
                ...prev, 
                currentOdometer: currentKm,
                vehicleLocation: location
            }));
            return currentKm;
        }
    } catch (e) {
        console.error('Error fetching odometer:', e);
    }
    return state.currentOdometer || 0;
  }, [state.currentOdometer]);

  useEffect(() => {
    if (state.status !== 'in_progress') return;
    fetchCurrentOdometer();
    const interval = setInterval(fetchCurrentOdometer, 30000);
    return () => clearInterval(interval);
  }, [state.status, fetchCurrentOdometer]);

  const startJourney = useCallback(async (clusters: SupplyCluster[]) => {
    let turn = 1;
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        let query = supabase
            .from('historial_rutas')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', today.toISOString());
            
        if (user?.id && (user?.driverName || user?.username)) {
            query = query.or(`driver_id.eq.${user.id},driver_name.eq."${user.driverName || user.username}"`);
        } else if (user?.id) {
            query = query.eq('driver_id', user.id);
        } else if (user?.driverName || user?.username) {
            query = query.eq('driver_name', user.driverName || user.username);
        }
        
        const { count } = await query;
        turn = (count || 0) + 1;
    } catch (e) {
        console.error('Error fetching turn:', e);
    }

    const clusterNames = clusters.map(c => c.name).join('-');
    const dateStr = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' });
    const routeName = `${clusterNames} ${dateStr} VUELTA ${turn}`;

    const tms = clusters.map(c => ({
        id: `stop-tm-${c.tm.id}`,
        type: 'ORIGEN' as const,
        name: c.tm.name,
        store_id: c.tm.id,
        determinant: c.tm.determinant_number,
        cluster_name: c.name,
        latitude: c.tm.latitude,
        longitude: c.tm.longitude
    }));

    const baes = clusters.flatMap(c => c.baes.map(b => ({
        id: `stop-bae-${b.id}`,
        type: 'DESTINO' as const,
        name: b.name,
        store_id: b.id,
        determinant: b.determinant_number,
        cluster_name: c.name,
        latitude: b.latitude,
        longitude: b.longitude
    })));

    const itinerary = [...tms, ...baes];
    
    const mockRoute: BuiltRoute = {
        route_id: `RT-${new Date().getTime()}`,
        name: routeName,
        group_refs: clusters.map(c => c.id),
        itinerary: itinerary as any,
        assignment: { driver_id: user?.id || null, vehicle_id: null },
        created_at: new Date().toISOString()
    };

    setState({
      activeRoute: mockRoute,
      selectedClusters: clusters,
      status: 'in_progress',
      currentStopIndex: 0,
      completedStops: [],
      start_time: new Date().toISOString(),
      logs: {},
      timers: {
        trayecto_start: new Date().toISOString()
      },
      storeInventories: {},
      lastHistoryId: undefined
    });
  }, [user]);

  const registerArrival = useCallback(async (photoUrl: string) => {
    if (!state.activeRoute) return;
    const currentStop = state.activeRoute.itinerary[state.currentStopIndex];
    if (!currentStop) return;

    const arrivalTime = new Date().toISOString();
    let trayectoDuration = 0;
    if (state.timers.trayecto_start) {
        trayectoDuration = Math.floor((new Date(arrivalTime).getTime() - new Date(state.timers.trayecto_start).getTime()) / 1000);
    }

    const odoEnd = await fetchCurrentOdometer();

    setState(prev => ({
      ...prev,
      logs: {
        ...prev.logs,
        [currentStop.store_id]: {
          ...prev.logs[currentStop.store_id],
          store_id: currentStop.store_id,
          arrival_time: arrivalTime,
          entry_photo_url: photoUrl,
          travel_duration_seconds: trayectoDuration,
          odometer_end: odoEnd
        },
      },
      timers: {
        ...prev.timers,
        estancia_start: arrivalTime,
        trayecto_start: undefined,
        last_trayecto_duration: trayectoDuration
      },
    }));
  }, [state.activeRoute, state.currentStopIndex, state.timers.trayecto_start, fetchCurrentOdometer]);

  const updateInventory = useCallback((storeId: number, type: 'picked_up' | 'dropped_off', items: InventoryItem[]) => {
    setState(prev => {
      const currentLog = prev.logs[storeId] || { store_id: storeId };
      return {
        ...prev,
        logs: { ...prev.logs, [storeId]: { ...currentLog, [type]: items } },
      };
    });
  }, []);

  const finalizeStoreInventories = useCallback((storeId: number) => {
    setState(prev => {
        const log = prev.logs[storeId];
        const stop = prev.activeRoute?.itinerary.find((s: any) => s.store_id === storeId);
        if (!log || !stop) return prev;
        const newStoreInvs = { ...prev.storeInventories };
        const storeInv = { ...(newStoreInvs[storeId] || { PAN: 0, TORTILLAS: 0, CARNES: 0 }) };
        if (stop.type === 'DESTINO') {
            (log.dropped_off || []).forEach((item: any) => { storeInv[item.category.toUpperCase()] = (storeInv[item.category.toUpperCase()] || 0) + (Number(item.count) || 0); });
            (log.picked_up || []).forEach((item: any) => { storeInv[item.category.toUpperCase()] = Math.max(0, (storeInv[item.category.toUpperCase()] || 0) - (Number(item.count) || 0)); });
        }
        return { ...prev, storeInventories: { ...newStoreInvs, [storeId]: storeInv } };
    });
  }, []);

  const registerDeparture = useCallback(async (photoUrl: string, notes?: string) => {
    if (!state.activeRoute) return;
    const currentStop = state.activeRoute.itinerary[state.currentStopIndex];
    if (!currentStop) return;

    const departureTime = new Date().toISOString();
    let estanciaDuration = 0;
    if (state.timers.estancia_start) {
        estanciaDuration = Math.floor((new Date(departureTime).getTime() - new Date(state.timers.estancia_start).getTime()) / 1000);
    }
    const odoStart = await fetchCurrentOdometer();

    setState(prev => {
      const nextCompletedStops = [...prev.completedStops, currentStop.store_id];
      const isFinished = nextCompletedStops.length >= prev.activeRoute!.itinerary.length;
      return {
        ...prev,
        completedStops: nextCompletedStops,
        currentStopIndex: isFinished ? prev.currentStopIndex : prev.currentStopIndex + 1,
        status: isFinished ? 'completed' : 'in_progress',
        logs: {
          ...prev.logs,
          [currentStop.store_id]: {
            ...prev.logs[currentStop.store_id],
            departure_time: departureTime,
            exit_photo_url: photoUrl,
            stop_duration_seconds: estanciaDuration,
            notes: notes || prev.logs[currentStop.store_id]?.notes,
            odometer_start: odoStart
          },
        },
        timers: {
          estancia_start: undefined,
          trayecto_start: isFinished ? undefined : departureTime,
          last_estancia_duration: estanciaDuration,
          odometer_start: isFinished ? undefined : odoStart
        },
        end_time: isFinished ? departureTime : prev.end_time,
      };
    });
  }, [state.activeRoute, state.currentStopIndex, state.timers.estancia_start, fetchCurrentOdometer]);

  const resetJourney = useCallback((reason?: string) => {
    if (reason || confirm('¿Estás seguro de finalizar y reiniciar? Se perderán todos los datos actuales.')) {
      localStorage.removeItem(STORAGE_KEY);
      setState({ 
        status: 'idle', activeRoute: null, selectedClusters: [], currentStopIndex: -1, 
        completedStops: [], logs: {}, timers: {}, storeInventories: {}, lastHistoryId: undefined,
        vehicleLocation: undefined, start_time: undefined, end_time: undefined
      });
    }
  }, []);

  const calculateSummary = useCallback(() => {
    const summary = {
      loaded: { PAN: 0, TORTILLAS: 0, CARNES: 0 } as Record<string, number>,
      delivered: { PAN: 0, TORTILLAS: 0, CARNES: 0 } as Record<string, number>,
      empties_recovered: 0,
      differences: { PAN: 0, TORTILLAS: 0, CARNES: 0 } as Record<string, number>
    };
    Object.values(state.logs).forEach(log => {
      (log.picked_up || []).forEach((item: any) => {
        if (item.is_full) summary.loaded[item.category] = (summary.loaded[item.category] || 0) + (Number(item.count) || 0);
        else summary.empties_recovered += (Number(item.count) || 0);
      });
      (log.dropped_off || []).forEach((item: any) => {
        if (item.is_full) summary.delivered[item.category] = (summary.delivered[item.category] || 0) + (Number(item.count) || 0);
      });
    });
    Object.keys(summary.loaded).forEach(cat => summary.differences[cat] = summary.loaded[cat] - summary.delivered[cat]);
    return summary;
  }, [state.logs]);

  const finalizeJourney = useCallback(async (driverData: any, vehicleData: any) => {
    if (state.lastHistoryId) {
        const hId = state.lastHistoryId;
        localStorage.removeItem(STORAGE_KEY);
        setState({ 
            status: 'idle', activeRoute: null, selectedClusters: [], currentStopIndex: -1, completedStops: [], 
            logs: {}, timers: {}, storeInventories: {}, lastHistoryId: undefined,
            vehicleLocation: undefined, start_time: undefined, end_time: undefined
        });
        return { id: hId };
    }

    const summary = calculateSummary();
    const historyId = `HIST-${Date.now()}`;
    const historyEntry: any = {
      id: historyId,
      active_route_id: state.activeRoute?.route_id,
      driver_id: driverData?.username || driverData?.id?.toString() || user?.username || user?.id?.toString(),
      driver_name: driverData?.driverName || driverData?.full_name || user?.driverName || user?.username,
      vehicle_id: vehicleData?.id?.toString(),
      vehicle_name: vehicleData?.unit_identifier || vehicleData?.economic_number || vehicleData?.name || ' Nissan NP300',
      start_time: state.start_time,
      end_time: state.end_time || new Date().toISOString(),
      completed_at: state.end_time || new Date().toISOString(),
      total_duration_seconds: state.start_time ? Math.floor((new Date(state.end_time || new Date()).getTime() - new Date(state.start_time).getTime()) / 1000) : 0,
      summary: { ...summary, route_name: state.activeRoute?.name },
      logs: Object.values(state.logs),
      itinerary: state.activeRoute?.itinerary,
      created_at: new Date().toISOString()
    };
    
    const { error } = await supabase.from('historial_rutas').insert([historyEntry]);
    if (!error) {
        localStorage.removeItem(STORAGE_KEY);
        setState({ 
            status: 'idle', activeRoute: null, selectedClusters: [], currentStopIndex: -1, completedStops: [], 
            logs: {}, timers: {}, storeInventories: {}, lastHistoryId: undefined,
            vehicleLocation: undefined, start_time: undefined, end_time: undefined
        });
        return historyEntry;
    }
    throw error;
  }, [state, calculateSummary, user]);

  useEffect(() => {
    const autoSave = async () => {
        if (state.status === 'completed' && state.activeRoute && !state.lastHistoryId && user) {
            const summary = calculateSummary();
            const historyId = `HIST-${Date.now()}`;

            // Fetch the vehicle currently assigned to this driver to record it permanently
            let vehicleNameSnapshot = 'Sin Registro';
            try {
                const { data: driverRow } = await supabase
                    .from('drivers')
                    .select('id')
                    .eq('driver_id', user.username)
                    .maybeSingle();
                
                if (driverRow?.id) {
                    const { data: assignments } = await supabase
                        .from('driver_vehicles')
                        .select('vehicles(*), is_primary')
                        .eq('driver_id', driverRow.id);
                    const primary = (assignments || []).find((a: any) => a.is_primary);
                    const v = (primary || (assignments || [])[0] as any)?.vehicles;
                    if (v) vehicleNameSnapshot = v.unit_identifier || v.economic_number || v.name || `${v.brand} ${v.model}`;
                }
            } catch (e) {
                console.warn('Could not fetch vehicle for autosave:', e);
            }

            const historyEntry: any = {
                id: historyId,
                active_route_id: state.activeRoute?.route_id,
                driver_id: user.username || user.id?.toString(),
                driver_name: user.driverName || user.username,
                vehicle_name: vehicleNameSnapshot,
                start_time: state.start_time,
                end_time: state.end_time || new Date().toISOString(),
                completed_at: state.end_time || new Date().toISOString(),
                total_duration_seconds: state.start_time ? Math.floor((new Date(state.end_time || new Date()).getTime() - new Date(state.start_time).getTime()) / 1000) : 0,
                summary: { ...summary, route_name: state.activeRoute?.name },
                logs: Object.values(state.logs),
                itinerary: state.activeRoute?.itinerary,
                created_at: new Date().toISOString(),
                is_autosaved: true
            };
            const { error } = await supabase.from('historial_rutas').insert([historyEntry]);
            if (!error) { setState(prev => ({ ...prev, lastHistoryId: historyId })); }
        }
    };
    autoSave();
  }, [state.status, state.activeRoute, state.lastHistoryId, calculateSummary, user]);

  const onBoardInventory = useMemo(() => {
    const base = [
      { category: 'PAN', count: 0, is_full: true, gels_count: 0 }, { category: 'PAN', count: 0, is_full: false, gels_count: 0 },
      { category: 'TORTILLAS', count: 0, is_full: true, gels_count: 0 }, { category: 'TORTILLAS', count: 0, is_full: false, gels_count: 0 },
      { category: 'CARNES', count: 0, is_full: true, gels_count: 0 }, { category: 'CARNES', count: 0, is_full: false, gels_count: 0 },
    ];
    if (!state.activeRoute) return base;
    state.activeRoute.itinerary.forEach((stop: any) => {
        const log = state.logs[stop.store_id];
        if (!log || log.skipped) return;
        (log.picked_up || []).forEach((item: any) => {
            const target = base.find(i => i.category === item.category && i.is_full === item.is_full);
            if (target) target.count += (Number(item.count) || 0);
        });
        (log.dropped_off || []).forEach((item: any) => {
            const target = base.find(i => i.category === item.category && i.is_full === item.is_full);
            if (target) target.count = Math.max(0, target.count - (Number(item.count) || 0));
        });
    });
    return base;
  }, [state.activeRoute, state.logs]);

  return (
    <RouteExecutionContext.Provider value={{
        ...state, onBoardInventory, startJourney, registerArrival, updateInventory,
        updateMTR: (sid, mtr) => setState(p => ({...p, logs: {...p.logs, [sid]: {...p.logs[sid], mtr}}})),
        updateCollectionPhoto: (sid, cat, url) => setState(p => ({...p, logs: {...p.logs, [sid]: {...p.logs[sid], collection_photos: {...p.logs[sid]?.collection_photos, [cat]: url}}}})),
        updateDeliveryPhoto: (sid, url) => setState(p => ({...p, logs: {...p.logs, [sid]: {...p.logs[sid], delivery_photo_url: url}}})),
        updateCargoPhoto: (sid, url) => setState(p => ({...p, logs: {...p.logs, [sid]: {...p.logs[sid], cargo_photo_url: url}}})),
        updateBitacoraPhoto: (sid, url) => setState(p => ({...p, logs: {...p.logs, [sid]: {...p.logs[sid], bitacora_photo_url: url}}})),
        updateStopNotes: (sid, notes) => setState(p => ({...p, logs: {...p.logs, [sid]: {...p.logs[sid], notes}}})),
        registerDeparture, finalizeStoreInventories, setNextStop: (idx) => setState(p => ({...p, currentStopIndex: idx})),
        skipStop: (sid, res) => setState(p => {
          const dep = new Date().toISOString();
          const upd = [...p.completedStops, sid];
          const isF = upd.length >= (p.activeRoute?.itinerary.length || 0);
          return {
            ...p, completedStops: upd, currentStopIndex: isF ? p.currentStopIndex : p.currentStopIndex + 1, status: isF ? 'completed' : 'in_progress',
            logs: { ...p.logs, [sid]: { ...p.logs[sid], store_id: sid, skipped: true, notes: `OMITIDA: ${res}`, departure_time: dep } },
            timers: { ...p.timers, estancia_start: undefined, trayecto_start: isF ? undefined : dep },
          };
        }),
        resetJourney, calculateSummary, finalizeJourney
    }}>
      {children}
    </RouteExecutionContext.Provider>
  );
}

export function useRouteExecution() {
  const context = useContext(RouteExecutionContext);
  if (!context) throw new Error('useRouteExecution must be used within a RouteExecutionProvider');
  return context;
}
