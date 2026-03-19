import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, X, Package, ChevronRight, Grape, Truck } from 'lucide-react';
import { useRouteExecution } from '../../lib/hooks/useRouteExecution';
import GlassCard from '../GlassCard';
import type { InventoryItem } from '../../../shared/types';

interface LiveInventoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LiveInventoryDrawer({ isOpen, onClose }: LiveInventoryDrawerProps) {
  const { onBoardInventory, activeRoute } = useRouteExecution();

  const categories = ['PAN', 'TORTILLAS', 'CARNES'] as const;
  
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 bg-[#F2F2F7] rounded-t-[32px] z-[70] max-h-[85vh] flex flex-col shadow-2xl"
          >
            <div className="w-full flex justify-center p-3">
              <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
            </div>

            <div className="px-6 pb-4 flex items-center justify-between border-b border-black/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-black text-white rounded-xl flex items-center justify-center">
                  <Package size={20} />
                </div>
                <div>
                  <h2 className="text-[18px] font-bold text-[#1C1C1E]">Inventario "A Bordo"</h2>
                  <p className="text-[12px] text-gray-500">Carga actual en la unidad</p>
                </div>
              </div>
              <button onClick={onClose} className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-500">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-3 gap-3">
                {categories.map(cat => {
                  const count = onBoardInventory
                    .filter((i: InventoryItem) => i.category === cat && i.is_full)
                    .reduce((acc: number, curr: InventoryItem) => acc + curr.count, 0);
                  
                  return (
                    <GlassCard key={cat} intensity="light" className="p-3 text-center">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">{cat}</p>
                      <p className="text-[24px] font-black text-[#1C1C1E]">{count}</p>
                    </GlassCard>
                  );
                })}
              </div>

              <div className="space-y-4">
                <h3 className="text-[14px] font-bold text-[#1C1C1E] uppercase tracking-wider pl-1">Desglose por Categoría</h3>
                
                {categories.map(cat => (
                  <GlassCard key={cat} intensity="heavy" className="p-4 overflow-hidden relative">
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          cat === 'PAN' ? 'bg-orange-500 text-white' : 
                          cat === 'TORTILLAS' ? 'bg-yellow-500 text-white' : 
                          'bg-blue-600 text-white'
                        }`}>
                          {cat === 'PAN' ? <ShoppingBag size={20} /> : cat === 'TORTILLAS' ? <Grape size={20} /> : <Truck size={20} />}
                        </div>
                        <div>
                          <p className="font-bold text-[#1C1C1E]">{cat}</p>
                          <p className="text-[11px] text-gray-500">
                            {cat === 'PAN' ? 'Contenedores Grandes' : cat === 'TORTILLAS' ? 'Contenedores Chicos' : 'Incluye Geles Térmicos'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[18px] font-black">{onBoardInventory.filter((i: InventoryItem) => i.category === cat && i.is_full).reduce((acc: number, curr: InventoryItem) => acc + curr.count, 0)} <span className="text-[12px] font-bold text-gray-400">PZA</span></p>
                        <p className="text-[11px] font-bold text-gray-400">Vacíos: {onBoardInventory.filter((i: InventoryItem) => i.category === cat && !i.is_full).reduce((acc: number, curr: InventoryItem) => acc + curr.count, 0)}</p>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>

              {activeRoute && (
                <div className="bg-[#1C1C1E] rounded-2xl p-5 text-white">
                  <div className="flex justify-between items-center mb-3">
                    <p className="text-[12px] font-bold text-gray-500 uppercase">Siguiente Entrega Programada</p>
                    <ChevronRight size={16} className="text-gray-500" />
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPinIcon className="text-[#007AFF]" />
                    <div>
                      <p className="font-bold">Próxima Parada...</p>
                      <p className="text-[11px] text-gray-400">Pendiente de arribo</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 bg-white border-t border-black/5">
              <button 
                onClick={onClose}
                className="w-full bg-[#1C1C1E] text-white py-4 rounded-2xl font-bold text-[17px] shadow-lg active:scale-[0.98] transition-all"
              >
                Entendido
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  );
}
