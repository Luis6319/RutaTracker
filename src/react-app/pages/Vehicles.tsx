import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { supabase } from '../lib/supabase';
import { Plus, Trash2, Truck, Loader2, Tag, Wrench, Settings, Activity, Phone } from 'lucide-react';
import { vehicleBrands } from '../lib/vehicleData';
import { useVehicles } from '../contexts/VehiclesContext';

interface Vehicle {
    id: number;
    economic_number: string;
    unit_identifier: string;
    brand: string;
    model: string;
    year: number | '';
    color: string;
    license_plates: string;
    fuel_type: string;
    vin: string;
    device_id: string; 
    sim_number: string;
}

export default function Vehicles() {
    const { vehicles, loading, refreshVehicles } = useVehicles();
    const navigate = useNavigate();

    // Modal State
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState<Partial<Vehicle>>({});

    // Logic states
    const totalVehicles = vehicles.length;

    // Generate years from current year + 1 back to 1990
    const currentYear = new Date().getFullYear();
    const yearsOptions = Array.from({ length: 35 }, (_, i) => currentYear + 1 - i);

    const handleOpenNewModal = () => {
        // Determine the next sequential economic number format (01, 02 ...)
        const nextNum = totalVehicles + 1;
        const ecoNum = nextNum.toString().padStart(2, '0');

        setFormData({ economic_number: ecoNum, fuel_type: 'Gasolina' });
        setShowModal(true);
    };

    // Smart ID generation
    useEffect(() => {
        if (formData.brand && formData.model && formData.year && formData.economic_number && !formData.id) {
            // Formato: [MARCA][MODELO][AÑO]-[NÚMERO_ECONÓMICO]
            const brandStr = formData.brand.toUpperCase().replace(/\s+/g, '');
            const modelStr = formData.model.toUpperCase().replace(/\s+/g, '');
            const yearStr = formData.year.toString();
            const ecoStr = formData.economic_number;

            const generatedId = `${brandStr}${modelStr}${yearStr}-${ecoStr}`;
            setFormData(prev => ({ ...prev, unit_identifier: generatedId }));
        }
    }, [formData.brand, formData.model, formData.year, formData.economic_number]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.unit_identifier || !formData.vin || formData.vin.length !== 17 || !formData.license_plates) {
            alert("Comprueba que los campos requeridos estén completos. Recuerda que el VIN debe tener exactamente 17 caracteres.");
            return;
        }

        const payload = {
            economic_number: formData.economic_number,
            unit_identifier: formData.unit_identifier,
            brand: formData.brand,
            model: formData.model,
            year: formData.year,
            color: formData.color,
            license_plates: formData.license_plates,
            fuel_type: formData.fuel_type,
            vin: formData.vin,
        };

        let error;

        if (formData.id) {
            const { error: updateErr } = await supabase.from('vehicles').update(payload).eq('id', formData.id);
            error = updateErr;
        } else {
            const { error: insertErr } = await supabase.from('vehicles').insert([payload]);
            error = insertErr;
        }

        if (error) {
            if (error.code === '23505') { // Unique violation
                alert("Error: El Identificador, VIN o número de Placas ya están registrados y deben ser únicos.");
            } else {
                alert("Error crítico al guardar: " + error.message);
            }
        } else {
            setShowModal(false);
            refreshVehicles();
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("¿Seguro que deseas dar de baja y eliminar esta unidad de la flota?")) return;
        const { error } = await supabase.from('vehicles').delete().eq('id', id);
        if (!error) refreshVehicles();
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Unidades / Flota</h1>
                <button
                    onClick={handleOpenNewModal}
                    className="bg-walmart-blue hover:bg-walmart-blueHover text-white px-4 py-2 rounded-lg flex items-center shadow transition-colors"
                >
                    <Plus className="w-5 h-5 mr-2" /> Registrar Unidad
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                {loading ? (
                    <div className="p-8 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-walmart-blue" /></div>
                ) : (
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Identificador de Flota</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Características Básicas</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">VIN / Placas</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {vehicles.length === 0 ? (
                                <tr><td colSpan={4} className="px-6 py-4 text-center text-gray-500">No hay unidades en la flota.</td></tr>
                            ) : vehicles.map(v => (
                                <tr key={v.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="font-bold text-walmart-blue">{v.unit_identifier}</div>
                                        <div className="text-xs text-gray-500 mt-1">N. Económico: <span className="font-mono">{v.economic_number}</span></div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                        <div className="font-medium text-gray-900">{v.brand} {v.model} ({v.year})</div>
                                        <div className="text-xs text-gray-500 flex items-center mt-1">
                                            <div className="w-2 h-2 rounded-full mr-1 border border-gray-300" style={{ backgroundColor: v.color || '#fff' }}></div>
                                            {v.color || 'Color no definido'} • {v.fuel_type}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                                        <div className="text-gray-900 font-bold">{v.license_plates}</div>
                                        <div className="text-xs text-aurrera-green flex items-center mt-1">
                                            <Settings className="w-3 h-3 mr-1" /> {v.vin}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                                        <button onClick={() => { setFormData(v); setShowModal(true); }} className="text-walmart-blue hover:text-blue-900 transition-colors">Editar</button>
                                        <button onClick={() => handleDelete(v.id)} className="text-red-600 hover:text-red-900 transition-colors"><Trash2 className="w-4 h-4" /></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-60 overflow-y-auto">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl my-8">
                        <div className="px-6 py-4 border-b bg-gray-50 rounded-t-xl flex justify-between items-center">
                            <h2 className="text-xl font-bold text-gray-800">{formData.id ? 'Editar Unidad' : 'Registrar Nueva Unidad'}</h2>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 font-medium">✕</button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-8">

                            {/* SECTION: Información Básica */}
                            <div>
                                <h3 className="text-sm font-bold text-walmart-blue uppercase tracking-wide border-b pb-2 mb-4 flex items-center"><Truck className="w-4 h-4 mr-2" /> Información Básica</h3>
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700">Marca *</label>
                                        <select required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border bg-white"
                                            value={formData.brand || ''} onChange={e => setFormData({ ...formData, brand: e.target.value, model: '' })}>
                                            <option value="">Seleccionar Marca...</option>
                                            {Object.keys(vehicleBrands).sort().map(brand => <option key={brand} value={brand}>{brand}</option>)}
                                        </select>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700">Modelo *</label>
                                        <select required disabled={!formData.brand} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border bg-white disabled:bg-gray-100"
                                            value={formData.model || ''} onChange={e => setFormData({ ...formData, model: e.target.value })}>
                                            <option value="">{formData.brand ? 'Seleccionar Modelo...' : 'Elige una marca'}</option>
                                            {formData.brand && vehicleBrands[formData.brand]?.sort().map(model => <option key={model} value={model}>{model}</option>)}
                                        </select>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700">Año *</label>
                                        <select required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border bg-white"
                                            value={formData.year || ''} onChange={e => setFormData({ ...formData, year: parseInt(e.target.value) })}>
                                            <option value="">Selección...</option>
                                            {yearsOptions.map(y => <option key={y} value={y}>{y}</option>)}
                                        </select>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700">Color (Aproximado)</label>
                                        <input type="text" placeholder="Ej: Blanco" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border"
                                            value={formData.color || ''} onChange={e => setFormData({ ...formData, color: e.target.value })} />
                                    </div>
                                </div>
                            </div>

                            {/* SECTION: Detalles Técnicos */}
                            <div>
                                <h3 className="text-sm font-bold text-walmart-blue uppercase tracking-wide border-b pb-2 mb-4 flex items-center"><Wrench className="w-4 h-4 mr-2" /> Detalles Técnicos</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Placas *</label>
                                        <input required type="text" placeholder="Formato oficial" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border uppercase font-mono font-bold text-gray-700"
                                            value={formData.license_plates || ''} onChange={e => setFormData({ ...formData, license_plates: e.target.value.toUpperCase() })} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Tipo de Combustible *</label>
                                        <select required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border bg-white"
                                            value={formData.fuel_type || ''} onChange={e => setFormData({ ...formData, fuel_type: e.target.value })}>
                                            <option value="Gasolina">Gasolina</option>
                                            <option value="Diesel">Diesel</option>
                                            <option value="Eléctrico">Eléctrico</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700">Número de Serie (VIN) *</label>
                                        <input required type="text" maxLength={17} placeholder="17 Caracteres alfanuméricos" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border uppercase font-mono"
                                            value={formData.vin || ''} onChange={e => setFormData({ ...formData, vin: e.target.value.toUpperCase() })} />
                                        <p className="text-xs text-gray-400 mt-1">Debe ser de exactamente 17 caracteres.</p>
                                    </div>
                                    <div className="md:col-span-2 pt-2">
                                        <label className="block text-sm font-medium text-gray-500 mb-1">ID Dispositivo GPS (Teltonika)</label>
                                        {formData.device_id && formData.device_id !== 'null' ? (
                                            <div className="space-y-2">
                                                <div className="flex gap-2">
                                                    <div className="relative flex-1">
                                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                            <Activity className="h-4 w-4 text-walmart-blue" />
                                                        </div>
                                                        <input 
                                                            disabled 
                                                            type="text" 
                                                            value={formData.device_id}
                                                            className="block w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-mono font-bold text-gray-700 shadow-inner" 
                                                        />
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/telemetry/${formData.id}`)}
                                                        className="bg-walmart-blue hover:bg-walmart-blueHover text-white px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shadow-sm active:scale-95"
                                                    >
                                                        <Activity size={14} /> Ver Telemetría
                                                    </button>
                                                </div>
                                                {formData.sim_number && (
                                                    <div className="relative">
                                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                            <Phone className="h-3 w-3 text-slate-400" />
                                                        </div>
                                                        <input 
                                                            disabled 
                                                            type="text" 
                                                            value={formData.sim_number}
                                                            className="block w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-100 rounded-md text-xs font-mono text-slate-500" 
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col gap-2">
                                                <input 
                                                    disabled 
                                                    type="text" 
                                                    placeholder="Sin GPS vinculado" 
                                                    className="block w-full rounded-lg border-gray-200 bg-gray-50 text-gray-400 italic sm:text-sm p-2 border shadow-inner" 
                                                />
                                                <p className="text-[10px] text-gray-400 px-1">
                                                    Para vincular un dispositivo, ve al módulo de 
                                                    <button 
                                                        type="button"
                                                        onClick={() => navigate('/telemetry')}
                                                        className="text-walmart-blue font-bold hover:underline ml-1"
                                                    >
                                                        Telemetría
                                                    </button>
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* SECTION: Identificación de Flota */}
                            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 flex items-center"><Tag className="w-4 h-4 mr-2" /> Identificador y Control Interno</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Número Económico *</label>
                                        <input required type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border font-mono font-bold text-gray-700"
                                            value={formData.economic_number || ''} onChange={e => setFormData({ ...formData, economic_number: e.target.value })} placeholder="Ej: 01" />
                                        <p className="text-xs text-gray-500 mt-1">Se autocalcula sumando el total de la flota + 1.</p>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Identificador Título (Unidad) *</label>
                                        <input required type="text" className="block w-full rounded-md border-gray-300 shadow-sm focus:border-walmart-blue focus:ring-walmart-blue sm:text-sm p-2 border font-mono font-bold text-walmart-blue uppercase mt-1"
                                            value={formData.unit_identifier || ''} onChange={e => setFormData({ ...formData, unit_identifier: e.target.value.toUpperCase() })} />
                                        <p className="text-xs text-gray-500 mt-1">Generado automáticamente. Editable para sobreescribir.</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end pt-4 space-x-3 border-t">
                                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 border border-gray-300 rounded-lg shadow-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors">Cancelar</button>
                                <button type="submit" className="px-5 py-2.5 border border-transparent rounded-lg shadow-sm font-medium text-white bg-aurrera-green hover:bg-aurrera-greenHover transition-colors">Guardar Vehículo</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
