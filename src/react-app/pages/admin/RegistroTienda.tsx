import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useJsApiLoader, Autocomplete } from '@react-google-maps/api';
import { 
    Store as StoreIcon, MapPin, Hash, Navigation, Save, X, Loader2, 
    CheckCircle2, AlertCircle, Link as LinkIcon
} from 'lucide-react';
import type { Store } from '@/shared/types';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const LIBRARIES: ("places" | "geometry" | "drawing" | "visualization")[] = ["places"];

interface RegistroTiendaProps {
    onComplete?: () => void;
    onClose?: () => void;
    storeToEdit?: Store | null;
}

export default function RegistroTienda({ onComplete, onClose, storeToEdit }: RegistroTiendaProps) {
    const isEditing = !!storeToEdit;

    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: GOOGLE_MAPS_API_KEY,
        libraries: LIBRARIES
    });

    const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

    const [formData, setFormData] = useState<Partial<Store>>({
        name: '',
        type: 'TM',
        determinant_number: '',
        address: '',
        city: '',
        state: '',
        latitude: null,
        longitude: null,
        maps_url: null,
        plus_code: null
    });

    // Populate form if editing
    useEffect(() => {
        if (storeToEdit) {
            setFormData({
                name: storeToEdit.name,
                type: storeToEdit.type,
                determinant_number: storeToEdit.determinant_number,
                address: storeToEdit.address,
                city: storeToEdit.city || '',
                state: storeToEdit.state || '',
                latitude: storeToEdit.latitude,
                longitude: storeToEdit.longitude,
                maps_url: storeToEdit.maps_url,
                plus_code: storeToEdit.plus_code
            });
        }
    }, [storeToEdit]);

    const onLoad = useCallback((autocompleteInstance: google.maps.places.Autocomplete) => {
        setAutocomplete(autocompleteInstance);
    }, []);

    const onPlaceChanged = () => {
        if (autocomplete !== null) {
            const place = autocomplete.getPlace();
            
            const lat = place.geometry?.location?.lat();
            const lng = place.geometry?.location?.lng();
            const formattedAddress = place.formatted_address || '';
            const name = place.name || '';
            const mapsUrl = place.url || '';
            const plusCode = place.plus_code?.global_code || '';

            // Extract city and state
            let city = '';
            let state = '';
            
            if (place.address_components) {
                for (const component of place.address_components) {
                    if (component.types.includes('locality')) {
                        city = component.long_name;
                    }
                    if (component.types.includes('administrative_area_level_1')) {
                        state = component.long_name;
                    }
                }
            }

            setFormData(prev => ({
                ...prev,
                name: prev.name || name,
                address: formattedAddress,
                latitude: lat || null,
                longitude: lng || null,
                city: city,
                state: state,
                maps_url: mapsUrl,
                plus_code: plusCode
            }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setStatus('idle');

        try {
            const url = isEditing ? `/api/stores/${storeToEdit.id}` : '/api/stores';
            const method = isEditing ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.error);

            setStatus('success');
            setTimeout(() => {
                if (onComplete) onComplete();
                if (onClose) onClose();
            }, 1000);
        } catch (err) {
            console.error('Error saving store:', err);
            setStatus('error');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isLoaded) return (
        <div className="flex items-center justify-center p-12 bg-slate-900/50 backdrop-blur-md rounded-3xl">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-2xl overflow-hidden rounded-[2.5rem] border border-white/20 bg-[#0f172a]/80 backdrop-blur-2xl shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)]"
                style={{
                    background: 'linear-gradient(135deg, rgba(30,41,59,0.9) 0%, rgba(15,23,42,0.9) 100%)',
                }}
            >
                {/* Decorative gradients */}
                <div className="absolute -top-32 -right-32 w-64 h-64 bg-blue-600/20 rounded-full blur-[80px] pointer-events-none" />
                <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-purple-600/20 rounded-full blur-[80px] pointer-events-none" />

                <div className="p-10">
                    <div className="flex items-center justify-between mb-10">
                        <div>
                            <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-4">
                                <span className="p-2.5 bg-blue-500/20 rounded-2xl border border-blue-500/30">
                                    <StoreIcon className="w-7 h-7 text-blue-400" />
                                </span>
                                {isEditing ? 'Editar Sucursal' : 'Registro Inteligente'}
                            </h2>
                            <p className="text-white/40 text-sm mt-1.5 font-medium">
                                {isEditing ? 'Actualiza los datos y ubicación de la tienda' : 'Nueva tienda con autocompletado geográfico'}
                            </p>
                        </div>
                        <button 
                            onClick={onClose} 
                            className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-white/40 hover:text-white transition-all hover:rotate-90 active:scale-90"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Autocomplete Search */}
                        <div className="relative group">
                            <label className="block text-[11px] font-black uppercase tracking-[0.2em] text-blue-400/60 mb-3 ml-2">
                                Ubicación de la Sucursal
                            </label>
                            <Autocomplete onLoad={onLoad} onPlaceChanged={onPlaceChanged}>
                                <div className="relative">
                                    <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-blue-400 group-focus-within:scale-110 transition-transform" />
                                    <input 
                                        type="text" 
                                        required
                                        placeholder="Nombre de la tienda, plaza o dirección exacta..." 
                                        value={formData.address}
                                        onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                                        className="w-full pl-14 pr-6 py-5 bg-white/5 border border-white/10 rounded-3xl text-white placeholder-white/20 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:bg-white/10 transition-all font-semibold text-lg"
                                    />
                                </div>
                            </Autocomplete>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Nombre de la tienda */}
                            <div className="relative">
                                <label className="block text-[11px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 ml-2">Nombre Comercial</label>
                                <div className="relative">
                                    <StoreIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                                    <input 
                                        type="text" 
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                        className="w-full pl-12 pr-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all font-medium"
                                    />
                                </div>
                            </div>

                            {/* Determinante */}
                            <div className="relative">
                                <label className="block text-[11px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 ml-2">Determinante</label>
                                <div className="relative">
                                    <Hash className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                                    <input 
                                        type="text" 
                                        required
                                        value={formData.determinant_number}
                                        onChange={(e) => setFormData(prev => ({ ...prev, determinant_number: e.target.value }))}
                                        className="w-full pl-12 pr-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all font-medium"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {/* Tipo */}
                            <div className="relative">
                                <label className="block text-[11px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 ml-2">Tipo Red</label>
                                <select 
                                    value={formData.type}
                                    onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as 'TM' | 'BAE' }))}
                                    className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all appearance-none font-medium cursor-pointer"
                                >
                                    <option value="TM" className="bg-slate-900">🏭 Tienda Madre</option>
                                    <option value="BAE" className="bg-slate-900">🏪 Bodega Aurrera</option>
                                </select>
                            </div>

                            {/* Ciudad */}
                            <div className="relative">
                                <label className="block text-[11px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 ml-2">Ciudad</label>
                                <input 
                                    type="text" 
                                    value={formData.city || ''}
                                    readOnly
                                    className="w-full px-5 py-4 bg-white/10 border border-white/5 rounded-2xl text-white/40 cursor-not-allowed font-medium"
                                />
                            </div>

                            {/* Estado */}
                            <div className="relative">
                                <label className="block text-[11px] font-black uppercase tracking-[0.2em] text-white/30 mb-3 ml-2">Estado</label>
                                <input 
                                    type="text" 
                                    value={formData.state || ''}
                                    readOnly
                                    className="w-full px-5 py-4 bg-white/10 border border-white/5 rounded-2xl text-white/40 cursor-not-allowed font-medium"
                                />
                            </div>
                        </div>

                        {/* Coords & Links Block */}
                        <div className="px-6 py-5 rounded-[2rem] bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-indigo-500/20 rounded-2xl">
                                    <Navigation className="w-5 h-5 text-indigo-400" />
                                </div>
                                <div>
                                    <h3 className="text-[10px] font-black text-indigo-300 uppercase tracking-widest mb-1">Geolocalización</h3>
                                    <div className="flex items-center gap-4">
                                        <p className="text-sm font-mono text-white/80"><span className="text-white/20 mr-1">LAT:</span>{formData.latitude?.toFixed(6) ?? '—'}</p>
                                        <p className="text-sm font-mono text-white/80"><span className="text-white/20 mr-1">LNG:</span>{formData.longitude?.toFixed(6) ?? '—'}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {formData.maps_url && (
                                    <a 
                                        href={formData.maps_url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="p-2 bg-blue-500/20 rounded-xl text-blue-400 hover:bg-blue-500/40 transition-colors"
                                        title="Ver en Google Maps"
                                    >
                                        <LinkIcon className="w-4 h-4" />
                                    </a>
                                )}
                                {formData.latitude && (
                                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="p-1.5 bg-green-500/20 rounded-full">
                                        <CheckCircle2 className="w-5 h-5 text-green-400" />
                                    </motion.div>
                                )}
                            </div>
                        </div>

                        {/* Status Messages */}
                        <AnimatePresence mode="wait">
                            {status === 'success' && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-3 p-4 rounded-2xl bg-green-500/10 text-green-400 text-sm font-bold border border-green-500/20">
                                    <CheckCircle2 className="w-5 h-5" /> ¡Tienda {isEditing ? 'actualizada' : 'registrada'} correctamente!
                                </motion.div>
                            )}
                            {status === 'error' && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-3 p-4 rounded-2xl bg-red-500/10 text-red-400 text-sm font-bold border border-red-500/20">
                                    <AlertCircle className="w-5 h-5" /> Error al guardar datos en el servidor.
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Actions */}
                        <div className="flex items-center gap-6 pt-6">
                            <button 
                                type="submit" 
                                disabled={isSubmitting || !formData.latitude}
                                className="flex-1 relative group overflow-hidden px-8 py-5 rounded-3xl bg-blue-600 font-black text-white shadow-2xl shadow-blue-900/40 disabled:opacity-30 disabled:grayscale transition-all active:scale-95 hover:bg-blue-500 hover:shadow-blue-500/40"
                            >
                                <div className="relative flex items-center justify-center gap-3 text-lg">
                                    {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                                    {isSubmitting ? 'Procesando...' : isEditing ? 'Guardar Cambios' : 'Finalizar Registro'}
                                </div>
                            </button>
                        </div>
                    </form>
                </div>
            </motion.div>
        </div>
    );
}


