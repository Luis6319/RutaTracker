import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import DriverLayout from '@/react-app/components/DriverLayout';
import { Play, MapPin, Clock, User, Car } from 'lucide-react';
import type { Route } from '@/shared/types';

export default function DriverRoutesPage() {
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchRoutes();
  }, []);

  const fetchRoutes = async () => {
    try {
      const response = await fetch('/api/routes');
      const result = await response.json();
      if (result.success) {
        setRoutes(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching routes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartRoute = (routeId: number) => {
    navigate(`/driver/route/${routeId}`);
  };

  return (
    <DriverLayout
      centerButton={{
        icon: Play,
        label: 'Seleccionar Ruta',
        onClick: () => {},
        variant: 'primary'
      }}
    >
      <div className="p-4 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Rutas Disponibles
          </h1>
          <p className="text-gray-600">
            Selecciona una ruta para comenzar tu jornada
          </p>
        </div>

        {/* Routes List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-600">Cargando rutas...</p>
            </div>
          ) : routes.length === 0 ? (
            <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 text-center">
              <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">
                No hay rutas disponibles
              </p>
              <p className="text-sm text-gray-500">
                Contacta al administrador para asignar rutas
              </p>
            </div>
          ) : (
            routes.map((route) => (
              <div
                key={route.id}
                className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {route.name}
                    </h3>
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      {route.driver_number && (
                        <div className="flex items-center">
                          <User className="w-4 h-4 mr-1" />
                          Chofer #{route.driver_number}
                        </div>
                      )}
                      {route.vehicle_number && (
                        <div className="flex items-center">
                          <Car className="w-4 h-4 mr-1" />
                          {route.vehicle_number} - {route.brand} {route.model}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartRoute(route.id)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center transition-colors"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Iniciar
                  </button>
                </div>

                <div className="border-t border-gray-200 pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center text-gray-600">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span>Paradas disponibles</span>
                    </div>
                    <div className="flex items-center text-gray-600">
                      <Clock className="w-4 h-4 mr-1" />
                      <span>Sin tiempo estimado</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            Instrucciones
          </h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li className="flex items-start">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
              Selecciona la ruta que deseas ejecutar
            </li>
            <li className="flex items-start">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
              Elige si iniciar la 1ra o 2da vuelta
            </li>
            <li className="flex items-start">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
              Sigue las instrucciones en cada parada
            </li>
            <li className="flex items-start">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
              Registra fotos y datos en cada punto
            </li>
          </ul>
        </div>
      </div>
    </DriverLayout>
  );
}
