import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Search, X, MapPin, Layers, Crosshair, ChevronRight, Loader2 } from 'lucide-react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const MAP_DARK_STYLE = [
    { elementType: "geometry", stylers: [{ color: "#242f3e" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
    { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
    { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#263c3f" }] },
    { featureType: "poi.park", elementType: "labels.text.fill", stylers: [{ color: "#6b9a76" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#38414e" }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#212a37" }] },
    { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#9ca5b3" }] },
    { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#746855" }] },
    { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#1f2835" }] },
    { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#f3d19c" }] },
    { featureType: "transit", elementType: "geometry", stylers: [{ color: "#2f3948" }] },
    { featureType: "transit.station", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#17263c" }] },
    { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#515c6d" }] },
    { featureType: "water", elementType: "labels.text.stroke", stylers: [{ color: "#17263c" }] },
];

// ── SVG icon HTML ──────────────────────────────────────────────────────────────
const warehouseSVG = (c: string, w = 30) => `
<svg width="${w}" height="${w}" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="15" cy="15" r="15" fill="${c}"/>
  <path d="M7 14 L15 7 L23 14" fill="white" opacity="0.95"/>
  <rect x="8" y="14" width="14" height="9" fill="white" opacity="0.95"/>
  <rect x="12" y="17" width="6" height="6" rx="0.5" fill="${c}"/>
  <rect x="9" y="15.5" width="2.5" height="2.5" rx="0.3" fill="${c}" opacity="0.8"/>
  <rect x="18.5" y="15.5" width="2.5" height="2.5" rx="0.3" fill="${c}" opacity="0.8"/>
</svg>`;

const storeSVG = (c: string, w = 30) => `
<svg width="${w}" height="${w}" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="15" cy="15" r="15" fill="${c}"/>
  <path d="M6 13 Q15 8.5 24 13 L24 14 L6 14 Z" fill="white" opacity="0.92"/>
  <rect x="6" y="14" width="18" height="9" rx="0.5" fill="white" opacity="0.92"/>
  <rect x="12" y="17" width="5.5" height="6" rx="0.5" fill="${c}"/>
  <rect x="7.5" y="15.5" width="3.5" height="3" rx="0.3" fill="${c}" opacity="0.75"/>
  <rect x="19" y="15.5" width="3.5" height="3" rx="0.3" fill="${c}" opacity="0.75"/>
</svg>`;

const getMarkerIcon = (type: 'TM' | 'BAE') => {
    const isTM = type === 'TM';
    const color = isTM ? '#34C759' : '#007AFF';
    const svg = isTM ? warehouseSVG(color) : storeSVG(color);
    return {
        url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
        anchor: typeof google !== 'undefined' ? new google.maps.Point(15, 15) : undefined,
        scaledSize: typeof google !== 'undefined' ? new google.maps.Size(30, 30) : undefined
    };
};

// ── Types ──────────────────────────────────────────────────────────────────────
interface StoreData {
    id: number; name: string; type: 'TM' | 'BAE';
    determinant_number: string; address: string;
    city: string; state: string;
    latitude?: number | null; longitude?: number | null;
}
interface RouteOption { id: number; name: string; }

// ── Main Component ─────────────────────────────────────────────────────────────
export default function MapView() {
    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: GOOGLE_MAPS_API_KEY,
        libraries: ['places'] as any
    });

    const [map, setMap] = useState<google.maps.Map | null>(null);
    const [stores, setStores] = useState<StoreData[]>([]);
    const [routes, setRoutes] = useState<RouteOption[]>([]);
    const [showLabels] = useState(true);
    const [selectedRoute, setSelectedRoute] = useState<number | null>(null);
    const [routeStoreIds, setRouteStoreIds] = useState<Set<number>>(new Set());
    const [loadingRoute, setLoadingRoute] = useState(false);
    const [activeStore, setActiveStore] = useState<StoreData | null>(null);

    const [query, setQuery] = useState('');
    const [filterType, setFilterType] = useState<'ALL' | 'TM' | 'BAE'>('ALL');
    const [filterState, setFilterState] = useState('');
    const [filterCity, setFilterCity] = useState('');

    const [isDark, setIsDark] = useState(document.documentElement.classList.contains('dark'));
    useEffect(() => {
        const obs = new MutationObserver(() =>
            setIsDark(document.documentElement.classList.contains('dark')));
        obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => obs.disconnect();
    }, []);

    // ── Fetch data ────────────────────────────────────────────────────────────
    useEffect(() => {
        supabase.from('stores')
            .select('id,name,type,determinant_number,address,city,state,latitude,longitude')
            .order('name')
            .then(({ data }) => { setStores((data || []) as StoreData[]); });

        supabase.from('routes').select('id,name').order('name')
            .then(({ data }) => setRoutes((data || []) as RouteOption[]));
    }, []);

    const handleRouteChange = useCallback(async (routeId: number | null) => {
        setSelectedRoute(routeId);
        if (!routeId) { setRouteStoreIds(new Set()); return; }
        setLoadingRoute(true);
        const { data } = await supabase.from('route_stops').select('store_id').eq('route_id', routeId);
        setRouteStoreIds(new Set((data || []).map((r: any) => r.store_id)));
        setLoadingRoute(false);
    }, []);

    const uniqueStates = useMemo(() => Array.from(new Set(stores.map(s => s.state))).sort(), [stores]);
    const availableCities = useMemo(() =>
        Array.from(new Set(stores.filter(s => !filterState || s.state === filterState).map(s => s.city))).sort(),
        [stores, filterState]);

    const filtered = useMemo(() => {
        let list = stores;
        if (selectedRoute && routeStoreIds.size) list = list.filter(s => routeStoreIds.has(s.id));
        return list.filter(s => {
            const q = query.toLowerCase();
            return (!q || s.name.toLowerCase().includes(q) || s.determinant_number.includes(q))
                && (filterType === 'ALL' || s.type === filterType)
                && (!filterState || s.state === filterState)
                && (!filterCity || s.city === filterCity);
        });
    }, [stores, selectedRoute, routeStoreIds, query, filterType, filterState, filterCity]);

    const geoStores = useMemo(() => filtered.filter(s => s.latitude && s.longitude), [filtered]);
    const noGeoCount = filtered.length - geoStores.length;
    const activeFilters = (query ? 1 : 0) + (filterType !== 'ALL' ? 1 : 0) + (filterState ? 1 : 0) + (filterCity ? 1 : 0) + (selectedRoute ? 1 : 0);

    const handleReset = () => {
        if (!map) return;
        if (geoStores.length) {
            const bounds = new google.maps.LatLngBounds();
            geoStores.forEach(s => bounds.extend({ lat: s.latitude!, lng: s.longitude! }));
            map.fitBounds(bounds, { bottom: 60, left: 60, right: 60, top: 60 });
        } else {
            map.setCenter({ lat: 23.6345, lng: -102.5528 });
            map.setZoom(5);
        }
    };

    const clearFilters = () => {
        setQuery(''); setFilterType('ALL'); setFilterState(''); setFilterCity('');
        setSelectedRoute(null); setRouteStoreIds(new Set());
    };

    const onLoad = useCallback((m: google.maps.Map) => {
        setMap(m);
        if (geoStores.length) {
            const bounds = new google.maps.LatLngBounds();
            geoStores.forEach(s => bounds.extend({ lat: s.latitude!, lng: s.longitude! }));
            m.fitBounds(bounds);
        }
    }, [geoStores]);

    const handleQuery = (val: string) => {
        setQuery(val);
        if (val.length >= 2) {
            const match = stores.find(s =>
                s.name.toLowerCase().includes(val.toLowerCase()) || s.determinant_number.includes(val));
            if (match?.latitude && match?.longitude) {
                map?.panTo({ lat: match.latitude, lng: match.longitude });
                map?.setZoom(15);
                setActiveStore(match);
            }
        }
    };

    const selectedRouteName = routes.find(r => r.id === selectedRoute)?.name ?? '';

    if (!isLoaded) return (
        <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-[#007AFF]" />
        </div>
    );

    return (
        <div className="flex flex-col h-[calc(100vh-3.5rem)] -m-6">

            {/* ── Toolbar ─────────────────────────────────────────── */}
            <div className="flex-none px-4 py-2 flex flex-wrap items-center gap-2 z-10"
                style={{ backgroundColor: 'var(--color-card)', borderBottom: '1px solid var(--color-separator)', backdropFilter: 'blur(12px)' }}>

                {/* Search */}
                <div className="relative flex-1 min-w-[170px] max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: 'var(--color-secondary)' }} />
                    <input type="text" value={query} onChange={e => handleQuery(e.target.value)}
                        placeholder="Tienda o determinante..."
                        className="w-full pl-8 pr-7 py-1.5 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                        style={{ backgroundColor: 'var(--color-surface)', border: '1.5px solid var(--color-separator)', color: 'var(--color-text)' }} />
                    {query && (
                        <button onClick={() => { setQuery(''); handleReset(); }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#8E8E93] text-white flex items-center justify-center">
                            <X className="w-2.5 h-2.5" />
                        </button>
                    )}
                </div>

                <div className="relative">
                    <select value={selectedRoute ?? ''} onChange={e => handleRouteChange(e.target.value ? Number(e.target.value) : null)}
                        className="pl-3 pr-6 py-1.5 rounded-2xl text-xs font-semibold focus:outline-none appearance-none"
                        style={{ backgroundColor: selectedRoute ? '#007AFF' : 'var(--color-surface)', color: selectedRoute ? '#fff' : 'var(--color-secondary)', border: '1px solid var(--color-separator)', minWidth: 130 }}>
                        <option value="">Todas las rutas</option>
                        {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                    <ChevronRight className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 rotate-90 pointer-events-none"
                        style={{ color: selectedRoute ? '#fff' : 'var(--color-secondary)' }} />
                </div>

                <div className="w-px h-5" style={{ backgroundColor: 'var(--color-separator)' }} />

                {(['ALL', 'TM', 'BAE'] as const).map(t => (
                    <button key={t} onClick={() => setFilterType(t)}
                        className="px-2.5 py-1 rounded-full text-xs font-bold transition-all"
                        style={filterType === t
                            ? { backgroundColor: t === 'TM' ? '#34C759' : t === 'BAE' ? '#007AFF' : '#636366', color: '#fff' }
                            : { backgroundColor: 'var(--color-surface)', color: 'var(--color-secondary)', border: '1px solid var(--color-separator)' }
                        }>
                        {t === 'ALL' ? 'Todas' : t === 'TM' ? '🏭 TM' : '🏪 BAE'}
                    </button>
                ))}

                <select value={filterState} onChange={e => { setFilterState(e.target.value); setFilterCity(''); }}
                    className="px-2.5 py-1.5 rounded-2xl text-xs font-semibold focus:outline-none"
                    style={{ backgroundColor: filterState ? '#007AFF' : 'var(--color-surface)', color: filterState ? '#fff' : 'var(--color-secondary)', border: '1px solid var(--color-separator)' }}>
                    <option value="">Estado...</option>
                    {uniqueStates.map(s => <option key={s} value={s}>{s}</option>)}
                </select>

                <select value={filterCity} onChange={e => setFilterCity(e.target.value)} disabled={!filterState}
                    className="px-2.5 py-1.5 rounded-2xl text-xs font-semibold focus:outline-none disabled:opacity-40"
                    style={{ backgroundColor: filterCity ? '#007AFF' : 'var(--color-surface)', color: filterCity ? '#fff' : 'var(--color-secondary)', border: '1px solid var(--color-separator)' }}>
                    <option value="">Ciudad...</option>
                    {availableCities.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <div className="flex items-center gap-2 ml-auto">
                    {loadingRoute && <span className="text-[10px] text-[#007AFF] font-semibold animate-pulse">Cargando ruta...</span>}
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-secondary)' }}>
                        <span style={{ color: 'var(--color-text)' }}>{geoStores.length}</span> pines
                        {noGeoCount > 0 && <span className="ml-1 text-[#FF9F0A]">· {noGeoCount} sin coords</span>}
                    </span>
                    {activeFilters > 0 && (
                        <button onClick={clearFilters} className="px-2 py-1 rounded-full text-xs font-bold text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors">
                            Limpiar ({activeFilters})
                        </button>
                    )}
                </div>
            </div>

            {selectedRoute && (
                <div className="flex-none flex items-center gap-2 px-5 py-1.5 text-xs font-semibold"
                    style={{ backgroundColor: 'rgba(0,122,255,0.08)', borderBottom: '1px solid rgba(0,122,255,0.15)', color: '#007AFF' }}>
                    <MapPin className="w-3.5 h-3.5" />
                    Ruta activa: <span className="font-black">{selectedRouteName}</span>
                    <span className="font-normal" style={{ color: 'var(--color-secondary)' }}>
                        — {geoStores.filter(s => s.type === 'TM').length} 🏭 TM · {geoStores.filter(s => s.type === 'BAE').length} 🏪 BAE
                    </span>
                </div>
            )}

            <div className="flex-1 relative">
                <GoogleMap
                    mapContainerStyle={{ width: '100%', height: '100%' }}
                    center={{ lat: 23.6345, lng: -102.5528 }}
                    zoom={5}
                    onLoad={onLoad}
                    options={{
                        styles: isDark ? MAP_DARK_STYLE : [],
                        disableDefaultUI: true,
                        zoomControl: false,
                        gestureHandling: 'greedy'
                    }}
                >
                    {geoStores.map(store => (
                        <Marker 
                            key={store.id}
                            position={{ lat: store.latitude!, lng: store.longitude! }}
                            icon={getMarkerIcon(store.type)}
                            onClick={() => setActiveStore(store)}
                            label={showLabels ? {
                                text: store.name.length > 15 ? store.name.slice(0, 14) + '...' : store.name,
                                className: `marker-label ${isDark ? 'dark' : 'light'}`,
                                color: isDark ? '#FFF' : '#000'
                            } : undefined}
                        />
                    ))}

                    {activeStore && (
                        <InfoWindow
                            position={{ lat: activeStore.latitude!, lng: activeStore.longitude! }}
                            onCloseClick={() => setActiveStore(null)}
                        >
                            <div style={{ fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif', padding: '14px 16px', minWidth: '230px' }}>
                                <span style={{ 
                                    display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '999px',
                                    fontSize: '10px', fontWeight: 700, 
                                    background: activeStore.type === 'TM' ? '#34C75918' : '#007AFF18', 
                                    color: activeStore.type === 'TM' ? '#34C759' : '#007AFF',
                                    marginBottom: '8px' 
                                }}>
                                    {activeStore.type === 'TM' ? '🏭 Punto de Carga · Origen' : '🏪 Punto de Entrega · Destino'}
                                </span>
                                <p style={{ fontWeight: 800, fontSize: '14px', margin: '0 0 2px', color: '#1C1C1E', lineHeight: 1.3 }}>{activeStore.name}</p>
                                <p style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: 600, color: '#8E8E93', margin: '0 0 8px' }}>#{activeStore.determinant_number}</p>
                                <div style={{ height: '1px', background: '#E5E5EA', margin: '0 0 8px' }}></div>
                                <p style={{ fontSize: '11px', fontWeight: 600, color: '#1C1C1E', margin: '0 0 3px' }}>{activeStore.city}, {activeStore.state}</p>
                                <p style={{ fontSize: '10px', color: '#8E8E93', margin: '0 0 6px', lineHeight: 1.4 }}>{activeStore.address}</p>
                                <p style={{ fontSize: '9px', fontFamily: 'monospace', color: '#34C759', fontWeight: 600, margin: 0 }}>
                                    📍 {activeStore.latitude?.toFixed(5)}, {activeStore.longitude?.toFixed(5)}
                                </p>
                            </div>
                        </InfoWindow>
                    )}
                </GoogleMap>

                {/* Legend and controls style injection */}
                <style>{`
                    .marker-label {
                        background: rgba(255, 255, 255, 0.9);
                        padding: 2px 6px;
                        border-radius: 4px;
                        font-family: inherit;
                        font-size: 10px;
                        font-weight: 600;
                        border: 1px solid rgba(0,0,0,0.1);
                        transform: translateY(24px);
                    }
                    .marker-label.dark {
                        background: rgba(44, 44, 46, 0.9);
                        border: 1px solid rgba(255,255,255,0.1);
                        color: #FFF;
                    }
                `}</style>

                <button onClick={handleReset} title="Centrar mapa"
                    className="absolute z-[10] flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                    style={{ bottom: 80, right: 12, width: 40, height: 40, borderRadius: 14, backgroundColor: 'var(--color-card)', border: '1px solid var(--color-separator)', color: 'var(--color-text)', backdropFilter: 'blur(12px)', boxShadow: '0 2px 12px rgba(0,0,0,0.15)', cursor: 'pointer' }}>
                    <Crosshair className="w-4 h-4" />
                </button>

                <div className="absolute bottom-5 left-5 z-[10] rounded-2xl px-3.5 py-3 flex flex-col gap-2.5 pointer-events-none"
                    style={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-separator)', backdropFilter: 'blur(16px)', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
                    <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: 'var(--color-secondary)' }}>
                        <Layers className="w-2.5 h-2.5 inline mr-1" />Simbología
                    </p>
                    <div className="flex items-center gap-2">
                        <span dangerouslySetInnerHTML={{ __html: warehouseSVG('#34C759', 20) }} />
                        <div><p className="text-[10px] font-bold" style={{ color: 'var(--color-text)' }}>Tienda Madre (TM)</p>
                            <p className="text-[9px]" style={{ color: 'var(--color-secondary)' }}>Carga · Origen</p></div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span dangerouslySetInnerHTML={{ __html: storeSVG('#007AFF', 20) }} />
                        <div><p className="text-[10px] font-bold" style={{ color: 'var(--color-text)' }}>Bodega Aurrerá (BAE)</p>
                            <p className="text-[9px]" style={{ color: 'var(--color-secondary)' }}>Entrega · Destino</p></div>
                    </div>
                    <div style={{ height: '0.5px', backgroundColor: 'var(--color-separator)' }} />
                    <p className="text-[9px] font-semibold" style={{ color: 'var(--color-secondary)' }}>
                        {geoStores.filter(s => s.type === 'TM').length} TM · {geoStores.filter(s => s.type === 'BAE').length} BAE
                    </p>
                </div>
            </div>
        </div>
    );
}

