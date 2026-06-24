import React, { useState } from 'react';
import { ArrowUp, Cpu, AlertCircle, CheckCircle, Grid, Check } from 'lucide-react';
import { Bobine, Palette } from '../types';

interface WithdrawStockProps {
  bobines: Bobine[];
  palettes: Palette[];
  onWithdraw: (withdrawData: {
    ref: string;
    machineName?: string;
    putInStock?: boolean;
    pid?: number;
    slot?: number;
  }) => Promise<{ success: boolean; error?: string }>;
}

export default function WithdrawStock({ bobines, palettes, onWithdraw }: WithdrawStockProps) {
  const [ref, setRef] = useState('');
  const [selectedMachine, setSelectedMachine] = useState<string | null>(null);
  
  // Option: put coil back in inventory
  const [putInStock, setPutInStock] = useState(false);
  const [selectedPid, setSelectedPid] = useState<number>(1);
  const [selectedSlot, setSelectedSlot] = useState<number | ''>('');

  const [status, setStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });
  const [isLoading, setIsLoading] = useState(false);

  // Dynamic calculations for selected target palette empty slots
  const targetPalette = palettes.find(p => p.id === selectedPid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: null, message: '' });

    if (!ref.trim()) {
      setStatus({ type: 'error', message: "Veuillez saisir ou scanner la référence d'une bobine." });
      return;
    }

    // Client-side check:
    // If not withdrawing from a machine, the bobbin must exist in the stock.
    // If withdrawing from a machine, we allow any scanned/sought reference.
    const existLocally = bobines.find(b => b.ref.toLowerCase() === ref.trim().toLowerCase());
    if (!existLocally && !selectedMachine) {
      setStatus({ type: 'error', message: `La bobine "${ref.trim().toUpperCase()}" n'est pas présente dans le stock de l'entrepôt. Si elle est en cours d'utilisation sur une machine, veuillez d'abord sélectionner cette machine ci-dessous.` });
      return;
    }

    if (putInStock) {
      if (!selectedPid) {
        setStatus({ type: 'error', message: "Veuillez choisir une palette de destination." });
        return;
      }
      if (!selectedSlot) {
        setStatus({ type: 'error', message: "Veuillez cliquer sur un emplacement libre (Slot 1-12) pour y replacer la bobine." });
        return;
      }
    }

    setIsLoading(true);

    try {
      const res = await onWithdraw({
        ref: ref.trim(),
        machineName: selectedMachine || undefined,
        putInStock,
        pid: putInStock ? selectedPid : undefined,
        slot: putInStock && selectedSlot !== '' ? Number(selectedSlot) : undefined
      });

      if (res.success) {
        let msg = `La bobine "${ref.trim().toUpperCase()}" a été retirée du stock de la machine/entrepôt avec succès.`;
        if (putInStock && targetPalette) {
          msg = `Succès ! La bobine "${ref.trim().toUpperCase()}" a été retirée et immédiatement replacée dans la palette ${targetPalette.code} (Slot ${selectedSlot}).`;
        }

        setStatus({
          type: 'success',
          message: msg
        });
        setRef('');
        setSelectedMachine(null);
        setPutInStock(false);
        setSelectedSlot('');
      } else {
        setStatus({ type: 'error', message: res.error || "Une erreur s'est produite lors de l'opération." });
      }
    } catch (err) {
      setStatus({ type: 'error', message: "Connexion impossible avec le serveur." });
    } finally {
      setIsLoading(false);
    }
  };

  const machines = Array.from({ length: 55 }, (_, i) => `CM${i + 1}`);

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 font-sans max-w-2xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
        <div className="h-12 w-12 bg-rose-700 text-white rounded-xl flex items-center justify-center shadow-sm">
          <ArrowUp className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Retirer du Stock & Machine</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Enregistrer la sortie d'une bobine d'une machine ou du stock, avec possibilité de repositionnement immédiat</p>
        </div>
      </div>

      {status.type && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-start gap-3 border ${
          status.type === 'success' 
            ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
            : 'bg-red-50 border-red-100 text-red-800'
        }`}>
          <div className="shrink-0 mt-0.5">
            {status.type === 'success' ? (
              <CheckCircle className="h-5 w-5 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600" />
            )}
          </div>
          <div className="leading-relaxed">{status.message}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* Bobine reference input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Référence Bobine (Scan Code-Barres)
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <ArrowUp className="h-4 w-4 text-rose-600" />
            </span>
            <input
              type="text"
              required
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-600 focus:border-transparent focus:bg-white text-sm font-semibold transition-all"
              placeholder="Scanner ou saisir la référence à sortir"
            />
          </div>
        </div>

        {/* Machine source count decrement (optional) */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex justify-between items-center">
            <span>Machine source (CM)</span>
            <span className="text-slate-500 font-mono text-[10px]">
              {selectedMachine ? (
                <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded-md font-bold">
                  CM sélectionnée : {selectedMachine} (Retrait de cette CM)
                </span>
              ) : (
                "Sélectionnez la machine si la bobine en sort"
              )}
            </span>
          </label>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-[140px] overflow-y-auto">
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {machines.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedMachine(selectedMachine === name ? null : name)}
                  className={`py-1.5 px-1 text-[11px] font-bold rounded-lg border text-center transition-all cursor-pointer ${
                    selectedMachine === name
                      ? 'bg-rose-700 text-white border-rose-700 shadow-md transform scale-105'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-rose-400 hover:text-rose-700'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Toggle option to put back in stock */}
        <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={putInStock}
              onChange={(e) => {
                setPutInStock(e.target.checked);
                if (e.target.checked) {
                  // Pre-select first available empty slot if possible
                  const firstPalette = palettes[0];
                  if (firstPalette) {
                    setSelectedPid(firstPalette.id);
                    const emptyIdx = firstPalette.slots.findIndex(s => s === null);
                    setSelectedSlot(emptyIdx !== -1 ? emptyIdx + 1 : '');
                  }
                } else {
                  setSelectedSlot('');
                }
              }}
              className="h-4 w-4 text-rose-600 focus:ring-rose-500 border-slate-300 rounded cursor-pointer"
            />
            <div>
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide block">
                Option : Ranger/Ajouter la bobine dans un emplacement
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                Cochez cette case pour remettre ou placer immédiatement cette bobine sur une palette libre en stock
              </span>
            </div>
          </label>

          {putInStock && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              {/* Palette Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Palette de Stockage cible
                </label>
                <select
                  value={selectedPid}
                  onChange={(e) => {
                    const pidVal = parseInt(e.target.value);
                    setSelectedPid(pidVal);
                    const pal = palettes.find(p => p.id === pidVal);
                    const emptyIdx = pal ? pal.slots.findIndex(s => s === null) : -1;
                    setSelectedSlot(emptyIdx !== -1 ? emptyIdx + 1 : '');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-rose-600 focus:border-transparent transition-all"
                >
                  {palettes.map((p) => {
                    const occupied = p.slots.filter(s => s !== null).length;
                    return (
                      <option key={p.id} value={p.id}>
                        {p.code} ({occupied}/12 slots occupés)
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Slot Grid Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Choisir l'emplacement (Slot 1-12)
                </label>
                
                {targetPalette ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-6 gap-1.5 bg-white p-2 rounded-lg border border-slate-100">
                      {targetPalette.slots.map((s, idx) => {
                        const slotNum = idx + 1;
                        const isOccupied = s !== null;
                        const isSelected = selectedSlot === slotNum;

                        return (
                          <button
                            key={slotNum}
                            type="button"
                            disabled={isOccupied}
                            onClick={() => setSelectedSlot(slotNum)}
                            className={`h-8 text-[11px] font-bold rounded-md flex flex-col items-center justify-center transition-all ${
                              isOccupied 
                                ? 'bg-slate-100 text-slate-300 border border-slate-100 cursor-not-allowed'
                                : isSelected
                                  ? 'bg-rose-700 text-white border-2 border-rose-700 shadow-sm'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer'
                            }`}
                            title={isOccupied ? `Occupé par: ${s}` : `Slot ${slotNum} Libre`}
                          >
                            <span>S{slotNum}</span>
                            {isSelected && <span className="text-[7px] uppercase font-black">OK</span>}
                          </button>
                        );
                      })}
                    </div>
                    {selectedSlot ? (
                      <div className="text-[10px] text-emerald-700 font-bold flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded">
                        <Check className="h-3 w-3" /> Slot {selectedSlot} choisi pour la palette {targetPalette.code}.
                      </div>
                    ) : (
                      <div className="text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-1 rounded">
                        ⚠️ Aucun slot disponible ou sélectionné sur cette palette.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 font-medium">Veuillez d'abord choisir une palette.</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isLoading || !ref.trim()}
          className="w-full py-4 px-6 border border-transparent rounded-xl text-sm font-bold text-white bg-rose-700 hover:bg-rose-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-600 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {isLoading ? (
            <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <ArrowUp className="h-4 w-4" />
              {putInStock ? "RETIRER ET REMETTRE EN STOCK" : "CONFIRMER LE RETRAIT DÉFINITIF"}
            </>
          )}
        </button>

      </form>

    </div>
  );
}
