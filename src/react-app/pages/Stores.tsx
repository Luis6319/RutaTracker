import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
    Plus, Trash2, Store, Loader2, MapPin, Globe,
    CheckCircle2, AlertTriangle, Search, Filter, X
} from 'lucide-react';
import { mexicoLocations } from '../lib/mexicoData';

// ── Types ──────────────────────────────────────────────────────────────────────
interface StoreData {
    id: number;
    name: string;
    type: 'TM' | 'BAE';
    determinant_number: string;
    address: string;
    city: string;
    state: string;
    maps_url?: string;
    coordinate_text?: string;
    latitude?: number;
    longitude?: number;
}

// ── Style helpers ──────────────────────────────────────────────────────────────
const inputCls = 'block w-full rounded-2xl border-2 px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40';
const labelCls = 'block text-sm font-semibold mb-1';
const secHead = 'flex items-center gap-2 text-xs font-bold text-[#007AFF] uppercase tracking-widest mb-3';
const secBox = (sep: string) => ({
    border: `1px solid ${sep}`,
    borderRadius: '1rem',
    padding: '1rem',
    marginBottom: 0,
});

// ── Component ──────────────────────────────────────────────────────────────────
export default function Stores() {
    const [stores, setStores] = useState<StoreData[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [formData, setFormData] = useState<Partial<StoreData>>({ type: 'BAE' });
    const [geoError, setGeoError] = useState<string | null>(null);

    // ── Toolbar filters ──────────────────────────────────────────────────────
    const [query, setQuery] = useState('');
    const [filterType, setFilterType] = useState<'ALL' | 'TM' | 'BAE'>('ALL');
    const [filterState, setFilterState] = useState('');
    const [filterCity, setFilterCity] = useState('');

    useEffect(() => { fetchStores(); }, []);

    const fetchStores = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('stores').select('*').order('created_at', { ascending: false });
        if (error) console.error(error);
        else setStores(data as StoreData[] || []);
        setLoading(false);
    };

    // ── Derived filter data ───────────────────────────────────────────────────
    const uniqueStates = useMemo(() =>
        Array.from(new Set(stores.map(s => s.state))).sort(), [stores]);

    const availableCities = useMemo(() =>
        Array.from(new Set(
            stores.filter(s => !filterState || s.state === filterState).map(s => s.city)
        )).sort(), [stores, filterState]);

    const filtered = useMemo(() =>
        stores.filter(s => {
            const q = query.toLowerCase();
            const matchQ = !q || s.name.toLowerCase().includes(q) || s.determinant_number.toLowerCase().includes(q) || s.city.toLowerCase().includes(q);
            const matchT = filterType === 'ALL' || s.type === filterType;
            const matchSt = !filterState || s.state === filterState;
            const matchCt = !filterCity || s.city === filterCity;
            return matchQ && matchT && matchSt && matchCt;
        }), [stores, query, filterType, filterState, filterCity]);

    const activeFilters =
        (query ? 1 : 0) + (filterType !== 'ALL' ? 1 : 0) +
        (filterState ? 1 : 0) + (filterCity ? 1 : 0);

    const clearFilters = () => {
        setQuery(''); setFilterType('ALL'); setFilterState(''); setFilterCity('');
    };

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name || !formData.determinant_number || !formData.type ||
            !formData.address || !formData.city || !formData.state) {
            alert('Completa los campos obligatorios (*).');
            return;
        }

        let finalLat: number | null = null;
        let finalLng: number | null = null;

        if (formData.coordinate_text?.trim()) {
            if (!formData.coordinate_text.includes(',')) {
                alert('Las coordenadas deben separarse con coma.\nEj: 25.779679, -109.027857');
                return;
            }
            const parts = formData.coordinate_text.split(',');
            finalLat = parseFloat(parts[0].trim());
            finalLng = parseFloat(parts[1].trim());
            if (isNaN(finalLat) || isNaN(finalLng)) {
                alert('Coordenadas inválidas. Verifica el formato.');
                return;
            }
        }

        const payload = {
            name: formData.name,
            determinant_number: formData.determinant_number,
            type: formData.type,
            address: formData.address,
            city: formData.city,
            state: formData.state,
            maps_url: formData.maps_url || null,
            latitude: finalLat,
            longitude: finalLng,
        };

        setIsSaving(true);
        let error;
        if (formData.id) {
            ({ error } = await supabase.from('stores').update(payload).eq('id', formData.id));
        } else {
            ({ error } = await supabase.from('stores').insert([payload]));
        }
        setIsSaving(false);

        if (error) {
            if (error.code === '23505') alert('El determinante ya existe en el sistema.');
            else alert('Error al guardar: ' + error.message);
        } else {
            setShowModal(false);
            setFormData({ type: 'BAE' });
            setGeoError(null);
            fetchStores();
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('¿Eliminar esta locación? Podría afectar rutas existentes.')) return;
        const { error } = await supabase.from('stores').delete().eq('id', id);
        if (!error) fetchStores();
    };

    const openAdd = () => { setFormData({ type: 'BAE' }); setGeoError(null); setShowModal(true); };
    const openEdit = (s: StoreData) => {
        setFormData({ ...s, coordinate_text: s.latitude ? `${s.latitude}, ${s.longitude}` : '' });
        setGeoError(null);
        setShowModal(true);
    };

    // ── Render ─────────────────────────────────────────────────────────────────
    return (
        <div className="space-y-4">

            {/* ── Page header ─────────────────────────────────────────── */}
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
                        Gestión de Tiendas
                    </h1>
                    <p className="text-sm mt-0.5" style={{ color: 'var(--color-secondary)' }}>
                        {filtered.length} de {stores.length} tiendas · Red de distribución
                    </p>
                </div>
                <button
                    onClick={openAdd}
                    className="bg-[#007AFF] hover:bg-[#0066D6] active:bg-[#005EC4]
                               text-white font-bold px-4 py-2 rounded-2xl
                               flex items-center gap-2 text-sm
                               transition-all shadow-md shadow-[#007AFF]/25
                               hover:shadow-lg hover:-translate-y-0.5"
                >
                    <Plus className="w-4 h-4" /> Agregar Locación
                </button>
            </div>

            {/* ── iOS Search Toolbar ───────────────────────────────────── */}
            <div
                className="rounded-3xl p-4 border space-y-3"
                style={{
                    backgroundColor: 'var(--color-card)',
                    borderColor: 'var(--color-separator)',
                    backdropFilter: 'blur(12px)',
                }}
            >
                {/* Row 1: Search bar */}
                <div className="relative">
                    <Search
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                        style={{ color: 'var(--color-secondary)' }}
                    />
                    <input
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Buscar por nombre, determinante o ciudad..."
                        className="w-full pl-9 pr-4 py-2.5 rounded-2xl text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                        style={{
                            backgroundColor: 'var(--color-surface)',
                            border: '1.5px solid var(--color-separator)',
                            color: 'var(--color-text)',
                        }}
                    />
                    {query && (
                        <button
                            onClick={() => setQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center bg-[#8E8E93] text-white"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    )}
                </div>

                {/* Row 2: Filters */}
                <div className="flex flex-wrap gap-2 items-center">
                    <Filter className="w-4 h-4 flex-none" style={{ color: 'var(--color-secondary)' }} />

                    {/* Type filter — pill buttons */}
                    {(['ALL', 'TM', 'BAE'] as const).map(t => (
                        <button
                            key={t}
                            onClick={() => setFilterType(t)}
                            className="px-3 py-1 rounded-full text-xs font-bold transition-all"
                            style={filterType === t
                                ? { backgroundColor: t === 'TM' ? '#007AFF' : t === 'BAE' ? '#34C759' : '#1C1C1E', color: '#FFFFFF' }
                                : { backgroundColor: 'var(--color-surface)', color: 'var(--color-secondary)', border: '1px solid var(--color-separator)' }
                            }
                        >
                            {t === 'ALL' ? 'Todas' : t === 'TM' ? '🏭 TM' : '🏪 BAE'}
                        </button>
                    ))}

                    {/* State selector */}
                    <select
                        value={filterState}
                        onChange={e => { setFilterState(e.target.value); setFilterCity(''); }}
                        className="px-3 py-1 rounded-2xl text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                        style={{
                            backgroundColor: filterState ? '#007AFF' : 'var(--color-surface)',
                            color: filterState ? '#FFFFFF' : 'var(--color-secondary)',
                            border: '1px solid var(--color-separator)',
                        }}
                    >
                        <option value="">Estado...</option>
                        {uniqueStates.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>

                    {/* City selector */}
                    <select
                        value={filterCity}
                        onChange={e => setFilterCity(e.target.value)}
                        disabled={!filterState}
                        className="px-3 py-1 rounded-2xl text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40 disabled:opacity-40"
                        style={{
                            backgroundColor: filterCity ? '#007AFF' : 'var(--color-surface)',
                            color: filterCity ? '#FFFFFF' : 'var(--color-secondary)',
                            border: '1px solid var(--color-separator)',
                        }}
                    >
                        <option value="">Ciudad...</option>
                        {availableCities.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>

                    {/* Clear all */}
                    {activeFilters > 0 && (
                        <button
                            onClick={clearFilters}
                            className="px-3 py-1 rounded-full text-xs font-bold text-[#FF3B30] transition-colors hover:bg-[#FF3B30]/10 ml-auto"
                        >
                            Limpiar ({activeFilters})
                        </button>
                    )}
                </div>
            </div>

            {/* ── Table card ──────────────────────────────────────────── */}
            <div
                className="rounded-3xl overflow-hidden border shadow-sm"
                style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-separator)' }}
            >
                {loading ? (
                    <div className="p-12 flex justify-center">
                        <Loader2 className="w-8 h-8 animate-spin text-[#007AFF]" />
                    </div>
                ) : (
                    <table className="min-w-full">
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--color-separator)', backgroundColor: 'var(--color-surface)' }}>
                                <th className="px-5 py-3 text-left text-xs font-bold text-[#007AFF] uppercase tracking-wider">Determinante</th>
                                <th className="px-5 py-3 text-left text-xs font-bold text-[#007AFF] uppercase tracking-wider">Clasificación / Nombre</th>
                                <th className="px-5 py-3 text-left text-xs font-bold text-[#007AFF] uppercase tracking-wider">Ubicación</th>
                                <th className="px-5 py-3 text-right text-xs font-bold text-[#007AFF] uppercase tracking-wider">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-5 py-12 text-center">
                                        <div className="flex flex-col items-center gap-2" style={{ color: 'var(--color-secondary)' }}>
                                            <Search className="w-8 h-8 opacity-30" />
                                            <p className="text-sm font-medium">Sin resultados para la búsqueda</p>
                                            {activeFilters > 0 && (
                                                <button onClick={clearFilters} className="text-xs text-[#007AFF] font-semibold mt-1">
                                                    Limpiar filtros
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ) : filtered.map(store => (
                                <tr
                                    key={store.id}
                                    className="transition-colors"
                                    style={{ borderBottom: '1px solid var(--color-separator)' }}
                                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--color-surface)')}
                                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                                >
                                    <td className="px-5 py-4 text-sm font-bold font-mono whitespace-nowrap"
                                        style={{ color: 'var(--color-text)' }}>
                                        {store.determinant_number}
                                    </td>
                                    <td className="px-5 py-4 text-sm whitespace-nowrap">
                                        <div className="font-semibold" style={{ color: 'var(--color-text)' }}>{store.name}</div>
                                        <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${store.type === 'TM' ? 'bg-[#007AFF] text-white' : 'bg-[#34C759] text-white'}`}>
                                            {store.type === 'TM' ? '🏭 Tienda Madre (TM)' : '🏪 Bodega Aurrerá (BAE)'}
                                        </span>
                                    </td>
                                    <td className="px-5 py-4 text-sm">
                                        <div className="font-semibold" style={{ color: 'var(--color-text)' }}>{store.city}, {store.state}</div>
                                        <div className="text-xs truncate max-w-xs mt-0.5" style={{ color: 'var(--color-secondary)' }}>{store.address}</div>
                                        {(store.latitude && store.longitude) ? (
                                            <div className="text-[10px] text-[#34C759] font-semibold flex items-center gap-1 mt-1">
                                                <MapPin className="w-3 h-3" /> GPS ({store.latitude.toFixed(4)}, {store.longitude.toFixed(4)})
                                            </div>
                                        ) : (
                                            <div className="text-[10px] flex items-center gap-1 mt-1" style={{ color: 'var(--color-secondary)' }}>
                                                <Globe className="w-3 h-3" /> Sin coordenadas
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-5 py-4 text-right whitespace-nowrap">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => openEdit(store)}
                                                className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all
                                                           hover:shadow-sm active:scale-95"
                                                style={{
                                                    backgroundColor: 'var(--color-elevated)',
                                                    color: 'var(--color-text)',
                                                    border: '1px solid var(--color-separator)',
                                                }}
                                            >
                                                Editar
                                            </button>
                                            <button
                                                onClick={() => handleDelete(store.id)}
                                                className="p-1.5 rounded-xl text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* ── Modal ───────────────────────────────────────────────── */}
            {showModal && (
                <div
                    className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto"
                    style={{ backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
                >
                    <div
                        className="rounded-3xl w-full max-w-2xl my-8 shadow-2xl border"
                        style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-separator)' }}
                    >
                        {/* Modal header */}
                        <div className="px-6 py-4 flex justify-between items-center"
                            style={{ borderBottom: '1px solid var(--color-separator)' }}>
                            <div>
                                <h2 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                                    <Store className="w-4 h-4 text-[#007AFF]" />
                                    {formData.id ? 'Editar Locación' : 'Registrar Nueva Locación'}
                                </h2>
                                <p className="text-xs mt-0.5" style={{ color: 'var(--color-secondary)' }}>
                                    Completa todos los campos marcados con *
                                </p>
                            </div>
                            <button
                                onClick={() => setShowModal(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-full transition-colors hover:bg-[#FF3B30]/10"
                                style={{ color: 'var(--color-secondary)' }}
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-5">

                            {/* Sección 1: Admin */}
                            <div style={secBox('var(--color-separator)')}>
                                <p className={secHead}><Store className="w-3.5 h-3.5" /> Datos Administrativos</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelCls} style={{ color: 'var(--color-text)' }}>Nombre de la Tienda *</label>
                                        <input required type="text"
                                            placeholder="Ej: Bodega Aurrerá Loreto"
                                            className={inputCls}
                                            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-separator)', color: 'var(--color-text)' }}
                                            value={formData.name || ''}
                                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className={labelCls} style={{ color: 'var(--color-text)' }}>Determinante (Único) *</label>
                                        <input required type="text"
                                            placeholder="Ej: 5240"
                                            className={`${inputCls} font-mono font-bold`}
                                            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-separator)', color: 'var(--color-text)' }}
                                            value={formData.determinant_number || ''}
                                            onChange={e => setFormData({ ...formData, determinant_number: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <label className={labelCls} style={{ color: 'var(--color-text)' }}>Clasificación de Formato *</label>
                                        <select required
                                            className={inputCls}
                                            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-separator)', color: 'var(--color-text)' }}
                                            value={formData.type || 'BAE'}
                                            onChange={e => setFormData({ ...formData, type: e.target.value as 'TM' | 'BAE' })}
                                        >
                                            <option value="BAE">🏪 Bodega Aurrerá Express / Destino (BAE)</option>
                                            <option value="TM">🏭 Tienda Madre / Cedis Origen (TM)</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Sección 2: Domicilio */}
                            <div style={secBox('var(--color-separator)')}>
                                <p className={secHead}><MapPin className="w-3.5 h-3.5" /> Domicilio y Región</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelCls} style={{ color: 'var(--color-text)' }}>Estado *</label>
                                        <select required
                                            className={inputCls}
                                            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-separator)', color: 'var(--color-text)' }}
                                            value={formData.state || ''}
                                            onChange={e => { setFormData({ ...formData, state: e.target.value, city: '' }); setGeoError(null); }}
                                        >
                                            <option value="">Selecciona un Estado...</option>
                                            {Object.keys(mexicoLocations).sort().map(s => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={labelCls} style={{ color: 'var(--color-text)' }}>Ciudad / Municipio *</label>
                                        <select required
                                            disabled={!formData.state}
                                            className={`${inputCls} disabled:opacity-40`}
                                            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-separator)', color: 'var(--color-text)' }}
                                            value={formData.city || ''}
                                            onChange={e => setFormData({ ...formData, city: e.target.value })}
                                        >
                                            <option value="">{formData.state ? 'Selecciona Ciudad...' : 'Primero selecciona Estado'}</option>
                                            {formData.state && mexicoLocations[formData.state]?.sort().map(c => (
                                                <option key={c} value={c}>{c}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-span-2">
                                        <label className={labelCls} style={{ color: 'var(--color-text)' }}>Dirección Completa *</label>
                                        <textarea required rows={2}
                                            className={inputCls}
                                            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-separator)', color: 'var(--color-text)' }}
                                            value={formData.address || ''}
                                            onChange={e => setFormData({ ...formData, address: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Sección 3: Geolocalización */}
                            <div style={secBox('var(--color-separator)')}>
                                <p className={secHead}><Globe className="w-3.5 h-3.5" /> Geolocalización</p>
                                <div className="space-y-3">
                                    <div>
                                        <label className={labelCls} style={{ color: 'var(--color-text)' }}>
                                            URL de Google Maps
                                            <span className="ml-1 font-normal text-xs" style={{ color: 'var(--color-secondary)' }}>(referencia, opcional)</span>
                                        </label>
                                        <input type="text"
                                            placeholder="Pega el enlace de Google Maps..."
                                            className={inputCls}
                                            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-separator)', color: 'var(--color-text)' }}
                                            value={formData.maps_url || ''}
                                            onChange={e => setFormData({ ...formData, maps_url: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className={labelCls} style={{ color: 'var(--color-text)' }}>
                                            Coordenadas (Latitud, Longitud)
                                            <span className="ml-1 font-normal text-xs" style={{ color: 'var(--color-secondary)' }}>(opcional)</span>
                                        </label>
                                        <input type="text"
                                            className={`${inputCls} font-mono`}
                                            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-separator)', color: 'var(--color-text)' }}
                                            value={formData.coordinate_text || ''}
                                            onChange={e => setFormData({ ...formData, coordinate_text: e.target.value })}
                                            placeholder="Ej: 25.7796798, -109.0278575"
                                        />
                                        <p className="text-xs mt-1" style={{ color: 'var(--color-secondary)' }}>
                                            Pega el par separado por coma. Se dividirá automáticamente al guardar.
                                        </p>
                                    </div>

                                    {geoError && (
                                        <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2 text-red-700 text-sm">
                                            <AlertTriangle className="w-4 h-4 flex-none mt-0.5" />
                                            <span className="font-semibold">{geoError}</span>
                                        </div>
                                    )}
                                    {(formData.latitude && formData.longitude && !geoError) && (
                                        <div className="p-3 bg-[#34C759]/10 border border-[#34C759]/30 rounded-2xl flex items-center gap-2 text-[#34C759] text-sm font-semibold">
                                            <CheckCircle2 className="w-4 h-4" />
                                            Ubicación georeferenciada correctamente.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex justify-end gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-5 py-2.5 rounded-2xl text-sm font-bold transition-all active:scale-95"
                                    style={{
                                        backgroundColor: 'var(--color-elevated)',
                                        color: 'var(--color-text)',
                                        border: '1px solid var(--color-separator)',
                                    }}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="px-5 py-2.5 rounded-2xl text-sm font-bold text-white transition-all
                                               disabled:opacity-60 disabled:cursor-not-allowed
                                               hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
                                    style={{
                                        backgroundColor: isSaving ? '#8E8E93' : '#34C759',
                                        boxShadow: isSaving ? 'none' : '0 4px 12px rgba(52,199,89,0.3)',
                                    }}
                                >
                                    {isSaving ? (
                                        <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Guardando...</span>
                                    ) : (
                                        formData.id ? 'Actualizar Tienda' : 'Guardar Tienda'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
