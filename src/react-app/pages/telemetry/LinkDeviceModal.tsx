import { useState, useActionState, useEffect } from 'react';
import { Smartphone, Truck, AlertTriangle, X, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVehicles } from '../../contexts/VehiclesContext';

interface LinkDeviceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLink: (imei: string, unitId: string, phoneNumber: string) => Promise<void>;
    editingDevice?: any;
}

export default function LinkDeviceModal({ isOpen, onClose, onLink, editingDevice }: LinkDeviceModalProps) {
    const [imei, setImei] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [selectedUnit, setSelectedUnit] = useState('');
    const [availableUnits, setAvailableUnits] = useState<any[]>([]);

    // Obtenemos del contexto global la lista de vehículos sin latencia de red recurrente
    const { vehicles, loading: isLoading } = useVehicles();

    useEffect(() => {
        if (isOpen) {
            setAvailableUnits(vehicles);
            if (editingDevice) {
                setImei(editingDevice.device_id || '');
                setPhoneNumber(editingDevice.sim_number || '');
                setSelectedUnit(editingDevice.id.toString());
            }
        } else {
            setAvailableUnits([]);
            setImei('');
            setPhoneNumber('');
            setSelectedUnit('');
        }
    }, [isOpen, vehicles, editingDevice]);

    const [state, submitAction, isPending] = useActionState(
        async (_prevState: any, formData: FormData) => {
            const imeiData = formData.get('imei') as string;
            const phoneData = formData.get('phoneNumber') as string;
            const unitIdData = formData.get('unitId') as string;

            if (!imeiData || !unitIdData || !phoneData) {
                return { error: 'Por favor completa todos los campos' };
            }

            try {
                await onLink(imeiData, unitIdData, phoneData);
                // El modal será cerrado y los campos se limpian en el useEffect cuando !isOpen
                return { success: true };
            } catch (err: any) {
                return { error: err.message || 'Error al vincular el dispositivo' };
            }
        },
        null
    );


    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={onClose}
                    />

                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                        className="relative bg-white rounded-[32px] shadow-2xl w-full max-w-xl overflow-hidden border border-white"
                    >
                        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-white">
                            <div>
                                <h2 className="text-2xl font-black text-slate-900 leading-tight tracking-tight">
                                    {editingDevice ? 'Editar Dispositivo' : 'Vincular Nuevo Dispositivo'}
                                </h2>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Configuración Teltonika FMC003</p>
                            </div>
                            <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-300 hover:text-slate-600 transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        <form action={submitAction} className="p-6 space-y-6">
                            {state?.error && (
                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-3 bg-red-50/80 backdrop-blur-md text-red-600 rounded-2xl text-sm font-medium border border-red-100">
                                    {state.error}
                                </motion.div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* IMEI Field */}
                                <div className="space-y-2">
                                    <label htmlFor="imei" className="block text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                        IMEI del Dispositivo <span className="text-[#007AFF]">*</span>
                                    </label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors group-focus-within:text-[#007AFF]">
                                            <Smartphone className="h-5 w-5 text-slate-400" />
                                        </div>
                                        <input
                                            type="text"
                                            name="imei"
                                            id="imei"
                                            value={imei}
                                            onChange={(e) => setImei(e.target.value.replace(/[^0-9]/g, ''))}
                                            maxLength={15}
                                            className="block w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#007AFF]/10 focus:border-[#007AFF] text-sm font-black text-slate-900 shadow-sm transition-all outline-none"
                                            placeholder="15 dígitos numéricos"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Phone Field */}
                                <div className="space-y-2">
                                    <label htmlFor="phoneNumber" className="block text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                        Número de Teléfono (SIM) <span className="text-[#007AFF]">*</span>
                                    </label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors group-focus-within:text-[#007AFF]">
                                            <Phone className="h-5 w-5 text-slate-400" />
                                        </div>
                                        <input
                                            type="text"
                                            name="phoneNumber"
                                            id="phoneNumber"
                                            value={phoneNumber}
                                            onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, ''))}
                                            maxLength={10}
                                            className="block w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#007AFF]/10 focus:border-[#007AFF] text-sm font-black text-slate-900 shadow-sm transition-all outline-none"
                                            placeholder="10 dígitos del chip"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Unit Selection Field */}
                                <div className="space-y-2">
                                    <label htmlFor="unitId" className="block text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                        Asignar a Unidad <span className="text-[#007AFF]">*</span>
                                    </label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors group-focus-within:text-[#007AFF]">
                                            <Truck className="h-5 w-5 text-slate-400" />
                                        </div>
                                        <select
                                            name="unitId"
                                            id="unitId"
                                            value={selectedUnit}
                                            onChange={(e) => setSelectedUnit(e.target.value)}
                                            className="block w-full pl-12 pr-10 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#007AFF]/10 focus:border-[#007AFF] text-sm font-black text-slate-900 shadow-sm appearance-none cursor-pointer transition-all disabled:opacity-50 outline-none"
                                            required
                                            disabled={isLoading || !!editingDevice}
                                        >
                                            <option value="" disabled>
                                                {isLoading ? "Cargando..." : "Selecciona la unidad..."}
                                            </option>
                                            {availableUnits.filter(v => !v.device_id || v.device_id === 'null' || (editingDevice && v.id === editingDevice.id)).map(unit => {
                                                const unitName = unit.unit_identifier || unit.economic_number || unit.name || `Unidad #${unit.id}`;
                                                return (
                                                    <option key={unit.id} value={unit.id}>
                                                        {unitName} ({unit.brand} {unit.model})
                                                    </option>
                                                );
                                            })}
                                        </select>
                                        {/* Hidden input to ensure unitId is sent even if select is disabled */}
                                        {(isLoading || !!editingDevice) && <input type="hidden" name="unitId" value={selectedUnit} />}
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-slate-400">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                        </div>
                                    </div>
                                    {availableUnits.filter(v => !v.device_id || v.device_id === 'null').length === 0 && availableUnits.length > 0 && (
                                        <p className="text-[10px] text-amber-600 bg-amber-50 px-3 py-1.5 rounded-xl font-black uppercase tracking-widest mt-2 flex items-center gap-2">
                                            <AlertTriangle size={12} /> Todas las unidades tienen GPS vinculado.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-end p-8 space-x-3 bg-slate-50/50 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-8 py-3.5 rounded-xl font-black uppercase tracking-widest text-[11px] text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-all active:scale-95"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending || availableUnits.filter(v => !v.device_id || v.device_id === 'null').length === 0}
                                    className="px-8 py-3.5 rounded-xl shadow-xl shadow-blue-200 font-black uppercase tracking-widest text-[11px] text-white bg-[#007AFF] hover:bg-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:opacity-50 transition-all active:scale-95 flex items-center gap-2"
                                >
                                    {isPending ? (editingDevice ? 'Guardando...' : 'Vinculando...') : (editingDevice ? 'Guardar Cambios' : 'Vincular y Activar')}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
