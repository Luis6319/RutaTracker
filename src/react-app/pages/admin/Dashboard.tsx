import { useState, useEffect } from 'react';
import AdminLayout from '@/react-app/components/AdminLayout';
import { Users, Car, Store, Route, TrendingUp } from 'lucide-react';

interface DashboardStats {
  drivers: number;
  vehicles: number;
  stores: number;
  routes: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    drivers: 0,
    vehicles: 0,
    stores: 0,
    routes: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch stats from all endpoints
        const [driversRes, vehiclesRes, storesRes, routesRes] = await Promise.all([
          fetch('/api/drivers'),
          fetch('/api/vehicles'),
          fetch('/api/stores'),
          fetch('/api/routes')
        ]);

        const [drivers, vehicles, stores, routes] = await Promise.all([
          driversRes.json(),
          vehiclesRes.json(),
          storesRes.json(),
          routesRes.json()
        ]);

        setStats({
          drivers: drivers.data?.length || 0,
          vehicles: vehicles.data?.length || 0,
          stores: stores.data?.length || 0,
          routes: routes.data?.length || 0
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      name: 'Choferes',
      value: stats.drivers,
      icon: Users,
      color: 'blue',
      href: '/admin/drivers'
    },
    {
      name: 'Unidades',
      value: stats.vehicles,
      icon: Car,
      color: 'green',
      href: '/admin/vehicles'
    },
    {
      name: 'Tiendas',
      value: stats.stores,
      icon: Store,
      color: 'purple',
      href: '/admin/stores'
    },
    {
      name: 'Rutas',
      value: stats.routes,
      icon: Route,
      color: 'orange',
      href: '/admin/routes'
    }
  ];

  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    green: 'bg-green-50 text-green-600 border-green-200',
    purple: 'bg-purple-50 text-purple-600 border-purple-200',
    orange: 'bg-orange-50 text-orange-600 border-orange-200'
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Panel de Administración
          </h1>
          <p className="text-gray-600">
            Gestiona choferes, unidades, tiendas y rutas desde un solo lugar
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.name}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {stat.name}
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {isLoading ? '...' : stat.value}
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center ${colorClasses[stat.color as keyof typeof colorClasses]}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
                <div className="mt-4">
                  <a
                    href={stat.href}
                    className="text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    Ver todos →
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
            Acciones Rápidas
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="/admin/drivers"
              className="flex items-center p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors group"
            >
              <Users className="w-8 h-8 text-blue-600 mr-3" />
              <div>
                <p className="font-medium text-gray-900 group-hover:text-blue-900">
                  Nuevo Chofer
                </p>
                <p className="text-sm text-gray-600">
                  Registrar chofer
                </p>
              </div>
            </a>

            <a
              href="/admin/vehicles"
              className="flex items-center p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors group"
            >
              <Car className="w-8 h-8 text-green-600 mr-3" />
              <div>
                <p className="font-medium text-gray-900 group-hover:text-green-900">
                  Nueva Unidad
                </p>
                <p className="text-sm text-gray-600">
                  Registrar vehículo
                </p>
              </div>
            </a>

            <a
              href="/admin/stores"
              className="flex items-center p-4 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors group"
            >
              <Store className="w-8 h-8 text-purple-600 mr-3" />
              <div>
                <p className="font-medium text-gray-900 group-hover:text-purple-900">
                  Nueva Tienda
                </p>
                <p className="text-sm text-gray-600">
                  Registrar tienda
                </p>
              </div>
            </a>

            <a
              href="/admin/routes"
              className="flex items-center p-4 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors group"
            >
              <Route className="w-8 h-8 text-orange-600 mr-3" />
              <div>
                <p className="font-medium text-gray-900 group-hover:text-orange-900">
                  Nueva Ruta
                </p>
                <p className="text-sm text-gray-600">
                  Crear ruta
                </p>
              </div>
            </a>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
