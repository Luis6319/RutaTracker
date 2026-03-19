import DriverLayout from '@/react-app/components/DriverLayout';
import { Calendar, Clock, MapPin, TrendingUp } from 'lucide-react';

export default function DriverHistoryPage() {
  return (
    <DriverLayout>
      <div className="p-4 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Historial de Rutas
          </h1>
          <p className="text-gray-600">
            Revisa el historial de tus rutas completadas
          </p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Rutas
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  0
                </p>
              </div>
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Tiempo Total
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  0h 0m
                </p>
              </div>
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Empty State */}
        <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No hay historial aún
          </h3>
          <p className="text-gray-600 mb-4">
            Cuando completes tu primera ruta, aparecerá aquí con todos los detalles
          </p>
          <div className="bg-blue-50 rounded-lg p-4 text-left">
            <h4 className="font-medium text-blue-900 mb-2">
              ¿Qué incluirá el historial?
            </h4>
            <ul className="space-y-1 text-sm text-blue-800">
              <li className="flex items-start">
                <TrendingUp className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                Línea de tiempo detallada de cada ruta
              </li>
              <li className="flex items-start">
                <Clock className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                Tiempos de viaje y paradas
              </li>
              <li className="flex items-start">
                <MapPin className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                Desglose de mercancía por parada
              </li>
            </ul>
          </div>
        </div>
      </div>
    </DriverLayout>
  );
}
