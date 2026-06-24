import React from 'react';
import { 
  Box, 
  CheckCircle, 
  Bookmark, 
  Grid, 
  Cpu, 
  AlertTriangle, 
  Activity,
  Bell,
  Check,
  Trash2,
  Clock,
  UserCheck
} from 'lucide-react';
import { Bobine, Palette, LogAction, StockMachines, User, AppelNotification } from '../types';

interface DashboardProps {
  bobines: Bobine[];
  palettes: Palette[];
  historique: LogAction[];
  stockMachines: StockMachines;
  currentUser?: User;
  notifications?: AppelNotification[];
  onMarkNotificationRead?: (id?: string) => void;
  onClearNotifications?: () => void;
  onConfirmNotification?: (id: string) => void;
  onCancelNotification?: (id: string) => void;
}

export default function Dashboard({ 
  bobines, 
  palettes, 
  historique, 
  stockMachines, 
  currentUser,
  notifications = [],
  onMarkNotificationRead,
  onClearNotifications,
  onConfirmNotification,
  onCancelNotification
}: DashboardProps) {
  const totalBobines = bobines.length;
  const libres = bobines.filter(b => !b.reserve).length;
  const reservees = bobines.filter(b => b.reserve).length;
  
  // Total slots calculation (70 palettes * 12 slots = 840)
  const totalSlots = palettes.length * 12;
  const fillingRate = totalSlots > 0 ? Math.round((totalBobines / totalSlots) * 100) : 0;

  // Active notifications count
  const pendingCalls = notifications.filter(n => !n.status || n.status === 'pending');

  // French Local Date
  const formattedDate = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  // Action Badge Color Utility
  const getBadgeColor = (type: string) => {
    if (type.startsWith("APPEL") || type.startsWith("DISTRIB")) {
      return "bg-sky-50 text-sky-800 border-sky-100";
    }
    switch (type) {
      case "AJOUT":
        return "bg-emerald-50 text-emerald-800 border-emerald-100";
      case "RETRAIT":
        return "bg-slate-50 text-slate-700 border-slate-100";
      case "SUPPRESSION":
        return "bg-rose-50 text-rose-800 border-rose-100";
      case "RESERVE":
        return "bg-amber-50 text-amber-800 border-amber-100";
      case "LIBERE":
        return "bg-teal-50 text-teal-800 border-teal-100";
      default:
        return "bg-slate-50 text-slate-600 border-slate-100";
    }
  };

  // Alerts: Palettes with 10 or more occupied slots
  const alertPalettes = palettes.filter(p => {
    const occupiedCount = p.slots.filter(s => s !== null).length;
    return occupiedCount >= 10;
  });

  return (
    <div className="space-y-6 font-sans">
      
      {/* Header and Quick Stats */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Tableau de Bord</h1>
            <p className="text-xs text-slate-500 font-semibold capitalize mt-0.5">{formattedDate}</p>
          </div>
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl text-emerald-800 font-mono text-xs font-bold self-start md:self-center">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Stock Synchronisé • Admin
          </div>
        </div>

        {/* 3 Clean, Light KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          
          {/* Card 1: Total Stock */}
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center gap-4 transition-all hover:bg-slate-100/50">
            <div className="h-10 w-10 bg-blue-50 text-blue-800 rounded-lg flex items-center justify-center shrink-0">
              <Box className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Bobines</p>
              <p className="text-2xl font-black text-slate-900 mt-0.5">{totalBobines}</p>
            </div>
          </div>

          {/* Card 2: Free Bobbins */}
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center gap-4 transition-all hover:bg-slate-100/50">
            <div className="h-10 w-10 bg-emerald-50 text-emerald-800 rounded-lg flex items-center justify-center shrink-0">
              <CheckCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bobines Libres</p>
              <p className="text-2xl font-black text-slate-900 mt-0.5">{libres}</p>
            </div>
          </div>

          {/* Card 3: Pending Operator Calls */}
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center gap-4 transition-all hover:bg-slate-100/50">
            <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
              pendingCalls.length > 0 ? 'bg-amber-50 text-amber-700 animate-pulse' : 'bg-slate-100 text-slate-400'
            }`}>
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Appels Actifs</p>
              <p className="text-2xl font-black text-slate-900 mt-0.5">{pendingCalls.length}</p>
            </div>
          </div>

        </div>
      </div>

      {/* Operator Calls (Immediate Action required) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 bg-rose-50 text-rose-700 rounded-xl flex items-center justify-center">
              <Bell className={`h-5 w-5 ${pendingCalls.length > 0 ? 'animate-bounce' : ''}`} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                Demandes d'Acheminement (Appels Opérateurs)
                {pendingCalls.length > 0 && (
                  <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 rounded-full font-black">
                    {pendingCalls.length} en attente
                  </span>
                )}
              </h2>
              <p className="text-[10px] text-slate-400 font-semibold">Gérer les demandes de distribution de bobines envoyées par les machines</p>
            </div>
          </div>

          {notifications.length > 0 && (
            <div className="flex gap-1.5 self-end sm:self-center">
              <button 
                onClick={() => onMarkNotificationRead?.()}
                className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1"
              >
                <Check className="h-3.5 w-3.5" /> Tout acquitter
              </button>
              <button 
                onClick={() => onClearNotifications?.()}
                className="px-2.5 py-1.5 border border-transparent hover:bg-rose-50 text-rose-600 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" /> Tout effacer
              </button>
            </div>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="py-8 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
            <div className="h-10 w-10 rounded-full bg-slate-50 flex items-center justify-center">
              <UserCheck className="h-5 w-5 text-slate-300" />
            </div>
            <p className="text-xs font-bold text-slate-600">Aucun appel actif</p>
            <p className="text-[10px] text-slate-400">Les opérateurs n'ont actuellement fait aucune demande de bobine.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                  <th className="py-3 px-4">Bobine</th>
                  <th className="py-3 px-4">Machine Cible</th>
                  <th className="py-3 px-4">Origine (Palette)</th>
                  <th className="py-3 px-4">Opérateur & Ticket</th>
                  <th className="py-3 px-4">Heure</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {notifications.map((notif) => {
                  const isPending = !notif.status || notif.status === 'pending';
                  const isConfirmed = notif.status === 'confirmed';
                  const isCancelled = notif.status === 'cancelled';

                  return (
                    <tr 
                      key={notif.id} 
                      className={`hover:bg-slate-50/50 transition-colors ${
                        isPending ? 'bg-amber-50/10' : ''
                      }`}
                    >
                      {/* Bobine Reference */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {isPending && (
                            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" title="En attente" />
                          )}
                          <span className="font-extrabold text-slate-900 font-mono text-xs bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded shadow-xs">
                            {notif.ref}
                          </span>
                        </div>
                      </td>

                      {/* Target Machine */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-black text-blue-900 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded text-[10px] font-mono">
                          Machine {notif.machineName}
                        </span>
                      </td>

                      {/* Origin Palette */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-bold text-indigo-950 font-mono text-xs">
                          {notif.paletteCode}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold ml-1.5">
                          Slot {notif.slot}
                        </span>
                      </td>

                      {/* Operator & Ticket */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-700">
                          {notif.operatorName}
                        </div>
                        <div className="text-[9px] text-slate-400 font-mono">
                          Ticket #{notif.numTicket}
                        </div>
                      </td>

                      {/* Date/Time */}
                      <td className="py-3 px-4 text-slate-500 font-mono whitespace-nowrap">
                        {notif.date}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isConfirmed && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-lg border border-emerald-100">
                            <Check className="h-3 w-3" /> Distribué
                          </span>
                        )}
                        {isCancelled && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded-lg border border-rose-100">
                            ✗ Annulé
                          </span>
                        )}
                        {isPending && (
                          <div className="inline-flex gap-1.5">
                            <button 
                              onClick={() => onCancelNotification?.(notif.id)}
                              className="px-2.5 py-1 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-rose-600 hover:text-rose-700 text-[10px] font-bold rounded-lg shadow-xs transition-all cursor-pointer flex items-center gap-1"
                            >
                              Annuler
                            </button>
                            <button 
                              onClick={() => onConfirmNotification?.(notif.id)}
                              className="px-2.5 py-1 bg-blue-800 hover:bg-blue-900 text-white text-[10px] font-bold rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-1"
                            >
                              <Check className="h-3 w-3" /> Distribuer
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Activity Section (Full Width Table) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
          <div className="h-8 w-8 bg-indigo-50 text-indigo-700 rounded-lg flex items-center justify-center">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Activité Récente</h2>
            <p className="text-[10px] text-slate-400 font-semibold">Historique complet des dernières actions effectuées sur le stock</p>
          </div>
        </div>

        {historique.length === 0 ? (
          <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
            <Activity className="h-10 w-10 text-slate-200 mb-2" />
            <p className="text-xs font-semibold">Aucun historique récent</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                  <th className="py-3 px-4">Date & Heure</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Référence Bobine</th>
                  <th className="py-3 px-4">Palette / Destination</th>
                  <th className="py-3 px-4 text-right">Opérateur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {historique.slice(0, 10).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {log.date}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded-md font-bold border text-[9px] tracking-wide whitespace-nowrap ${getBadgeColor(log.type)}`}>
                        {log.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-extrabold text-slate-900 font-mono whitespace-nowrap">
                      {log.ref}
                    </td>
                    <td className="py-3 px-4 font-bold text-indigo-950 font-mono whitespace-nowrap">
                      {log.palette}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-700 whitespace-nowrap">
                      {log.username}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
