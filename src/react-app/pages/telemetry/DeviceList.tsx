import { Activity, Plus, Search, Clock, ChevronRight, Trash2, AlertTriangle, Edit2 } from 'lucide-react';
import { useState, useTransition } from 'react';
import LinkDeviceModal from './LinkDeviceModal';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useVehicles } from '../../contexts/VehiclesContext';
import { supabase } from '../../lib/supabase';

interface DeviceListProps {
    onSelectDevice: (id: string, device: any) => void;
}

export default function DeviceList({ onSelectDevice }: DeviceListProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [deviceToEdit, setDeviceToEdit] = useState<any | null>(null);

    // Utilizamos nuestro global VehiclesContext
    const { vehicles, loading: isLoading, updateVehicleGlobal } = useVehicles();

    // Obtenemos todos los vinculados listos de la BD compartida
    const devices = vehicles.filter(v => v.device_id && v.device_id !== 'null');

    const [isPending, startTransition] = useTransition();

    // iOS Alert State
    const [deviceToDelete, setDeviceToDelete] = useState<any | null>(null);

    const handleLinkDevice = async (imei: string, unitId: string, phoneNumber: string) => {
        // Encontrar unidad real en Context
        const baseUnit = vehicles.find((u: any) => u.id.toString() === unitId.toString());
        if (!baseUnit) throw new Error("Unidad no encontrada en estado global");

        const isEditing = !!deviceToEdit;
        const oldImei = deviceToEdit?.device_id;

        const optimisticDev = {
            ...baseUnit,
            device_id: imei,
            sim_number: phoneNumber,
            status: 'online',
            lastActivity: isEditing ? 'Actualizando...' : 'Sincronizando...'
        };

        // UI Updates fast!
        startTransition(() => {
            updateVehicleGlobal(optimisticDev);
        });

        try {
            // 1. Enviar a Servidor Traccar
            // Si estamos editando y el IMEI cambió, deberíamos avisar o borrar el anterior
            // Por simplicidad, Traccar POST suele actuar como upsert o registro nuevo.
            // Si el IMEI es el mismo, actualiza el 'phone'.
            const traccarRes = await fetch('/api/traccar/devices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    name: optimisticDev.unit_identifier || optimisticDev.economic_number || `${optimisticDev.brand} ${optimisticDev.model}`, 
                    uniqueId: imei,
                    phone: phoneNumber
                })
            });

            if (!traccarRes.ok && traccarRes.status !== 404) {
                 const errText = await traccarRes.text();
                 // Si es 409 pero estamos editando el mismo IMEI, no es error crítico
                 if (traccarRes.status === 409 && isEditing && imei === oldImei) {
                     // Todo bien, se asume actualización partial
                 } else if (traccarRes.status === 400 || traccarRes.status === 409) {
                    throw new Error('El IMEI ya está registrado en otro dispositivo.');
                 }
            }

            // Si el IMEI cambió, borramos el viejo de Traccar para no dejar basura
            if (isEditing && oldImei && oldImei !== imei) {
                fetch(`/api/traccar/devices?uniqueId=${oldImei}`, { method: 'DELETE' }).catch(console.error);
            }

            // 2. Vincular device_id y sim_number en tabla vehicles
            const { data: dbData, error: dbError } = await supabase
                .from('vehicles')
                .update({ 
                    device_id: imei,
                    sim_number: phoneNumber 
                })
                .eq('id', unitId)
                .select()
                .single();

            if (dbError) throw new Error(dbError.message);

            updateVehicleGlobal({
                ...dbData,
                status: 'online',
                lastActivity: 'Transmitiendo...'
            });

            const unitName = dbData.unit_identifier || dbData.economic_number || dbData.name || `Unidad #${dbData.id}`;
            toast.success(isEditing ? `Cambios guardados en Unidad ${unitName}` : `Dispositivo vinculado correctamente a la Unidad ${unitName}`);
            
            setIsModalOpen(false);
            setDeviceToEdit(null);

        } catch (error: any) {
            updateVehicleGlobal({ ...baseUnit, device_id: isEditing ? oldImei : null });
            toast.error(error.message || 'Error al procesar el dispositivo');
            throw error;
        }
    };

    const confirmDelete = async () => {
        if (!deviceToDelete) return;

        const devId = deviceToDelete.id;
        const imei = deviceToDelete.device_id;

        // Optimistic Remove (volvemos `device_id: null`)
        startTransition(() => {
            updateVehicleGlobal({ ...deviceToDelete, device_id: null });
        });

        const snapshot = { ...deviceToDelete };
        setDeviceToDelete(null);

        try {
            // 1. Borrar de Traccar
            const traccarRes = await fetch(`/api/traccar/devices?uniqueId=${imei}`, {
                method: 'DELETE'
            });

            if (!traccarRes.ok && traccarRes.status !== 404) {
                console.warn("Aviso de Traccar al eliminar:", await traccarRes.text());
            }

            // 2. Limpiar campo device_id en vehicles
            const { data: dbData, error: dbError } = await supabase
                .from('vehicles')
                .update({ device_id: null })
                .eq('id', devId)
                .select()
                .single();

            if (dbError) {
                throw new Error(dbError.message || 'Error actualizando base de datos');
            }

            // Update real de BD
            updateVehicleGlobal(dbData);

            toast.success('Dispositivo desvinculado con éxito', {
                style: { borderRadius: '12px', background: '#333', color: '#fff' }
            });

        } catch (err: any) {
            // Revert on error
            updateVehicleGlobal(snapshot);
            toast.error(err.message || 'Falló la desvinculación');
        }
    };

    const filteredDevices = devices.filter((device: any) =>
        (device.device_id && device.device_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (device.name && device.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (device.brand && device.brand.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="p-6 h-full flex flex-col max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-[#007AFF]/10 flex items-center justify-center">
                            <Activity className="w-5 h-5 text-[#007AFF]" />
                        </div>
                        Telemetría FMC003
                    </h1>
                    <p className="text-sm text-gray-500 mt-1 ml-10">Gestión de dispositivos de rastreo satelital</p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Buscar por IMEI o Unidad..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-white/50 backdrop-blur-md border border-gray-200/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20 focus:border-[#007AFF] transition-all"
                        />
                    </div>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 bg-[#007AFF] text-white px-4 py-2 rounded-xl font-medium shadow-sm shadow-[#007AFF]/20 hover:bg-blue-600 transition-all hover:shadow-md hover:shadow-[#007AFF]/30"
                    >
                        <Plus className="w-4 h-4" />
                        <span className="hidden sm:inline">Vincular</span>
                    </button>
                </div>
            </div>

            {/* List Container - iOS Style Table */}
            <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-sm border border-gray-200/50 overflow-hidden flex-1">
                {isLoading ? (
                    <div className="flex items-center justify-center h-full min-h-[400px]">
                        <div className="animate-spin w-8 h-8 border-4 border-[#007AFF] border-t-transparent rounded-full mx-auto"></div>
                    </div>
                ) : filteredDevices.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-gray-400">
                        <Activity className="w-12 h-12 mb-4 opacity-50" />
                        <p className="text-sm font-medium">Ningún dispositivo vinculado aún.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-gray-100/50 bg-gray-50/50">
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Dispositivo (IMEI)</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Unidad Vinculada</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Última Actividad</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100/50">
                                <AnimatePresence>
                                    {filteredDevices.map((device: any) => (
                                        <motion.tr
                                            initial={{ opacity: 0, scale: 0.98, backgroundColor: '#f0fdf4' }}
                                            animate={{ opacity: 1, scale: 1, backgroundColor: 'transparent' }}
                                            exit={{ opacity: 0, x: -20, backgroundColor: '#fef2f2' }}
                                            key={device.id}
                                            className="hover:bg-gray-50/50 cursor-pointer transition-colors group"
                                        >
                                            <td className="px-6 py-4" onClick={() => onSelectDevice(device.id, device)}>
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-gray-100/80 backdrop-blur-md flex items-center justify-center">
                                                        <Activity className="w-5 h-5 text-[#007AFF]/70" />
                                                    </div>
                                                    <div>
                                                        <div className="font-mono text-sm font-medium text-gray-900">{device.device_id}</div>
                                                        <div className="text-xs text-gray-500">Teltonika FMC003</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4" onClick={() => onSelectDevice(device.id, device)}>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-medium text-[#007AFF] hover:underline">
                                                        {device.unit_identifier || device.economic_number || `Unidad #${device.id}`}
                                                    </span>
                                                    <span className="text-xs text-gray-500">{device.brand} {device.model}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4" onClick={() => onSelectDevice(device.id, device)}>
                                                <div className="flex items-center gap-2">
                                                    <span className="relative flex h-3 w-3">
                                                        <span className={`relative inline-flex rounded-full h-3 w-3 bg-[#10b981] shadow-[0_0_8px_#10b981]`}></span>
                                                    </span>
                                                    <span className="text-sm font-medium text-gray-700">En línea</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4" onClick={() => onSelectDevice(device.id, device)}>
                                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                                    <Clock className="w-4 h-4 text-[#007AFF]/50" />
                                                    {device.lastActivity || 'Operativo'}
                                                    {isPending && device.lastActivity === 'Sincronizando...' && (
                                                        <span className="ml-2 text-xs text-[#007AFF] animate-pulse">(Sincronizando...)</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        title="Editar Configuración"
                                                        onClick={(e) => { e.stopPropagation(); setDeviceToEdit(device); setIsModalOpen(true); }}
                                                        className="p-2 rounded-lg text-slate-400 hover:text-[#007AFF] hover:bg-blue-50/50 transition-colors"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        title="Desvincular Dispositivo"
                                                        onClick={(e) => { e.stopPropagation(); setDeviceToDelete(device); }}
                                                        className="p-2 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50/50 transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                    <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-[#007AFF] transition-colors" onClick={() => onSelectDevice(device.id, device)} />
                                                </div>
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* iOS Style Confirmation Alert */}
            <AnimatePresence>
                {deviceToDelete && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 10 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 10 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                            className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
                        >
                            <div className="p-6 text-center">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100/50 mb-4">
                                    <AlertTriangle className="h-8 w-8 text-red-500" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 leading-tight tracking-tight">Desvincular Dispositivo</h3>
                                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                                    ¿Estás seguro que deseas desvincular el IMEI <strong className="font-mono text-gray-800">{deviceToDelete.device_id}</strong> de la unidad <strong className="text-gray-800">{deviceToDelete.name}</strong>? Se borrará la asociación.
                                </p>
                            </div>
                            <div className="flex border-t border-gray-200/50">
                                <button
                                    onClick={() => setDeviceToDelete(null)}
                                    className="flex-1 px-4 py-4 text-sm font-medium text-[#007AFF] hover:bg-gray-50/50 transition-colors border-r border-gray-200/50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={confirmDelete}
                                    className="flex-1 px-4 py-4 text-sm font-semibold text-red-500 hover:bg-red-50/50 transition-colors"
                                >
                                    Desvincular
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <LinkDeviceModal
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setDeviceToEdit(null); }}
                onLink={handleLinkDevice}
                editingDevice={deviceToEdit}
            />
        </div>
    );
}
