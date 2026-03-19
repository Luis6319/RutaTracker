import { useState, useEffect } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { Plus, X, GripVertical, Search, Store as StoreIcon } from 'lucide-react';
import type { Store } from '@/shared/types';

const ItemType = 'STORE';

interface DragItem {
  id: number;
  index: number;
  type: string;
}

interface StoreItemProps {
  store: Store;
  onAdd: () => void;
}

function AvailableStoreItem({ store, onAdd }: StoreItemProps) {
  return (
    <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
          <StoreIcon className="w-4 h-4 text-purple-600" />
        </div>
        <div>
          <p className="font-medium text-gray-900">{store.name}</p>
          <p className="text-xs text-gray-500">
            {store.type === 'TM' ? 'Tienda Madre' : 'Bodega Aurrera Express'} • {store.determinant_number}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="w-8 h-8 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center transition-colors"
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
}

function RouteStopItem({ store, index, onRemove, moveStop }: RouteStopItemProps) {
  const [, drag] = useDrag({
    type: ItemType,
    item: { id: store.id, index, type: ItemType } as DragItem,
  });

  const [, drop] = useDrop({
    accept: ItemType,
    hover: (item: DragItem) => {
      if (item.index !== index) {
        moveStop(item.index, index);
        item.index = index;
      }
    },
  });

  const ref = (node: HTMLDivElement | null) => {
    drag(drop(node));
  };

  return (
    <div
      ref={ref}
      className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-move transition-colors"
    >
      <div className="flex items-center space-x-3">
        <div className="text-gray-400">
          <GripVertical className="w-5 h-5" />
        </div>
        <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
          <span className="text-xs font-medium text-blue-600">{index + 1}</span>
        </div>
        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
          <StoreIcon className="w-4 h-4 text-purple-600" />
        </div>
        <div>
          <p className="font-medium text-gray-900">{store.name}</p>
          <p className="text-xs text-gray-500">
            {store.type === 'TM' ? 'Tienda Madre' : 'Bodega Aurrera Express'} • {store.determinant_number}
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

interface DragDropRouteBuilderProps {
  selectedStores: Store[];
  onStoresChange: (stores: Store[]) => void;
}

export default function DragDropRouteBuilder({ selectedStores, onStoresChange }: DragDropRouteBuilderProps) {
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

  const filteredAvailableStores = availableStores.filter(store => {
    const isAlreadySelected = selectedStores.some(selected => selected.id === store.id);
    const matchesSearch = store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         store.determinant_number.includes(searchTerm);
    return !isAlreadySelected && matchesSearch;
  });

  const addStore = (store: Store) => {
    onStoresChange([...selectedStores, store]);
  };

  const removeStore = (index: number) => {
    const newStores = selectedStores.filter((_, i) => i !== index);
    onStoresChange(newStores);
  };

  const moveStop = (dragIndex: number, hoverIndex: number) => {
    const newStores = [...selectedStores];
    const draggedStore = newStores[dragIndex];
    newStores.splice(dragIndex, 1);
    newStores.splice(hoverIndex, 0, draggedStore);
    onStoresChange(newStores);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Available Stores Panel */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Tiendas Disponibles
          </h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar tiendas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
        
        <div className="h-80 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full"></div>
            </div>
          ) : filteredAvailableStores.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <StoreIcon className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                <p>
                  {searchTerm 
                    ? 'No se encontraron tiendas que coincidan con la búsqueda'
                    : 'Todas las tiendas han sido añadidas a la ruta'
                  }
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredAvailableStores.map((store) => (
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

      {/* Route Stops Panel */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Paradas de la Ruta
          </h3>
          <p className="text-sm text-gray-600">
            Arrastra las paradas para ordenar la secuencia de la ruta
          </p>
        </div>
        
        <div className="h-80 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
          {selectedStores.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <StoreIcon className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                <p>
                  Añade tiendas a la ruta desde el panel izquierdo
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {selectedStores.map((store, index) => (
                <RouteStopItem
                  key={store.id}
                  store={store}
                  index={index}
                  onRemove={() => removeStore(index)}
                  moveStop={moveStop}
                />
              ))}
            </div>
          )}
        </div>
        
        {selectedStores.length > 0 && (
          <div className="bg-blue-50 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <strong>Total de paradas:</strong> {selectedStores.length}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
