import type { CSSProperties } from 'react';

export type ThemeMode = 'day' | 'night';

export type PageId =
  | 'muro'
  | 'proyectos'
  | 'comunidad'
  | 'clasificacion'
  | 'retos'
  | 'mi-perfil'
  | 'cuarentena'
  | 'guardados'
  | 'perfil'
  | 'perfil-editar'
  | 'dashboard';

export type ArmorColorId = 'auto' | 'coral' | 'emerald' | 'purple' | 'indigo' | 'amber';
export type BgToneId = 'auto' | 'cream' | 'ivory' | 'indigo' | 'ink';
export type AccessoryId =
  | 'none'
  | 'visor'
  | 'headphones'
  | 'crown'
  | 'cap'
  | 'bandana'
  | 'antenna'
  | 'halo';
export type FrameId = 'default' | 'gold' | 'crt' | 'snes';

export interface AvatarCosmetics {
  armorColor: ArmorColorId;
  bgTone: BgToneId;
  accessory: AccessoryId;
  frame: FrameId;
}

export type CosmeticsMap = Record<string, AvatarCosmetics>;

export interface FrameMeta {
  id: FrameId;
  label: string;
  color: string;
  avatarClass: string;
  cardClass: string;
  cardStyle: CSSProperties | undefined;
}

export interface TechnicalAuditResult {
  score: number;
  insignia: string;
  estado: string;
  diagnostico: string;
  prestigioInicial?: number;
}

export interface CommunityPost {
  id: string;
  autor: string;
  rol: string;
  disponible: boolean;
  prestigio: number;
  titulo: string;
  stack: string;
  url_descarga: string;
  descripcion: string;
  codigo?: string;
  snippet?: string;
  esEjemplo?: boolean;
  creadoEnEsteNavegador?: boolean;
  tags?: string[];
  fecha?: string;
  votos_count?: number;
  auditoria: TechnicalAuditResult;
}

export interface PostFormValues {
  autor: string;
  rol: string;
  disponible: boolean;
  titulo: string;
  stack: string;
  url_descarga: string;
  descripcion: string;
}

export interface PostComment {
  id: string;
  autor: string;
  texto: string;
  fecha: string;
}

export type CommentsByPost = Record<string, PostComment[]>;

export interface LevelProgress {
  nivel: number;
  titulo: string;
  badgeBg: string;
  badgeText: string;
  progreso: number;
  xp: number;
  xpActualNivel: number;
  xpSiguiente: number;
  xpFaltante: number;
}

export interface WeeklyChallenge {
  id: string;
  titulo: string;
  categoria: string;
  recompensa: string;
  xp: number;
  objetivo: number;
  accionLabel: string;
  accionRuta: PageId;
  desc: string;
}

export interface EvaluatedChallenge extends WeeklyChallenge {
  actual: number;
  porcentaje: number;
  completado: boolean;
}

export interface PollOption {
  id: string;
  label: string;
  votos: number;
}

export interface CommunityPoll {
  pregunta: string;
  opciones: PollOption[];
}

export interface DebateReply {
  id: string;
  autor: string;
  texto: string;
  hora: string;
}

export interface CommunityDebate {
  id: string;
  autor: string;
  titulo: string;
  categoria: string;
  detalle: string;
  votos: number;
  hora: string;
  respuestas: DebateReply[];
}

export interface AppNotification {
  id: string;
  texto: string;
  hora: string;
  leida: boolean;
}

export type AccountType = 'real' | 'demo-template' | 'demo-sandbox';
export type AvailabilityStatus = 'disponible' | 'ocupado';
export type ProjectStatus = 'publicado' | 'en curso' | 'archivado';

export interface PublicAccountUser {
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
  xp: number;
  nivel: number;
  titulo: string;
  progreso: number;
  xpActualNivel: number;
  xpSiguiente: number;
  xpFaltante: number;
}

export interface AccountProject {
  id: string;
  ownerId: string;
  accountType?: AccountType;
  slug?: string;
  title: string;
  description: string;
  stack: string;
  category: string;
  status: string;
  date: string;
  demoUrl: string | null;
  fictional?: boolean;
}

export interface AccountAchievement {
  id: string;
  ownerId: string;
  accountType?: AccountType;
  slug?: string;
  title: string;
  description: string;
  unlockedAt?: string;
  fictional?: boolean;
}

export interface AccountChallenge {
  id: string;
  ownerId: string;
  accountType?: AccountType;
  slug?: string;
  title: string;
  category: string;
  status: 'completed' | 'pending';
  description?: string;
  completedAt?: string | null;
  xpReward?: number;
  fictional?: boolean;
}

export interface AccountXpEvent {
  id: string;
  userId: string;
  accountType?: AccountType;
  key: string;
  amount: number;
  reason: string;
  createdAt: string;
  fictional?: boolean;
}

export interface AccountActivity {
  id: string;
  userId: string;
  accountType?: AccountType;
  text: string;
  at: string;
  fictional?: boolean;
}

export interface DashboardPayload {
  user: PublicAccountUser;
  projects: AccountProject[];
  achievements: AccountAchievement[];
  challenges: AccountChallenge[];
  xpHistory?: AccountXpEvent[];
  activity: AccountActivity[];
}

export interface DevRankingEntry {
  autor: string;
  rol: string;
  disponible: boolean;
  xp: number;
  proyectos: CommunityPost[];
  insignias: string[];
  account?: PublicAccountUser;
}

export interface GuestProfile {
  bio: string;
  specialties: string[];
  technologies: string[];
  availability: AvailabilityStatus;
}

export interface RegisterPayload {
  username: string;
  displayName: string;
  email: string;
  password: string;
}
