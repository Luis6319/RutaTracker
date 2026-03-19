import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useDriverAuth } from '@/react-app/contexts/DriverAuthContext';
import { useRouteExecution } from '@/react-app/contexts/RouteExecutionContext';
import DriverNavigationLayout from '@/react-app/components/DriverNavigationLayout';
import DriverAuthGuard from '@/react-app/components/DriverAuthGuard';
import { Play, MapPin, Clock, User, Car, CheckCircle } from 'lucide-react';
import type { Route } from '@/shared/types';

export default function DriverRoutesPage() {
  const navigate = useNavigate();
  const { driver } = useDriverAuth();
  const { execution } = useRouteExecution();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (driver) {
      fetchDriverRoutes();
    }
  }, [driver]);

  const fetchDriverRoutes = async () => {
    try {
      const response = await fetch('/api/driver/routes');
      const result = await response.json();
      if (result.success) {
        setRoutes(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching driver routes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectRoute = (routeId: number) => {
    navigate(`/driver/route/${routeId}`);
  };

  return (
    <DriverAuthGuard>
      <DriverNavigationLayout>
        <div className="p-4 space-y-6">
          {/* Header */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Mis Rutas Asignadas
            </h1>
            <p className="text-gray-600">
              Selecciona una ruta para comenzar o continuar tu jornada
            </p>
          </div>

          {/* Active Route Alert */}
          {execution && execution.status !== 'completed' && (
            <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-xl p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold mb-1">
                    Tienes una ruta {execution.status === 'in_progress' ? 'activa' : 'pausada'}
                  </h2>
                  <p className="text-orange-100">
                    Ruta ID: {execution.route_id} • Vuelta {execution.round_number}
                  </p>
                </div>
                <button
                  onClick={() => navigate(`/driver/route/${execution.route_id}`)}
                  className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  {execution.status === 'in_progress' ? 'Continuar' : 'Reanudar'}
                </button>
              </div>
            </div>
          )}

          {/* Routes List */}
          <div className="space-y-4">
            {isLoading ? (
              <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 text-center">
                <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-gray-600">Cargando tus rutas...</p>
              </div>
            ) : routes.length === 0 ? (
              <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 text-center">
                <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No tienes rutas asignadas
                </h3>
                <p className="text-gray-600 mb-4">
                  Contacta a tu administrador para que te asigne rutas
                </p>
                <div className="bg-blue-50 rounded-lg p-4 text-left">
                  <h4 className="font-medium text-blue-900 mb-2">
                    ¿Qué necesitas para empezar?
                  </h4>
                  <ul className="space-y-1 text-sm text-blue-800">
                    <li>• Tener al menos una ruta asignada por el administrador</li>
                    <li>• Verificar que tengas una unidad vehicular asignada</li>
                    <li>• Asegurarte de tener acceso a la cámara del dispositivo</li>
                  </ul>
                </div>
              </div>
            ) : (
              routes.map((route) => (
                <div
                  key={route.id}
                  className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {route.name}
                      </h3>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-600">
                        {route.vehicle_number && (
                          <div className="flex items-center">
                            <Car className="w-4 h-4 mr-2 text-gray-500" />
                            <span>
                              {route.vehicle_number} - {route.brand} {route.model}
                            </span>
                          </div>
                        )}
                        
                        <div className="flex items-center">
                          <User className="w-4 h-4 mr-2 text-gray-500" />
                          <span>Chofer #{driver?.driver_number}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="ml-4">
                      <button
                        onClick={() => handleSelectRoute(route.id)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center transition-colors min-w-[120px] justify-center"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Iniciar
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center text-gray-600">
                        <MapPin className="w-4 h-4 mr-1" />
                        <span>Paradas programadas</span>
                      </div>
                      <div className="flex items-center text-gray-600">
                        <Clock className="w-4 h-4 mr-1" />
                        <span>Disponible ahora</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Route completion status */}
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div>
                        <div className="flex items-center justify-center mb-1">
                          <CheckCircle className="w-4 h-4 text-gray-400 mr-1" />
                          <span className="text-sm font-medium text-gray-600">1ra Vuelta</span>
                        </div>
                        <span className="text-xs text-gray-500 px-2 py-1 bg-gray-200 rounded-full">
                          Pendiente
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center justify-center mb-1">
                          <CheckCircle className="w-4 h-4 text-gray-400 mr-1" />
                          <span className="text-sm font-medium text-gray-600">2da Vuelta</span>
                        </div>
                        <span className="text-xs text-gray-500 px-2 py-1 bg-gray-200 rounded-full">
                          Bloqueada
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">
              Instrucciones para el Chofer
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-blue-800 mb-2">Antes de iniciar:</h4>
                <ul className="space-y-1 text-sm text-blue-700">
                  <li>• Verifica que tu dispositivo esté cargado</li>
                  <li>• Confirma acceso a la cámara</li>
                  <li>• Revisa los datos de tu unidad vehicular</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-blue-800 mb-2">Durante la ruta:</h4>
                <ul className="space-y-1 text-sm text-blue-700">
                  <li>• Registra fotos de entrada y salida</li>
                  <li>• Completa la información de cada parada</li>
                  <li>• Los cronómetros funcionan automáticamente</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </DriverNavigationLayout>
    </DriverAuthGuard>
  );
}
