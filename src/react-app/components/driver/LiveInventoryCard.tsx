import { Package, Utensils, Beef, AlertTriangle } from 'lucide-react';
import { InventoryItem } from '../../../shared/types';
import GlassCard from '../GlassCard';

interface LiveInventoryCardProps {
  onBoardInventory: InventoryItem[];
  compact?: boolean;
}

export default function LiveInventoryCard({ onBoardInventory, compact = false }: LiveInventoryCardProps) {
  // Filter only FULL containers for active cargo tracking
  const getCount = (category: string) => {
    return onBoardInventory
      .filter(i => i.category === category && i.is_full)
      .reduce((acc, curr) => acc + curr.count, 0);
  };

  const panCount = getCount('PAN');
  const tortillaCount = getCount('TORTILLAS');
  const carneCount = getCount('CARNES');
  const total = panCount + tortillaCount + carneCount;

  if (compact) {
    return (
      <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20">
        <div className="flex items-center gap-1.5">
          <Utensils size={14} className="text-amber-400" />
          <span className="text-[12px] font-black text-white">{panCount}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Beef size={14} className="text-red-400" />
          <span className="text-[12px] font-black text-white">{carneCount}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Package size={14} className="text-blue-400" />
          <span className="text-[12px] font-black text-white">{tortillaCount}</span>
        </div>
      </div>
    );
  }

  return (
    <GlassCard className="p-6 border-white/20 bg-white/80">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Inventario de Carga Activa</h3>
          <p className="text-[20px] font-black text-slate-900 tracking-tighter">Mercancía a Bordo</p>
        </div>
        <div className="px-3 py-1 bg-blue-50 text-[#007bff] rounded-full text-[10px] font-black uppercase tracking-widest">
            {total} Total
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {/* Pan */}
        <div className="bg-amber-50 rounded-[24px] p-4 border border-amber-100/50 flex flex-col items-center">
            <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-amber-500 shadow-sm mb-3">
                <Utensils size={20} />
            </div>
            <p className="text-[18px] font-black text-slate-900 leading-none">{panCount}</p>
            <p className="text-[9px] font-black text-slate-400 uppercase mt-2">Pan</p>
        </div>

        {/* Carnes */}
        <div className="bg-red-50 rounded-[24px] p-4 border border-red-100/50 flex flex-col items-center">
            <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-red-500 shadow-sm mb-3">
                <Beef size={20} />
            </div>
            <p className="text-[18px] font-black text-slate-900 leading-none">{carneCount}</p>
            <p className="text-[9px] font-black text-slate-400 uppercase mt-2">Carnes</p>
        </div>

        {/* Tortillas */}
        <div className="bg-blue-50 rounded-[24px] p-4 border border-blue-100/50 flex flex-col items-center">
            <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-[#007bff] shadow-sm mb-3">
                <Package size={20} />
            </div>
            <p className="text-[18px] font-black text-slate-900 leading-none">{tortillaCount}</p>
            <p className="text-[9px] font-black text-slate-400 uppercase mt-2">Tortillas</p>
        </div>
      </div>

      {total === 0 && (
        <div className="mt-6 flex items-center gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <AlertTriangle className="text-amber-500" size={18} />
            <p className="text-[11px] font-bold text-slate-500 leading-tight">La unidad está vacía. Dirígete a una Tienda Madre para cargar.</p>
        </div>
      )}
    </GlassCard>
  );
}
