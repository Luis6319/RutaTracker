import { useState, useEffect } from 'react';
import AdminLayout from '@/react-app/components/AdminLayout';
import RouteBuilderByType from '@/react-app/components/RouteBuilderByType';
import { Plus, Search, Edit, Trash2, Route, MapPin, User } from 'lucide-react';
import type { Route as RouteType, Driver, Store } from '@/shared/types';

export default function RoutesPage() {
  const [routes, setRoutes] = useState<RouteType[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    driver_id: 0
  });
  const [selectedStores, setSelectedStores] = useState<Store[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteType | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<RouteType | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [routesRes, driversRes] = await Promise.all([
        fetch('/api/routes'),
        fetch('/api/drivers')
      ]);

      const [routesData, driversData] = await Promise.all([
        routesRes.json(),
        driversRes.json()
      ]);

      if (routesData.success) {
        setRoutes(routesData.data || []);
      }
      if (driversData.success) {
        setDrivers(driversData.data || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedStores.length === 0) {
      alert('Por favor añade al menos una parada a la ruta');
      return;
    }
    
    if (!formData.driver_id) {
      alert('Por favor selecciona un chofer');
      return;
    }
    
    setIsSubmitting(true);

    try {
      const routeData = {
        name: formData.name,
        driver_id: formData.driver_id,
        store_ids: selectedStores.map(store => store.id)
      };

      const response = await fetch('/api/routes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(routeData),
      });

      const result = await response.json();
      
      if (result.success) {
        await fetchData();
        setShowCreateForm(false);
        setFormData({
          name: '',
          driver_id: 0
        });
        setSelectedStores([]);
      } else {
        alert('Error al crear ruta: ' + result.error);
      }
    } catch (error) {
      console.error('Error creating route:', error);
      alert('Error al crear ruta');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (route: RouteType) => {
    setEditingRoute(route);
    setFormData({
      name: route.name,
      driver_id: route.driver_id || 0
    });
    
    // Load the assigned stores for this route
    try {
      const response = await fetch(`/api/routes/${route.id}/stops`);
      const result = await response.json();
      if (result.success && result.data) {
        const stores = result.data.map((stop: any) => stop.store || stop);
        setSelectedStores(stores);
      } else {
        setSelectedStores([]);
      }
    } catch (error) {
      console.error('Error loading route stops:', error);
      setSelectedStores([]);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingRoute) return;
    
    if (!formData.driver_id) {
      alert('Por favor selecciona un chofer');
      return;
    }
    
    setIsSubmitting(true);

    try {
      const routeData = {
        name: formData.name,
        driver_id: formData.driver_id,
        store_ids: selectedStores.map(store => store.id)
      };

      const response = await fetch(`/api/routes/${editingRoute.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(routeData),
      });

      const result = await response.json();
      
      if (result.success) {
        await fetchData();
        setEditingRoute(null);
        setFormData({
          name: '',
          driver_id: 0
        });
        setSelectedStores([]);
      } else {
        alert('Error al actualizar ruta: ' + result.error);
      }
    } catch (error) {
      console.error('Error updating route:', error);
      alert('Error al actualizar ruta');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (route: RouteType) => {
    try {
      const response = await fetch(`/api/routes/${route.id}`, {
        method: 'DELETE',
      });

      const result = await response.json();
      
      if (result.success) {
        const updatedRoutes = routes.filter(r => r.id !== route.id);
        setRoutes(updatedRoutes);
        setDeleteConfirm(null);
      } else {
        alert('Error al eliminar ruta: ' + result.error);
      }
    } catch (error) {
      console.error('Error deleting route:', error);
      alert('Error al eliminar ruta');
    }
  };

  const filteredRoutes = routes.filter(route =>
    route.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Gestión de Rutas
            </h1>
            <p className="text-gray-600">
              Administra las rutas y asignaciones de choferes
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nueva Ruta
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar rutas por nombre..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Create Form Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  Crear Nueva Ruta
                </h2>
              </div>
              
              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Basic Info */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nombre de la Ruta
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Nombre descriptivo de la ruta"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Asignar Chofer
                      </label>
                      <select
                        required
                        value={formData.driver_id}
                        onChange={(e) => setFormData({...formData, driver_id: parseInt(e.target.value)})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Seleccionar chofer</option>
                        {drivers.map(driver => (
                          <option key={driver.id} value={driver.id}>
                            {(driver as any).full_name ? `${(driver as any).full_name} (#${driver.driver_number})` : `Chofer #${driver.driver_number}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Info Message */}
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-900 mb-2">
                      Selección de Unidad
                    </h4>
                    <p className="text-xs text-blue-700">
                      El chofer seleccionará la unidad al iniciar la ruta desde sus unidades asignadas. 
                      Asegúrate de asignar unidades al chofer en el apartado de Gestión de Choferes.
                    </p>
                  </div>

                  {/* Validation Messages */}
                  {drivers.length === 0 && (
                    <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                      <p className="text-amber-800">
                        No hay choferes registrados. 
                        <a href="/admin/drivers" className="font-medium underline ml-1">
                          Registra un chofer primero
                        </a>
                      </p>
                    </div>
                  )}

                  {/* Drag & Drop Route Builder */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Configurar Paradas de la Ruta
                    </h3>
                    <RouteBuilderByType
                      selectedStores={selectedStores}
                      onStoresChange={setSelectedStores}
                    />
                  </div>

                  {/* Form Actions */}
                  <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting || drivers.length === 0 || selectedStores.length === 0}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                    >
                      {isSubmitting ? 'Creando...' : 'Crear Ruta'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Edit Form Modal */}
        {editingRoute && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  Editar Ruta
                </h2>
              </div>
              
              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <form onSubmit={handleUpdate} className="space-y-6">
                  {/* Basic Info */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nombre de la Ruta
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Nombre descriptivo de la ruta"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Asignar Chofer
                      </label>
                      <select
                        required
                        value={formData.driver_id}
                        onChange={(e) => setFormData({...formData, driver_id: parseInt(e.target.value)})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Seleccionar chofer</option>
                        {drivers.map(driver => (
                          <option key={driver.id} value={driver.id}>
                            {(driver as any).full_name ? `${(driver as any).full_name} (#${driver.driver_number})` : `Chofer #${driver.driver_number}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Drag & Drop Route Builder */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Configurar Paradas de la Ruta
                    </h3>
                    <RouteBuilderByType
                      selectedStores={selectedStores}
                      onStoresChange={setSelectedStores}
                    />
                  </div>

                  {/* Form Actions */}
                  <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => setEditingRoute(null)}
                      className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting || drivers.length === 0}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                    >
                      {isSubmitting ? 'Actualizando...' : 'Actualizar Ruta'}
                    </button>
                  </div>
                </form>
              </div>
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
                ¿Estás seguro de que quieres eliminar la ruta{' '}
                <strong>{deleteConfirm.name}</strong>?
                Esta acción eliminará también todas las paradas configuradas y no se puede deshacer.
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

        {/* Routes List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-2 text-gray-600">Cargando rutas...</p>
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="p-8 text-center">
              <Route className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {searchTerm ? 'No se encontraron rutas que coincidan con la búsqueda' : 'No hay rutas registradas'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredRoutes.map((route) => (
                <div key={route.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                        <Route className="w-6 h-6 text-orange-600" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium text-gray-900">
                            {route.name}
                          </h3>
                          <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                            Activa
                          </span>
                        </div>
                        <div className="text-sm text-gray-600 mt-2">
                          {route.driver_number && (
                            <div className="flex items-center">
                              <User className="w-4 h-4 mr-1" />
                              {(route as any).driver_name || route.driver_email?.split('@')[0] || `Chofer #${route.driver_number}`}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center text-sm text-gray-600 mt-1">
                          <MapPin className="w-4 h-4 mr-1" />
                          Paradas configuradas
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => handleEdit(route)}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setDeleteConfirm(route)}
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
