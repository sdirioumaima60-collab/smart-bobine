import React, { useState, useMemo } from 'react';
import { Cpu, Clock, Search, X, CheckCircle, AlertCircle, ArrowRight, User, Calendar, Receipt, RefreshCw, Layers } from 'lucide-react';
import { LogAction, StockMachines } from '../types';

interface SupervisorProps {
  historique: LogAction[];
  stockMachines: StockMachines;
}

interface ActiveBobbinInfo {
  ref: string;
  date: string;
  numTicket: string;
  dateTicket: string;
  operator: string;
  actionType: string;
}

export default function Supervisor({ historique, stockMachines }: SupervisorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'idle'>('all');
  const [selectedMachine, setSelectedMachine] = useState<string | null>(null);

  // List of all 55 machines
  const machines = useMemo(() => {
    return Array.from({ length: 55 }, (_, i) => `CM${i + 1}`);
  }, []);

  // Compute the current active bobbin for all machines based on logs
  const machinesState = useMemo(() => {
    const state: Record<string, ActiveBobbinInfo | null> = {};

    machines.forEach(machineName => {
      // Find all distribution/appeal logs for this machine
      const machineLogs = historique.filter(log => 
        log.type === `DISTRIBUTION→${machineName}` || 
        log.type === `DISTRIB→${machineName}` ||
        log.type === `APPEL→${machineName}` ||
        log.type === `DEMANDE_APPEL→${machineName}`
      );

      if (machineLogs.length === 0) {
        state[machineName] = null;
        return;
      }

      // Check distribution logs first (physical presence on machine)
      const distributionLogs = machineLogs.filter(log => 
        log.type.startsWith('DISTRIB')
      );

      let activeLog: LogAction | null = null;

      for (const distLog of distributionLogs) {
        const bobbinRef = distLog.ref;
        
        // Find if this bobbin was subsequently moved, returned or withdrawn.
        // In the history array, newer logs appear at lower indices (unshifted).
        const distIdx = historique.findIndex(log => log.id === distLog.id);
        const newerLogs = historique.slice(0, distIdx).filter(log => log.ref === bobbinRef);
        
        const isWithdrawn = newerLogs.some(log => 
          log.type === 'RETRAIT' || 
          log.type.startsWith('RETOUR_MACHINE') || 
          log.type.startsWith('REPOSITIONNEMENT') || 
          log.type.startsWith('RETRAIT_MACHINE') ||
          log.type === 'SUPPRESSION'
        );

        if (!isWithdrawn) {
          activeLog = distLog;
          break;
        }
      }

      // If no confirmed distribution is currently active, check if there's an active reservation/pending call
      if (!activeLog) {
        const latestCallLog = machineLogs.find(log => log.type.startsWith('APPEL') || log.type.startsWith('DEMANDE'));
        if (latestCallLog) {
          const bobbinRef = latestCallLog.ref;
          const distIdx = historique.findIndex(log => log.id === latestCallLog.id);
          const newerLogs = historique.slice(0, distIdx).filter(log => log.ref === bobbinRef);
          
          const isCancelledOrConfirmed = newerLogs.some(log => 
            log.type.startsWith('DISTRIB') || 
            log.type === 'RETRAIT' || 
            log.type === 'SUPPRESSION' ||
            log.type === 'LIBERE'
          );

          if (!isCancelledOrConfirmed) {
            activeLog = latestCallLog;
          }
        }
      }

      if (activeLog) {
        state[machineName] = {
          ref: activeLog.ref,
          date: activeLog.date,
          numTicket: activeLog.numTicket,
          dateTicket: activeLog.dateTicket,
          operator: activeLog.username,
          actionType: activeLog.type
        };
      } else {
        state[machineName] = null;
      }
    });

    return state;
  }, [historique, machines]);

  // Statistics
  const stats = useMemo(() => {
    let activeCount = 0;
    let idleCount = 0;
    
    machines.forEach(m => {
      if (machinesState[m] !== null || (stockMachines[m] && stockMachines[m] > 0)) {
        activeCount++;
      } else {
        idleCount++;
      }
    });

    return {
      total: machines.length,
      active: activeCount,
      idle: idleCount
    };
  }, [machines, machinesState, stockMachines]);

  // Filtered machines list
  const filteredMachines = useMemo(() => {
    return machines.filter(m => {
      const activeBobbin = machinesState[m];
      const hasBobbin = activeBobbin !== null || (stockMachines[m] && stockMachines[m] > 0);

      // Status filter
      if (statusFilter === 'active' && !hasBobbin) return false;
      if (statusFilter === 'idle' && hasBobbin) return false;

      // Search term
      if (searchTerm.trim()) {
        const search = searchTerm.toLowerCase().trim();
        const refMatch = activeBobbin?.ref.toLowerCase().includes(search);
        const ticketMatch = activeBobbin?.numTicket.toLowerCase().includes(search);
        const machineMatch = m.toLowerCase().includes(search);
        const operatorMatch = activeBobbin?.operator.toLowerCase().includes(search);

        if (!refMatch && !ticketMatch && !machineMatch && !operatorMatch) {
          return false;
        }
      }

      return true;
    });
  }, [machines, machinesState, stockMachines, statusFilter, searchTerm]);

  // Selected machine complete history
  const selectedMachineHistory = useMemo(() => {
    if (!selectedMachine) return [];

    return historique.filter(log => 
      log.type.includes(selectedMachine) || 
      log.palette.includes(selectedMachine)
    ).sort((a, b) => {
      // Best effort sort by raw timestamp if parseable, or reverse array order
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }, [selectedMachine, historique]);

  return (
    <div className="space-y-6 font-sans">
      
      {/* Title Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-blue-900 text-white rounded-xl flex items-center justify-center shadow-md">
            <Cpu className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Superviseur d'Atelier</h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Suivi en temps réel des bobines actives sur les machines de production (CM1 à CM55)</p>
          </div>
        </div>

        {/* Live Indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-100 animate-pulse">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Synchro Live Active
        </div>
      </div>

      {/* Metrics Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Machines</p>
            <p className="text-2xl font-black text-slate-900">{stats.total}</p>
          </div>
          <div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100 text-slate-400">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-bold text-emerald-500 tracking-wider">En Fonctionnement</p>
            <p className="text-2xl font-black text-emerald-600">{stats.active}</p>
          </div>
          <div className="h-10 w-10 bg-emerald-50 rounded-xl flex items-center justify-center border border-emerald-100 text-emerald-500">
            <CheckCircle className="h-5 w-5 animate-pulse" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Inactives / En Attente</p>
            <p className="text-2xl font-black text-slate-500">{stats.idle}</p>
          </div>
          <div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100 text-slate-400">
            <AlertCircle className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main interactive area: full-width table view */}
      <div className="w-full">
        
        {/* Left/Middle Column: Interactive Machine List & Search */}
        <div className="space-y-4">
          
          {/* Filter Toolbar */}
          <div className="bg-white p-4 rounded-xl border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-3">
            <div className="flex gap-1 w-full md:w-auto">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-blue-900 text-white shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                Toutes ({stats.total})
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'active'
                    ? 'bg-blue-900 text-white shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                Actives ({stats.active})
              </button>
              <button
                onClick={() => setStatusFilter('idle')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'idle'
                    ? 'bg-blue-900 text-white shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                Inactives ({stats.idle})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                placeholder="Rechercher machine, bobine, ticket..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent text-xs font-bold transition-all"
              />
            </div>
          </div>

          {/* Machine Grid/Table View */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">
                    <th className="py-3 px-4 text-center w-16">Machine</th>
                    <th className="py-3 px-4">Statut</th>
                    <th className="py-3 px-4">Bobine Actuelle</th>
                    <th className="py-3 px-4">Ticket Magasin</th>
                    <th className="py-3 px-4">Dernière Opération</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredMachines.map(m => {
                    const activeBobbin = machinesState[m];
                    const countInDb = stockMachines[m] || 0;
                    const isRunning = activeBobbin !== null || countInDb > 0;
                    const isPendingCall = activeBobbin?.actionType.startsWith('APPEL') || activeBobbin?.actionType.startsWith('DEMANDE');
                    const isSelected = selectedMachine === m;

                    return (
                      <tr 
                        key={m}
                        onClick={() => setSelectedMachine(m)}
                        className={`hover:bg-blue-50/20 transition-colors cursor-pointer ${
                          isSelected ? 'bg-blue-50/50' : ''
                        }`}
                      >
                        {/* Machine Identifier */}
                        <td className="py-3.5 px-4 font-black text-slate-900 text-center">
                          <span className="bg-slate-100 border border-slate-200 px-2 py-1 rounded text-xs font-mono inline-block">
                            {m}
                          </span>
                        </td>

                        {/* Status badge */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {isPendingCall ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-100 text-[10px] font-bold rounded-full">
                              <span className="h-1.5 w-1.5 bg-amber-500 rounded-full animate-pulse" />
                              Appel en Cours
                            </span>
                          ) : isRunning ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-bold rounded-full">
                              <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-slate-50 text-slate-400 border border-slate-200/50 text-[10px] font-bold rounded-full">
                              <span className="h-1.5 w-1.5 bg-slate-300 rounded-full" />
                              Disponible
                            </span>
                          )}
                        </td>

                        {/* Active Bobbin */}
                        <td className="py-3.5 px-4 font-mono font-bold">
                          {activeBobbin ? (
                            <span className="text-slate-900 text-xs bg-white border border-slate-200 px-2 py-0.5 rounded shadow-xs">
                              {activeBobbin.ref}
                            </span>
                          ) : countInDb > 0 ? (
                            <span className="text-slate-500 text-[11px] italic">
                              Bobine active ({countInDb})
                            </span>
                          ) : (
                            <span className="text-slate-400 italic font-normal text-[11px]">Aucune</span>
                          )}
                        </td>

                        {/* Ticket info */}
                        <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px]">
                          {activeBobbin ? (
                            <div>
                              <div className="font-bold text-slate-800">{activeBobbin.numTicket}</div>
                              <div className="text-[9px] text-slate-400">Date: {activeBobbin.dateTicket}</div>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        {/* Last action detail */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {activeBobbin ? (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1 text-[11px] text-slate-700 font-medium">
                                <User className="h-3 w-3 text-slate-400" />
                                <span>{activeBobbin.operator}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                <span>{activeBobbin.date.split(' ')[1] || activeBobbin.date}</span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedMachine(m);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:text-blue-800 border border-blue-100 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                          >
                            <Clock className="h-3 w-3" />
                            Historique
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredMachines.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                        <Cpu className="h-10 w-10 mx-auto text-slate-200 mb-2" />
                        Aucune machine ne correspond aux critères de filtrage.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Modal Pop-up Overlay for Machine History */}
        {selectedMachine && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 transition-all animate-in fade-in duration-200">
            {/* Click backdrop to close */}
            <div className="absolute inset-0" onClick={() => setSelectedMachine(null)} />

            {/* Modal Box */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col z-10 animate-in zoom-in-95 duration-200">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-100 p-5 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-blue-900 text-white rounded-xl flex items-center justify-center font-black text-sm font-mono shadow-sm">
                    {selectedMachine}
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">Historique des Opérations</h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Fiche machine & traçabilité live</p>
                  </div>
                </div>
                
                <button
                  onClick={() => setSelectedMachine(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer border border-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="p-5 overflow-y-auto space-y-5 flex-1">
                
                {/* Current Active Bobbin card inside history sidepanel */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2.5">
                  <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Bobine actuellement montée</span>
                  {machinesState[selectedMachine] ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900 font-mono text-xs bg-white border border-slate-200 px-2.5 py-1 rounded shadow-xs">
                          {machinesState[selectedMachine]?.ref}
                        </span>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-black text-[8px] rounded uppercase tracking-wider">
                          Active en production
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium space-y-1 pt-1">
                        <div className="flex items-center gap-2">
                          <Receipt className="h-3.5 w-3.5 text-slate-400" />
                          <span>N° Ticket : <strong className="text-slate-700 font-bold">{machinesState[selectedMachine]?.numTicket}</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          <span>Opérateur : <strong className="text-slate-700 font-bold">{machinesState[selectedMachine]?.operator}</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>Date d'installation : <strong className="text-slate-700 font-bold">{machinesState[selectedMachine]?.date}</strong></span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 italic block">Aucune bobine active enregistrée sur cette machine.</span>
                  )}
                </div>

                {/* Timeline List of logs */}
                <div className="space-y-4">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Journal Chronologique</span>
                  
                  {selectedMachineHistory.length === 0 ? (
                    <div className="py-12 text-center text-slate-300">
                      <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <span className="text-xs font-semibold block">Aucune opération passée sur cette machine</span>
                    </div>
                  ) : (
                    <div className="relative border-l-2 border-slate-100 ml-3 pl-4 space-y-4 max-h-[350px] overflow-y-auto pr-1">
                      {selectedMachineHistory.map((log) => {
                        const isDistribution = log.type.startsWith('DISTRIB') || log.type.startsWith('DISTRIBUTION');
                        const isAppel = log.type.startsWith('APPEL') || log.type.startsWith('DEMANDE_APPEL');
                        const isRetrait = log.type.startsWith('RETRAIT_MACHINE') || log.type.startsWith('RETOUR_MACHINE') || log.type === 'RETRAIT';

                        let badgeColor = "bg-slate-100 text-slate-700 border-slate-200";
                        if (isDistribution) badgeColor = "bg-emerald-50 text-emerald-800 border-emerald-100";
                        if (isAppel) badgeColor = "bg-amber-50 text-amber-800 border-amber-100";
                        if (isRetrait) badgeColor = "bg-rose-50 text-rose-800 border-rose-100";

                        return (
                          <div key={log.id} className="relative space-y-1 text-xs">
                            {/* Timeline node point */}
                            <span className="absolute -left-[21px] mt-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-900 ring-2 ring-slate-100" />
                            
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className={`px-1.5 py-0.5 text-[8px] font-black tracking-wide border rounded uppercase ${badgeColor}`}>
                                {log.type}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">{log.date}</span>
                            </div>

                            <div className="text-[11px] text-slate-700 leading-relaxed font-semibold">
                              Bobine <strong className="font-mono text-slate-900 bg-slate-50 border border-slate-200 px-1 py-0.2 rounded">{log.ref}</strong> {isDistribution ? 'a été installée' : isAppel ? 'a été demandée' : 'a été libérée/retirée'}.
                            </div>

                            <div className="flex items-center gap-2 text-[9px] text-slate-400 font-medium">
                              <span className="flex items-center gap-0.5">
                                <User className="h-2.5 w-2.5" />
                                {log.username}
                              </span>
                              <span>•</span>
                              <span className="font-mono">{log.numTicket}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>

              {/* Modal Footer */}
              <div className="border-t border-slate-100 p-4 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setSelectedMachine(null)}
                  className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  Fermer
                </button>
              </div>

            </div>
          </div>
        )}

      </div>

    </div>
  );
}
