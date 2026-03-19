import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useDriverAuth } from '@/react-app/contexts/DriverAuthContext';
import { useRouteExecution } from '@/react-app/contexts/RouteExecutionContext';
import DriverNavigationLayout from '@/react-app/components/DriverNavigationLayout';
import DriverAuthGuard from '@/react-app/components/DriverAuthGuard';
import StopFormModal from '@/react-app/components/StopFormModal';
import { 
  Play, 
  Pause, 
  Square, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  MapPin,
  Store,
  Navigation,
  Timer,
  Edit,
  Package,
  Truck,
  Car
} from 'lucide-react';
import type { Route, RouteStop, StopLog, Vehicle } from '@/shared/types';
import clsx from 'clsx';

export default function DriverRouteExecutionPage() {
  const { routeId } = useParams();
  const navigate = useNavigate();
  const { driver } = useDriverAuth();
  const {
    execution,
    route,
    stops,
    completedStopIds,
    skippedStopIds,
    currentStopProgress,
    routeTimer,
    travelTimer,
    stopTimer,
    startRouteExecution,
    pauseRouteExecution,
    completeRouteExecution,
    startStop,
    updateStopLog,
    updateStopProgress,
    completeStop,
    skipStop,
    clearStopProgress,
    startStopTimer,
    formatTime,
    clearExecution
  } = useRouteExecution();

  const [selectedRound, setSelectedRound] = useState<1 | 2 | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<number | null>(null);
  const [driverVehicles, setDriverVehicles] = useState<Vehicle[]>([]);
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(true);
  const [routeData, setRouteData] = useState<Route | null>(null);
  const [routeStops, setRouteStops] = useState<RouteStop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [currentStopLog, setCurrentStopLog] = useState<Partial<StopLog>>({});
  const [hasEntryPhoto, setHasEntryPhoto] = useState(false);
  const [hasExitPhoto, setHasExitPhoto] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [currentModalStop, setCurrentModalStop] = useState<RouteStop | null>(null);

  useEffect(() => {
    if (routeId && driver) {
      fetchRouteData();
      fetchDriverVehicles();
    }
  }, [routeId, driver]);

  useEffect(() => {
    // Check if we have an active execution for this route
    if (execution && execution.route_id === parseInt(routeId || '0')) {
      setSelectedRound(execution.round_number as 1 | 2);
      if (execution.vehicle_id) {
        setSelectedVehicle(execution.vehicle_id);
      }
    }
  }, [execution, routeId]);

  const fetchDriverVehicles = async () => {
    try {
      console.log('Fetching driver vehicles...');
      const response = await fetch('/api/driver/vehicles');
      const result = await response.json();
      
      console.log('Driver vehicles response:', result);
      
      if (result.success) {
        const vehicles = result.data || [];
        console.log('Loaded vehicles:', vehicles.length);
        setDriverVehicles(vehicles);
      } else {
        console.error('Failed to fetch vehicles:', result.error);
      }
    } catch (error) {
      console.error('Error fetching driver vehicles:', error);
    } finally {
      setIsLoadingVehicles(false);
    }
  };

  const fetchRouteData = async () => {
    if (!routeId) return;
    
    try {
      console.log('Fetching route data for ID:', routeId);
      
      const [routeResponse, stopsResponse] = await Promise.all([
        fetch(`/api/routes/${routeId}`),
        fetch(`/api/routes/${routeId}/stops`)
      ]);
      
      const routeResult = await routeResponse.json();
      const stopsResult = await stopsResponse.json();
      
      console.log('Route result:', routeResult);
      console.log('Stops result:', stopsResult);
      
      if (routeResult.success && stopsResult.success) {
        setRouteData(routeResult.data);
        setRouteStops(stopsResult.data || []);
      } else {
        console.error('Error in API responses:', { routeResult, stopsResult });
      }
    } catch (error) {
      console.error('Error fetching route data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartRoute = async () => {
    if (!selectedRound || !routeId) return;
    
    if (!selectedVehicle) {
      alert('Por favor selecciona una unidad antes de iniciar la ruta');
      return;
    }
    
    const success = await startRouteExecution(parseInt(routeId), selectedRound, selectedVehicle);
    if (!success) {
      alert('Error al iniciar la ruta');
    }
  };

  const handleStopAction = async (stop: RouteStop, stopIndex: number, action: 'start' | 'continue') => {
    console.log('Opening stop modal for:', stop);
    
    // Load saved progress if continuing
    if (action === 'continue' && currentStopProgress) {
      const savedData = currentStopProgress.formData || {};
      setCurrentStopLog(savedData);
      
      // Restore photo states from saved data or progress
      setHasEntryPhoto((savedData as any).hasEntryPhoto || currentStopProgress.hasEntryPhoto || false);
      setHasExitPhoto((savedData as any).hasExitPhoto || currentStopProgress.hasExitPhoto || false);
    } else if (action === 'start') {
      await startStop(stop.store_id, stopIndex);
      startStopTimer();
      setCurrentStopLog({});
      setHasEntryPhoto(false);
      setHasExitPhoto(false);
    }
    
    setCurrentModalStop(stop);
    setStopModalOpen(true);
  };

  const handleModalClose = () => {
    // Save ALL current progress before closing - this is handled in StopFormModal now
    setStopModalOpen(false);
    // Don't reset currentModalStop - keep it for reference
  };

  const handleEntryPhoto = async () => {
    setHasEntryPhoto(true);
    
    // Start stop timer if not already running
    if (!stopTimer.isRunning) {
      startStopTimer();
    }
    
    // Update the stop log with entry photo
    await updateStopLog({
      entry_photo_url: `entry_photo_${Date.now()}.jpg`
    });
    
    // Update progress with photo state
    updateStopProgress({
      hasEntryPhoto: true,
      formData: {
        ...currentStopLog,
        hasEntryPhoto: true,
        entry_photo_url: `entry_photo_${Date.now()}.jpg`
      }
    });
  };

  const handleExitPhoto = async () => {
    setHasExitPhoto(true);
    
    // Update the stop log with exit photo
    await updateStopLog({
      exit_photo_url: `exit_photo_${Date.now()}.jpg`
    });
    
    // Update progress with photo state
    updateStopProgress({
      hasExitPhoto: true,
      formData: {
        ...currentStopLog,
        hasExitPhoto: true,
        exit_photo_url: `exit_photo_${Date.now()}.jpg`
      }
    });
  };

  const handleCompleteStop = async () => {
    if (!currentModalStop) return;
    
    // Extract container data from currentStopLog before completing
    const logData = currentStopLog as any;
    
    // Prepare the data to save based on store type
    const containerData: any = {
      departure_time: new Date().toISOString(),
      stop_duration_seconds: stopTimer.elapsed,
    };
    
    if (currentModalStop.store?.type === 'TM') {
      // For TM stores: save recoleccion data and cajas vacias data
      if (logData.recoleccionData) {
        containerData.bread_containers = logData.recoleccionData.pan?.quantity || 0;
        containerData.meat_containers = logData.recoleccionData.carnes?.quantity || 0;
        containerData.tortilla_containers = logData.recoleccionData.tortillas?.quantity || 0;
      }
      if (logData.cajasVaciasData) {
        containerData.empty_boxes_left_bread = logData.cajasVaciasData.pan?.quantity || 0;
        containerData.empty_boxes_left_meat = logData.cajasVaciasData.carnes?.quantity || 0;
        containerData.empty_boxes_left_tortilla = logData.cajasVaciasData.tortillas?.quantity || 0;
      }
      if (logData.mercanciaExtraNotes) {
        containerData.notes = logData.mercanciaExtraNotes;
      }
    } else {
      // For BAE stores: save entrega data and recolectar cajas data
      if (logData.entregaData) {
        containerData.bread_containers = logData.entregaData.pan?.quantity || 0;
        containerData.meat_containers = logData.entregaData.carnes?.quantity || 0;
        containerData.tortilla_containers = logData.entregaData.tortillas?.quantity || 0;
      }
      if (logData.recolectarCajasData) {
        containerData.empty_boxes_collected_bread = logData.recolectarCajasData.pan?.quantity || 0;
        containerData.empty_boxes_collected_meat = logData.recolectarCajasData.carnes?.quantity || 0;
        containerData.empty_boxes_collected_tortilla = logData.recolectarCajasData.tortillas?.quantity || 0;
      }
    }
    
    // Update stop log with all the container data
    await updateStopLog(containerData);
    
    await completeStop(currentModalStop.store_id);
    setStopModalOpen(false);
    setCurrentModalStop(null);
    setHasEntryPhoto(false);
    setHasExitPhoto(false);
    setCurrentStopLog({});
    clearStopProgress();
    
    // Check if all stops are completed or skipped
    const remainingStops = stopsToShow.filter(stop => 
      !completedStopIds.has(stop.store_id) && 
      !skippedStopIds.has(stop.store_id) &&
      stop.store_id !== currentModalStop.store_id
    );
    
    if (remainingStops.length === 0) {
      setShowCompletionModal(true);
    }
  };

  const handleSkipStopFromList = async (stop: RouteStop) => {
    const confirmSkip = confirm('¿Estás seguro de que quieres omitir esta parada? Podrás reactivarla después si es necesario.');
    if (!confirmSkip) return;

    // If this stop is in progress, clear its progress
    if (currentStopProgress?.stopId === stop.store_id) {
      clearStopProgress();
      setHasEntryPhoto(false);
      setHasExitPhoto(false);
      setCurrentStopLog({});
    }

    await skipStop(stop.store_id);
    
    // Check if all stops are completed or skipped
    const remainingStops = stopsToShow.filter(s => 
      !completedStopIds.has(s.store_id) && 
      !skippedStopIds.has(s.store_id) &&
      s.store_id !== stop.store_id
    );
    
    if (remainingStops.length === 0) {
      setShowCompletionModal(true);
    }
  };

  const handleCompleteRoute = async () => {
    await completeRouteExecution();
    setShowCompletionModal(false);
    
    // Show option to start second round if this was first round
    if (selectedRound === 1) {
      const startSecond = confirm('¿Deseas iniciar la segunda vuelta ahora?');
      if (startSecond) {
        setSelectedRound(2);
        await startRouteExecution(parseInt(routeId!), 2, selectedVehicle!);
      } else {
        clearExecution();
        navigate('/driver/routes');
      }
    } else {
      clearExecution();
      navigate('/driver/routes');
    }
  };

  const getStopStatus = (stop: RouteStop) => {
    if (skippedStopIds.has(stop.store_id)) return 'skipped';
    if (completedStopIds.has(stop.store_id)) return 'completed';
    if (currentStopProgress?.stopId === stop.store_id) {
      return currentStopProgress.isInProgress ? 'in_progress' : 'current';
    }
    return 'pending';
  };

  const groupStopsByType = (stops: RouteStop[]) => {
    const tmStops = stops.filter(stop => stop.store?.type === 'TM');
    const baeStops = stops.filter(stop => stop.store?.type === 'BAE');
    return { tmStops, baeStops };
  };

  if (!routeId) {
    navigate('/driver/routes');
    return null;
  }

  if (isLoading) {
    return (
      <DriverAuthGuard>
        <DriverNavigationLayout>
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-600">Cargando ruta...</p>
            </div>
          </div>
        </DriverNavigationLayout>
      </DriverAuthGuard>
    );
  }

  if (!execution || execution.status === 'completed') {
    // Route selection screen
    return (
      <DriverAuthGuard>
        <DriverNavigationLayout>
          <div className="p-4 space-y-6">
            {/* Route Info */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {routeData?.name || `Ruta #${routeId}`}
              </h1>
              <p className="text-gray-600 mb-4">
                Selecciona tu unidad y la vuelta para comenzar
              </p>
              
              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                <div className="flex items-center">
                  <MapPin className="w-4 h-4 mr-2" />
                  <span>{routeStops.length} paradas programadas</span>
                </div>
                <div className="flex items-center">
                  <Store className="w-4 h-4 mr-2" />
                  <span>Chofer #{driver?.driver_number}</span>
                </div>
              </div>
            </div>

            {/* Stops Preview */}
            {routeStops.length > 0 && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Paradas Programadas ({routeStops.length})
                </h3>
                
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {routeStops.map((stop, index) => (
                    <div
                      key={stop.id}
                      className="p-3 rounded-lg border border-gray-200 bg-gray-50"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-gray-900">
                            {stop.store?.name || 'Tienda sin nombre'}
                          </h4>
                          <p className="text-sm text-gray-600">
                            {stop.store?.type} • {stop.store?.determinant_number}
                          </p>
                          <p className="text-xs text-gray-500">
                            {stop.store?.address}
                          </p>
                        </div>
                        
                        <div className="text-sm text-gray-500">
                          Parada #{index + 1}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vehicle Selection */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Car className="w-5 h-5 mr-2" />
                Selecciona tu Unidad
                {isLoadingVehicles && <span className="ml-2 text-sm text-gray-500">(Cargando...)</span>}
                {!isLoadingVehicles && <span className="ml-2 text-sm text-gray-500">({driverVehicles.length} disponibles)</span>}
              </h3>
              
              {isLoadingVehicles ? (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="text-center">
                    <div className="animate-spin w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-2"></div>
                    <p className="text-sm text-gray-600">Cargando unidades...</p>
                  </div>
                </div>
              ) : driverVehicles.length === 0 ? (
                <div className="bg-amber-50 rounded-xl p-6 border border-amber-200">
                  <div className="flex items-start">
                    <AlertCircle className="w-5 h-5 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-amber-900 mb-1">
                        No tienes unidades asignadas
                      </h4>
                      <p className="text-sm text-amber-800">
                        Contacta al administrador para que te asigne al menos una unidad antes de iniciar rutas.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {driverVehicles.map((vehicle) => (
                    <button
                      key={vehicle.id}
                      onClick={() => setSelectedVehicle(vehicle.id)}
                      className={clsx(
                        "p-4 rounded-xl border-2 transition-all text-left",
                        selectedVehicle === vehicle.id
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className={clsx(
                            "w-12 h-12 rounded-lg flex items-center justify-center mr-4",
                            selectedVehicle === vehicle.id
                              ? 'bg-green-100'
                              : 'bg-gray-100'
                          )}>
                            <Car className={clsx(
                              "w-6 h-6",
                              selectedVehicle === vehicle.id
                                ? 'text-green-600'
                                : 'text-gray-600'
                            )} />
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              {(vehicle as any).name || vehicle.vehicle_number}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {vehicle.brand} {vehicle.model} ({vehicle.year})
                            </p>
                            <div className="flex items-center space-x-3 text-xs text-gray-500 mt-1">
                              <span>#{vehicle.vehicle_number}</span>
                              {(vehicle as any).plates && (
                                <span>• {(vehicle as any).plates}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        {selectedVehicle === vehicle.id && (
                          <CheckCircle className="w-6 h-6 text-green-600" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Round Selection */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Selecciona la Vuelta</h3>
              
              <button
                onClick={() => setSelectedRound(1)}
                disabled={!selectedVehicle}
                className={clsx(
                  "w-full p-6 rounded-xl border-2 transition-all",
                  !selectedVehicle && "opacity-50 cursor-not-allowed",
                  selectedRound === 1
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                )}
              >
                <div className="text-left">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Primera Vuelta
                  </h3>
                  <p className="text-gray-600 text-sm mb-3">
                    Inicia la primera vuelta de la ruta. Disponible para comenzar.
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                      Disponible
                    </span>
                    <div className="text-sm text-gray-500">
                      {routeStops.length} paradas
                    </div>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setSelectedRound(2)}
                disabled={true}
                className="w-full p-6 rounded-xl border-2 border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed"
              >
                <div className="text-left">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Segunda Vuelta
                  </h3>
                  <p className="text-gray-600 text-sm mb-3">
                    Solo disponible después de completar la primera vuelta.
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 text-xs bg-gray-100 text-gray-800 rounded-full">
                      Bloqueada
                    </span>
                    <div className="text-sm text-gray-500">
                      {routeStops.length} paradas
                    </div>
                  </div>
                </div>
              </button>
            </div>

            {/* Start Button */}
            {selectedRound && selectedVehicle && (
              <button
                onClick={handleStartRoute}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white py-4 rounded-xl flex items-center justify-center text-lg font-semibold transition-colors shadow-lg"
              >
                <Play className="w-6 h-6 mr-2" />
                Iniciar {selectedRound === 1 ? 'Primera' : 'Segunda'} Vuelta
              </button>
            )}

            {/* Instructions */}
            <div className="bg-amber-50 rounded-xl p-6 border border-amber-200">
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-amber-900 mb-2">
                    Importante antes de iniciar
                  </h3>
                  <ul className="space-y-1 text-sm text-amber-800">
                    <li>• Selecciona primero la unidad que vas a usar</li>
                    <li>• Después selecciona la vuelta que vas a realizar</li>
                    <li>• Asegúrate de tener tu dispositivo cargado</li>
                    <li>• Verifica que tengas acceso a la cámara</li>
                    <li>• Registra todas las fotos y datos requeridos en cada parada</li>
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

  // Route execution screen - use route stops or execution stops
  const stopsToShow = stops.length > 0 ? stops : routeStops;
  
  const getCurrentStop = () => {
    if (!currentStopProgress) return null;
    return stopsToShow.find(stop => stop.store_id === currentStopProgress.stopId) || null;
  };
  
  const currentStop = getCurrentStop();
  const { tmStops, baeStops } = groupStopsByType(stopsToShow);
  
  const completedCount = completedStopIds.size;
  const totalStops = stopsToShow.length;
  
  return (
    <DriverAuthGuard>
      <DriverNavigationLayout>
        <div className="p-4 space-y-6">
          {/* Route Progress Header */}
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-xl font-bold mb-1">
                  {route?.name || routeData?.name || `Ruta #${routeId}`} - Vuelta {execution.round_number}
                </h1>
                <p className="text-green-100">
                  {execution.status === 'in_progress' ? 'En progreso' : 'Pausada'} • 
                  {completedCount} de {totalStops} paradas completadas
                </p>
              </div>
              <div className="flex space-x-2">
                {execution.status === 'in_progress' && (
                  <button
                    onClick={pauseRouteExecution}
                    className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg transition-colors"
                  >
                    <Pause className="w-5 h-5" />
                  </button>
                )}
                <button
                  onClick={() => setShowCompletionModal(true)}
                  className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg transition-colors"
                >
                  <Square className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-white/20 rounded-full h-2">
              <div 
                className="bg-white h-2 rounded-full transition-all duration-300"
                style={{ width: `${(completedCount / Math.max(totalStops, 1)) * 100}%` }}
              />
            </div>
          </div>

          {/* Timers */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Timer className="w-5 h-5 mr-2" />
              Cronómetros
            </h3>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-sm text-gray-600 mb-1">Ruta Total</p>
                <p className="text-xl font-bold text-gray-900">{formatTime(routeTimer.elapsed)}</p>
                <div className={clsx(
                  "w-2 h-2 rounded-full mx-auto mt-1",
                  routeTimer.isRunning ? "bg-green-500 animate-pulse" : "bg-gray-300"
                )} />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Viaje</p>
                <p className="text-xl font-bold text-blue-600">{formatTime(travelTimer.elapsed)}</p>
                <div className={clsx(
                  "w-2 h-2 rounded-full mx-auto mt-1",
                  travelTimer.isRunning ? "bg-blue-500 animate-pulse" : "bg-gray-300"
                )} />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Parada</p>
                <p className="text-xl font-bold text-green-600">{formatTime(stopTimer.elapsed)}</p>
                <div className={clsx(
                  "w-2 h-2 rounded-full mx-auto mt-1",
                  stopTimer.isRunning ? "bg-green-500 animate-pulse" : "bg-gray-300"
                )} />
              </div>
            </div>
          </div>

          {/* Current Stop in Progress */}
          {currentStop && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Navigation className="w-5 h-5 mr-2" />
                Parada en Progreso
              </h2>
              
              <div className="bg-orange-50 rounded-lg p-4 mb-4">
                <h3 className="font-semibold text-orange-900 mb-2">
                  {currentStop.store?.name || 'Tienda sin nombre'}
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm text-orange-800">
                  <div>
                    <span className="font-medium">Tipo:</span> {currentStop.store?.type || 'N/A'}
                  </div>
                  <div>
                    <span className="font-medium">Número:</span> {currentStop.store?.determinant_number || 'N/A'}
                  </div>
                </div>
                <div className="mt-2 text-sm text-orange-700">
                  <span className="font-medium">Dirección:</span> {currentStop.store?.address || 'Sin dirección'}
                </div>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-start">
                  <Edit className="w-5 h-5 text-orange-600 mr-3 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <h4 className="font-medium text-orange-900 mb-1">
                      Parada en Progreso
                    </h4>
                    <p className="text-sm text-orange-700 mb-2">
                      Puedes continuar donde lo dejaste. El cronómetro sigue corriendo en segundo plano.
                    </p>
                    <div className="flex items-center space-x-4 text-xs text-orange-600">
                      <div className="flex items-center">
                        {currentStopProgress?.hasEntryPhoto ? (
                          <CheckCircle className="w-4 h-4 mr-1" />
                        ) : (
                          <Clock className="w-4 h-4 mr-1" />
                        )}
                        <span>Foto entrada</span>
                      </div>
                      <div className="flex items-center">
                        {currentStopProgress?.hasExitPhoto ? (
                          <CheckCircle className="w-4 h-4 mr-1" />
                        ) : (
                          <Clock className="w-4 h-4 mr-1" />
                        )}
                        <span>Foto salida</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <button
                onClick={() => handleStopAction(currentStop, 0, 'continue')}
                className="w-full mt-4 bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center"
              >
                <Edit className="w-5 h-5 mr-2" />
                Continuar Parada
              </button>
            </div>
          )}

          {/* Organized Stops by Type */}
          {stopsToShow.length === 0 ? (
            <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 text-center">
              <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">No hay paradas programadas</p>
              <p className="text-sm text-gray-500">
                Contacta al administrador para configurar las paradas de esta ruta
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* TM Stops - Collection Points */}
              {tmStops.length > 0 && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                        <Package className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Puntos de Recolección (TM)
                        </h3>
                        <p className="text-sm text-gray-600">
                          Donde recolectas la mercancía • {tmStops.filter(stop => completedStopIds.has(stop.store_id)).length}/{tmStops.length} completadas
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {tmStops.map((stop) => {
                      const status = getStopStatus(stop);
                      
                      return (
                        <div
                          key={stop.id}
                          className={clsx(
                            "p-4 rounded-lg border-2 transition-all",
                            status === 'completed' && "border-green-200 bg-green-50",
                            status === 'in_progress' && "border-orange-500 bg-orange-50",
                            status === 'current' && "border-blue-500 bg-blue-50",
                            status === 'pending' && "border-gray-200 bg-gray-50 hover:border-blue-300 cursor-pointer",
                            status === 'skipped' && "border-yellow-200 bg-yellow-50"
                          )}
                          onClick={() => {
                            if (status === 'pending' && !currentStopProgress) {
                              handleStopAction(stop, 0, 'start');
                            }
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">
                                {stop.store?.name || 'Tienda sin nombre'}
                              </h4>
                              <p className="text-sm text-gray-600">
                                {stop.store?.determinant_number || 'N/A'}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                {stop.store?.address || 'Sin dirección'}
                              </p>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              {status === 'completed' && (
                                <div className="flex items-center text-green-600">
                                  <CheckCircle className="w-5 h-5 mr-1" />
                                  <span className="text-xs font-medium">Completada</span>
                                </div>
                              )}
                              {status === 'in_progress' && (
                                <div className="flex items-center space-x-2">
                                  <Edit className="w-5 h-5 text-orange-600" />
                                  <span className="text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded-full">
                                    En progreso
                                  </span>
                                </div>
                              )}
                              {status === 'pending' && !currentStopProgress && (
                                <button className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded transition-colors">
                                  Iniciar
                                </button>
                              )}
                              {(status === 'pending' || status === 'in_progress') && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSkipStopFromList(stop);
                                  }}
                                  className="text-xs bg-gray-500 hover:bg-gray-600 text-white px-2 py-1 rounded transition-colors"
                                >
                                  Omitir
                                </button>
                              )}
                              {status === 'skipped' && (
                                <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-1 rounded-full">
                                  Omitida
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* BAE Stops - Delivery Points */}
              {baeStops.length > 0 && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                        <Truck className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Puntos de Entrega (BAE)
                        </h3>
                        <p className="text-sm text-gray-600">
                          Donde entregas la mercancía • {baeStops.filter(stop => completedStopIds.has(stop.store_id)).length}/{baeStops.length} completadas
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {baeStops.map((stop) => {
                      const status = getStopStatus(stop);
                      
                      return (
                        <div
                          key={stop.id}
                          className={clsx(
                            "p-4 rounded-lg border-2 transition-all",
                            status === 'completed' && "border-green-200 bg-green-50",
                            status === 'in_progress' && "border-orange-500 bg-orange-50",
                            status === 'current' && "border-green-500 bg-green-50",
                            status === 'pending' && "border-gray-200 bg-gray-50 hover:border-green-300 cursor-pointer",
                            status === 'skipped' && "border-yellow-200 bg-yellow-50"
                          )}
                          onClick={() => {
                            if (status === 'pending' && !currentStopProgress) {
                              handleStopAction(stop, 0, 'start');
                            }
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">
                                {stop.store?.name || 'Tienda sin nombre'}
                              </h4>
                              <p className="text-sm text-gray-600">
                                {stop.store?.determinant_number || 'N/A'}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                {stop.store?.address || 'Sin dirección'}
                              </p>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              {status === 'completed' && (
                                <div className="flex items-center text-green-600">
                                  <CheckCircle className="w-5 h-5 mr-1" />
                                  <span className="text-xs font-medium">Completada</span>
                                </div>
                              )}
                              {status === 'in_progress' && (
                                <div className="flex items-center space-x-2">
                                  <Edit className="w-5 h-5 text-orange-600" />
                                  <span className="text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded-full">
                                    En progreso
                                  </span>
                                </div>
                              )}
                              {status === 'pending' && !currentStopProgress && (
                                <button className="text-xs bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded transition-colors">
                                  Iniciar
                                </button>
                              )}
                              {(status === 'pending' || status === 'in_progress') && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSkipStopFromList(stop);
                                  }}
                                  className="text-xs bg-gray-500 hover:bg-gray-600 text-white px-2 py-1 rounded transition-colors"
                                >
                                  Omitir
                                </button>
                              )}
                              {status === 'skipped' && (
                                <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-1 rounded-full">
                                  Omitida
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stop Form Modal */}
        {stopModalOpen && currentModalStop?.store && (
          <StopFormModal
            isOpen={stopModalOpen}
            onClose={handleModalClose}
            store={currentModalStop.store}
            stopLog={currentStopLog}
            onUpdate={(data) => {
              const newStopLog = { ...currentStopLog, ...data };
              setCurrentStopLog(newStopLog);
              updateStopLog(data);
              updateStopProgress({ 
                formData: newStopLog,
                hasEntryPhoto: (data as any).hasEntryPhoto !== undefined ? (data as any).hasEntryPhoto : hasEntryPhoto,
                hasExitPhoto: (data as any).hasExitPhoto !== undefined ? (data as any).hasExitPhoto : hasExitPhoto
              });
            }}
            onEntryPhoto={handleEntryPhoto}
            onExitPhoto={handleExitPhoto}
            onComplete={handleCompleteStop}
            hasEntryPhoto={hasEntryPhoto}
            hasExitPhoto={hasExitPhoto}
            isCompleted={false}
            isSkipped={currentModalStop ? skippedStopIds.has(currentModalStop.store_id) : false}
            stopTimer={stopTimer}
            formatTime={formatTime}
          />
        )}

        {/* Route Completion Modal */}
        {showCompletionModal && (
          <div className="fixed inset-0 z-50 bg-gray-600 bg-opacity-75 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md">
              <div className="text-center">
                <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  ¡Ruta Completada!
                </h2>
                <p className="text-gray-600 mb-6">
                  Has completado la {selectedRound === 1 ? 'primera' : 'segunda'} vuelta exitosamente.
                </p>
                
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <h3 className="font-medium text-gray-900 mb-2">Resumen:</h3>
                  <div className="text-sm text-gray-600">
                    <p>Tiempo total: {formatTime(routeTimer.elapsed)}</p>
                    <p>Paradas completadas: {completedCount}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={handleCompleteRoute}
                    className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-medium transition-colors"
                  >
                    Finalizar Ruta
                  </button>
                  
                  <button
                    onClick={() => setShowCompletionModal(false)}
                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 py-3 rounded-lg font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </DriverNavigationLayout>
    </DriverAuthGuard>
  );
}
