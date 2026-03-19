import { useState, useEffect } from 'react';
import AdminLayout from '@/react-app/components/AdminLayout';
import { Plus, Search, MapPin, Store, ExternalLink, Trash2, Hash } from 'lucide-react';
import type { Store as StoreType } from '@/shared/types';
import RegistroTienda from './RegistroTienda';

export default function StoresPage() {
  const [stores, setStores] = useState<StoreType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreType | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<StoreType | null>(null);

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/stores');
      const result = await response.json();
      if (result.success) {
        setStores(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching stores:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (store: StoreType) => {
    setEditingStore(store);
    setShowForm(true);
  };

  const handleDelete = async (store: StoreType) => {
    try {
      const response = await fetch(`/api/stores/${store.id}`, {
        method: 'DELETE',
      });

      const result = await response.json();
      
      if (result.success) {
        setStores(stores.filter(s => s.id !== store.id));
        setDeleteConfirm(null);
      } else {
        alert('Error al eliminar tienda: ' + result.error);
      }
    } catch (error) {
      console.error('Error deleting store:', error);
      alert('Error al eliminar tienda');
    }
  };

  const filteredStores = stores.filter(store =>
    store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    store.determinant_number.includes(searchTerm) ||
    store.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (store.city && store.city.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getStoreTypeLabel = (type: string) => {
    return type === 'TM' ? 'Tienda Madre' : 'Bodega Aurrera Express';
  };

  const getStoreTypeColor = (type: string) => {
    return type === 'TM' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
  };

  return (
    <AdminLayout>
      <div className="p-8 max-w-7xl mx-auto min-h-screen bg-slate-950 text-white">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tight mb-2 bg-gradient-to-r from-white to-white/40 bg-clip-text text-transparent">
              Gestión de Sucursales
            </h1>
            <p className="text-slate-400 font-medium">
              Administra la red logística de tiendas y centros de distribución
            </p>
          </div>
          <button
            onClick={() => {
              setEditingStore(null);
              setShowForm(true);
            }}
            className="group relative px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl flex items-center gap-2 transition-all shadow-xl shadow-blue-900/40 active:scale-95"
          >
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
            Nueva Sucursal
          </button>
        </div>

        {/* Search & Stats Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-10">
          <div className="lg:col-span-3 relative group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
            <input
              type="text"
              placeholder="Buscar por nombre, determinante o dirección..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-14 pr-6 py-4 bg-slate-900/50 border border-white/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-slate-900 transition-all font-medium"
            />
          </div>
          <div className="bg-slate-900/50 border border-white/5 rounded-2xl px-6 py-4 flex items-center justify-between">
            <span className="text-slate-500 text-sm font-bold uppercase tracking-wider">Total</span>
            <span className="text-2xl font-black text-blue-400">{filteredStores.length}</span>
          </div>
        </div>

        {/* Store Registration / Edit Modal */}
        {showForm && (
          <RegistroTienda 
            storeToEdit={editingStore}
            onClose={() => {
              setShowForm(false);
              setEditingStore(null);
            }}
            onComplete={() => {
              setShowForm(false);
              setEditingStore(null);
              fetchStores();
            }}
          />
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[60] flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-white/10 p-8 rounded-[2.5rem] max-w-md w-full shadow-2xl">
              <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 border border-red-500/20">
                <Trash2 className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-2xl font-black mb-2 text-white">Eliminar Sucursal</h2>
              <p className="text-slate-400 mb-8 font-medium">
                ¿Estás seguro de que quieres eliminar <span className="text-white font-bold">{deleteConfirm.name}</span>? 
                Esta acción borrará permanentemente los datos geográficos asociados.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white font-bold rounded-2xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="flex-1 py-4 bg-red-600 hover:bg-red-500 text-white font-bold rounded-2xl shadow-lg shadow-red-900/40 transition-all active:scale-95"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stores Grid/List */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-blue-500 mb-4" />
            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Sincronizando Base de Datos...</p>
          </div>
        ) : filteredStores.length === 0 ? (
          <div className="bg-slate-900/30 border-2 border-dashed border-white/5 rounded-[3rem] py-20 flex flex-col items-center justify-center text-center">
            <div className="p-6 bg-slate-900 rounded-3xl mb-6 shadow-xl">
              <Store className="w-12 h-12 text-slate-700" />
            </div>
            <p className="text-slate-400 font-medium max-w-sm px-6">
              {searchTerm ? 'No se encontraron tiendas que coincidan con los criterios de búsqueda.' : 'Aún no hay sucursales registradas en el sistema.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredStores.map((store) => (
              <div 
                key={store.id} 
                className="group relative bg-slate-900/40 hover:bg-slate-900/80 border border-white/5 hover:border-blue-500/30 rounded-[2.5rem] p-8 transition-all duration-300 shadow-xl overflow-hidden"
              >
                {/* Visual Flair */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl group-hover:bg-blue-500/10 transition-colors" />
                
                <div className="relative flex flex-col h-full">
                  <div className="flex justify-between items-start mb-6">
                    <div className="p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20">
                      <Store className="w-6 h-6 text-blue-400" />
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(store)}
                        className="p-2.5 bg-white/5 hover:bg-blue-600/20 text-slate-400 hover:text-blue-400 rounded-xl border border-white/10 transition-all"
                      >
                        <Plus className="w-4 h-4 rotate-45" /> {/* Using rotate as an 'edit' symbol or just use standard icons */}
                      </button>
                      <button 
                        onClick={() => setDeleteConfirm(store)}
                        className="p-2.5 bg-white/5 hover:bg-red-600/20 text-slate-400 hover:text-red-400 rounded-xl border border-white/10 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mb-6">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-xl font-bold text-white truncate">{store.name}</h3>
                    </div>
                    <span className={`inline-block px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-full ${getStoreTypeColor(store.type)}`}>
                      {getStoreTypeLabel(store.type)}
                    </span>
                  </div>

                  <div className="space-y-3 mb-8 flex-grow">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                      <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed font-medium">
                        {store.address}<br/>
                        <span className="text-slate-600 text-xs">{store.city}, {store.state}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Hash className="w-4 h-4 text-slate-500 shrink-0" />
                      <p className="text-sm text-slate-400 font-mono">Det: {store.determinant_number}</p>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <MapPin className="w-4 h-4 text-blue-500" />
                       <div className="text-[10px] font-mono text-slate-500">
                         {store.latitude?.toFixed(4) || '??'}, {store.longitude?.toFixed(4) || '??'}
                       </div>
                    </div>
                    {store.maps_url && (
                      <a 
                        href={store.maps_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-500 hover:text-blue-400 transition-colors"
                      >
                        Maps <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

const Loader2 = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"/></svg>
);
