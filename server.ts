import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";

const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "stock-db.json");

// Helper types for local db structure
interface DBUser {
  id: string;
  username: string;
  name: string;
  role: "admin" | "user";
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface DBBobine {
  id: number;
  ref: string;
  pid: number;
  slot: number;
  reserve: boolean;
  dateTicket: string;
  numTicket: string;
}

interface DBPalette {
  id: number;
  code: string;
  slots: (number | null)[];
}

interface DBLogAction {
  id: string;
  type: string;
  ref: string;
  palette: string;
  date: string;
  dateTicket: string;
  numTicket: string;
  username: string;
}

interface DBStockMachines {
  [machineName: string]: number;
}

interface DBNotification {
  id: string;
  type: 'appel';
  ref: string;
  machineName: string;
  operatorName: string;
  date: string;
  numTicket: string;
  paletteCode: string;
  slot: number;
  read: boolean;
  status?: 'pending' | 'confirmed' | 'cancelled';
}

interface DBStructure {
  users: DBUser[];
  bobines: DBBobine[];
  palettes: DBPalette[];
  historique: DBLogAction[];
  stockMachines: DBStockMachines;
  notifications?: DBNotification[];
}

// Security: Hash password using SHA-256 and salt
function hashPassword(password: string, salt: string): string {
  return crypto.createHash("sha256").update(password + salt).digest("hex");
}

function generateSalt(): string {
  return crypto.randomBytes(16).toString("hex");
}

// Initialize database with default data
function initDatabase(): DBStructure {
  if (fs.existsSync(DB_FILE)) {
    try {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(data);
      let changed = false;
      if (parsed.users && Array.isArray(parsed.users)) {
        for (const u of parsed.users) {
          if (u.username === "admin" && u.name === "Oussema Sdiri (Admin)") {
            u.name = "Admin";
            changed = true;
          }
        }
      }
      if (parsed.historique && Array.isArray(parsed.historique)) {
        for (const h of parsed.historique) {
          if (h.username === "Oussema Sdiri (Admin)") {
            h.username = "Admin";
            changed = true;
          }
        }
      }
      if (changed) {
        fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), "utf-8");
      }
      return parsed;
    } catch (e) {
      console.error("Error reading database file, recreating.", e);
    }
  }

  const saltAdmin = generateSalt();
  const saltOperator = generateSalt();

  const defaultUsers: DBUser[] = [
    {
      id: "u-1",
      username: "admin",
      name: "Admin",
      role: "admin",
      passwordHash: hashPassword("admin123", saltAdmin),
      salt: saltAdmin,
      createdAt: new Date().toISOString(),
    },
    {
      id: "u-2",
      username: "operator",
      name: "Opérateur SEBN",
      role: "user",
      passwordHash: hashPassword("operator123", saltOperator),
      salt: saltOperator,
      createdAt: new Date().toISOString(),
    }
  ];

  const palettes: DBPalette[] = [];
  for (let i = 1; i <= 70; i++) {
    const code = `PAL-${i < 10 ? "0" + i : i}`;
    palettes.push({
      id: i,
      code,
      slots: Array(12).fill(null),
    });
  }

  const stockMachines: DBStockMachines = {};
  for (let i = 1; i <= 55; i++) {
    stockMachines[`CM${i}`] = 0;
  }

  const dbData: DBStructure = {
    users: defaultUsers,
    bobines: [],
    palettes,
    historique: [],
    stockMachines,
    notifications: [],
  };

  saveDatabase(dbData);
  return dbData;
}

function saveDatabase(data: DBStructure) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

let db = initDatabase();
if (!db.notifications) {
  db.notifications = [];
}

// In-memory active sessions (Token -> User Profile)
const activeSessions = new Map<string, { id: string; username: string; name: string; role: "admin" | "user" }>();

