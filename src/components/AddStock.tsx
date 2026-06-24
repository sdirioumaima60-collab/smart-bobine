import React, { useState, useEffect } from 'react';
import { PlusCircle, Grid, Check, HelpCircle } from 'lucide-react';
import { Palette } from '../types';

interface AddStockProps {
  palettes: Palette[];
  onAdd: (bobineData: {
    ref: string;
    pid: number;
    slot: number;
    dateTicket: string;
    numTicket: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

export default function AddStock({ palettes, onAdd }: AddStockProps) {
  const [ref, setRef] = useState('');
  const [selectedPid, setSelectedPid] = useState<number>(1);
  const [slot, setSlot] = useState<string>('');
  
  const [status, setStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });
  const [isLoading, setIsLoading] = useState(false);

  // Auto-find first free slot whenever the palette changes
  useEffect(() => {
    const selectedPalette = palettes.find(p => p.id === selectedPid);
    if (selectedPalette) {
      const firstFreeIndex = selectedPalette.slots.findIndex(s => s === null);
      if (firstFreeIndex !== -1) {
        setSlot((firstFreeIndex + 1).toString());
      } else {
        setSlot(''); // Full
      }
    }
  }, [selectedPid, palettes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: null, message: '' });

    if (!ref.trim()) {
      setStatus({ type: 'error', message: "Veuillez saisir ou scanner une référence de bobine." });
      return;
    }
    const parsedPid = parseInt(selectedPid.toString());
    const parsedSlot = parseInt(slot);

    if (isNaN(parsedPid) || parsedPid < 1 || parsedPid > 70) {
      setStatus({ type: 'error', message: "Palette sélectionnée invalide." });
      return;
    }
    if (isNaN(parsedSlot) || parsedSlot < 1 || parsedSlot > 12) {
      setStatus({ type: 'error', message: "Le slot doit être un nombre entre 1 et 12." });
      return;
    }

    // Verify slot is free locally before posting
    const targetPalette = palettes.find(p => p.id === parsedPid);
    if (targetPalette && targetPalette.slots[parsedSlot - 1] !== null) {
      setStatus({ type: 'error', message: `Le slot ${parsedSlot} de la palette ${targetPalette.code} est déjà occupé.` });
      return;
    }

    // Auto-generate date and ticket number
    const today = new Date();
    const localDateStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    const autoNumTicket = "TK-" + today.getFullYear() + String(today.getMonth() + 1).padStart(2, '0') + String(today.getDate()).padStart(2, '0') + "-" + Math.floor(1000 + Math.random() * 9000);

    setIsLoading(true);

    try {
      const res = await onAdd({
        ref: ref.trim().toUpperCase(),
        pid: parsedPid,
        slot: parsedSlot,
        dateTicket: localDateStr,
        numTicket: autoNumTicket
      });

      if (res.success) {
        setStatus({ 
          type: 'success', 
          message: `Bobine "${ref.toUpperCase()}" entrée en stock avec succès dans la palette PAL-${parsedPid < 10 ? '0' + parsedPid : parsedPid}, Slot ${parsedSlot}. (Ticket: ${autoNumTicket})` 
        });
        // Clear main inputs, leave ticket info for ease of continuous scanning
        setRef('');
        // Let the auto-selector set the next free slot
      } else {
        setStatus({ type: 'error', message: res.error || "Une erreur est survenue." });
      }
    } catch (err) {
      setStatus({ type: 'error', message: "Impossible de se connecter au serveur de stock." });
    } finally {
      setIsLoading(false);
    }
  };

  const selectedPalette = palettes.find(p => p.id === selectedPid);
  const occupiedSlots = selectedPalette ? selectedPalette.slots.filter(s => s !== null).length : 0;
  const isPaletteFull = occupiedSlots === 12;

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 font-sans max-w-2xl mx-auto">
      <div className="flex items-center gap-4 border-b border-slate-100 pb-5 mb-6">
        <div className="h-12 w-12 bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-sm">
          <PlusCircle className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Entrée en Stock</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Scanner ou enregistrer une nouvelle bobine dans le magasin</p>
        </div>
      </div>

      {status.type && (
        <div className={`p-4 rounded-xl text-xs font-semibold mb-6 flex items-start gap-3 border ${
          status.type === 'success' 
            ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
            : 'bg-red-50 border-red-100 text-red-800'
        }`}>
          <div className="shrink-0 mt-0.5">
            {status.type === 'success' ? (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">✓</span>
            ) : (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-red-700">!</span>
            )}
          </div>
          <div className="leading-relaxed">{status.message}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* Bobine Reference */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Référence Bobine (Scan Code-Barres)
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <PlusCircle className="h-4 w-4 text-emerald-600" />
            </span>
            <input
              type="text"
              required
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent focus:bg-white text-sm font-semibold transition-all"
              placeholder="Scanner ou saisir la référence"
            />
          </div>
        </div>

        {/* Palette and Slot Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Palette Cible
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Grid className="h-4 w-4" />
              </span>
              <select
                value={selectedPid}
                onChange={(e) => setSelectedPid(parseInt(e.target.value))}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent focus:bg-white text-sm font-semibold transition-all"
              >
                {palettes.map((p) => {
                  const used = p.slots.filter(s => s !== null).length;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.code} ({used}/12 slots)
                    </option>
                  );
                })}
              </select>
            </div>
            {selectedPalette && (
              <p className="text-[10px] text-slate-500 font-medium mt-1.5 px-1">
                Capacité: <span className="font-semibold text-slate-700">{occupiedSlots} / 12 slots occupés</span> 
                {isPaletteFull && <span className="text-red-600 font-bold ml-1">(Pleine !)</span>}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Slot de Stockage (1 – 12)
            </label>
            <input
              type="number"
              min="1"
              max="12"
              required
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent focus:bg-white text-sm font-semibold transition-all"
              placeholder="Numéro de slot"
            />
            {selectedPalette && !isPaletteFull && (
              <p className="text-[10px] text-emerald-700 font-semibold mt-1.5 px-1 flex items-center gap-1">
                <Check className="h-3 w-3" /> Premier slot libre suggéré automatiquement.
              </p>
            )}
          </div>
        </div>

        {/* Form Submission */}
        <button
          type="submit"
          disabled={isLoading || isPaletteFull}
          className="w-full mt-2 py-4 px-6 border border-transparent rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-600 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:hover:bg-emerald-600 disabled:shadow-none cursor-pointer"
        >
          {isLoading ? (
            <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <PlusCircle className="h-4 w-4" />
              VALIDER L'ENTRÉE STOCK
            </>
          )}
        </button>
      </form>
    </div>
  );
}
