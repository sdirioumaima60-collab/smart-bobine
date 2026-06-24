import React, { useState, useEffect } from 'react';
import { Send, Cpu, Check, AlertCircle, Info, Bookmark, HelpCircle, Lock, Edit2 } from 'lucide-react';
import { Bobine, Palette, User } from '../types';

interface CallMachineProps {
  bobines: Bobine[];
  palettes: Palette[];
  currentUser?: User;
  onCall: (callData: {
    mode: 'fifo' | 'ref';
    ref?: string;
    machineName: string;
  }) => Promise<{ success: boolean; error?: string; bobine?: Bobine }>;
}

export default function CallMachine({ bobines, palettes, currentUser, onCall }: CallMachineProps) {
  const [operatorMachine, setOperatorMachine] = useState<string | null>(() => {
    if (currentUser && currentUser.role === 'user') {
      return localStorage.getItem(`operator_machine_${currentUser.id}`);
    }
    return null;
  });

  const [mode, setMode] = useState<'fifo' | 'ref'>(() => {
    if (currentUser?.role === 'user') {
      return 'ref';
    }
    return 'fifo';
  });
  const [refInput, setRefInput] = useState('');
  const [selectedMachine, setSelectedMachine] = useState<string | null>(() => {
    if (currentUser && currentUser.role === 'user') {
      return localStorage.getItem(`operator_machine_${currentUser.id}`);
    }
    return null;
  });
  
  const [refBobine, setRefBobine] = useState<Bobine | null>(null);
  const [refError, setRefError] = useState<string | null>(null);

  const handleSaveOperatorMachine = (machine: string) => {
    if (currentUser) {
      localStorage.setItem(`operator_machine_${currentUser.id}`, machine);
      setOperatorMachine(machine);
      setSelectedMachine(machine);
    }
  };

  const handleChangeOperatorMachine = () => {
    setOperatorMachine(null);
    setSelectedMachine(null);
  };

  const [status, setStatus] = useState<{ type: 'success' | 'error' | null; message: string; bobineDetails?: string }>({ type: null, message: '' });
  const [isLoading, setIsLoading] = useState(false);

  // Find next available FIFO bobine (unreserved, sorted by ticket date)
  const availableFifoList = React.useMemo(() => {
    return bobines
      .filter(b => !b.reserve)
      .sort((a, b) => new Date(a.dateTicket).getTime() - new Date(b.dateTicket).getTime());
  }, [bobines]);

  const nextFifoBobine = availableFifoList.length > 0 ? availableFifoList[0] : null;
  const nextFifoPalette = nextFifoBobine ? palettes.find(p => p.id === nextFifoBobine.pid) : null;

  // Track coil search by reference when input changes
  useEffect(() => {
    if (mode === 'ref' && refInput.trim()) {
      const match = bobines.find(b => b.ref.toLowerCase() === refInput.trim().toLowerCase());
      if (!match) {
        setRefBobine(null);
        setRefError("Bobine introuvable.");
      } else if (match.reserve) {
        setRefBobine(match);
        setRefError("Cette bobine est déjà réservée/appelée.");
      } else {
        setRefBobine(match);
        setRefError(null);
      }
    } else {
      setRefBobine(null);
      setRefError(null);
    }
  }, [refInput, mode, bobines]);

  const handleSubmit = async () => {
    setStatus({ type: null, message: '' });

    if (!selectedMachine) {
      setStatus({ type: 'error', message: "Veuillez sélectionner la machine cible (CM1 - CM55)." });
      return;
    }

    if (mode === 'ref') {
      if (!refInput.trim()) {
        setStatus({ type: 'error', message: "Veuillez saisir ou scanner une référence de bobine." });
        return;
      }
      if (refError || !refBobine) {
        setStatus({ type: 'error', message: refError || "Bobine non valide." });
        return;
      }
    } else {
      if (!nextFifoBobine) {
        setStatus({ type: 'error', message: "Aucune bobine libre n'est disponible dans le stock pour effectuer un appel FIFO." });
        return;
      }
    }

    setIsLoading(true);

    try {
      const targetBobine = mode === 'fifo' ? nextFifoBobine! : refBobine!;
      const targetPalette = palettes.find(p => p.id === targetBobine.pid);

      const res = await onCall({
        mode,
        ref: mode === 'ref' ? refInput.trim() : undefined,
        machineName: selectedMachine
      });

      if (res.success) {
        const details = `Bobine: ${targetBobine.ref} | Provenance: ${targetPalette?.code || 'PAL-' + targetBobine.pid} - Slot ${targetBobine.slot} | Ticket Date: ${targetBobine.dateTicket}`;
        
        setStatus({
          type: 'success',
          message: `Succès ! Bobine envoyée à la machine ${selectedMachine}.`,
          bobineDetails: details
        });

        // Clear input in reference mode
        if (mode === 'ref') {
          setRefInput('');
          setRefBobine(null);
        }
      } else {
        setStatus({ type: 'error', message: res.error || "Une erreur est survenue lors de l'appel." });
      }
    } catch (err) {
      setStatus({ type: 'error', message: "Impossible de joindre le serveur d'appel." });
    } finally {
      setIsLoading(false);
    }
  };

  // Pre-generate machine numbers 1-55
  const machines = Array.from({ length: 55 }, (_, i) => `CM${i + 1}`);

  if (currentUser?.role === 'user' && !operatorMachine) {
    return (
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 font-sans max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="h-14 w-14 bg-blue-50 text-blue-700 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
            <Cpu className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Configuration de Votre Poste</h1>
          <p className="text-xs text-slate-500 max-w-md mx-auto font-medium">
            En tant qu'opérateur, vous devez configurer votre poste de production (numéro de machine) avant de pouvoir commander des bobines.
          </p>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider text-center">
            Sélectionnez votre numéro de machine (CM1 - CM55)
          </label>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-[220px] overflow-y-auto">
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {machines.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedMachine(name)}
                  className={`py-2 px-1 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                    selectedMachine === name
                      ? 'bg-blue-700 text-white border-blue-700 shadow-md transform scale-105'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-blue-700'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!selectedMachine}
          onClick={() => handleSaveOperatorMachine(selectedMachine!)}
          className="w-full py-4 px-6 border border-transparent rounded-xl text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <Check className="h-4 w-4" /> CONFIRMER ET VERROUILLER MON POSTE
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 font-sans max-w-3xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
        <div className="h-12 w-12 bg-blue-700 text-white rounded-xl flex items-center justify-center shadow-sm">
          <Send className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Appel Machine</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Acheminer une bobine libre du stock vers un poste de production</p>
        </div>
      </div>

      {/* Prochaine Bobine FIFO Preview */}
      <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100/60 rounded-2xl">
        <span className="text-[10px] uppercase font-bold text-blue-700 tracking-wider flex items-center gap-1">
          <Bookmark className="h-3.5 w-3.5" /> Prochaine bobine FIFO disponible
        </span>
        {nextFifoBobine ? (
          <div className="mt-2 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <p className="text-xl font-black text-blue-900 font-mono tracking-tight">{nextFifoBobine.ref}</p>
              <p className="text-xs text-indigo-700/80 font-medium mt-0.5">
                Ticket: <span className="font-bold">{nextFifoBobine.dateTicket}</span> | N°: {nextFifoBobine.numTicket}
              </p>
            </div>
            <div className="bg-white/90 border border-indigo-100 px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-800 font-mono">
              {nextFifoPalette?.code} • Slot {nextFifoBobine.slot}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 font-semibold mt-1">
            Aucune bobine libre en stock.
          </p>
        )}
      </div>

      {/* Success/Error Alert */}
      {status.type && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-start gap-3 border ${
          status.type === 'success' 
            ? 'bg-blue-50 border-blue-100 text-blue-900' 
            : 'bg-red-50 border-red-100 text-red-800'
        }`}>
          <div className="shrink-0 mt-0.5">
            {status.type === 'success' ? (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-700">✓</span>
            ) : (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-red-700">!</span>
            )}
          </div>
          <div>
            <div className="font-bold text-sm mb-1">{status.message}</div>
            {status.bobineDetails && <p className="text-slate-600 font-mono text-[10px] bg-white/60 p-2 rounded-lg border border-slate-100 mt-1">{status.bobineDetails}</p>}
          </div>
        </div>
      )}

      {/* Mode selectors */}
      {currentUser?.role === 'admin' && (
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Mode d'envoi
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('fifo')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-2 ${
                mode === 'fifo' 
                  ? 'bg-blue-700 text-white border-blue-700 shadow-sm' 
                  : 'bg-slate-100 text-slate-600 border-transparent hover:bg-slate-200'
              }`}
            >
              <Check className={`h-4 w-4 ${mode === 'fifo' ? 'opacity-100' : 'opacity-0'}`} />
              Auto FIFO Priority
            </button>
            <button
              type="button"
              onClick={() => setMode('ref')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-2 ${
                mode === 'ref' 
                  ? 'bg-blue-700 text-white border-blue-700 shadow-sm' 
                  : 'text-slate-600 bg-slate-100 border-transparent hover:bg-slate-200'
              }`}
            >
              <Check className={`h-4 w-4 ${mode === 'ref' ? 'opacity-100' : 'opacity-0'}`} />
              Par Référence (Scan Manuel)
            </button>
          </div>
        </div>
      )}

      {/* Saisie référence (Zone masquée en mode FIFO) */}
      {mode === 'ref' && (
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3 animate-fadeIn">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Saisir ou Scanner la Référence Bobine
            </label>
            <input
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm transition-all"
              placeholder="Ex: BB-80210-TX"
            />
          </div>

          {refInput.trim() && (
            <div className="mt-2 text-xs">
              {refError ? (
                <div className="flex items-center gap-1.5 text-rose-600 font-bold bg-rose-50 border border-rose-100 p-2.5 rounded-lg">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {refError}
                </div>
              ) : (
                refBobine && (
                  <div className="flex items-center gap-1.5 text-blue-800 font-bold bg-blue-50 border border-blue-100 p-2.5 rounded-lg justify-between">
                    <span className="flex items-center gap-1.5">
                      <Info className="h-4 w-4 shrink-0 text-blue-600" />
                      Bobine prête: <span className="font-mono">{refBobine.ref}</span>
                    </span>
                    <span className="bg-white px-2 py-0.5 border border-blue-200 rounded text-[10px] font-mono">
                      {palettes.find(p => p.id === refBobine.pid)?.code} • Slot {refBobine.slot}
                    </span>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* Target machine selection */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex justify-between items-center">
          <span>Machine cible</span>
          <span className="text-slate-500 font-mono font-bold">
            Cible active: {selectedMachine ? (
              <span className="bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-md text-[10px] font-bold">
                {selectedMachine}
              </span>
            ) : (
              <span className="text-rose-500 text-[10px] font-semibold">aucune sélectionnée</span>
            )}
          </span>
        </label>

        {currentUser?.role === 'user' ? (
          <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-xs text-blue-950 font-semibold">
              <Lock className="h-4.5 w-4.5 text-blue-700 shrink-0" />
              <span>Votre poste est configuré sur la machine <span className="font-extrabold font-mono text-sm text-blue-900">{operatorMachine}</span>.</span>
            </div>
            <button 
              type="button"
              onClick={handleChangeOperatorMachine}
              className="text-[10px] font-bold text-blue-700 hover:text-blue-800 bg-white border border-blue-200 px-3 py-2 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-sm"
            >
              <Edit2 className="h-3 w-3" /> Changer de poste
            </button>
          </div>
        ) : (
          /* Scrolling Grid for Administrators */
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-[220px] overflow-y-auto">
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {machines.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedMachine(name)}
                  className={`py-2 px-1 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                    selectedMachine === name
                      ? 'bg-blue-700 text-white border-blue-700 shadow-md transform scale-105'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-blue-700'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="button"
        disabled={isLoading || !selectedMachine || (mode === 'ref' && (!refInput || !!refError))}
        onClick={handleSubmit}
        className="w-full py-4 px-6 border border-transparent rounded-xl text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        {isLoading ? (
          <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <>
            <Send className="h-4 w-4" />
            ENVOYER À LA MACHINE CIBLE
          </>
        )}
      </button>

    </div>
  );
}
