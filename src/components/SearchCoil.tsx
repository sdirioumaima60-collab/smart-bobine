import React, { useState } from 'react';
import { Search, Cpu, Bookmark, Unlock, Send, Trash2, Calendar, Receipt, Grid, Info, ShieldAlert, Check } from 'lucide-react';
import { Bobine, Palette, User, LogAction } from '../types';

interface SearchCoilProps {
  bobines: Bobine[];
  palettes: Palette[];
  historique?: LogAction[];
  currentUser: User | null;
  onToggleReserve: (id: number) => Promise<boolean>;
  onDistribute: (id: number, machineName: string) => Promise<boolean>;
  onDelete: (id: number) => Promise<boolean>;
}

interface SearchResult {
  ref: string;
  locationType: 'palette' | 'machine' | 'retrait' | 'inconnu';
  locationDetail: string;
  status: 'libre' | 'reserve' | 'distribue' | 'retire';
  dateTicket?: string;
  numTicket?: string;
  dateAction?: string;
  username?: string;
  id?: number; // Present only if currently in stock
  reserve?: boolean; // Present only if currently in stock
  pid?: number; // Present only if currently in stock
  slot?: number; // Present only if currently in stock
}

export default function SearchCoil({ 
  bobines, 
  palettes, 
  historique = [],
  currentUser, 
  onToggleReserve, 
  onDistribute, 
  onDelete 
}: SearchCoilProps) {
  const [searchInput, setSearchInput] = useState('');
  const [selectedMachine, setSelectedMachine] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });

  // Filter bobbins by checking if reference ends with or includes the search input
  const matches = React.useMemo(() => {
    const searchVal = searchInput.toLowerCase().trim();
    if (!searchVal) return [];

    const results: SearchResult[] = [];
    const processedRefs = new Set<string>();

    // 1. First find bobbins currently in stock (on palettes)
    bobines.forEach(b => {
      // Check if reference ends with or includes the last 4 characters
      const isMatch = b.ref.toLowerCase().endsWith(searchVal) || b.ref.toLowerCase().includes(searchVal);
      if (isMatch) {
        const palette = palettes.find(p => p.id === b.pid);
        results.push({
          ref: b.ref,
          locationType: 'palette',
          locationDetail: `${palette?.code || `Palette ${b.pid}`} • Slot ${b.slot}`,
          status: b.reserve ? 'reserve' : 'libre',
          dateTicket: b.dateTicket,
          numTicket: b.numTicket,
          id: b.id,
          reserve: b.reserve,
          pid: b.pid,
          slot: b.slot
        });
        processedRefs.add(b.ref.toLowerCase());
      }
    });

    // 2. Then search historical logs for bobbins that are distributed to machines or withdrawn
    historique.forEach(log => {
      const isMatch = log.ref.toLowerCase().endsWith(searchVal) || log.ref.toLowerCase().includes(searchVal);
      if (isMatch) {
        const refLower = log.ref.toLowerCase();
        // If this reference is already in the results list (active in stock), we keep the active stock one as primary,
        // but we can add its machine distribution info if the latest log is a distribution.
        if (!processedRefs.has(refLower)) {
          // Find the newest log action for this specific reference
          const refLogs = historique.filter(l => l.ref.toLowerCase() === refLower);
          const latestLog = refLogs[0]; // First element is the latest because of unshift

          let locationType: 'palette' | 'machine' | 'retrait' | 'inconnu' = 'inconnu';
          let locationDetail = 'Inconnu';
          let status: 'libre' | 'reserve' | 'distribue' | 'retire' = 'libre';

          // Check if latest action is a distribution to a machine
          if (latestLog.type.startsWith('DISTRIB→') || latestLog.type.startsWith('DISTRIBUTION→') || latestLog.type.startsWith('APPEL→') || latestLog.type.startsWith('DEMANDE_APPEL→')) {
            const machine = latestLog.type.split('→')[1] || 'Poste CM';
            locationType = 'machine';
            locationDetail = `Machine ${machine}`;
            status = 'distribue';
          } else if (latestLog.type === 'RETRAIT') {
            locationType = 'retrait';
            locationDetail = `Retirée (${latestLog.palette})`;
            status = 'retire';
          } else {
            locationType = 'palette';
            locationDetail = `Palette ${latestLog.palette}`;
            status = 'libre';
          }

          results.push({
            ref: latestLog.ref,
            locationType,
            locationDetail,
            status,
            dateTicket: latestLog.dateTicket,
            numTicket: latestLog.numTicket,
            dateAction: latestLog.date,
            username: latestLog.username
          });
          processedRefs.add(refLower);
        }
      }
    });

    return results;
  }, [searchInput, bobines, palettes, historique]);

  // Handle reserve toggle action
  const handleToggle = async (id: number, ref: string, isReserved: boolean) => {
    setStatus({ type: null, message: '' });
    const ok = await onToggleReserve(id);
    if (ok) {
      setStatus({
        type: 'success',
        message: `Bobine "${ref}" ${isReserved ? 'remise en état LIBRE' : 'marquée comme RESERVÉE'} avec succès.`
      });
    } else {
      setStatus({ type: 'error', message: "Erreur lors de la modification de la réservation." });
    }
  };

  // Handle machine distribution
  const handleDistribute = async (id: number, ref: string) => {
    setStatus({ type: null, message: '' });
    if (!selectedMachine) {
      setStatus({ type: 'error', message: "Veuillez d'abord sélectionner une machine cible dans la grille." });
      return;
    }

    const ok = await onDistribute(id, selectedMachine);
    if (ok) {
      setStatus({
        type: 'success',
        message: `Bobine "${ref}" distribuée avec succès à la machine ${selectedMachine}.`
      });
    } else {
      setStatus({ type: 'error', message: "Erreur lors de la distribution à la machine." });
    }
  };

  // Handle direct deletion (Admin only)
  const handleDelete = async (id: number, ref: string) => {
    setStatus({ type: null, message: '' });
    
    if (currentUser?.role !== 'admin') {
      setStatus({ type: 'error', message: "Action refusée. Seul un administrateur peut détruire une bobine." });
      return;
    }

    if (window.confirm(`ATTENTION: Êtes-vous sûr de vouloir détruire la bobine "${ref}" définitivement du système ? (Action irréversible)`)) {
      const ok = await onDelete(id);
      if (ok) {
        setStatus({
          type: 'success',
          message: `Bobine "${ref}" détruite et supprimée de l'inventaire avec succès.`
        });
      } else {
        setStatus({ type: 'error', message: "Erreur lors de la suppression de la bobine." });
      }
    }
  };

  const machines = Array.from({ length: 55 }, (_, i) => `CM${i + 1}`);

  return (
    <div className="space-y-6 font-sans">
      
      {/* Search Header and Inputs */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-5">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="h-12 w-12 bg-blue-900 text-white rounded-xl flex items-center justify-center shadow-sm">
            <Search className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Recherche & Localisation</h1>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">Saisissez les 4 derniers chiffres ou la référence entière pour localiser la bobine (Palette ou Machine)</p>
          </div>
        </div>

        {status.type && (
          <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-3 border ${
            status.type === 'success' 
              ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
              : 'bg-red-50 border-red-100 text-red-800'
          }`}>
            <span className="shrink-0">
              {status.type === 'success' ? '✓' : '!'}
            </span>
            <span>{status.message}</span>
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Recherche par référence (ex: saisir les 4 derniers chiffres)
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <Search className="h-4.5 w-4.5" />
            </span>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-950 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent focus:bg-white text-sm font-bold transition-all shadow-inner"
              placeholder="Ex: Saisir les 4 derniers chiffres (ex: 9420)"
            />
          </div>
          {searchInput.trim().length > 0 && searchInput.trim().length < 4 && (
            <p className="text-[10px] text-amber-600 font-semibold flex items-center gap-1">
              💡 Astuce: Saisir au moins 4 chiffres pour une recherche plus précise.
            </p>
          )}
        </div>

        {/* Machine selection grid for distribution - visible to Admin/Feeder only if there are matches in stock */}
        {currentUser?.role === 'admin' && matches.some(m => m.locationType === 'palette') && (
          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex justify-between items-center">
              <span>Machine cible pour distribution rapide</span>
              <span className="text-slate-500 font-mono text-[10px]">
                Cible active: {selectedMachine ? (
                  <span className="bg-blue-100 text-blue-800 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-bold">
                    {selectedMachine}
                  </span>
                ) : (
                  <span className="text-rose-500 font-semibold text-[10px]">Sélectionnez une machine pour distribuer ci-dessous</span>
                )}
              </span>
            </label>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-[120px] overflow-y-auto">
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                {machines.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedMachine(selectedMachine === name ? null : name)}
                    className={`py-1.5 px-1 text-[10px] font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      selectedMachine === name
                        ? 'bg-blue-900 text-white border-blue-900 shadow-md transform scale-105'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-blue-400 hover:text-blue-900'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results Section */}
      {searchInput.trim() && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Résultats de la recherche</span>
            <span className="bg-blue-100 text-blue-900 font-extrabold px-2.5 py-0.5 rounded-full text-[10px] font-mono">
              {matches.length} trouvé(s)
            </span>
          </div>

          {matches.length === 0 ? (
            <div className="p-10 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
              <div className="h-12 w-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-300">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <p className="text-xs font-bold text-slate-600">Aucun résultat trouvé pour "{searchInput}"</p>
              <p className="text-[10px] text-slate-400">Vérifiez les chiffres saisis ou assurez-vous que la bobine a été enregistrée.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {matches.map((item, idx) => {
                const isPalette = item.locationType === 'palette';
                const isMachine = item.locationType === 'machine';

                return (
                  <div key={`${item.ref}-${idx}`} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/30 transition-colors">
                    
                    {/* Reference & Location Info */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Reference name */}
                        <span className="font-extrabold text-sm text-slate-900 font-mono bg-slate-100 border border-slate-200 px-2 py-0.5 rounded shadow-xs">
                          {item.ref}
                        </span>

                        {/* Location Type Badge */}
                        {isPalette ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-extrabold">
                            <Grid className="h-3 w-3" /> En Stock (Palette)
                          </span>
                        ) : isMachine ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-[10px] font-extrabold animate-pulse">
                            <Cpu className="h-3 w-3" /> Distribué (Poste)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-bold">
                            Retiré
                          </span>
                        )}

                        {/* Reserve or state tag */}
                        {item.status === 'reserve' && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 font-extrabold text-[9px] tracking-wide">
                            RESERVÉ
                          </span>
                        )}
                        {item.status === 'libre' && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 font-extrabold text-[9px] tracking-wide">
                            LIBRE
                          </span>
                        )}
                        {item.status === 'distribue' && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-100 font-extrabold text-[9px] tracking-wide">
                            ACHEMINÉ
                          </span>
                        )}
                      </div>

                      {/* Location Details rendering */}
                      <div className="flex flex-col gap-1">
                        <div className="text-xs text-slate-700 font-medium flex items-center gap-1.5 flex-wrap">
                          <span className="text-slate-400 font-semibold">Emplacement :</span>
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-black font-mono shadow-xs border ${
                            isPalette 
                              ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-900 border-indigo-100' 
                              : isMachine 
                              ? 'bg-gradient-to-r from-blue-50 to-sky-50 text-blue-900 border-blue-100' 
                              : 'bg-slate-50 text-slate-800 border-slate-200'
                          }`}>
                            {item.locationDetail}
                          </span>
                        </div>

                        {/* Ticket metadata */}
                        <div className="flex gap-4 text-[10px] text-slate-400 font-mono mt-1">
                          {item.numTicket && (
                            <span>N° Ticket: <strong className="text-slate-500 font-bold">{item.numTicket}</strong></span>
                          )}
                          {item.dateTicket && (
                            <span>Date Ticket: <strong className="text-slate-500 font-bold">{item.dateTicket}</strong></span>
                          )}
                        </div>

                        {/* Action details if distributed */}
                        {item.dateAction && (
                          <p className="text-[10px] text-slate-500 font-semibold bg-slate-50 p-1.5 rounded border border-slate-100 mt-1 max-w-lg leading-relaxed">
                            Acheminé le <span className="font-mono text-slate-700">{item.dateAction}</span> par <span className="text-slate-700 font-bold">{item.username || 'Système'}</span>.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions Panel - Admin only & Bobbin must be currently in stock */}
                    {isPalette && item.id && (
                      <div className="flex flex-wrap sm:flex-nowrap gap-1.5 self-end sm:self-center">
                        {/* Reserve Toggle */}
                        <button
                          onClick={() => handleToggle(item.id!, item.ref, !!item.reserve)}
                          className="inline-flex items-center gap-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer hover:border-slate-300 shadow-xs transition-all"
                        >
                          {item.reserve ? (
                            <>
                              <Unlock className="h-3 w-3 text-emerald-600 animate-bounce" />
                              Libérer
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3 w-3 text-amber-500 fill-amber-500" />
                              Réserver
                            </>
                          )}
                        </button>

                        {/* Distribute Button */}
                        <button
                          onClick={() => handleDistribute(item.id!, item.ref)}
                          disabled={item.reserve}
                          className="inline-flex items-center gap-1 bg-blue-700 hover:bg-blue-800 text-white border border-transparent rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer disabled:opacity-50 disabled:hover:bg-blue-700 shadow-xs transition-all"
                        >
                          <Send className="h-3 w-3" />
                          Acheminer
                        </button>

                        {/* Direct Delete button - Admin only */}
                        {currentUser?.role === 'admin' && (
                          <button
                            onClick={() => handleDelete(item.id!, item.ref)}
                            className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-100 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer shadow-xs transition-all"
                            title="Destruction de la bobine"
                          >
                            <Trash2 className="h-3 w-3" />
                            Détruire
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
