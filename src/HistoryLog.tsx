import React, { useState } from 'react';
import { Clock, Download, Search, RefreshCw, FileSpreadsheet } from 'lucide-react';
import { LogAction } from './types';

interface HistoryLogProps {
  historique: LogAction[];
}

export default function HistoryLog({ historique }: HistoryLogProps) {
  const [filterType, setFilterType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Filtering operations
  const filteredLogs = React.useMemo(() => {
    return historique.filter(log => {
      // Filter by Action Type
      if (filterType !== 'all') {
        if (filterType === 'APPEL' && !log.type.startsWith('APPEL')) return false;
        if (filterType === 'DISTRIB' && !log.type.startsWith('DISTRIB')) return false;
        if (filterType === 'AJOUT' && log.type !== 'AJOUT') return false;
        if (filterType === 'RETRAIT' && log.type !== 'RETRAIT') return false;
        if (filterType === 'RESERVE' && log.type !== 'RESERVE' && log.type !== 'LIBERE') return false;
        if (filterType === 'SYSTEM' && log.type !== 'SEED_DB' && log.type !== 'RESET_DB' && log.type !== 'SUPPRESSION') return false;
      }

      // Search matching reference, palette, operator name
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase().trim();
        if (!log.ref.toLowerCase().includes(term) &&
            !log.palette.toLowerCase().includes(term) &&
            !log.username.toLowerCase().includes(term) &&
            !(log.numTicket && log.numTicket.toLowerCase().includes(term))) {
          return false;
        }
      }

      return true;
    });
  }, [historique, filterType, searchTerm]);

  // Export logs to CSV file (separated by semi-colon for French Excel support)
  const handleExportCSV = () => {
    const headers = ["Action", "Reference Bobine", "Palette Code", "Date Operation", "Date Ticket", "Numero Ticket", "Operateur"];
    const rows = filteredLogs.map(log => [
      log.type,
      log.ref,
      log.palette,
      log.date,
      log.dateTicket || "",
      log.numTicket || "",
      log.username
    ]);

    const csvContent = [headers, ...rows]
      .map(r => r.map(val => `"${val.replace(/"/g, '""')}"`).join(";"))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `historique_bobines_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getActionBadgeClass = (type: string) => {
    if (type.startsWith("APPEL") || type.startsWith("DISTRIB")) {
      return "bg-blue-50 text-blue-800 border-blue-200";
    }
    switch (type) {
      case "AJOUT":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "RETRAIT":
        return "bg-slate-50 text-slate-700 border-slate-200";
      case "SUPPRESSION":
        return "bg-rose-50 text-rose-800 border-rose-200";
      case "RESERVE":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "LIBERE":
        return "bg-teal-50 text-teal-800 border-teal-200";
      case "SEED_DB":
      case "RESET_DB":
        return "bg-indigo-50 text-indigo-800 border-indigo-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 font-sans space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-slate-700 text-white rounded-xl flex items-center justify-center shadow-sm">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Historique des Actions</h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Registre de traçabilité des opérations de flux de stock</p>
          </div>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={filteredLogs.length === 0}
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-sm hover:shadow-md transition-all self-start sm:self-center cursor-pointer disabled:opacity-50"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Exporter CSV
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-slate-50/50 p-3 rounded-xl border border-slate-100">
        <div className="flex flex-wrap gap-1 w-full md:w-auto">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              filterType === 'all' 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            Tout ({historique.length})
          </button>
          <button
            onClick={() => setFilterType('AJOUT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              filterType === 'AJOUT' 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            Entrées
          </button>
          <button
            onClick={() => setFilterType('APPEL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              filterType === 'APPEL' 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            Appels CM
          </button>
          <button
            onClick={() => setFilterType('RETRAIT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              filterType === 'RETRAIT' 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            Retraits
          </button>
          <button
            onClick={() => setFilterType('RESERVE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              filterType === 'RESERVE' 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            Réserves
          </button>
          <button
            onClick={() => setFilterType('SYSTEM')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              filterType === 'SYSTEM' 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            Système
          </button>
        </div>

        <div className="relative w-full md:w-64">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="h-3.5 w-3.5" />
          </span>
          <input
            type="text"
            placeholder="Rechercher par Réf, Palette, Opérateur..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-700 focus:border-transparent text-xs font-semibold transition-all"
          />
        </div>
      </div>

      {/* History table */}
      {filteredLogs.length === 0 ? (
        <div className="py-12 border border-dashed border-slate-200 rounded-xl text-center text-slate-400 flex flex-col items-center justify-center">
          <Clock className="h-10 w-10 text-slate-200 mb-2 animate-pulse" />
          <p className="text-sm font-semibold">Aucun enregistrement d'historique ne correspond à vos filtres.</p>
        </div>
      ) : (
        <div className="border border-slate-100 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100 sticky top-0 z-10">
                  <th className="p-4 bg-slate-50">Opération</th>
                  <th className="p-4 bg-slate-50">Référence Bobine</th>
                  <th className="p-4 bg-slate-50">Palette</th>
                  <th className="p-4 bg-slate-50">Date & Heure</th>
                  <th className="p-4 bg-slate-50">Date Ticket</th>
                  <th className="p-4 bg-slate-50">Ticket Magasin</th>
                  <th className="p-4 bg-slate-50">Opérateur responsable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-md text-[9px] font-extrabold tracking-wide border ${getActionBadgeClass(log.type)}`}>
                        {log.type}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-slate-900 font-mono tracking-tight whitespace-nowrap">
                      {log.ref}
                    </td>
                    <td className="p-4 font-bold text-slate-800 font-mono whitespace-nowrap">
                      {log.palette}
                    </td>
                    <td className="p-4 text-slate-500 whitespace-nowrap font-medium">
                      {log.date}
                    </td>
                    <td className="p-4 text-slate-500 font-mono whitespace-nowrap">
                      {log.dateTicket || "—"}
                    </td>
                    <td className="p-4 text-slate-400 font-mono whitespace-nowrap">
                      {log.numTicket || "—"}
                    </td>
                    <td className="p-4 text-slate-900 whitespace-nowrap">
                      <span className="bg-slate-100/80 text-slate-700 border border-slate-200/50 px-2 py-0.5 rounded-lg text-[10px] font-bold">
                        {log.username}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
