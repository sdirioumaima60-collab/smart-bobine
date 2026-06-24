import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Trash2, Database, RotateCcw, Play, CheckCircle, ShieldAlert, Key } from 'lucide-react';
import { User } from '../types';

interface AdminPanelProps {
  token: string;
  currentUser: User | null;
  onRefreshState: () => void;
}

export default function AdminPanel({ token, currentUser, onRefreshState }: AdminPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // New User Form State
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'user'>('user');

  const [formStatus, setFormStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });
  const [dbStatus, setDbStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });

  const [isActing, setIsActing] = useState(false);

  // Fetch users on component mount or token changes
  const fetchUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const res = await fetch("/api/users", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  // Handle adding new user
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatus({ type: null, message: '' });

    if (!newUsername.trim() || !newPassword.trim() || !newName.trim() || !newRole) {
      setFormStatus({ type: 'error', message: "Veuillez remplir tous les champs du formulaire." });
      return;
    }

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          username: newUsername.trim(),
          password: newPassword,
          name: newName.trim(),
          role: newRole
        })
      });

      const data = await res.json();
      if (res.ok) {
        setFormStatus({
          type: 'success',
          message: `Utilisateur "${data.name}" créé avec succès (Rôle: ${data.role.toUpperCase()}).`
        });
        setNewUsername('');
        setNewPassword('');
        setNewName('');
        setNewRole('user');
        fetchUsers();
      } else {
        setFormStatus({ type: 'error', message: data.error || "Une erreur est survenue lors de la création." });
      }
    } catch (err) {
      setFormStatus({ type: 'error', message: "Impossible de communiquer avec le serveur d'utilisateurs." });
    }
  };

  // Handle deleting user
  const handleDeleteUser = async (id: string, name: string) => {
    if (id === currentUser?.id) {
      alert("Erreur: Vous ne pouvez pas supprimer votre propre compte.");
      return;
    }

    if (window.confirm(`Voulez-vous supprimer définitivement le compte de l'utilisateur "${name}" ? (L'action est définitive)`)) {
      try {
        const res = await fetch(`/api/users/${id}`, {
          method: "DELETE",
          headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          alert(`Utilisateur "${name}" supprimé.`);
          fetchUsers();
        } else {
          alert(data.error || "Erreur de suppression.");
        }
      } catch (err) {
        alert("Erreur serveur lors de la suppression.");
      }
    }
  };

  // Handle DB reset action
  const handleResetDB = async () => {
    setDbStatus({ type: null, message: '' });
    if (window.confirm("ATTENTION: Cette action va SUPPRIMER TOUTES les bobines actives en stock, réinitialiser tous les slots des 70 palettes à VIDE, et mettre à zéro les compteurs des machines de production. Continuer ?")) {
      setIsActing(true);
      try {
        const res = await fetch("/api/admin/reset", {
          method: "POST",
          headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setDbStatus({ type: 'success', message: data.message });
          onRefreshState(); // Update parent states
        } else {
          setDbStatus({ type: 'error', message: data.error || "Une erreur est survenue." });
        }
      } catch (err) {
        setDbStatus({ type: 'error', message: "Erreur de connexion serveur pour réinitialiser." });
      } finally {
        setIsActing(false);
      }
    }
  };

  // Handle DB seed action
  const handleSeedDB = async () => {
    setDbStatus({ type: null, message: '' });
    setIsActing(true);
    try {
      const res = await fetch("/api/admin/seed", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setDbStatus({ type: 'success', message: data.message });
        onRefreshState(); // Update parent states
      } else {
        setDbStatus({ type: 'error', message: data.error || "Une erreur est survenue." });
      }
    } catch (err) {
      setDbStatus({ type: 'error', message: "Erreur de connexion serveur pour charger la démo." });
    } finally {
      setIsActing(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* Title Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-red-800 text-white rounded-xl flex items-center justify-center shadow-sm">
            <Key className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Console d'Administration</h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Espace réservé à la sécurité des utilisateurs et à la gestion de la base de données</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* User Management forms & listings */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Create User Card */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <UserPlus className="h-5 w-5 text-indigo-700" />
              <h2 className="text-sm font-bold text-slate-800">Ajouter un Opérateur / Administrateur</h2>
            </div>

            {formStatus.type && (
              <div className={`p-4 rounded-xl text-xs font-semibold border ${
                formStatus.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                  : 'bg-red-50 border-red-100 text-red-800'
              }`}>
                {formStatus.message}
              </div>
            )}

            <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Nom Complet
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs font-semibold"
                  placeholder="Ex: Ahmed Ben Ali"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Identifiant de Connexion (Username)
                </label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs font-semibold"
                  placeholder="Ex: ahmed"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Mot de Passe
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs font-semibold"
                  placeholder="Ex: ahmed123"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Rôle Système
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'admin' | 'user')}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs font-semibold"
                >
                  <option value="user">Opérateur standard (Accès Stock & Appel)</option>
                  <option value="admin">Administrateur (Contrôle total & Users)</option>
                </select>
              </div>

              <div className="md:col-span-2 pt-2">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-indigo-700 hover:bg-indigo-800 transition-all shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="h-4 w-4" />
                  Créer le compte utilisateur
                </button>
              </div>
            </form>
          </div>

          {/* User List Listing */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <Users className="h-5 w-5 text-slate-700" />
              <h2 className="text-sm font-bold text-slate-800">Comptes d'Accès Actifs</h2>
            </div>

            {isLoadingUsers ? (
              <div className="text-center py-6 text-xs text-slate-400 font-semibold">Chargement des utilisateurs...</div>
            ) : (
              <div className="border border-slate-100 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                      <th className="p-3">Utilisateur</th>
                      <th className="p-3">Identifiant</th>
                      <th className="p-3">Rôle</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50/40">
                        <td className="p-3 font-bold text-slate-900">{u.name}</td>
                        <td className="p-3 font-mono text-slate-500">{u.username}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            u.role === 'admin' 
                              ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}>
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            disabled={u.id === currentUser?.id}
                            className="p-1.5 text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-100 hover:border-transparent rounded-lg transition-all cursor-pointer disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-rose-600 disabled:hover:border-rose-100"
                            title="Supprimer définitivement l'utilisateur"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

        {/* Database Management Side Card */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <Database className="h-5 w-5 text-red-700" />
              <h2 className="text-sm font-bold text-slate-800">Contrôle Données</h2>
            </div>

            {dbStatus.type && (
              <div className={`p-3.5 rounded-xl text-xs font-semibold border ${
                dbStatus.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                  : 'bg-rose-50 border-rose-100 text-rose-800'
              }`}>
                {dbStatus.message}
              </div>
            )}

            <div className="space-y-4 pt-1">
              
              {/* Seed DB action */}
              <div className="space-y-2 p-3 bg-indigo-50/50 border border-indigo-100/60 rounded-xl">
                <h3 className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                  <Play className="h-3.5 w-3.5 text-indigo-700" /> Charger Données Démo
                </h3>
                <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                  Restaure une base de démonstration pré-remplie avec 15 bobines disposées aléatoirement dans des palettes pour la simulation.
                </p>
                <button
                  onClick={handleSeedDB}
                  disabled={isActing}
                  className="w-full mt-2 py-2 px-3 text-xs bg-indigo-700 hover:bg-indigo-800 text-white font-bold rounded-lg cursor-pointer transition-all disabled:opacity-50 flex items-center justify-center gap-1 shadow-sm"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Remplir Base de Démo
                </button>
              </div>

              {/* Reset DB action */}
              <div className="space-y-2 p-3 bg-rose-50/50 border border-rose-100/60 rounded-xl">
                <h3 className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-rose-700" /> Réinitialiser le Stock
                </h3>
                <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                  Supprime l'intégralité du stock. Vide les 70 palettes et met à zéro l'alimentation des machines de production.
                </p>
                <button
                  onClick={handleResetDB}
                  disabled={isActing}
                  className="w-full mt-2 py-2 px-3 text-xs bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-lg cursor-pointer transition-all disabled:opacity-50 flex items-center justify-center gap-1 shadow-sm"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Effacer tout le stock
                </button>
              </div>

            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
