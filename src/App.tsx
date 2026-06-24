import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  PlusCircle, 
  Grid, 
  Send, 
  ArrowUp, 
  Search, 
  Clock, 
  Key, 
  LogOut, 
  User, 
  ShieldCheck, 
  Activity, 
  Box,
  LayoutGrid,
  LogIn,
  ShieldAlert,
  Eye,
  EyeOff
} from 'lucide-react';
import { User as UserType, Bobine, Palette, LogAction, StockMachines, AppelNotification } from './types';

import Dashboard from './components/Dashboard';
import AddStock from './components/AddStock';
import PalettesView from './components/PalettesView';
import CallMachine from './components/CallMachine';
import WithdrawStock from './components/WithdrawStock';
import SearchCoil from './components/SearchCoil';
import HistoryLog from './HistoryLog';
import AdminPanel from './components/AdminPanel';
import Supervisor from './components/Supervisor';

interface LoginScreenProps {
  onLogin: (username: string, password: string) => Promise<string | null>;
}

function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Veuillez remplir tous les champs.");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const errMsg = await onLogin(username, password);
      if (errMsg) {
        setError(errMsg);
      }
    } catch (err) {
      setError("Erreur de connexion au serveur.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-slate-100 relative overflow-hidden">
        
        {/* Decorative background accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-700 via-indigo-600 to-blue-500" />

        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-700 mb-4 shadow-sm border border-blue-100">
            <Box className="h-9 w-9 animate-pulse" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">
            SEBN-TN Smart Bobines
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Système d'Alimentation et Gestion Intelligent du Stock de Bobines
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-r-xl flex items-start gap-3 animate-shake">
            <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs text-red-800 font-medium">{error}</div>
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Identifiant / Username
            </label>
            <div className="relative">
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent focus:bg-white text-sm transition-all"
                placeholder="Ex: admin ou operator"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Mot de passe
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent focus:bg-white text-sm transition-all pr-10"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 shadow-md hover:shadow-lg hover:translate-y-[-0.5px] active:translate-y-[0.5px] transition-all disabled:opacity-50"
          >
            {isLoading ? (
              <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Se connecter
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-6">
          <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-2 py-1 rounded-md">
            SEBN-TN
          </span>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('smart_bobines_token'));
  const [user, setUser] = useState<UserType | null>(null);
  
  const [bobines, setBobines] = useState<Bobine[]>([]);
  const [palettes, setPalettes] = useState<Palette[]>([]);
  const [historique, setHistorique] = useState<LogAction[]>([]);
  const [stockMachines, setStockMachines] = useState<StockMachines>({});
  const [notifications, setNotifications] = useState<AppelNotification[]>([]);

  const [currentTab, setCurrentTab] = useState<string>('accueil');
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Sync session authentication on token state change
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/auth/me", {
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          // Load app state
          await fetchAppState(token);
          if (data.user.role === 'user') {
            setCurrentTab('appel');
          } else {
            setCurrentTab('accueil');
          }
        } else {
          // Token expired or invalid
          handleLogout();
        }
      } catch (err) {
        console.error("Auth me check failed:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [token]);

  // Periodic polling (every 5 seconds) to keep stock lists completely real-time
  useEffect(() => {
    if (!token || !user) return;

    const timer = setInterval(() => {
      fetchAppState(token, true);
    }, 5000);

    return () => clearInterval(timer);
  }, [token, user]);

  // Fetch complete unified stock system state from Express
  const fetchAppState = async (authToken: string, silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await fetch("/api/state", {
        headers: { "Authorization": `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setBobines(data.bobines);
        setPalettes(data.palettes);
        setHistorique(data.historique);
        setStockMachines(data.stockMachines);
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error("Error fetching state:", err);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  const handleLogin = async (username: string, password: string): Promise<string | null> => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('smart_bobines_token', data.token);
        setToken(data.token);
        setUser(data.user);
        await fetchAppState(data.token);
        if (data.user.role === 'user') {
          setCurrentTab('appel');
        } else {
          setCurrentTab('accueil');
        }
        return null; // success
      } else {
        return data.error || "Identifiants incorrects.";
      }
    } catch (err) {
      return "Impossible de contacter le serveur d'authentification.";
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "Authorization": `Bearer ${token}` }
        });
      } catch (e) {
        // Silent catch
      }
    }
    localStorage.removeItem('smart_bobines_token');
    setToken(null);
    setUser(null);
    setBobines([]);
    setPalettes([]);
    setHistorique([]);
    setStockMachines({});
    setNotifications([]);
    setCurrentTab('accueil');
  };

  // State modification proxy handlers
  const handleAddCoil = async (bobineData: {
    ref: string;
    pid: number;
    slot: number;
    dateTicket: string;
    numTicket: string;
  }) => {
    try {
      const res = await fetch("/api/bobines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(bobineData)
      });
      const data = await res.json();
      if (res.ok) {
        await fetchAppState(token!);
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (e) {
      return { success: false, error: "Erreur réseau." };
    }
  };

  const handleCallMachine = async (callData: {
    mode: 'fifo' | 'ref';
    ref?: string;
    machineName: string;
  }) => {
    try {
      const res = await fetch("/api/bobines/appel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(callData)
      });
      const data = await res.json();
      if (res.ok) {
        await fetchAppState(token!);
        return { success: true, bobine: data.bobine };
      } else {
        return { success: false, error: data.error };
      }
    } catch (e) {
      return { success: false, error: "Erreur réseau." };
    }
  };

  const handleWithdrawCoil = async (withdrawData: { 
    ref: string; 
    machineName?: string;
    putInStock?: boolean;
    pid?: number;
    slot?: number;
  }) => {
    try {
      const res = await fetch("/api/bobines/retirer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(withdrawData)
      });
      const data = await res.json();
      if (res.ok) {
        await fetchAppState(token!);
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (e) {
      return { success: false, error: "Erreur réseau." };
    }
  };

  const handleToggleReserve = async (id: number): Promise<boolean> => {
    try {
      const res = await fetch("/api/bobines/toggle-reserve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        await fetchAppState(token!);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  const handleDistribute = async (id: number, machineName: string): Promise<boolean> => {
    try {
      const res = await fetch("/api/bobines/distribute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ id, machineName })
      });
      if (res.ok) {
        await fetchAppState(token!);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  const handleDeleteCoil = async (id: number): Promise<boolean> => {
    try {
      const res = await fetch(`/api/bobines/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        await fetchAppState(token!);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  const handleMarkNotificationRead = async (id?: string) => {
    try {
      const res = await fetch("/api/notifications/read", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (e) {
      console.error("Error reading notification:", e);
    }
  };

  const handleConfirmNotification = async (id: string) => {
    try {
      const res = await fetch("/api/notifications/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
        setBobines(data.bobines || []);
        setStockMachines(data.stockMachines || {});
        setHistorique(data.historique || []);
      } else {
        alert(data.error || "Erreur lors de la confirmation.");
      }
    } catch (e) {
      console.error("Error confirming notification:", e);
    }
  };

  const handleCancelNotification = async (id: string) => {
    try {
      const res = await fetch("/api/notifications/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
        setBobines(data.bobines || []);
        setStockMachines(data.stockMachines || {});
        setHistorique(data.historique || []);
      } else {
        alert(data.error || "Erreur lors de l'annulation.");
      }
    } catch (e) {
      console.error("Error cancelling notification:", e);
    }
  };

  const handleClearNotifications = async () => {
    try {
      const res = await fetch("/api/notifications/clear", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (e) {
      console.error("Error clearing notifications:", e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <span className="h-10 w-10 border-4 border-blue-700 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-slate-600">Chargement de Smart Bobines PRO...</p>
        </div>
      </div>
    );
  }

  // Not logged in -> Show Auth Portal
  if (!token || !user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  // Render main screen layouts
  const renderTabContent = () => {
    switch (currentTab) {
      case 'accueil':
        return (
          <Dashboard 
            bobines={bobines} 
            palettes={palettes} 
            historique={historique} 
            stockMachines={stockMachines} 
            currentUser={user}
            notifications={notifications}
            onMarkNotificationRead={handleMarkNotificationRead}
            onClearNotifications={handleClearNotifications}
            onConfirmNotification={handleConfirmNotification}
            onCancelNotification={handleCancelNotification}
          />
        );
      case 'ajouter':
        return <AddStock palettes={palettes} onAdd={handleAddCoil} />;
      case 'palettes':
        return <PalettesView palettes={palettes} bobines={bobines} />;
      case 'appel':
        return (
          <CallMachine 
            bobines={bobines} 
            palettes={palettes} 
            currentUser={user}
            onCall={handleCallMachine} 
          />
        );
      case 'retirer':
        return <WithdrawStock bobines={bobines} palettes={palettes} onWithdraw={handleWithdrawCoil} />;
      case 'recherche':
        return (
          <SearchCoil 
            bobines={bobines} 
            palettes={palettes} 
            historique={historique}
            currentUser={user} 
            onToggleReserve={handleToggleReserve} 
            onDistribute={handleDistribute} 
            onDelete={handleDeleteCoil} 
          />
        );
      case 'historique':
        return <HistoryLog historique={historique} />;
      case 'supervuser':
        if (user.role !== 'admin') {
          setCurrentTab('appel');
          return null;
        }
        return <Supervisor historique={historique} stockMachines={stockMachines} />;
      case 'admin':
        if (user.role !== 'admin') {
          setCurrentTab('accueil');
          return null;
        }
        return (
          <AdminPanel 
            token={token} 
            currentUser={user} 
            onRefreshState={() => fetchAppState(token)} 
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/50 text-slate-800 flex flex-col font-sans select-none pb-12">
      
      {/* Upper Navigation Bar */}
      <header className="sticky top-0 z-40 bg-blue-900 text-white shadow-md border-b border-blue-950 px-4 md:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-14">
          
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-yellow-400" />
            <span className="font-extrabold tracking-tight text-sm md:text-base whitespace-nowrap">
              SEBN-TN <span className="text-yellow-400">Smart Bobines</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            
            {/* Quick Profile display */}
            <div className="hidden sm:flex items-center gap-2 bg-blue-950/60 py-1.5 px-3 rounded-lg border border-blue-800/40">
              <User className="h-4 w-4 text-blue-300" />
              <div className="text-left leading-none">
                <p className="text-[11px] font-bold text-white">{user.name}</p>
                <span className={`text-[8px] font-extrabold tracking-wider px-1.5 rounded-sm uppercase inline-block mt-0.5 ${
                  user.role === 'admin' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
                }`}>
                  {user.role === 'admin' ? 'Administrateur' : 'Opérateur'}
                </span>
              </div>
            </div>

            {/* Logout button */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 py-1.5 px-3 border border-blue-800/60 hover:bg-blue-800/60 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs shrink-0"
              title="Se déconnecter"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Sortie</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Tab Links Panel */}
      <div className="bg-white border-b border-slate-200/80 sticky top-14 z-30 shadow-xs px-2 md:px-4">
        <div className="max-w-7xl mx-auto overflow-x-auto flex gap-1 py-2 scrollbar-none">
          
          {user.role === 'admin' && (
            <>
              <button
                onClick={() => setCurrentTab('accueil')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  currentTab === 'accueil' 
                    ? 'bg-blue-900 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <TrendingUp className="h-4 w-4 shrink-0" />
                Accueil
              </button>

              <button
                onClick={() => setCurrentTab('ajouter')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  currentTab === 'ajouter' 
                    ? 'bg-blue-900 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <PlusCircle className="h-4 w-4 shrink-0" />
                Entrée Stock
              </button>

              <button
                onClick={() => setCurrentTab('palettes')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  currentTab === 'palettes' 
                    ? 'bg-blue-900 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Grid className="h-4 w-4 shrink-0" />
                Vue Palettes
              </button>
            </>
          )}

          <button
            onClick={() => setCurrentTab('appel')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              currentTab === 'appel' 
                ? 'bg-blue-900 text-white shadow-sm' 
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Send className="h-4 w-4 shrink-0" />
            Appel CM
          </button>

          {user.role === 'admin' && (
            <>
              <button
                onClick={() => setCurrentTab('retirer')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  currentTab === 'retirer' 
                    ? 'bg-blue-900 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowUp className="h-4 w-4 shrink-0" />
                Retirer Bobine
              </button>

              <button
                onClick={() => setCurrentTab('recherche')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  currentTab === 'recherche' 
                    ? 'bg-blue-900 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Search className="h-4 w-4 shrink-0" />
                Recherche
              </button>

              <button
                onClick={() => setCurrentTab('historique')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  currentTab === 'historique' 
                    ? 'bg-blue-900 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Clock className="h-4 w-4 shrink-0" />
                Historique
              </button>
            </>
          )}

          {/* Supervuser tab */}
          {user.role === 'admin' && (
            <button
              onClick={() => setCurrentTab('supervuser')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                currentTab === 'supervuser' 
                  ? 'bg-blue-900 text-white shadow-sm' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Activity className="h-4 w-4 shrink-0 text-yellow-400" />
              Superviseur
            </button>
          )}

          {/* Admin panel - Restricted */}
          {user.role === 'admin' && (
            <button
              onClick={() => setCurrentTab('admin')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                currentTab === 'admin' 
                  ? 'bg-red-800 text-white shadow-sm' 
                  : 'text-red-700 hover:bg-red-50'
              }`}
            >
              <Key className="h-4 w-4 shrink-0" />
              Console Admin
            </button>
          )}

        </div>
      </div>

      {/* Main Panel Content Area */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 md:px-6 pt-6">
        {renderTabContent()}
      </main>

    </div>
  );
}
