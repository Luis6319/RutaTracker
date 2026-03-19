import { useState, useEffect } from 'react';
import { X, Camera, Plus, Minus, Check, Clock, MapPin, AlertCircle } from 'lucide-react';
import CameraCapture from './CameraCapture';
import type { Store, StopLog } from '@/shared/types';

interface StopFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  store: Store;
  stopLog: Partial<StopLog>;
  onUpdate: (data: Partial<StopLog>) => void;
  onEntryPhoto: () => void;
  onExitPhoto: () => void;
  onComplete: () => void;
  
  hasEntryPhoto: boolean;
  hasExitPhoto: boolean;
  isCompleted: boolean;
  isSkipped?: boolean;
  stopTimer: { elapsed: number; isRunning: boolean };
  formatTime: (seconds: number) => string;
  isReadOnly?: boolean;
}

interface SectionState {
  skipped: boolean;
  completed: boolean;
}

interface SubSectionData {
  quantity: number;
  hasPhoto: boolean;
  skipped: boolean;
}

export default function StopFormModal({
  isOpen,
  onClose,
  store,
  stopLog,
  onUpdate,
  onEntryPhoto,
  onExitPhoto,
  onComplete,
  hasEntryPhoto,
  hasExitPhoto,
  isCompleted,
  isSkipped = false,
  stopTimer,
  formatTime,
  isReadOnly = false
}: StopFormModalProps) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraType, setCameraType] = useState<'entry' | 'exit' | 'section'>('entry');
  
  // Section states for TM
  const [recoleccionState, setRecoleccionState] = useState<SectionState>({ skipped: false, completed: false });
  const [mercanciaExtraState, setMercanciaExtraState] = useState<SectionState>({ skipped: false, completed: false });
  const [cajasVaciasState, setCajasVaciasState] = useState<SectionState>({ skipped: false, completed: false });
  
  // Section states for BAE
  const [entregaState, setEntregaState] = useState<SectionState>({ skipped: false, completed: false });
  const [recolectarCajasState, setRecolectarCajasState] = useState<SectionState>({ skipped: false, completed: false });
  
  // Sub-sections data
  const [recoleccionData, setRecoleccionData] = useState({
    pan: { quantity: 0, hasPhoto: false, skipped: false },
    carnes: { quantity: 0, hasPhoto: false, skipped: false },
    tortillas: { quantity: 0, hasPhoto: false, skipped: false }
  });
  
  const [entregaData, setEntregaData] = useState({
    pan: { quantity: 0, hasPhoto: false, skipped: false },
    carnes: { quantity: 0, hasPhoto: false, skipped: false },
    tortillas: { quantity: 0, hasPhoto: false, skipped: false }
  });
  
  const [cajasVaciasData, setCajasVaciasData] = useState({
    pan: { quantity: 0, hasPhoto: false, skipped: false },
    carnes: { quantity: 0, hasPhoto: false, skipped: false },
    tortillas: { quantity: 0, hasPhoto: false, skipped: false }
  });
  
  const [recolectarCajasData, setRecolectarCajasData] = useState({
    pan: { quantity: 0, hasPhoto: false, skipped: false },
    carnes: { quantity: 0, hasPhoto: false, skipped: false },
    tortillas: { quantity: 0, hasPhoto: false, skipped: false }
  });
  
  const [mercanciaExtraNotes, setMercanciaExtraNotes] = useState('');
  const [mercanciaExtraPhoto] = useState(false);
  const [finalizedView, setFinalizedView] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize data from stopLog and saved progress - ONLY ONCE
  useEffect(() => {
    if (!isOpen || isInitialized) return;
    
    // First load from database stopLog
    if (stopLog.bread_containers) {
      setRecoleccionData(prev => ({ ...prev, pan: { ...prev.pan, quantity: stopLog.bread_containers || 0 }}));
    }
    if (stopLog.meat_containers) {
      setRecoleccionData(prev => ({ ...prev, carnes: { ...prev.carnes, quantity: stopLog.meat_containers || 0 }}));
    }
    if (stopLog.tortilla_containers) {
      setRecoleccionData(prev => ({ ...prev, tortillas: { ...prev.tortillas, quantity: stopLog.tortilla_containers || 0 }}));
    }
    if (stopLog.delivery_containers) {
      setEntregaData(prev => ({ 
        ...prev, 
        pan: { ...prev.pan, quantity: Math.floor((stopLog.delivery_containers || 0) / 3) },
        carnes: { ...prev.carnes, quantity: Math.floor((stopLog.delivery_containers || 0) / 3) },
        tortillas: { ...prev.tortillas, quantity: Math.floor((stopLog.delivery_containers || 0) / 3) }
      }));
    }
    if (stopLog.notes) {
      setMercanciaExtraNotes(stopLog.notes);
    }
    
    // Then override with saved progress if available
    const savedData = stopLog as any;
    if (savedData.recoleccionData) {
      setRecoleccionData(savedData.recoleccionData);
    }
    if (savedData.entregaData) {
      setEntregaData(savedData.entregaData);
    }
    if (savedData.cajasVaciasData) {
      setCajasVaciasData(savedData.cajasVaciasData);
    }
    if (savedData.recolectarCajasData) {
      setRecolectarCajasData(savedData.recolectarCajasData);
    }
    if (savedData.mercanciaExtraNotes) {
      setMercanciaExtraNotes(savedData.mercanciaExtraNotes);
    }
    
    // Restore section states if available
    if (savedData.recoleccionState) {
      setRecoleccionState(savedData.recoleccionState);
    }
    if (savedData.entregaState) {
      setEntregaState(savedData.entregaState);
    }
    if (savedData.cajasVaciasState) {
      setCajasVaciasState(savedData.cajasVaciasState);
    }
    if (savedData.recolectarCajasState) {
      setRecolectarCajasState(savedData.recolectarCajasState);
    }
    if (savedData.mercanciaExtraState) {
      setMercanciaExtraState(savedData.mercanciaExtraState);
    }
    
    // Check if already finalized
    if (hasExitPhoto && !isCompleted) {
      setFinalizedView(true);
    }
    
    setIsInitialized(true);
  }, [isOpen]);
  
  // Reset initialization flag when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsInitialized(false);
    }
  }, [isOpen]);

  // Check section completion
  useEffect(() => {
    if (store.type === 'TM') {
      // Check recoleccion completion - require quantity AND photo, or skip
      const recoleccionComplete = Object.values(recoleccionData).every(sub => 
        sub.skipped || (sub.quantity > 0 && sub.hasPhoto)
      );
      setRecoleccionState(prev => ({ ...prev, completed: recoleccionComplete }));
      
      // Check cajas vacias completion - require quantity AND photo, or skip
      const cajasComplete = Object.values(cajasVaciasData).every(sub => 
        sub.skipped || (sub.quantity > 0 && sub.hasPhoto)
      );
      setCajasVaciasState(prev => ({ ...prev, completed: cajasComplete }));
      
      // Mercancia extra is always complete (optional)
      setMercanciaExtraState(prev => ({ ...prev, completed: true }));
    } else {
      // Check entrega completion - require quantity AND photo, or skip
      const entregaComplete = Object.values(entregaData).every(sub => 
        sub.skipped || (sub.quantity > 0 && sub.hasPhoto)
      );
      setEntregaState(prev => ({ ...prev, completed: entregaComplete }));
      
      // Check recolectar cajas completion - require quantity AND photo, or skip
      const recolectarComplete = Object.values(recolectarCajasData).every(sub => 
        sub.skipped || (sub.quantity > 0 && sub.hasPhoto)
      );
      setRecolectarCajasState(prev => ({ ...prev, completed: recolectarComplete }));
    }
  }, [recoleccionData, entregaData, cajasVaciasData, recolectarCajasData, store.type, hasEntryPhoto, hasExitPhoto]);

  const isFormEnabled = hasEntryPhoto && !finalizedView && !isReadOnly && !isSkipped;
  
  const canTakeExitPhoto = () => {
    if (finalizedView || isReadOnly) return false;
    
    if (store.type === 'TM') {
      return hasEntryPhoto && recoleccionState.completed && cajasVaciasState.completed;
    } else {
      return hasEntryPhoto && entregaState.completed && recolectarCajasState.completed;
    }
  };

  const openCamera = (type: 'entry' | 'exit' | 'section', section?: string, subSection?: string) => {
    setCameraType(type);
    // Store current section context for section photos
    if (type === 'section' && section && subSection) {
      setCameraContext({ section, subSection });
    }
    setCameraOpen(true);
  };

  const [cameraContext, setCameraContext] = useState<{section: string, subSection: string} | null>(null);

  const handleCameraCapture = async (imageFile: File) => {
    console.log('Camera captured image:', imageFile.name, imageFile.size);
    
    if (cameraType === 'entry') {
      onEntryPhoto();
    } else if (cameraType === 'exit') {
      onExitPhoto();
      setFinalizedView(true);
    } else if (cameraType === 'section') {
      // Handle section photos - mark the current subsection as having a photo
      console.log('Section photo captured');
      if (cameraContext) {
        markSubSectionPhotoTaken(cameraContext.section, cameraContext.subSection);
        setCameraContext(null);
      }
    }
    
    setCameraOpen(false);
  };

  const updateSubSectionQuantity = (section: string, subSection: string, increment: boolean) => {
    const updateSection = section === 'recoleccion' ? setRecoleccionData :
                          section === 'entrega' ? setEntregaData :
                          section === 'cajasVacias' ? setCajasVaciasData :
                          setRecolectarCajasData;
    
    updateSection(prev => {
      const newData = {
        ...prev,
        [subSection]: {
          ...prev[subSection as keyof typeof prev],
          quantity: increment ? 
            prev[subSection as keyof typeof prev].quantity + 1 : 
            Math.max(0, prev[subSection as keyof typeof prev].quantity - 1)
        }
      };
      
      // Save immediately after updating
      saveProgress(section, newData);
      return newData;
    });
  };

  const saveProgress = (sectionChanged?: string, newSectionData?: any) => {
    const savedData: any = {
      ...stopLog,
      recoleccionData,
      entregaData,
      cajasVaciasData,
      recolectarCajasData,
      mercanciaExtraNotes,
      recoleccionState,
      entregaState,
      cajasVaciasState,
      recolectarCajasState,
      mercanciaExtraState,
      hasEntryPhoto,
      hasExitPhoto
    };
    
    // Override with specific section data if provided
    if (sectionChanged && newSectionData) {
      savedData[`${sectionChanged}Data`] = newSectionData;
    }
    
    onUpdate(savedData);
  };

  const skipSubSection = (section: string, subSection: string) => {
    const updateSection = section === 'recoleccion' ? setRecoleccionData :
                          section === 'entrega' ? setEntregaData :
                          section === 'cajasVacias' ? setCajasVaciasData :
                          setRecolectarCajasData;
    
    updateSection(prev => {
      const newData = {
        ...prev,
        [subSection]: { ...prev[subSection as keyof typeof prev], skipped: true, hasPhoto: true }
      };
      
      // Save immediately after updating
      saveProgress(section, newData);
      return newData;
    });
  };

  const markSubSectionPhotoTaken = (section: string, subSection: string) => {
    const updateSection = section === 'recoleccion' ? setRecoleccionData :
                          section === 'entrega' ? setEntregaData :
                          section === 'cajasVacias' ? setCajasVaciasData :
                          setRecolectarCajasData;
    
    updateSection(prev => {
      const newData = {
        ...prev,
        [subSection]: { ...prev[subSection as keyof typeof prev], hasPhoto: true }
      };
      
      // Save immediately after updating
      saveProgress(section, newData);
      return newData;
    });
  };

  const skipEntireSection = (sectionType: string) => {
    if (sectionType === 'mercanciaExtra') {
      setMercanciaExtraState(prev => ({ ...prev, skipped: true }));
    }
  };

  const renderSubSection = (
    title: string, 
    section: string, 
    subSection: string, 
    data: SubSectionData,
    disabled: boolean
  ) => (
    <div className={`p-4 rounded-lg border ${data.skipped ? 'bg-gray-100 border-gray-300' : 'bg-white border-gray-200'}`}>
      <div className="flex items-center justify-between mb-3">
        <h5 className="font-medium text-gray-900">{title}</h5>
        {data.skipped && (
          <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded-full">
            Omitido
          </span>
        )}
      </div>
      
      {!data.skipped ? (
        <div className="space-y-3">
          {/* Counter */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="font-medium text-gray-900">Cantidad</span>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => updateSubSectionQuantity(section, subSection, false)}
                className="w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={disabled || data.quantity === 0}
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center text-lg font-bold text-gray-900">
                {data.quantity}
              </span>
              <button
                onClick={() => updateSubSectionQuantity(section, subSection, true)}
                className="w-8 h-8 bg-green-500 hover:bg-green-600 text-white rounded-full flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={disabled}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {/* Photo button */}
          <button
            onClick={() => openCamera('section', section, subSection)}
            className={`w-full py-2 text-sm font-medium border rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed ${
              data.hasPhoto 
                ? 'text-green-600 hover:text-green-800 border-green-300 hover:border-green-400 bg-green-50' 
                : 'text-blue-600 hover:text-blue-800 border-blue-300 hover:border-blue-400'
            }`}
            disabled={disabled}
          >
            <Camera className="w-4 h-4 mr-2" />
            {data.hasPhoto ? '✓ Foto Tomada' : 'Tomar Foto'}
          </button>
          
          {/* Skip button */}
          <button
            onClick={() => skipSubSection(section, subSection)}
            className="w-full py-2 text-sm font-medium text-gray-600 hover:text-gray-800 border border-gray-300 hover:border-gray-400 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={disabled}
          >
            Omitir
          </button>
        </div>
      ) : (
        <div className="text-center py-4 text-gray-500">
          <span className="text-sm">Esta sección fue omitida</span>
        </div>
      )}
    </div>
  );

  const renderSection = (title: string, children: React.ReactNode, completed: boolean, skipped: boolean) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className={`p-4 border-b border-gray-200 ${completed ? 'bg-green-50' : 'bg-gray-50'}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          {completed && (
            <div className="flex items-center text-green-600">
              <Check className="w-5 h-5 mr-1" />
              <span className="text-sm font-medium">
                {skipped ? 'Omitido' : 'Completado'}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="p-4">
        {children}
      </div>
    </div>
  );

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-gray-900 bg-opacity-75">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[95vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  <MapPin className="w-5 h-5 mr-2" />
                  <h2 className="text-xl font-bold">
                    {store.name}
                  </h2>
                </div>
                <p className="text-blue-100 text-sm mb-2">
                  {store.type} • {store.determinant_number}
                </p>
                <p className="text-blue-100 text-sm">
                  {store.address}
                </p>
              </div>
              
              <div className="text-right mr-4">
                <div className="flex items-center text-white mb-1">
                  <Clock className="w-4 h-4 mr-1" />
                  <span className="text-sm font-medium">Tiempo en Parada</span>
                </div>
                <div className="text-2xl font-bold font-mono">
                  {formatTime(stopTimer.elapsed)}
                </div>
                <div className={`w-2 h-2 rounded-full mx-auto mt-1 ${stopTimer.isRunning ? 'bg-green-400 animate-pulse' : 'bg-gray-300'}`} />
              </div>
              
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Skip/Unskip Stop Section */}
              {isSkipped ? (
                <div className="bg-yellow-50 rounded-xl shadow-sm border border-yellow-200 overflow-hidden">
                  <div className="p-4 border-b border-yellow-200 bg-yellow-100">
                    <h3 className="text-lg font-semibold text-yellow-900">
                      Parada Omitida
                    </h3>
                  </div>
                  <div className="p-4 text-center">
                    <AlertCircle className="w-16 h-16 text-yellow-600 mx-auto mb-4" />
                    <h4 className="text-lg font-semibold text-yellow-900 mb-2">
                      Esta parada fue omitida
                    </h4>
                    <p className="text-yellow-700 mb-6">
                      Si quieres completar esta parada, puedes reactivarla desde el listado de paradas.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  
                </>
              )}
              {/* Entry/Exit Photos Section - Only show if not skipped */}
              {!isSkipped && (<>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-200 bg-blue-50">
                  <h3 className="text-lg font-semibold text-blue-900">
                    Registro de Entrada y Salida
                  </h3>
                </div>
                <div className="p-4 space-y-4">
                  {/* Entry Photo */}
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-blue-900">Foto de Entrada (Reloj Checador)</h4>
                      {hasEntryPhoto && (
                        <span className="text-sm text-green-600 font-medium">
                          ✓ Registrada
                        </span>
                      )}
                    </div>
                    
                    {hasEntryPhoto ? (
                      <div className="flex items-center text-green-600">
                        <Check className="w-5 h-5 mr-2" />
                        <span className="font-medium">Foto de entrada registrada</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => openCamera('entry')}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={isReadOnly}
                      >
                        <Camera className="w-5 h-5 mr-2" />
                        Tomar Foto de Entrada
                      </button>
                    )}
                  </div>

                  {/* Exit Photo */}
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-orange-900">Foto de Salida (Reloj Checador)</h4>
                      {hasExitPhoto && (
                        <span className="text-sm text-green-600 font-medium">
                          ✓ Registrada
                        </span>
                      )}
                    </div>
                    
                    {hasExitPhoto ? (
                      <div className="flex items-center text-green-600">
                        <Check className="w-5 h-5 mr-2" />
                        <span className="font-medium">Foto de salida registrada</span>
                      </div>
                    ) : canTakeExitPhoto() ? (
                      <button
                        onClick={() => openCamera('exit')}
                        className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg flex items-center justify-center transition-colors"
                      >
                        <Camera className="w-5 h-5 mr-2" />
                        Tomar Foto de Salida
                      </button>
                    ) : (
                      <div className="flex items-center text-amber-600">
                        <AlertCircle className="w-5 h-5 mr-2" />
                        <span className="text-sm">
                          {!hasEntryPhoto ? 'Primero toma la foto de entrada' : 'Completa todas las secciones para tomar la foto de salida'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              </>)}

              {/* Store Type Specific Sections - Only show if not skipped */}
              {!isSkipped && (
                <>
                  {store.type === 'TM' ? (
                <>
                  {/* Recolección de Mercancía */}
                  {renderSection(
                    'Recolección de Mercancía',
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {renderSubSection('Pan', 'recoleccion', 'pan', recoleccionData.pan, !isFormEnabled)}
                      {renderSubSection('Carnes', 'recoleccion', 'carnes', recoleccionData.carnes, !isFormEnabled)}
                      {renderSubSection('Tortillas', 'recoleccion', 'tortillas', recoleccionData.tortillas, !isFormEnabled)}
                    </div>,
                    recoleccionState.completed,
                    recoleccionState.skipped
                  )}

                  {/* Mercancía Extra */}
                  {renderSection(
                    'Mercancía Extra (Opcional)',
                    mercanciaExtraState.skipped ? (
                      <div className="text-center py-8 text-gray-500">
                        <span className="text-sm">Esta sección fue omitida</span>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Notas Adicionales
                          </label>
                          <textarea
                            value={mercanciaExtraNotes}
                            onChange={(e) => {
                              setMercanciaExtraNotes(e.target.value);
                            }}
                            onBlur={() => {
                              // Save only when user finishes editing
                              saveProgress();
                            }}
                            placeholder="Escribe cualquier observación adicional..."
                            className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                            rows={3}
                            disabled={!isFormEnabled}
                          />
                        </div>
                        
                        <button
                          onClick={() => openCamera('section', 'mercanciaExtra', 'notes')}
                          className={`w-full py-2 text-sm font-medium border rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed ${
                            mercanciaExtraPhoto 
                              ? 'text-green-600 hover:text-green-800 border-green-300 hover:border-green-400 bg-green-50' 
                              : 'text-blue-600 hover:text-blue-800 border-blue-300 hover:border-blue-400'
                          }`}
                          disabled={!isFormEnabled}
                        >
                          <Camera className="w-4 h-4 mr-2" />
                          {mercanciaExtraPhoto ? '✓ Foto Tomada' : 'Tomar Foto'}
                        </button>
                        
                        <button
                          onClick={() => skipEntireSection('mercanciaExtra')}
                          className="w-full py-2 text-sm font-medium text-gray-600 hover:text-gray-800 border border-gray-300 hover:border-gray-400 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={!isFormEnabled}
                        >
                          Omitir Sección Completa
                        </button>
                      </div>
                    ),
                    mercanciaExtraState.completed,
                    mercanciaExtraState.skipped
                  )}

                  {/* Dejar Cajas Vacías */}
                  {renderSection(
                    'Dejar Cajas Vacías',
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {renderSubSection('Pan', 'cajasVacias', 'pan', cajasVaciasData.pan, !isFormEnabled)}
                      {renderSubSection('Carnes', 'cajasVacias', 'carnes', cajasVaciasData.carnes, !isFormEnabled)}
                      {renderSubSection('Tortillas', 'cajasVacias', 'tortillas', cajasVaciasData.tortillas, !isFormEnabled)}
                    </div>,
                    cajasVaciasState.completed,
                    cajasVaciasState.skipped
                  )}
                </>
              ) : (
                <>
                  {/* Entrega de Mercancía */}
                  {renderSection(
                    'Entrega de Mercancía',
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {renderSubSection('Pan', 'entrega', 'pan', entregaData.pan, !isFormEnabled)}
                      {renderSubSection('Carnes', 'entrega', 'carnes', entregaData.carnes, !isFormEnabled)}
                      {renderSubSection('Tortillas', 'entrega', 'tortillas', entregaData.tortillas, !isFormEnabled)}
                    </div>,
                    entregaState.completed,
                    entregaState.skipped
                  )}

                  {/* Recolectar Cajas Vacías */}
                  {renderSection(
                    'Recolectar Cajas Vacías',
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {renderSubSection('Pan', 'recolectarCajas', 'pan', recolectarCajasData.pan, !isFormEnabled)}
                      {renderSubSection('Carnes', 'recolectarCajas', 'carnes', recolectarCajasData.carnes, !isFormEnabled)}
                      {renderSubSection('Tortillas', 'recolectarCajas', 'tortillas', recolectarCajasData.tortillas, !isFormEnabled)}
                    </div>,
                    recolectarCajasState.completed,
                    recolectarCajasState.skipped
                  )}
                </>
                  )}
                </>
              )}

              {/* Final Actions - Only show if not skipped */}
              {!isSkipped && finalizedView && (
                <div className="bg-green-50 rounded-xl p-6 border border-green-200 text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-green-900 mb-2">
                    Parada Lista para Finalizar
                  </h3>
                  <p className="text-green-700 mb-4">
                    Todos los datos han sido registrados correctamente.
                  </p>
                  <button
                    onClick={onComplete}
                    className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg font-medium transition-colors"
                  >
                    Finalizar Parada
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CameraCapture
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
        title={cameraType === 'entry' ? 'Foto de Entrada' : cameraType === 'exit' ? 'Foto de Salida' : 'Foto de Evidencia'}
      />
    </>
  );
}