async function startServer() {
  const app = express();
  app.use(express.json());

  // Log active sessions counts occasionally
  console.log("Database initialized. Users loaded:", db.users.map(u => u.username));

  // --- AUTH MIDDLEWARE ---
  function getAuthenticatedUser(req: express.Request) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return null;
    }
    const token = authHeader.split(" ")[1];
    return activeSessions.get(token) || null;
  }

  function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: "Non autorisé. Veuillez vous connecter." });
    }
    (req as any).user = user;
    next();
  }

  function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: "Non autorisé." });
    }
    if (user.role !== "admin") {
      return res.status(403).json({ error: "Accès refusé. Rôle Administrateur requis." });
    }
    (req as any).user = user;
    next();
  }

  // --- AUTH ENDPOINTS ---
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Nom d'utilisateur et mot de passe requis." });
    }

    const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: "Identifiants incorrects." });
    }

    const hashed = hashPassword(password, user.salt);
    if (hashed !== user.passwordHash) {
      return res.status(401).json({ error: "Identifiants incorrects." });
    }

    // Generate session token
    const token = crypto.randomBytes(32).toString("hex");
    const userProfile = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    };
    activeSessions.set(token, userProfile);

    res.json({ token, user: userProfile });
  });

  app.post("/api/auth/logout", (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      activeSessions.delete(token);
    }
    res.json({ success: true });
  });

  app.get("/api/auth/me", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: "Non connecté" });
    }
    res.json({ user });
  });

  // --- USER MANAGEMENT (ADMIN ONLY) ---
  app.get("/api/users", requireAdmin, (req, res) => {
    const userList = db.users.map(u => ({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      createdAt: u.createdAt,
    }));
    res.json(userList);
  });

  app.post("/api/users", requireAdmin, (req, res) => {
    const { username, password, name, role } = req.body;
    if (!username || !password || !name || !role) {
      return res.status(400).json({ error: "Tous les champs sont requis." });
    }

    const existing = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: "Ce nom d'utilisateur est déjà pris." });
    }

    const salt = generateSalt();
    const newUser: DBUser = {
      id: `u-${Date.now()}`,
      username: username.toLowerCase(),
      name,
      role: role === "admin" ? "admin" : "user",
      passwordHash: hashPassword(password, salt),
      salt,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    saveDatabase(db);

    res.status(201).json({
      id: newUser.id,
      username: newUser.username,
      name: newUser.name,
      role: newUser.role,
      createdAt: newUser.createdAt,
    });
  });

  app.delete("/api/users/:id", requireAdmin, (req, res) => {
    const { id } = req.params;
    const currentUser = (req as any).user;

    if (id === currentUser.id) {
      return res.status(400).json({ error: "Vous ne pouvez pas supprimer votre propre compte." });
    }

    const index = db.users.findIndex(u => u.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Utilisateur non trouvé." });
    }

    const removed = db.users.splice(index, 1);
    saveDatabase(db);

    res.json({ success: true, message: `Utilisateur ${removed[0].username} supprimé.` });
  });

  // --- STOCK API ---
  app.get("/api/state", requireAuth, (req, res) => {
    res.json({
      bobines: db.bobines,
      palettes: db.palettes,
      historique: db.historique,
      stockMachines: db.stockMachines,
      notifications: db.notifications || [],
    });
  });

  // Entry Stock (Ajouter bobine)
  app.post("/api/bobines", requireAdmin, (req, res) => {
    const { ref, pid, slot, dateTicket, numTicket } = req.body;
    const currentUser = (req as any).user;

    if (!ref || !pid || !slot || !dateTicket || !numTicket) {
      return res.status(400).json({ error: "Champs manquants." });
    }

    const paletteId = parseInt(pid);
    const slotNum = parseInt(slot);

    if (isNaN(paletteId) || paletteId < 1 || paletteId > 70) {
      return res.status(400).json({ error: "Palette invalide (doit être entre 1 et 70)." });
    }
    if (isNaN(slotNum) || slotNum < 1 || slotNum > 12) {
      return res.status(400).json({ error: "Slot invalide (doit être entre 1 et 12)." });
    }

    // Check if slot is taken
    const palette = db.palettes.find(p => p.id === paletteId);
    if (!palette) {
      return res.status(404).json({ error: "Palette non trouvée." });
    }

    if (palette.slots[slotNum - 1] !== null) {
      return res.status(400).json({ error: "Ce slot est déjà occupé." });
    }

    // Add bobine
    const newId = Date.now();
    const newBobine: DBBobine = {
      id: newId,
      ref: ref.trim(),
      pid: paletteId,
      slot: slotNum,
      reserve: false,
      dateTicket,
      numTicket: numTicket.trim(),
    };

    db.bobines.push(newBobine);
    palette.slots[slotNum - 1] = newId;

    // Log action
    const newLog: DBLogAction = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: "AJOUT",
      ref: newBobine.ref,
      palette: palette.code,
      date: new Date().toLocaleString("fr-FR"),
      dateTicket,
      numTicket: newBobine.numTicket,
      username: currentUser.name,
    };

    db.historique.unshift(newLog);
    saveDatabase(db);

    res.status(201).json({ success: true, bobine: newBobine });
  });

  // Call bobine for a machine (Appel)
  app.post("/api/bobines/appel", requireAuth, (req, res) => {
    const { mode, ref, machineName } = req.body;
    const currentUser = (req as any).user;

    if (!machineName) {
      return res.status(400).json({ error: "Machine cible manquante." });
    }

    let bobine: DBBobine | undefined;

    if (mode === "ref") {
      if (!ref) {
        return res.status(400).json({ error: "Référence bobine manquante." });
      }
      bobine = db.bobines.find(b => b.ref.toLowerCase() === ref.trim().toLowerCase());
      if (!bobine) {
        return res.status(404).json({ error: "Bobine introuvable dans le stock." });
      }
      if (bobine.reserve) {
        return res.status(400).json({ error: "Cette bobine est déjà réservée." });
      }
    } else {
      // FIFO selection (unreserved, sorted by ticket date)
      const available = db.bobines
        .filter(b => !b.reserve)
        .sort((a, b) => new Date(a.dateTicket).getTime() - new Date(b.dateTicket).getTime());

      if (available.length === 0) {
        return res.status(400).json({ error: "Aucune bobine disponible dans le stock." });
      }
      bobine = available[0];
    }

    // Reserve bobine (do not update machine count or clear palette slot until confirmed by admin/feeder!)
    bobine.reserve = true;

    const palette = db.palettes.find(p => p.id === bobine!.pid);
    const paletteCode = palette ? palette.code : `PAL-${bobine.pid}`;

    // Log action
    const newLog: DBLogAction = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: `DEMANDE_APPEL→${machineName}`,
      ref: bobine.ref,
      palette: paletteCode,
      date: new Date().toLocaleString("fr-FR"),
      dateTicket: bobine.dateTicket,
      numTicket: bobine.numTicket,
      username: currentUser.name,
    };

    db.historique.unshift(newLog);

    // Add real-time notification for admin
    if (!db.notifications) {
      db.notifications = [];
    }
    db.notifications.unshift({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: 'appel',
      ref: bobine.ref,
      machineName,
      operatorName: currentUser.name,
      date: new Date().toLocaleString("fr-FR"),
      numTicket: bobine.numTicket,
      paletteCode,
      slot: bobine.slot,
      read: false,
      status: 'pending'
    });

    saveDatabase(db);

    res.json({ success: true, bobine, log: newLog });
  });

  // Withdraw bobine (Retirer stock)
  app.post("/api/bobines/retirer", requireAdmin, (req, res) => {
    const { ref, machineName, putInStock, pid, slot } = req.body;
    const currentUser = (req as any).user;

    if (!ref) {
      return res.status(400).json({ error: "Référence bobine requise." });
    }

    const trimmedRef = ref.trim().toUpperCase();

    // Find the bobbin in the database if it exists
    const bobineIndex = db.bobines.findIndex(b => b.ref.toLowerCase() === trimmedRef.toLowerCase());
    const bobine = bobineIndex !== -1 ? db.bobines[bobineIndex] : null;

    // Decrement machine stock if machineName is specified
    let machineDecremented = false;
    if (machineName) {
      const currentMachineStock = db.stockMachines[machineName] || 0;
      if (currentMachineStock > 0) {
        db.stockMachines[machineName] = currentMachineStock - 1;
        machineDecremented = true;
      } else {
        db.stockMachines[machineName] = 0;
      }
    }

    // If the bobbin exists in the inventory, free its slot
    if (bobine) {
      const oldPalette = db.palettes.find(p => p.id === bobine.pid);
      if (oldPalette) {
        oldPalette.slots[bobine.slot - 1] = null;
      }
      // Remove it from its previous position
      db.bobines.splice(bobineIndex, 1);
    }

    let actionType = "RETRAIT";
    let targetPaletteCode = "MACHINE/EXTERIEUR";

    // If putInStock is true, add the bobbin to the new location
    if (putInStock) {
      if (!pid || !slot) {
        return res.status(400).json({ error: "Palette et slot requis pour la remise en stock." });
      }

      const parsedPid = parseInt(pid);
      const parsedSlot = parseInt(slot);

      if (isNaN(parsedPid) || isNaN(parsedSlot) || parsedSlot < 1 || parsedSlot > 12) {
        return res.status(400).json({ error: "Palette ou slot invalide." });
      }

      const targetPalette = db.palettes.find(p => p.id === parsedPid);
      if (!targetPalette) {
        return res.status(404).json({ error: "Palette cible introuvable." });
      }

      if (targetPalette.slots[parsedSlot - 1] !== null) {
        return res.status(400).json({ error: `Le slot ${parsedSlot} de la palette ${targetPalette.code} est déjà occupé par la bobine ${targetPalette.slots[parsedSlot - 1]}.` });
      }

      // Generate date and ticket number if it didn't exist, otherwise preserve
      const today = new Date();
      const localDateStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
      const autoNumTicket = "TK-" + today.getFullYear() + String(today.getMonth() + 1).padStart(2, '0') + String(today.getDate()).padStart(2, '0') + "-" + Math.floor(1000 + Math.random() * 9000);

      const newBobine = {
        id: bobine ? bobine.id : Date.now(),
        ref: trimmedRef,
        pid: parsedPid,
        slot: parsedSlot,
        dateTicket: bobine ? bobine.dateTicket : localDateStr,
        numTicket: bobine ? bobine.numTicket : autoNumTicket,
        reserve: false
      };

      // Place bobbin in target palette slot
      targetPalette.slots[parsedSlot - 1] = trimmedRef;
      db.bobines.push(newBobine);

      targetPaletteCode = targetPalette.code;
      actionType = machineName ? `RETOUR_MACHINE→${targetPaletteCode}` : `REPOSITIONNEMENT→${targetPaletteCode}`;
    } else {
      // If not putting in stock, and the bobbin didn't exist locally, we just withdrew from machine
      if (!bobine && machineName) {
        actionType = `RETRAIT_MACHINE→${machineName}`;
      } else if (!bobine) {
        return res.status(404).json({ error: `La bobine "${trimmedRef}" n'est ni en stock ni associée à une machine.` });
      }
    }

    // Log action
    const newLog: DBLogAction = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: actionType,
      ref: trimmedRef,
      palette: machineName ? `${machineName} ➔ ${targetPaletteCode}` : targetPaletteCode,
      date: new Date().toLocaleString("fr-FR"),
      dateTicket: bobine ? bobine.dateTicket : new Date().toISOString().split('T')[0],
      numTicket: bobine ? bobine.numTicket : "N/A",
      username: currentUser.name,
    };

    db.historique.unshift(newLog);
    saveDatabase(db);

    res.json({ success: true, message: `Opération réussie pour la bobine ${trimmedRef}.`, log: newLog });
  });

  // Toggle reserve status of a specific bobine (Recherche action)
  app.post("/api/bobines/toggle-reserve", requireAuth, (req, res) => {
    const { id } = req.body;
    const currentUser = (req as any).user;

    const bobine = db.bobines.find(b => b.id === id);
    if (!bobine) {
      return res.status(404).json({ error: "Bobine non trouvée." });
    }

    bobine.reserve = !bobine.reserve;

    const palette = db.palettes.find(p => p.id === bobine.pid);
    const paletteCode = palette ? palette.code : `PAL-${bobine.pid}`;

    const newLog: DBLogAction = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: bobine.reserve ? "RESERVE" : "LIBERE",
      ref: bobine.ref,
      palette: paletteCode,
      date: new Date().toLocaleString("fr-FR"),
      dateTicket: bobine.dateTicket,
      numTicket: bobine.numTicket,
      username: currentUser.name,
    };

    db.historique.unshift(newLog);
    saveDatabase(db);

    res.json({ success: true, bobine, log: newLog });
  });

  // Distribute a specific bobine to a machine (Recherche action)
  app.post("/api/bobines/distribute", requireAuth, (req, res) => {
    const { id, machineName } = req.body;
    const currentUser = (req as any).user;

    if (!machineName) {
      return res.status(400).json({ error: "Machine cible requise." });
    }

    const bobine = db.bobines.find(b => b.id === id);
    if (!bobine) {
      return res.status(404).json({ error: "Bobine non trouvée." });
    }

    if (bobine.reserve) {
      return res.status(400).json({ error: "Cette bobine est déjà réservée." });
    }

    bobine.reserve = true;
    db.stockMachines[machineName] = (db.stockMachines[machineName] || 0) + 1;

    const palette = db.palettes.find(p => p.id === bobine.pid);
    const paletteCode = palette ? palette.code : `PAL-${bobine.pid}`;

    const newLog: DBLogAction = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: `DISTRIB→${machineName}`,
      ref: bobine.ref,
      palette: paletteCode,
      date: new Date().toLocaleString("fr-FR"),
      dateTicket: bobine.dateTicket,
      numTicket: bobine.numTicket,
      username: currentUser.name,
    };

    db.historique.unshift(newLog);
    saveDatabase(db);

    res.json({ success: true, bobine, log: newLog });
  });

  // Admin-only direct deletion/destruction
  app.delete("/api/bobines/:id", requireAdmin, (req, res) => {
    const bobineId = parseInt(req.params.id);
    const currentUser = (req as any).user;

    const index = db.bobines.findIndex(b => b.id === bobineId);
    if (index === -1) {
      return res.status(404).json({ error: "Bobine non trouvée." });
    }

    const bobine = db.bobines[index];
    const palette = db.palettes.find(p => p.id === bobine.pid);

    if (palette) {
      palette.slots[bobine.slot - 1] = null;
    }

    db.bobines.splice(index, 1);

    const paletteCode = palette ? palette.code : `PAL-${bobine.pid}`;

    const newLog: DBLogAction = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: "SUPPRESSION",
      ref: bobine.ref,
      palette: paletteCode,
      date: new Date().toLocaleString("fr-FR"),
      dateTicket: bobine.dateTicket,
      numTicket: bobine.numTicket,
      username: currentUser.name,
    };

    db.historique.unshift(newLog);
    saveDatabase(db);

    res.json({ success: true, message: `Bobine ${bobine.ref} supprimée (détruite) par l'administrateur.`, log: newLog });
  });

  // Mark notifications as read
  app.post("/api/notifications/read", requireAdmin, (req, res) => {
    const { id } = req.body;
    if (!db.notifications) {
      db.notifications = [];
    }
    if (id) {
      const notif = db.notifications.find(n => n.id === id);
      if (notif) notif.read = true;
    } else {
      db.notifications.forEach(n => n.read = true);
    }
    saveDatabase(db);
    res.json({ success: true, notifications: db.notifications });
  });

  // Confirm (distribute) an operator call notification
  app.post("/api/notifications/confirm", requireAdmin, (req, res) => {
    const { id } = req.body;
    const currentUser = (req as any).user;

    if (!db.notifications) {
      db.notifications = [];
    }

    const notif = db.notifications.find(n => n.id === id);
    if (!notif) {
      return res.status(404).json({ error: "Notification introuvable." });
    }

    if (notif.status !== 'pending') {
      return res.status(400).json({ error: "Cette demande a déjà été traitée." });
    }

    // Find the bobbin in inventory
    const bobineIndex = db.bobines.findIndex(b => b.ref.toLowerCase() === notif.ref.trim().toLowerCase());
    if (bobineIndex === -1) {
      // If bobbin is missing, mark as cancelled and return error
      notif.status = 'cancelled';
      notif.read = true;
      saveDatabase(db);
      return res.status(404).json({ error: "Bobine introuvable dans le stock (peut-être déjà retirée ou distribuée)." });
    }

    const bobine = db.bobines[bobineIndex];
    const palette = db.palettes.find(p => p.id === bobine.pid);

    if (palette) {
      palette.slots[bobine.slot - 1] = null;
    }

    // Increment target machine count
    db.stockMachines[notif.machineName] = (db.stockMachines[notif.machineName] || 0) + 1;

    // Delete bobbin from inventory (since it is physically distributed to the machine now)
    db.bobines.splice(bobineIndex, 1);

    // Update notification status
    notif.status = 'confirmed';
    notif.read = true;

    // Log action
    const newLog: DBLogAction = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: `DISTRIBUTION→${notif.machineName}`,
      ref: bobine.ref,
      palette: palette ? palette.code : `PAL-${bobine.pid}`,
      date: new Date().toLocaleString("fr-FR"),
      dateTicket: bobine.dateTicket,
      numTicket: bobine.numTicket,
      username: currentUser.name,
    };

    db.historique.unshift(newLog);
    saveDatabase(db);

    res.json({ success: true, notifications: db.notifications, bobines: db.bobines, stockMachines: db.stockMachines, historique: db.historique });
  });

  // Cancel/reject an operator call notification
  app.post("/api/notifications/cancel", requireAdmin, (req, res) => {
    const { id } = req.body;
    const currentUser = (req as any).user;

    if (!db.notifications) {
      db.notifications = [];
    }

    const notif = db.notifications.find(n => n.id === id);
    if (!notif) {
      return res.status(404).json({ error: "Notification introuvable." });
    }

    if (notif.status !== 'pending') {
      return res.status(400).json({ error: "Cette demande a déjà été traitée." });
    }

    // Find the bobbin in inventory to release its reservation
    const bobine = db.bobines.find(b => b.ref.toLowerCase() === notif.ref.trim().toLowerCase());
    if (bobine) {
      bobine.reserve = false; // Put back into available stock!
    }

    // Update notification status
    notif.status = 'cancelled';
    notif.read = true;

    // Log action
    const newLog: DBLogAction = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type: `ANNULATION_APPEL→${notif.machineName}`,
      ref: notif.ref,
      palette: notif.paletteCode,
      date: new Date().toLocaleString("fr-FR"),
      dateTicket: "",
      numTicket: notif.numTicket,
      username: currentUser.name,
    };

    db.historique.unshift(newLog);
    saveDatabase(db);

    res.json({ success: true, notifications: db.notifications, bobines: db.bobines, stockMachines: db.stockMachines, historique: db.historique });
  });

  // Clear all notifications
  app.post("/api/notifications/clear", requireAdmin, (req, res) => {
    db.notifications = [];
    saveDatabase(db);
    res.json({ success: true, notifications: [] });
  });

  // Admin-only database reset
  app.post("/api/admin/reset", requireAdmin, (req, res) => {
    const currentUser = (req as any).user;

    // Reset stock counts
    db.bobines = [];
    db.historique = [
      {
        id: `log-${Date.now()}`,
        type: "RESET_DB",
        ref: "TOUTES",
        palette: "SYSTEM",
        date: new Date().toLocaleString("fr-FR"),
        dateTicket: "",
        numTicket: "",
        username: currentUser.name,
      }
    ];

    // Reset palettes
    for (const p of db.palettes) {
      p.slots = Array(12).fill(null);
    }

    // Reset machines
    for (const m of Object.keys(db.stockMachines)) {
      db.stockMachines[m] = 0;
    }

    saveDatabase(db);
    res.json({ success: true, message: "Base de données réinitialisée avec succès." });
  });

  // Admin-only seed mock data
  app.post("/api/admin/seed", requireAdmin, (req, res) => {
    const currentUser = (req as any).user;

    // Clean first
    db.bobines = [];
    for (const p of db.palettes) {
      p.slots = Array(12).fill(null);
    }
    for (const m of Object.keys(db.stockMachines)) {
      db.stockMachines[m] = 0;
    }

    // Add some random bobines
    const refs = [
      "BB-80210-TX", "BB-19420-FR", "BB-93215-DE", "BB-30421-IT", 
      "BB-71049-JP", "BB-58921-US", "BB-40411-TN", "BB-11204-ES",
      "BB-30489-UK", "BB-29310-MA", "BB-94102-CH", "BB-19204-PL"
    ];

    const today = new Date();

    for (let i = 0; i < 15; i++) {
      const ref = refs[i % refs.length];
      const pIdx = Math.floor(Math.random() * 70); // Palette 0 to 69
      const sIdx = Math.floor(Math.random() * 12); // Slot 0 to 11
      const palette = db.palettes[pIdx];

      if (palette.slots[sIdx] === null) {
        const id = Date.now() + i;
        const diffDays = Math.floor(Math.random() * 5); // 0 to 4 days ago
        const tDate = new Date(today);
        tDate.setDate(today.getDate() - diffDays);
        const dateStr = tDate.toISOString().split("T")[0];
        const numTicket = `TK-${2026}${Math.floor(Math.random() * 10000)}`;

        const bob: DBBobine = {
          id,
          ref,
          pid: palette.id,
          slot: sIdx + 1,
          reserve: i < 4, // Make first 4 reserved
          dateTicket: dateStr,
          numTicket,
        };

        db.bobines.push(bob);
        palette.slots[sIdx] = id;

        if (bob.reserve) {
          const mNum = 1 + Math.floor(Math.random() * 10);
          db.stockMachines[`CM${mNum}`] = (db.stockMachines[`CM${mNum}`] || 0) + 1;
        }
      }
    }

    const newLog: DBLogAction = {
      id: `log-${Date.now()}`,
      type: "SEED_DB",
      ref: "COMPLET",
      palette: "SYSTEM",
      date: new Date().toLocaleString("fr-FR"),
      dateTicket: "",
      numTicket: "",
      username: currentUser.name,
    };

    db.historique.unshift(newLog);
    saveDatabase(db);

    res.json({ success: true, message: "Données de démonstration chargées avec succès." });
  });

  // --- VITE DEV OR PROD ROUTING ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware integrated.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving compiled production static assets from dist/.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Bobines PRO backend running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start full-stack server:", err);
});
