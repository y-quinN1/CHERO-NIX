export type AccountType = 'real' | 'demo-template' | 'demo-sandbox';
export type AvailabilityStatus = 'disponible' | 'ocupado';
export type ProjectStatus = 'publicado' | 'en curso' | 'archivado';

export interface LevelProgressInfo {
  nivel: number;
  titulo: string;
  xp: number;
  xpActualNivel: number;
  xpSiguiente: number;
  xpFaltante: number;
  progreso: number;
}

export interface DbUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  passwordHash: string;
  accountType: AccountType;
  accountLabel: string;
  parentTemplateId?: string;
  bio: string;
  specialties: string[];
  technologies: string[];
  availability: AvailabilityStatus;
  xp: number;
  fictional: boolean;
  createdAt: string;
}

export interface PublicUser extends LevelProgressInfo {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  accountType: AccountType;
  accountLabel: string;
  bio: string;
  specialties: string[];
  technologies: string[];
  availability: AvailabilityStatus;
  fictional: boolean;
  isDemo: boolean;
}

export interface DbSession {
  id: string;
  userId: string;
  isDemo: boolean;
  createdAt: number;
  expiresAt: number;
}

export interface DbProject {
  id: string;
  ownerId: string;
  accountType: AccountType;
  slug: string;
  title: string;
  description: string;
  stack: string;
  category: string;
  status: ProjectStatus;
  date: string;
  demoUrl: string | null;
  fictional: boolean;
}

export interface DbAchievement {
  id: string;
  ownerId: string;
  accountType: AccountType;
  slug: string;
  title: string;
  description: string;
  unlockedAt: string;
  fictional: boolean;
}

export interface DbChallenge {
  id: string;
  ownerId: string;
  accountType: AccountType;
  slug: string;
  title: string;
  category: string;
  status: 'completed' | 'pending';
  description: string;
  completedAt: string | null;
  fictional: boolean;
}

export interface DbXpEvent {
  id: string;
  userId: string;
  accountType: AccountType;
  key: string;
  amount: number;
  reason: string;
  createdAt: string;
  fictional: boolean;
}

export interface DbActivity {
  id: string;
  userId: string;
  accountType: AccountType;
  text: string;
  at: string;
  fictional: boolean;
}

export interface DbPasswordReset {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}

export interface LocalDatabase {
  users: DbUser[];
  sessions: DbSession[];
  projects: DbProject[];
  achievements: DbAchievement[];
  challenges: DbChallenge[];
  xpEvents: DbXpEvent[];
  activity: DbActivity[];
  passwordResets: DbPasswordReset[];
}

export interface AuthStore {
  filePath: string;
  load: () => Promise<void>;
  persist: () => Promise<void>;
  get: () => LocalDatabase;
  mutate: <T>(fn: (db: LocalDatabase) => T) => T;
}

export interface AuthContextData {
  session: DbSession;
  user: DbUser;
}
