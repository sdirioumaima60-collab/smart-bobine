import React, { useState } from 'react';
import { Grid, Eye, Box, AlertTriangle, Calendar, Receipt } from 'lucide-react';
import { Palette, Bobine } from '../types';

interface PalettesViewProps {
  palettes: Palette[];
  bobines: Bobine[];
}

export default function PalettesView({ palettes, bobines }: PalettesViewProps) {
  const [filterType, setFilterType] = useState<'all' | 'empty' | 'active' | 'full'>('all');
  const [searchCode, setSearchCode] = useState('');

  // Map of bobines for quick O(1) slot tooltips/info lookup
  const bobineMap = React.useMemo(() => {
    const map: Record<number, Bobine> = {};
    for (const b of bobines) {
      map[b.id] = b;
    }
    return map;
  }, [bobines]);

  // Filtering logic
  const filteredPalettes = palettes.filter(p => {
    const occupiedCount = p.slots.filter(s => s !== null).length;
    
    // Code matching (e.g. "PAL-05" or "05")
    if (searchCode.trim()) {
      const matchText = searchCode.toLowerCase().trim();
      if (!p.code.toLowerCase().includes(matchText) && !p.id.toString().includes(matchText)) {
        return false;
      }
    }

    if (filterType === 'empty') return occupiedCount === 0;
    if (filterType === 'active') return occupiedCount > 0 && occupiedCount < 12;
    if (filterType === 'full') return occupiedCount === 12;
    return true; // all
  });

  // Capacity calculation
  const totalSlots = palettes.length * 12;
  const occupiedSlots = bobines.length;
  const capacityPercent = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;

  return (
    <div className="space-y-6 font-sans">
      
      {/* Title Header Card */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 bg-indigo-700 text-white rounded-xl flex items-center justify-center shadow-sm">
              <Grid className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Stock par Palettes</h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Vue globale des 70 palettes et de leurs 12 slots respectifs</p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0 bg-slate-50 border border-slate-100 p-3 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Taux d'occupation global</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-black text-slate-800">{occupiedSlots} / {totalSlots}</span>
              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 font-bold font-mono text-[10px] rounded-md">
                {capacityPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Filters bar */}
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-1.5 self-start w-full md:w-auto">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'all' 
                  ? 'bg-indigo-700 text-white shadow-sm' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Toutes ({palettes.length})
            </button>
            <button
              onClick={() => setFilterType('active')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'active' 
                  ? 'bg-indigo-700 text-white shadow-sm' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Actives ({palettes.filter(p => p.slots.some(s => s !== null) && p.slots.some(s => s === null)).length})
            </button>
            <button
              onClick={() => setFilterType('full')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'full' 
                  ? 'bg-rose-600 text-white shadow-sm' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Pleines ({palettes.filter(p => p.slots.every(s => s !== null)).length})
            </button>
            <button
              onClick={() => setFilterType('empty')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'empty' 
                  ? 'bg-indigo-700 text-white shadow-sm' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Vides ({palettes.filter(p => p.slots.every(s => s === null)).length})
            </button>
          </div>

          <div className="w-full md:w-64">
            <input
              type="text"
              placeholder="Rechercher palette (Ex: PAL-05)"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-700 focus:border-transparent focus:bg-white text-xs font-semibold transition-all"
            />
          </div>
        </div>
      </div>

      {/* Grid of palettes */}
      {filteredPalettes.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-100 shadow-sm text-slate-400">
          <Eye className="h-10 w-10 text-slate-200 mx-auto mb-2" />
          <p className="text-sm font-semibold">Aucune palette ne correspond aux critères de recherche.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPalettes.map((p) => {
            const used = p.slots.filter(s => s !== null).length;
            const percent = Math.round((used / 12) * 100);
            
            // Palette status color
            const getStatusColor = () => {
              if (used === 12) return 'bg-rose-600 text-white';
              if (used >= 10) return 'bg-amber-500 text-slate-950 border border-amber-300';
              if (used > 0) return 'bg-indigo-100 text-indigo-700 border border-indigo-200';
              return 'bg-slate-100 text-slate-400';
            };

            const getProgressBarColor = () => {
              if (used === 12) return 'bg-rose-600';
              if (used >= 10) return 'bg-amber-500';
              return 'bg-indigo-600';
            };

            return (
              <div 
                key={p.id} 
                className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-3 justify-between hover:shadow-md hover:border-slate-200 transition-all"
              >
                {/* Header info */}
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900 font-mono tracking-wide">{p.code}</span>
                  <span className={`px-2 py-0.5 rounded-md font-bold font-mono text-[10px] ${getStatusColor()}`}>
                    {used} / 12
                  </span>
                </div>

                {/* Slots Grid */}
                <div className="grid grid-cols-6 gap-1 border border-slate-50 p-1.5 bg-slate-50/50 rounded-xl">
                  {p.slots.map((slotValue, idx) => {
                    const isFilled = slotValue !== null;
                    const bob = isFilled ? bobineMap[slotValue!] : null;

                    return (
                      <div
                        key={idx}
                        className={`group relative flex items-center justify-center aspect-square text-[10px] font-bold rounded-lg transition-all cursor-default ${
                          isFilled 
                            ? bob?.reserve 
                              ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-500' 
                              : 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-500'
                            : 'border border-slate-200/80 text-slate-400 bg-white hover:bg-slate-50'
                        }`}
                      >
                        {idx + 1}

                        {/* Interactive Tooltip */}
                        {isFilled && bob && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-slate-950 text-white text-[10px] p-2.5 rounded-xl shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-10 font-sans leading-relaxed flex flex-col gap-1.5">
                            <div className="font-extrabold text-white pb-1 border-b border-white/10 flex justify-between items-center">
                              <span className="font-mono">{bob.ref}</span>
                              <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold ${
                                bob.reserve ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-white'
                              }`}>
                                {bob.reserve ? 'RESERVÉ' : 'LIBRE'}
                              </span>
                            </div>
                            <div className="text-white/80 flex items-center gap-1 font-medium">
                              <Calendar className="h-3 w-3 text-indigo-400" /> Ticket: {bob.dateTicket}
                            </div>
                            <div className="text-white/80 flex items-center gap-1 font-medium truncate">
                              <Receipt className="h-3 w-3 text-indigo-400" /> N°: {bob.numTicket}
                            </div>
                            <div className="text-indigo-300 font-bold text-[9px] mt-0.5 uppercase tracking-wider text-center bg-white/5 py-0.5 rounded">
                              Palette: {p.code} • Slot {idx + 1}
                            </div>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-950 rotate-45 -mt-1" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Progress bar info */}
                <div className="space-y-1">
                  <div className="w-full bg-slate-100 rounded-full h-1">
                    <div 
                      className={`h-1 rounded-full transition-all duration-300 ${getProgressBarColor()}`} 
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
