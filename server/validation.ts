import { z } from 'zod';
import type { AvailabilityStatus, DbUser, ProjectStatus } from './types.ts';

const RESERVED = new Set([
  'admin',
  'root',
  'system',
  'demo',
  'dummy1',
  'editar',
  'dashboard',
  'login',
  'registro',
]);

export const UsernameSchema = z
  .string()
  .trim()
  .min(3, 'El usuario debe tener entre 3 y 24 caracteres.')
  .max(24, 'El usuario debe tener entre 3 y 24 caracteres.')
  .regex(/^[A-Za-z0-9_]+$/, 'El usuario solo admite letras, números y guion bajo.')
  .refine((val) => !RESERVED.has(val.toLowerCase()), {
    message: 'Ese identificador está reservado para el sistema.',
  });

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El correo no tiene un formato válido.');

export const PasswordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .refine((val) => /[A-Za-z]/.test(val) && /\d/.test(val), {
    message: 'La contraseña debe incluir letras y números.',
  });

export const DisplayNameSchema = z
  .string()
  .trim()
  .min(2, 'El nombre visible debe tener entre 2 y 40 caracteres.')
  .max(40, 'El nombre visible debe tener entre 2 y 40 caracteres.');

export function normalizeUsername(value: unknown): string {
  return String(value || '').trim();
}

export function normalizeEmail(value: unknown): string {
  return String(value || '').trim().toLowerCase();
}

export function validateUsername(username: unknown): string | null {
  const res = UsernameSchema.safeParse(normalizeUsername(username));
  return res.success ? null : (res.error.issues[0]?.message ?? 'Usuario inválido.');
}

export function validateEmail(email: unknown): string | null {
  const res = EmailSchema.safeParse(normalizeEmail(email));
  return res.success ? null : (res.error.issues[0]?.message ?? 'Correo inválido.');
}

export function validatePassword(password: unknown): string | null {
  const res = PasswordSchema.safeParse(String(password || ''));
  return res.success ? null : (res.error.issues[0]?.message ?? 'Contraseña inválida.');
}

export function validateDisplayName(name: unknown): string | null {
  const res = DisplayNameSchema.safeParse(String(name || '').trim());
  return res.success ? null : (res.error.issues[0]?.message ?? 'Nombre inválido.');
}

export type ProfilePatch = Partial<
  Pick<DbUser, 'displayName' | 'bio' | 'specialties' | 'technologies' | 'availability'>
>;

export function sanitizeProfilePatch(body: Record<string, unknown>): ProfilePatch {
  const next: ProfilePatch = {};
  if (body.displayName != null) {
    const err = validateDisplayName(body.displayName);
    if (err) throw new Error(err);
    next.displayName = String(body.displayName).trim();
  }
  if (body.bio != null) {
    next.bio = String(body.bio).trim().slice(0, 400);
  }
  if (Array.isArray(body.specialties)) {
    next.specialties = body.specialties
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  if (Array.isArray(body.technologies)) {
    next.technologies = body.technologies
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 16);
  }
  if (body.availability != null) {
    const avail: AvailabilityStatus =
      body.availability === 'ocupado' ? 'ocupado' : 'disponible';
    next.availability = avail;
  }
  return next;
}

const ALLOWED_PROJECT_STATUSES = new Set<ProjectStatus>(['publicado', 'en curso', 'archivado']);

export function sanitizeHttpUrl(value: unknown): string | null {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (raw.length > 500) {
    throw new Error('La URL del proyecto no puede superar 500 caracteres.');
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error('La URL del proyecto no tiene un formato válido.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('La URL del proyecto debe usar http:// o https://.');
  }
  return parsed.toString();
}

export interface SanitizedProjectFields {
  title: string;
  description: string;
  stack: string;
  category: string;
  status: ProjectStatus;
  demoUrl: string | null;
}

export function sanitizeProjectInput(
  body: Record<string, unknown>,
  options?: { partial?: false },
): SanitizedProjectFields;
export function sanitizeProjectInput(
  body: Record<string, unknown>,
  options: { partial: true },
): Partial<SanitizedProjectFields>;
export function sanitizeProjectInput(
  body: Record<string, unknown>,
  { partial = false }: { partial?: boolean } = {},
): Partial<SanitizedProjectFields> {
  const next: Partial<SanitizedProjectFields> = {};

  if (!partial || body.title !== undefined) {
    const title = String(body.title || '').trim();
    if (!title || title.length > 120) {
      throw new Error('El título es obligatorio y debe tener máximo 120 caracteres.');
    }
    next.title = title;
  }

  if (!partial || body.description !== undefined) {
    const description = String(body.description || '').trim();
    if (!description || description.length > 1000) {
      throw new Error('La descripción es obligatoria y debe tener máximo 1000 caracteres.');
    }
    next.description = description;
  }

  if (!partial || body.stack !== undefined) {
    const stack = String(body.stack || '').trim();
    if (!stack || stack.length > 200) {
      throw new Error('El stack es obligatorio y debe tener máximo 200 caracteres.');
    }
    next.stack = stack;
  }

  if (!partial || body.category !== undefined) {
    const category = String(body.category || 'Full Stack').trim().slice(0, 60);
    next.category = category || 'Full Stack';
  }

  if (!partial || body.status !== undefined) {
    const rawStatus = String(body.status || 'publicado').trim().toLowerCase() as ProjectStatus;
    next.status = ALLOWED_PROJECT_STATUSES.has(rawStatus) ? rawStatus : 'publicado';
  }

  if (!partial || body.demoUrl !== undefined) {
    next.demoUrl = sanitizeHttpUrl(body.demoUrl);
  }

  return next;
}
