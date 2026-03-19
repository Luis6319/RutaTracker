import { useState, useEffect } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { Plus, X, GripVertical, Search, Store as StoreIcon, ArrowRight } from 'lucide-react';
import type { Store } from '@/shared/types';

const ItemType = 'STORE';

interface DragItem {
  id: number;
  index: number;
  type: string;
  storeType: 'TM' | 'BAE';
}

interface StoreItemProps {
  store: Store;
  onAdd: () => void;
}

function AvailableStoreItem({ store, onAdd }: StoreItemProps) {
  const typeColor = store.type === 'TM' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600';
  const typeLabel = store.type === 'TM' ? 'Origen (TM)' : 'Destino (BAE)';
  
  return (
    <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
      <div className="flex items-center space-x-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${typeColor}`}>
          <StoreIcon className="w-4 h-4" />
        </div>
        <div>
          <p className="font-medium text-gray-900">{store.name}</p>
          <p className="text-xs text-gray-500">
            {typeLabel} • {store.determinant_number}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="w-8 h-8 bg-green-600 hover:bg-green-700 text-white rounded-full flex items-center justify-center transition-colors"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

interface RouteStopItemProps {
  store: Store;
  index: number;
  onRemove: () => void;
  moveStop: (dragIndex: number, hoverIndex: number) => void;
  storeType: 'TM' | 'BAE';
}

function RouteStopItem({ store, index, onRemove, moveStop, storeType }: RouteStopItemProps) {
  const [, drag] = useDrag({
    type: ItemType,
    item: { id: store.id, index, type: ItemType, storeType } as DragItem,
  });

  const [, drop] = useDrop({
    accept: ItemType,
    hover: (item: DragItem) => {
      if (item.storeType === storeType && item.index !== index) {
        moveStop(item.index, index);
        item.index = index;
      }
    },
  });

  const ref = (node: HTMLDivElement | null) => {
    drag(drop(node));
  };

  const typeColor = store.type === 'TM' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600';
  const orderColor = store.type === 'TM' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600';

  return (
    <div
      ref={ref}
      className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-move transition-colors"
    >
      <div className="flex items-center space-x-3">
        <div className="text-gray-400">
          <GripVertical className="w-5 h-5" />
        </div>
        <div className={`w-6 h-6 rounded-full flex items-center justify-center ${orderColor}`}>
          <span className="text-xs font-medium">{index + 1}</span>
        </div>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${typeColor}`}>
          <StoreIcon className="w-4 h-4" />
        </div>
        <div>
          <p className="font-medium text-gray-900">{store.name}</p>
          <p className="text-xs text-gray-500">
            {store.type === 'TM' ? 'Origen (TM)' : 'Destino (BAE)'} • {store.determinant_number}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="w-8 h-8 bg-red-100 hover:bg-red-200 text-red-600 rounded-full flex items-center justify-center transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

interface RouteBuilderByTypeProps {
  selectedStores: Store[];
  onStoresChange: (stores: Store[]) => void;
}

export default function RouteBuilderByType({ selectedStores, onStoresChange }: RouteBuilderByTypeProps) {
  const [availableStores, setAvailableStores] = useState<Store[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/stores');
      const result = await response.json();
      if (result.success) {
        setAvailableStores(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching stores:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Separate stores by type
  const tmStores = availableStores.filter(store => store.type === 'TM');
  const baeStores = availableStores.filter(store => store.type === 'BAE');
  
  const selectedTMStores = selectedStores.filter(store => store.type === 'TM');
  const selectedBAEStores = selectedStores.filter(store => store.type === 'BAE');

  const filteredTMStores = tmStores.filter(store => {
    const isAlreadySelected = selectedStores.some(selected => selected.id === store.id);
    const matchesSearch = store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         store.determinant_number.includes(searchTerm);
    return !isAlreadySelected && matchesSearch;
  });

  const filteredBAEStores = baeStores.filter(store => {
    const isAlreadySelected = selectedStores.some(selected => selected.id === store.id);
    const matchesSearch = store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         store.determinant_number.includes(searchTerm);
    return !isAlreadySelected && matchesSearch;
  });

  const addStore = (store: Store) => {
    onStoresChange([...selectedStores, store]);
  };

  const removeStore = (store: Store) => {
    const newStores = selectedStores.filter(s => s.id !== store.id);
    onStoresChange(newStores);
  };

  const moveStop = (dragIndex: number, hoverIndex: number, storeType: 'TM' | 'BAE') => {
    const relevantStores = storeType === 'TM' ? selectedTMStores : selectedBAEStores;
    const otherStores = storeType === 'TM' ? selectedBAEStores : selectedTMStores;
    
    const newRelevantStores = [...relevantStores];
    const draggedStore = newRelevantStores[dragIndex];
    newRelevantStores.splice(dragIndex, 1);
    newRelevantStores.splice(hoverIndex, 0, draggedStore);
    
    // Rebuild the complete stores array maintaining the sequence
    const newStores = [...newRelevantStores, ...otherStores];
    onStoresChange(newStores);
  };

  const StoreSection = ({ 
    title, 
    icon, 
    color, 
    availableStores, 
    selectedStores 
  }: {
    title: string;
    icon: React.ReactNode;
    color: string;
    availableStores: Store[];
    selectedStores: Store[];
  }) => (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        {icon}
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {selectedStores.length > 0 && (
          <span className={`px-2 py-1 text-xs rounded-full ${color}`}>
            {selectedStores.length} seleccionada{selectedStores.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Available stores */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Disponibles</h4>
          <div className="h-64 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full"></div>
              </div>
            ) : availableStores.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                <div className="text-center">
                  <StoreIcon className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-xs">
                    {searchTerm 
                      ? 'Sin coincidencias'
                      : 'Todas añadidas'
                    }
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {availableStores.map((store) => (
                  <AvailableStoreItem
                    key={store.id}
                    store={store}
                    onAdd={() => addStore(store)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Selected stores */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Seleccionadas</h4>
          <div className="h-64 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
            {selectedStores.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                <div className="text-center">
                  <StoreIcon className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-xs">Añadir {title.toLowerCase()}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedStores.map((store, index) => (
                  <RouteStopItem
                    key={store.id}
                    store={store}
                    index={index}
                    onRemove={() => removeStore(store)}
                    moveStop={(dragIndex, hoverIndex) => moveStop(dragIndex, hoverIndex, store.type)}
                    storeType={store.type}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          type="text"
          placeholder="Buscar tiendas por nombre o número..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* TM Stores (Origins) */}
      <StoreSection
        title="Orígenes - Tiendas Madre (TM)"
        icon={<div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center">
          <StoreIcon className="w-4 h-4 text-blue-600" />
        </div>}
        color="bg-blue-100 text-blue-800"
        availableStores={filteredTMStores}
        selectedStores={selectedTMStores}
      />

      {/* Arrow indicator */}
      <div className="flex justify-center">
        <div className="flex items-center space-x-2 px-4 py-2 bg-gray-100 rounded-lg">
          <span className="text-sm font-medium text-gray-600">Flujo de la ruta</span>
          <ArrowRight className="w-4 h-4 text-gray-600" />
        </div>
      </div>

      {/* BAE Stores (Destinations) */}
      <StoreSection
        title="Destinos - Bodega Aurrera Express (BAE)"
        icon={<div className="w-6 h-6 bg-purple-100 rounded-lg flex items-center justify-center">
          <StoreIcon className="w-4 h-4 text-purple-600" />
        </div>}
        color="bg-purple-100 text-purple-800"
        availableStores={filteredBAEStores}
        selectedStores={selectedBAEStores}
      />

      {/* Summary */}
      {selectedStores.length > 0 && (
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <h4 className="font-medium text-blue-900 mb-2">Resumen de la Ruta</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-blue-700">Orígenes (TM):</span>
              <span className="font-medium text-blue-900">{selectedTMStores.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-blue-700">Destinos (BAE):</span>
              <span className="font-medium text-blue-900">{selectedBAEStores.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-blue-700">Total paradas:</span>
              <span className="font-medium text-blue-900">{selectedStores.length}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
