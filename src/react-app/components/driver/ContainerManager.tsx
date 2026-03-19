import { useState } from 'react';
import { ShoppingBag, Truck, Camera, Package, Snowflake } from 'lucide-react';
import type { InventoryItem, CargoCategory } from '../../../shared/types';

interface ContainerManagerProps {
  onSave: (pickedUp: InventoryItem[], droppedOff: InventoryItem[]) => void;
  onEvidenceRequest: () => void;
}

type Tab = 'recoleccion' | 'entrega';

const CATEGORY_CONFIG: Record<CargoCategory, { label: string; size: string; hasGels: boolean }> = {
  PAN: { label: 'PAN', size: 'GRANDE', hasGels: false },
  TORTILLAS: { label: 'TORTILLAS', size: 'CHICO', hasGels: false },
  CARNES: { label: 'CARNES', size: 'CHICO', hasGels: true }
};

export default function ContainerManager({ onSave, onEvidenceRequest }: ContainerManagerProps) {
  const [counts, setCounts] = useState<Record<Tab, Record<CargoCategory, { full: number; empty: number; skipped: boolean; reason?: string }>>>({
    recoleccion: {
      PAN: { full: 0, empty: 0, skipped: false, reason: '' },
      TORTILLAS: { full: 0, empty: 0, skipped: false, reason: '' },
      CARNES: { full: 0, empty: 0, skipped: false, reason: '' },
    },
    entrega: {
      PAN: { full: 0, empty: 0, skipped: false, reason: '' },
      TORTILLAS: { full: 0, empty: 0, skipped: false, reason: '' },
      CARNES: { full: 0, empty: 0, skipped: false, reason: '' },
    },
  });

  const notifyChange = (newCounts: typeof counts) => {
    const cats: CargoCategory[] = ['PAN', 'TORTILLAS', 'CARNES'];
    const p: InventoryItem[] = [];
    const d: InventoryItem[] = [];

    cats.forEach(cat => {
      if (!newCounts.recoleccion[cat].skipped) {
        p.push({ 
          category: cat, 
          count: newCounts.recoleccion[cat].full, 
          is_full: true, 
          gels_count: CATEGORY_CONFIG[cat].hasGels ? newCounts.recoleccion[cat].full * 2 : 0 
        });
        p.push({ 
          category: cat, 
          count: newCounts.recoleccion[cat].empty, 
          is_full: false, 
          gels_count: 0 
        });
      }
      if (!newCounts.entrega[cat].skipped) {
        d.push({ 
          category: cat, 
          count: newCounts.entrega[cat].full, 
          is_full: true, 
          gels_count: CATEGORY_CONFIG[cat].hasGels ? newCounts.entrega[cat].full * 2 : 0 
        });
        d.push({ 
          category: cat, 
          count: newCounts.entrega[cat].empty, 
          is_full: false, 
          gels_count: 0 
        });
      }
    });

    onSave(p, d);
  };

  const updateCount = (tab: Tab, category: CargoCategory, type: 'full' | 'empty', delta: number) => {
    setCounts(prev => {
      const current = prev[tab][category];
      const newVal = Math.max(0, current[type] + delta);
      const updated = {
        ...prev,
        [tab]: {
          ...prev[tab],
          [category]: { ...current, [type]: newVal, skipped: false }
        }
      };
      notifyChange(updated);
      return updated;
    });
  };

  const categories: CargoCategory[] = ['PAN', 'TORTILLAS', 'CARNES'];

  function renderCategoryRow(tab: Tab, cat: CargoCategory) {
    const data = counts[tab][cat];
    const config = CATEGORY_CONFIG[cat];
    const isEntrega = tab === 'entrega';
    
    return (
      <div key={`${tab}-${cat}`} className="bg-white p-5 rounded-[28px] border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between mb-0">
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isEntrega ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-[#007bff]'}`}>
                    {cat === 'PAN' ? <ShoppingBag size={18}/> : cat === 'TORTILLAS' ? <Package size={18}/> : <Truck size={18}/>}
                </div>
                <div>
                    <h5 className="font-black text-[14px] text-slate-900 leading-none uppercase">{config.label}</h5>
                    <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">{config.size}</p>
                </div>
            </div>
            
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
                    <button onClick={() => updateCount(tab, cat, 'full', -1)} className="w-8 h-8 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-400 active:scale-90 transition-all font-bold">-</button>
                    <div className="min-w-[40px] text-center">
                        <span className="text-[16px] font-black text-slate-900 tabular-nums">{data.full}</span>
                        <p className="text-[7px] font-black text-slate-300 uppercase leading-none">Lleno</p>
                    </div>
                    <button onClick={() => updateCount(tab, cat, 'full', 1)} className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm active:scale-90 transition-all font-bold ${isEntrega ? 'bg-emerald-500' : 'bg-[#007bff]'}`}>+</button>
                </div>

                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
                    <button onClick={() => updateCount(tab, cat, 'empty', -1)} className="w-8 h-8 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-400 active:scale-90 transition-all font-bold">-</button>
                    <div className="min-w-[40px] text-center">
                        <span className="text-[16px] font-black text-slate-900 tabular-nums">{data.empty}</span>
                        <p className="text-[7px] font-black text-slate-300 uppercase leading-none">Vacío</p>
                    </div>
                    <button onClick={() => updateCount(tab, cat, 'empty', 1)} className="w-8 h-8 rounded-xl bg-slate-800 text-white shadow-sm active:scale-90 transition-all font-bold">+</button>
                </div>
            </div>
        </div>

        {config.hasGels && data.full > 0 && (
            <div className="absolute top-2 right-2 flex items-center gap-1 bg-blue-50 text-[#007bff] px-2 py-0.5 rounded-md text-[8px] font-black border border-blue-100/50">
                <Snowflake size={8} /> {data.full * 2} GELES
            </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* SECCIÓN ENTREGA (BAJAR DE LA CAMIONETA) */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-6">
            <Truck size={14} className="text-emerald-500" />
            <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[2px]">Entrega a Tienda (Bajar)</span>
        </div>
        <div className="space-y-3 px-2">
            {categories.map(cat => renderCategoryRow('entrega', cat))}
        </div>
      </div>

      {/* SECCIÓN RECOLECCIÓN (SUBIR A LA CAMIONETA) */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-6">
            <ShoppingBag size={14} className="text-[#007bff]" />
            <span className="text-[10px] font-black text-[#007bff] uppercase tracking-[2px]">Recolección de Tienda (Subir)</span>
        </div>
        <div className="space-y-3 px-2">
            {categories.map(cat => renderCategoryRow('recoleccion', cat))}
        </div>
      </div>

      <div className="px-6">
        <button 
            onClick={onEvidenceRequest}
            className="w-full bg-slate-50 border border-slate-200 text-slate-500 h-16 rounded-[24px] flex items-center justify-center gap-3 font-black transition-all active:scale-[0.98] uppercase tracking-widest text-[11px] shadow-sm"
        >
            <Camera size={18} className="text-[#007bff]" />
            Capturar Evidencia de Carga
        </button>
      </div>
    </div>
  );
}
