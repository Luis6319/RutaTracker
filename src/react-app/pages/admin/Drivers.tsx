import { useState, useEffect } from 'react';
import AdminLayout from '@/react-app/components/AdminLayout';
import StateAndCitySelects from '@/react-app/components/StateAndCitySelects';
import { Plus, Search, Edit, Trash2, User, Mail, MapPin, Eye, Car, Truck, Link2, Search as SearchIcon, X, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Driver, Vehicle } from '@/shared/types';
import { motion, AnimatePresence } from 'framer-motion';

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [credentialsModal, setCredentialsModal] = useState<{driverId: number, credentials: {email: string, password: string}} | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Driver | null>(null);
  const [vehicleAssignmentModal, setVehicleAssignmentModal] = useState<{driver: Driver, assignedVehicles: Vehicle[]} | null>(null);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<number[]>([]);
  const [vehicleSearchTerm, setVehicleSearchTerm] = useState('');

  useEffect(() => {
    fetchDrivers();
    fetchVehicles();
  }, []);

  const fetchDrivers = async () => {
    try {
      const response = await fetch('/api/drivers');
      const result = await response.json();
      if (result.success) {
        setDrivers(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching drivers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchVehicles = async () => {
    try {
      const response = await fetch('/api/vehicles');
      const result = await response.json();
      if (result.success) {
        setVehicles(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    }
  };

  const handleManageVehicles = async (driver: Driver) => {
    try {
      const response = await fetch(`/api/drivers/${driver.id}/vehicles`);
      const result = await response.json();
      if (result.success) {
        const assignedVehicles = result.data || [];
        setVehicleAssignmentModal({ driver, assignedVehicles });
        setSelectedVehicleIds(assignedVehicles.map((v: Vehicle) => v.id));
      }
    } catch (error) {
      console.error('Error fetching driver vehicles:', error);
    }
  };

  const handleSaveVehicleAssignments = async () => {
    if (!vehicleAssignmentModal) return;
    
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/drivers/${vehicleAssignmentModal.driver.id}/vehicles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vehicle_ids: selectedVehicleIds }),
      });

      const result = await response.json();
      
      if (result.success) {
        setVehicleAssignmentModal(null);
        setSelectedVehicleIds([]);
        await fetchDrivers(); // Refresh to show updated vehicle assignments
      } else {
        alert('Error al asignar unidades: ' + result.error);
      }
    } catch (error) {
      console.error('Error assigning vehicles:', error);
      alert('Error al asignar unidades');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleVehicleSelection = (vehicleId: number) => {
    if (selectedVehicleIds.includes(vehicleId)) {
      setSelectedVehicleIds(selectedVehicleIds.filter(id => id !== vehicleId));
    } else {
      setSelectedVehicleIds([...selectedVehicleIds, vehicleId]);
    }
  };

  const generateCredentials = (fullName: string) => {
    // Generate 6-digit driver number
    const driverNumber = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Generate email using driver number
    const email = `${driverNumber}@TRL.com`;
    
    // Generate password using initials + 5 random digits
    const initials = fullName.split(' ')
      .map(name => name.charAt(0).toUpperCase())
      .join('');
    const randomDigits = Math.floor(10000 + Math.random() * 90000).toString();
    const password = initials + randomDigits;
    
    return { driverNumber, email, password };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setIsSubmitting(true);

    try {
      const { driverNumber, email, password } = generateCredentials(formData.fullName);
      
      const driverData = {
        driver_number: driverNumber,
        email,
        password,
        full_name: formData.fullName,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        state: formData.state
      };

      const response = await fetch('/api/drivers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(driverData),
      });

      const result = await response.json();
      
      if (result.success) {
        setDrivers([result.data, ...drivers]);
        setShowCreateForm(false);
        setFormData({
          fullName: '',
          phone: '',
          address: '',
          city: '',
          state: ''
        });
        
        // Show credentials modal
        setCredentialsModal({
          driverId: result.data.id,
          credentials: { email, password }
        });
      } else {
        alert('Error al crear chofer: ' + result.error);
      }
    } catch (error) {
      console.error('Error creating driver:', error);
      alert('Error al crear chofer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (driver: Driver) => {
    setEditingDriver(driver);
    setFormData({
      fullName: (driver as any).full_name || '',
      phone: (driver as any).phone || '',
      address: driver.address || '',
      city: driver.city || '',
      state: driver.state || ''
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingDriver) return;
    
    setIsSubmitting(true);

    try {
      const updateData = {
        fullName: formData.fullName,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        state: formData.state
      };

      const response = await fetch(`/api/drivers/${editingDriver.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const result = await response.json();
      
      if (result.success) {
        const updatedDrivers = drivers.map(d => 
          d.id === editingDriver.id ? result.data : d
        );
        setDrivers(updatedDrivers);
        setEditingDriver(null);
        setFormData({
          fullName: '',
          phone: '',
          address: '',
          city: '',
          state: ''
        });
      } else {
        alert('Error al actualizar chofer: ' + result.error);
      }
    } catch (error) {
      console.error('Error updating driver:', error);
      alert('Error al actualizar chofer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (driver: Driver) => {
    try {
      const response = await fetch(`/api/drivers/${driver.id}`, {
        method: 'DELETE',
      });

      const result = await response.json();
      
      if (result.success) {
        const updatedDrivers = drivers.filter(d => d.id !== driver.id);
        setDrivers(updatedDrivers);
        setDeleteConfirm(null);
      } else {
        alert('Error al eliminar chofer: ' + result.error);
      }
    } catch (error) {
      console.error('Error deleting driver:', error);
      alert('Error al eliminar chofer');
    }
  };

  const filteredDrivers = drivers.filter(driver =>
    (driver.email && driver.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    driver.driver_number.includes(searchTerm) ||
    (driver.full_name && driver.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (driver.address && driver.address.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Gestión de Choferes
            </h1>
            <p className="text-gray-600">
              Administra la información de todos los choferes y sus unidades asignadas
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nuevo Chofer
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar por nombre, email, número o dirección..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Create Form Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Registrar Nuevo Chofer
              </h2>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Nombre completo del chofer"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número de Teléfono
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Número de teléfono"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Dirección
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.address}
                      onChange={(e) => setFormData({...formData, address: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Calle, número, colonia"
                    />
                  </div>
                  
                  <StateAndCitySelects
                    selectedState={formData.state}
                    selectedCity={formData.city}
                    onStateChange={(state) => setFormData({...formData, state})}
                    onCityChange={(city) => setFormData({...formData, city})}
                    required
                  />
                  
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-900 mb-2">
                      Campos Autogenerados
                    </h4>
                    <p className="text-xs text-blue-700">
                      Al guardar se generarán automáticamente: Número de Chofer (6 dígitos), 
                      Email ([número]@TRL.com), Contraseña (iniciales + 5 dígitos) y Fecha de Inicio.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? 'Creando...' : 'Crear Chofer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Form Modal */}
        {editingDriver && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Editar Chofer
              </h2>
              <form onSubmit={handleUpdate}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Nombre completo del chofer"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número de Teléfono
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Número de teléfono"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Dirección
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.address}
                      onChange={(e) => setFormData({...formData, address: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Calle, número, colonia"
                    />
                  </div>
                  
                  <StateAndCitySelects
                    selectedState={formData.state}
                    selectedCity={formData.city}
                    onStateChange={(state) => setFormData({...formData, state})}
                    onCityChange={(city) => setFormData({...formData, city})}
                    required
                  />
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setEditingDriver(null)}
                    className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? 'Actualizando...' : 'Actualizar Chofer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Vehicle Assignment Modal (Glassmorphism Redesign) */}
        <AnimatePresence>
          {vehicleAssignmentModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setVehicleAssignmentModal(null)}
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white/90 backdrop-blur-2xl rounded-[40px] shadow-2xl w-full max-w-2xl overflow-hidden border border-white/50"
              >
                <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                      Asignar Unidad
                    </h2>
                    <p className="text-slate-500 font-medium">
                      {(vehicleAssignmentModal.driver as any).full_name || `Chofer #${vehicleAssignmentModal.driver.driver_number}`}
                    </p>
                  </div>
                  <button 
                    onClick={() => setVehicleAssignmentModal(null)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
                  >
                    <X size={24} />
                  </button>
                </div>
                
                <div className="p-8 space-y-6">
                  {/* Searchable Select Logic */}
                  <div className="relative">
                    <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Buscar unidad por nombre, número o placas..."
                      value={vehicleSearchTerm}
                      onChange={(e) => setVehicleSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-slate-100/50 border border-slate-200 rounded-3xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold text-slate-900"
                    />
                  </div>

                  <div className="max-h-[40vh] overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                    {vehicles.filter(v => 
                      v.vehicle_number.toLowerCase().includes(vehicleSearchTerm.toLowerCase()) ||
                      (v as any).name?.toLowerCase().includes(vehicleSearchTerm.toLowerCase()) ||
                      v.plates?.toLowerCase().includes(vehicleSearchTerm.toLowerCase())
                    ).map((vehicle) => {
                      const isSelected = selectedVehicleIds.includes(vehicle.id);
                      // Simplified occupancy logic: if assigned to another driver (heuristic based on existing string)
                      const isOccupiedByOthers = drivers.some(d => 
                        d.id !== vehicleAssignmentModal.driver.id && 
                        (d as any).assigned_vehicles?.includes(vehicle.vehicle_number)
                      );

                      return (
                        <div
                          key={vehicle.id}
                          onClick={() => toggleVehicleSelection(vehicle.id)}
                          className={`group flex items-center p-5 rounded-[32px] border-2 transition-all cursor-pointer ${
                            isSelected 
                            ? 'border-blue-500 bg-blue-50/50' 
                            : 'border-slate-100 bg-white hover:border-slate-200 hover:shadow-lg hover:shadow-slate-200/50'
                          }`}
                        >
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                            isSelected ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'
                          }`}>
                            <Truck size={24} />
                          </div>
                          <div className="ml-4 flex-1">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="font-black text-slate-900 uppercase tracking-tight leading-tight">
                                  {(vehicle as any).name || vehicle.vehicle_number}
                                </h4>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                  {vehicle.brand} {vehicle.model} • {vehicle.plates}
                                </p>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                {isOccupiedByOthers ? (
                                  <span className="flex items-center gap-1 text-[10px] font-black text-amber-600 bg-amber-50 px-2 py-1 rounded-full uppercase tracking-widest">
                                    <AlertCircle size={10} /> Ocupado
                                  </span>
                                ) : (
                                  <span className="flex items-center gap-1 text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full uppercase tracking-widest">
                                    <CheckCircle2 size={10} /> Disponible
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                <div className="p-8 bg-slate-50/50 flex items-center justify-between">
                  <div className="text-sm font-black text-slate-400 uppercase tracking-widest">
                    {selectedVehicleIds.length} {selectedVehicleIds.length === 1 ? 'Seleccionada' : 'Seleccionadas'}
                  </div>
                  <div className="flex gap-4">
                    <button
                      onClick={() => {
                        setVehicleAssignmentModal(null);
                        setSelectedVehicleIds([]);
                      }}
                      className="px-8 py-4 text-slate-600 font-black uppercase tracking-widest text-[11px] rounded-2xl hover:bg-slate-200/50 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleSaveVehicleAssignments}
                      disabled={isSubmitting}
                      className="px-8 py-4 bg-[#007bff] hover:bg-blue-600 text-white font-black uppercase tracking-widest text-[11px] rounded-2xl shadow-xl shadow-blue-200 active:scale-95 transition-all disabled:opacity-50"
                    >
                      {isSubmitting ? 'Guardando...' : 'Confirmar Asignación'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Confirmar Eliminación
              </h2>
              <p className="text-gray-600 mb-6">
                ¿Estás seguro de que quieres eliminar al chofer{' '}
                <strong>{(deleteConfirm as any).full_name || `#${deleteConfirm.driver_number}`}</strong>?
                Esta acción no se puede deshacer.
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Credentials Modal */}
        {credentialsModal && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Credenciales del Chofer
              </h2>
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-800 mb-3">
                    Credenciales del chofer:
                  </p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-blue-900 mb-1">
                        Email / Usuario
                      </label>
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={credentialsModal.credentials.email}
                          readOnly
                          className="flex-1 px-3 py-2 border border-blue-300 rounded-lg bg-blue-50 text-blue-900 font-mono"
                        />
                        <button
                          onClick={() => navigator.clipboard.writeText(credentialsModal.credentials.email)}
                          className="p-2 text-blue-600 hover:text-blue-800"
                        >
                          📋
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-blue-900 mb-1">
                        Contraseña
                      </label>
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={credentialsModal.credentials.password}
                          readOnly
                          className="flex-1 px-3 py-2 border border-blue-300 rounded-lg bg-blue-50 text-blue-900 font-mono"
                        />
                        <button
                          onClick={() => navigator.clipboard.writeText(credentialsModal.credentials.password)}
                          className="p-2 text-blue-600 hover:text-blue-800"
                        >
                          📋
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setCredentialsModal(null)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Premium Drivers Table */}
        <div className="bg-white/70 backdrop-blur-md rounded-[40px] shadow-sm border border-slate-100 overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center">
              <div className="animate-spin w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-4 text-slate-500 font-black uppercase tracking-widest text-xs">Sincronizando choferes...</p>
            </div>
          ) : filteredDrivers.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <User className="w-10 h-10 text-slate-300" />
              </div>
              <p className="text-slate-900 font-black text-xl mb-2">No hay resultados</p>
              <p className="text-slate-400 font-medium">
                {searchTerm ? 'Prueba con otros términos de búsqueda' : 'Comienza registrando tu primer chofer'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-8 py-6 text-left text-[11px] font-black text-slate-400 uppercase tracking-widest">Nombre / Info</th>
                    <th className="px-8 py-6 text-left text-[11px] font-black text-slate-400 uppercase tracking-widest">Identificador / Usuario</th>
                    <th className="px-8 py-6 text-left text-[11px] font-black text-slate-400 uppercase tracking-widest">Estado</th>
                    <th className="px-8 py-6 text-right text-[11px] font-black text-slate-400 uppercase tracking-widest">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDrivers.map((driver) => (
                    <tr key={driver.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-blue-50 text-[#007bff] rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                            <User size={24} />
                          </div>
                          <div>
                            <h4 className="font-black text-slate-900 tracking-tight leading-tight">
                              {(driver as any).full_name || `Chofer #${driver.driver_number}`}
                            </h4>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">{driver.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div>
                          <div className="font-black text-slate-900 text-sm">#{driver.driver_number}</div>
                          {/* Unit Assigned Badge */}
                          {(driver as any).assigned_vehicles && (
                            <div className="mt-2 inline-flex items-center gap-1.5 bg-blue-50 text-[#007bff] px-3 py-1.5 rounded-xl border border-blue-100">
                              <Truck size={12} className="fill-blue-500/10" />
                              <span className="text-[10px] font-black uppercase tracking-wider leading-none">
                                {(driver as any).assigned_vehicles}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                          <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Activo</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleManageVehicles(driver)}
                            className="w-10 h-10 flex items-center justify-center bg-blue-50 text-[#007bff] hover:bg-[#007bff] hover:text-white rounded-xl transition-all shadow-sm active:scale-90"
                            title="Asignar Unidad"
                          >
                            <Truck size={18} />
                          </button>
                          <button 
                            onClick={() => setCredentialsModal({
                              driverId: driver.id,
                              credentials: { email: driver.email || '', password: '******' }
                            })}
                            className="w-10 h-10 flex items-center justify-center bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white rounded-xl transition-all active:scale-90"
                            title="Ver credenciales"
                          >
                            <Eye size={18} />
                          </button>
                          <button 
                            onClick={() => handleEdit(driver)}
                            className="w-10 h-10 flex items-center justify-center bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white rounded-xl transition-all active:scale-90"
                            title="Editar"
                          >
                            <Edit size={18} />
                          </button>
                          <button 
                            onClick={() => setDeleteConfirm(driver)}
                            className="w-10 h-10 flex items-center justify-center bg-red-50 text-red-400 hover:bg-red-500 hover:text-white rounded-xl transition-all active:scale-90"
                            title="Eliminar"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
