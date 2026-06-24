export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface Bobine {
  id: number;
  ref: string;
  pid: number; // Palette ID (1 to 70)
  slot: number; // Slot number (1 to 12)
  reserve: boolean;
  dateTicket: string;
  numTicket: string;
}

export interface Palette {
  id: number;
  code: string;
  slots: (number | null)[]; // Stores Bobine ID or null
}

export interface LogAction {
  id: string;
  type: string;
  ref: string;
  palette: string;
  date: string;
  dateTicket: string;
  numTicket: string;
  username: string; // The user who performed this action
}

export interface StockMachines {
  [machineName: string]: number;
}

export interface AppelNotification {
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

export interface DatabaseSchema {
  users: User[];
  bobines: Bobine[];
  palettes: Palette[];
  historique: LogAction[];
  stockMachines: StockMachines;
  notifications?: AppelNotification[];
}
