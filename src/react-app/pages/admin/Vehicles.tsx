import { useState, useEffect } from 'react';
import AdminLayout from '@/react-app/components/AdminLayout';
import VehicleBrandInput from '@/react-app/components/VehicleBrandInput';
import VehicleModelInput from '@/react-app/components/VehicleModelInput';
import StateAndCitySelects from '@/react-app/components/StateAndCitySelects';
import { Plus, Search, Edit, Trash2, Car, Gauge, Fuel } from 'lucide-react';
import type { Vehicle } from '@/shared/types';

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    plates: '',
    vin: '',
    vehicle_type: 'car',
    fuel_type: 'Diesel',
    odometer_km: 0,
    odometer_miles: 0,
    odometer_unit: 'km',
    state: '',
    city: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Vehicle | null>(null);

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      const response = await fetch('/api/vehicles');
      const result = await response.json();
      if (result.success) {
        setVehicles(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/vehicles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        setVehicles([result.data, ...vehicles]);
        setShowCreateForm(false);
        setFormData({
          name: '',
          brand: '',
          model: '',
          year: new Date().getFullYear(),
          color: '',
          plates: '',
          vin: '',
          vehicle_type: 'car',
          fuel_type: 'Diesel',
          odometer_km: 0,
          odometer_miles: 0,
          odometer_unit: 'km',
          state: '',
          city: ''
        });
      } else {
        alert('Error al crear vehículo: ' + result.error);
      }
    } catch (error) {
      console.error('Error creating vehicle:', error);
      alert('Error al crear vehículo');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      name: (vehicle as any).name || '',
      brand: vehicle.brand,
      model: vehicle.model,
      year: vehicle.year,
      color: (vehicle as any).color || '',
      plates: (vehicle as any).plates || '',
      vin: vehicle.vin,
      vehicle_type: (vehicle as any).vehicle_type || 'car',
      fuel_type: (vehicle as any).fuel_type || 'Diesel',
      odometer_km: vehicle.odometer_km,
      odometer_miles: vehicle.odometer_miles,
      odometer_unit: 'km',
      state: (vehicle as any).state || '',
      city: (vehicle as any).city || ''
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingVehicle) return;

    setIsSubmitting(true);

    try {
      const updateData = {
        name: formData.name,
        brand: formData.brand,
        model: formData.model,
        year: formData.year,
        color: formData.color,
        plates: formData.plates,
        vin: formData.vin,
        vehicle_type: formData.vehicle_type,
        fuel_type: formData.fuel_type,
        odometer_km: formData.odometer_km,
        odometer_miles: formData.odometer_miles,
        city: formData.city,
        state: formData.state
      };

      const response = await fetch(`/api/vehicles/${editingVehicle.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const result = await response.json();

      if (result.success) {
        const updatedVehicles = vehicles.map(v =>
          v.id === editingVehicle.id ? result.data : v
        );
        setVehicles(updatedVehicles);
        setEditingVehicle(null);
        setFormData({
          name: '',
          brand: '',
          model: '',
          year: new Date().getFullYear(),
          color: '',
          plates: '',
          vin: '',
          vehicle_type: 'car',
          fuel_type: 'Diesel',
          odometer_km: 0,
          odometer_miles: 0,
          odometer_unit: 'km',
          state: '',
          city: ''
        });
      } else {
        alert('Error al actualizar vehículo: ' + result.error);
      }
    } catch (error) {
      console.error('Error updating vehicle:', error);
      alert('Error al actualizar vehículo');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (vehicle: Vehicle) => {
    try {
      const response = await fetch(`/api/vehicles/${vehicle.id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        const updatedVehicles = vehicles.filter(v => v.id !== vehicle.id);
        setVehicles(updatedVehicles);
        setDeleteConfirm(null);
      } else {
        alert('Error al eliminar vehículo: ' + result.error);
      }
    } catch (error) {
      console.error('Error deleting vehicle:', error);
      alert('Error al eliminar vehículo');
    }
  };

  const filteredVehicles = vehicles.filter(vehicle =>
    vehicle.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vehicle.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vehicle.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vehicle.vin.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ((vehicle as any).name && (vehicle as any).name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    ((vehicle as any).plates && (vehicle as any).plates.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Gestión de Unidades
            </h1>
            <p className="text-gray-600">
              Administra la flota de vehículos
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nueva Unidad
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar por marca, modelo, número o VIN..."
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
                Registrar Nueva Unidad
              </h2>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre / Alias
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Nombre o alias de la unidad"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Marca
                    </label>
                    <VehicleBrandInput
                      value={formData.brand}
                      onChange={(value) => setFormData({ ...formData, brand: value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Modelo
                      </label>
                      <VehicleModelInput
                        value={formData.model}
                        brand={formData.brand}
                        onChange={(value) => setFormData({ ...formData, model: value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Año
                      </label>
                      <input
                        type="number"
                        required
                        min="1900"
                        max={new Date().getFullYear() + 1}
                        value={formData.year}
                        onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Color
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.color}
                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Color del vehículo"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Placas
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.plates}
                        onChange={(e) => setFormData({ ...formData, plates: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Número de placas"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Unidad
                    </label>
                    <select
                      required
                      value={formData.vehicle_type}
                      onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="car">Automóvil</option>
                      <option value="van">Van / Carga Menor</option>
                      <option value="pickup">Pick-up / Camioneta</option>
                      <option value="truck">Camión Pesado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Combustible
                    </label>
                    <select
                      required
                      value={formData.fuel_type}
                      onChange={(e) => setFormData({ ...formData, fuel_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="Gasolina">Gasolina</option>
                      <option value="Diesel">Diesel</option>
                      <option value="Eléctrico">Eléctrico</option>
                    </select>
                  </div>
                  <div>
                    <StateAndCitySelects
                      selectedState={formData.state}
                      selectedCity={formData.city}
                      onStateChange={(state) => setFormData({ ...formData, state })}
                      onCityChange={(city) => setFormData({ ...formData, city })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número VIN
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.vin}
                      onChange={(e) => setFormData({ ...formData, vin: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Número de identificación vehicular"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Odómetro
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        min="0"
                        value={formData.odometer_unit === 'km' ? formData.odometer_km : formData.odometer_miles}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 0;
                          if (formData.odometer_unit === 'km') {
                            setFormData({ ...formData, odometer_km: value, odometer_miles: Math.round(value * 0.621371) });
                          } else {
                            setFormData({ ...formData, odometer_miles: value, odometer_km: Math.round(value / 0.621371) });
                          }
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="0"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, odometer_unit: formData.odometer_unit === 'km' ? 'mi' : 'km' })}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors border border-gray-300"
                      >
                        {formData.odometer_unit}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.odometer_unit === 'km'
                        ? `≈ ${formData.odometer_miles} millas`
                        : `≈ ${formData.odometer_km} kilómetros`
                      }
                    </p>
                  </div>

                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-900 mb-2">
                      Campo Autogenerado
                    </h4>
                    <p className="text-xs text-blue-700">
                      Al guardar se generará automáticamente un Número de Unidad secuencial
                      único que comienza en 11 y se incrementa.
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
                    {isSubmitting ? 'Creando...' : 'Crear Unidad'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Form Modal */}
        {editingVehicle && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Editar Unidad
              </h2>
              <form onSubmit={handleUpdate}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre / Alias
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Nombre o alias de la unidad"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Marca
                    </label>
                    <VehicleBrandInput
                      value={formData.brand}
                      onChange={(value) => setFormData({ ...formData, brand: value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Modelo
                      </label>
                      <VehicleModelInput
                        value={formData.model}
                        brand={formData.brand}
                        onChange={(value) => setFormData({ ...formData, model: value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Año
                      </label>
                      <input
                        type="number"
                        required
                        min="1900"
                        max={new Date().getFullYear() + 1}
                        value={formData.year}
                        onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Color
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.color}
                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Color del vehículo"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Placas
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.plates}
                        onChange={(e) => setFormData({ ...formData, plates: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Número de placas"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Unidad
                    </label>
                    <select
                      required
                      value={formData.vehicle_type}
                      onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="car">Automóvil</option>
                      <option value="van">Van / Carga Menor</option>
                      <option value="pickup">Pick-up / Camioneta</option>
                      <option value="truck">Camión Pesado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Combustible
                    </label>
                    <select
                      required
                      value={formData.fuel_type}
                      onChange={(e) => setFormData({ ...formData, fuel_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="Gasolina">Gasolina</option>
                      <option value="Diesel">Diesel</option>
                      <option value="Eléctrico">Eléctrico</option>
                    </select>
                  </div>
                  <div>
                    <StateAndCitySelects
                      selectedState={formData.state}
                      selectedCity={formData.city}
                      onStateChange={(state) => setFormData({ ...formData, state })}
                      onCityChange={(city) => setFormData({ ...formData, city })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Odómetro
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        min="0"
                        value={formData.odometer_unit === 'km' ? formData.odometer_km : formData.odometer_miles}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 0;
                          if (formData.odometer_unit === 'km') {
                            setFormData({ ...formData, odometer_km: value, odometer_miles: Math.round(value * 0.621371) });
                          } else {
                            setFormData({ ...formData, odometer_miles: value, odometer_km: Math.round(value / 0.621371) });
                          }
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="0"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, odometer_unit: formData.odometer_unit === 'km' ? 'mi' : 'km' })}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors border border-gray-300"
                      >
                        {formData.odometer_unit}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.odometer_unit === 'km'
                        ? `≈ ${formData.odometer_miles} millas`
                        : `≈ ${formData.odometer_km} kilómetros`
                      }
                    </p>
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setEditingVehicle(null)}
                    className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? 'Actualizando...' : 'Actualizar Unidad'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Confirmar Eliminación
              </h2>
              <p className="text-gray-600 mb-6">
                ¿Estás seguro de que quieres eliminar la unidad{' '}
                <strong>{(deleteConfirm as any).name || deleteConfirm.vehicle_number}</strong>?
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

        {/* Vehicles List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-2 text-gray-600">Cargando unidades...</p>
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className="p-8 text-center">
              <Car className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {searchTerm ? 'No se encontraron unidades que coincidan con la búsqueda' : 'No hay unidades registradas'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredVehicles.map((vehicle) => (
                <div key={vehicle.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                        <Car className="w-6 h-6 text-green-600" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium text-gray-900">
                            {(vehicle as any).name || vehicle.vehicle_number}
                          </h3>
                          <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                            Activo
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">
                          Unidad #{vehicle.vehicle_number} • {vehicle.brand} {vehicle.model} ({vehicle.year})
                        </p>
                        <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mt-2">
                          <div className="flex items-center">
                            <Gauge className="w-4 h-4 mr-1" />
                            {vehicle.odometer_km} km
                          </div>
                          {(vehicle as any).fuel_type && (
                            <div className="flex items-center">
                              <Fuel className="w-4 h-4 mr-1" />
                              {(vehicle as any).fuel_type}
                            </div>
                          )}
                          {(vehicle as any).plates && (
                            <div className="flex items-center">
                              <span className="w-4 h-4 mr-1">🚗</span>
                              {(vehicle as any).plates}
                            </div>
                          )}
                          {(vehicle as any).color && (
                            <div className="flex items-center">
                              <span className="w-4 h-4 mr-1">🎨</span>
                              {(vehicle as any).color}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEdit(vehicle)}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(vehicle)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
