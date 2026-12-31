import 'dotenv/config';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import express from 'express';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { createStore } from './store.ts';
import { cloneDemoSandbox, ensureDemoTemplate } from './seed.ts';
import {
  normalizeEmail,
  normalizeUsername,
  sanitizeProfilePatch,
  sanitizeProjectInput,
  validateDisplayName,
  validateEmail,
  validatePassword,
  validateUsername,
} from './validation.ts';
import { progresoDeXp, XP_REWARDS } from './progression.ts';
import type {
  AccountType,
  AuthContextData,
  AuthStore,
  DbProject,
  DbSession,
  DbUser,
  PublicUser,
} from './types.ts';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContextData;
    }
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COOKIE = 'cheronix_session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

function buildAllowedOrigins(): Set<string> {
  const envOrigins = String(process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_CORS_ORIGINS, ...envOrigins]);
}

function createRateLimiter({
  windowMs,
  max,
  message,
}: {
  windowMs: number;
  max: number;
  message?: string;
}): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req, res, next) => {
    const now = Date.now();
    const routePath = `${req.baseUrl || ''}${req.route?.path || req.path || ''}`.toLowerCase();
    const key = `${req.ip || req.socket?.remoteAddress || 'local'}:${routePath}`;
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      if (hits.size > 2000) {
        for (const [k, v] of hits.entries()) {
          if (v.resetAt <= now) hits.delete(k);
        }
      }
      next();
      return;
    }
    entry.count += 1;
    if (entry.count > max) {
      res.status(429).json({
        error: message || 'Demasiadas solicitudes. Intenta de nuevo en unos minutos.',
      });
      return;
    }
    next();
  };
}

export interface CreateAppOptions {
  dataDir?: string;
  allowDevReset?: boolean;
}

export function createApp({ dataDir, allowDevReset = false }: CreateAppOptions = {}) {
  const store: AuthStore = createStore(dataDir || path.join(__dirname, 'data'));
  const app = express();
  const allowedOrigins = buildAllowedOrigins();
  const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: 'Demasiados intentos de autenticación. Espera unos minutos.',
  });
  const demoLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: 'Demasiadas sesiones demo creadas recientemente. Intenta más tarde.',
  });

  const inFlightRegistrations = new Set<string>();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());

  const ready = store.load().then(() => ensureDemoTemplate(store));

  app.use(async (_req, _res, next) => {
    try {
      await ready;
      next();
    } catch (err) {
      next(err);
    }
  });

  function hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  function publicUser(user: DbUser | null | undefined): PublicUser | null {
    if (!user) return null;
    const progress = progresoDeXp(user.xp);
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.accountType === 'real' ? user.email : undefined,
      accountType: user.accountType,
      accountLabel: user.accountLabel || (user.accountType === 'real' ? 'CUENTA' : 'CUENTA DEMO'),
      bio: user.bio || '',
      specialties: user.specialties || [],
      technologies: user.technologies || [],
      availability: user.availability || 'disponible',
      fictional: Boolean(user.fictional),
      isDemo: user.accountType !== 'real',
      ...progress,
    };
  }

  function findSession(req: Request): AuthContextData | null {
    const token = req.cookies?.[COOKIE] as string | undefined;
    if (!token) return null;
    const db = store.get();
    const session = db.sessions.find((s) => s.id === token);
    if (!session || session.expiresAt < Date.now()) return null;
    const user = db.users.find((u) => u.id === session.userId);
    if (!user) return null;
    return { session, user };
  }

  const requireAuth: RequestHandler = (req, res, next) => {
    const ctx = findSession(req);
    if (!ctx) {
      res.status(401).json({ error: 'Necesitas iniciar sesión.' });
      return;
    }
    req.auth = ctx;
    next();
  };

  function setSessionCookie(res: Response, sessionId: string): void {
    res.cookie(COOKIE, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_MS,
    });
  }

  function clearSessionCookie(res: Response): void {
    res.clearCookie(COOKIE, { path: '/', httpOnly: true, sameSite: 'lax' });
  }

  function pruneExpiredState(): void {
    const now = Date.now();
    store.mutate((db) => {
      const expiredDemoIds = new Set(
        db.sessions
          .filter((s) => s.isDemo && s.expiresAt <= now)
          .map((s) => s.userId),
      );
      db.sessions = db.sessions.filter((s) => s.expiresAt > now);
      db.passwordResets = db.passwordResets.filter((r) => r.expiresAt > now);
      if (expiredDemoIds.size > 0) {
        db.users = db.users.filter((u) => !expiredDemoIds.has(u.id));
        db.projects = db.projects.filter((p) => !expiredDemoIds.has(p.ownerId));
        db.achievements = db.achievements.filter((a) => !expiredDemoIds.has(a.ownerId));
        db.challenges = db.challenges.filter((c) => !expiredDemoIds.has(c.ownerId));
        db.xpEvents = db.xpEvents.filter((e) => !expiredDemoIds.has(e.userId));
        db.activity = db.activity.filter((a) => !expiredDemoIds.has(a.userId));
      }
    });
  }

  function createSession(userId: string, isDemo: boolean): DbSession {
    pruneExpiredState();
    const session: DbSession = {
      id: crypto.randomBytes(32).toString('hex'),
      userId,
      isDemo: Boolean(isDemo),
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_MS,
    };
    store.mutate((db) => {
      db.sessions.push(session);
    });
    return session;
  }

  function awardXp(
    userId: string,
    key: string,
    amount: number,
    reason: string,
    accountType?: AccountType,
  ): { duplicated: boolean; user: DbUser | undefined } {
    const db = store.get();
    if (db.xpEvents.some((event) => event.userId === userId && event.key === key)) {
      return { duplicated: true, user: db.users.find((u) => u.id === userId) };
    }
    let updated: DbUser | undefined;
    store.mutate((state) => {
      const user = state.users.find((u) => u.id === userId);
      if (!user) throw new Error('Usuario no encontrado.');
      user.xp = (user.xp || 0) + amount;
      state.xpEvents.unshift({
        id: `xp_${crypto.randomUUID()}`,
        userId,
        accountType: accountType || user.accountType,
        key,
        amount,
        reason,
        createdAt: new Date().toISOString(),
        fictional: user.accountType !== 'real',
      });
      state.activity.unshift({
        id: `act_${crypto.randomUUID()}`,
        userId,
        accountType: user.accountType,
        text: reason,
        at: new Date().toISOString(),
        fictional: user.accountType !== 'real',
      });
      updated = user;
    });
    return { duplicated: false, user: updated };
  }

  function dashboardPayload(user: DbUser) {
    const db = store.get();
    return {
      user: publicUser(user),
      projects: db.projects.filter((row) => row.ownerId === user.id),
      achievements: db.achievements.filter((row) => row.ownerId === user.id),
      challenges: db.challenges.filter((row) => row.ownerId === user.id),
      xpHistory: db.xpEvents.filter((row) => row.userId === user.id).slice(0, 24),
      activity: db.activity.filter((row) => row.userId === user.id).slice(0, 12),
    };
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'chero-nix-accounts' });
  });

  app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const username = normalizeUsername(body.username);
      const email = normalizeEmail(body.email);
      const displayName = String(body.displayName || username).trim();
      const password = String(body.password || '');
      const errors = [
        validateUsername(username),
        validateEmail(email),
        validatePassword(password),
        validateDisplayName(displayName),
      ].filter((e): e is string => Boolean(e));
      if (errors.length) {
        res.status(400).json({ error: errors[0] });
        return;
      }

      const unameKey = `u:${username.toLowerCase()}`;
      const emailKey = `e:${email}`;
      if (inFlightRegistrations.has(unameKey) || inFlightRegistrations.has(emailKey)) {
        res.status(409).json({ error: 'Solicitud de registro en curso. Intenta de nuevo.' });
        return;
      }

      const db = store.get();
      if (
        db.users.some((u) => u.username.toLowerCase() === username.toLowerCase()) ||
        db.users.some((u) => u.email === email && u.accountType === 'real')
      ) {
        res.status(409).json({
          error: 'No se pudo registrar con esos datos (usuario o correo no disponible).',
        });
        return;
      }

      inFlightRegistrations.add(unameKey);
      inFlightRegistrations.add(emailKey);
      let user: DbUser;
      try {
        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        user = {
          id: `user_${crypto.randomUUID()}`,
          username,
          displayName,
          email,
          passwordHash,
          accountType: 'real',
          accountLabel: 'CUENTA',
          bio: '',
          specialties: [],
          technologies: [],
          availability: 'disponible',
          xp: 0,
          fictional: false,
          createdAt: new Date().toISOString(),
        };
        let conflict = false;
        store.mutate((state) => {
          if (
            state.users.some((u) => u.username.toLowerCase() === username.toLowerCase()) ||
            state.users.some((u) => u.email === email && u.accountType === 'real')
          ) {
            conflict = true;
            return;
          }
          state.users.push(user);
          state.activity.unshift({
            id: `act_${crypto.randomUUID()}`,
            userId: user.id,
            accountType: 'real',
            text: 'Cuenta creada en CHERO-NIX.',
            at: user.createdAt,
            fictional: false,
          });
        });
        if (conflict) {
          res.status(409).json({
            error: 'No se pudo registrar con esos datos (usuario o correo no disponible).',
          });
          return;
        }
      } finally {
        inFlightRegistrations.delete(unameKey);
        inFlightRegistrations.delete(emailKey);
      }

      const session = createSession(user.id, false);
      setSessionCookie(res, session.id);
      res.status(201).json({
        ok: true,
        message: 'Registro completado. Sesión iniciada.',
        user: publicUser(user),
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'No se pudo completar el registro.' });
    }
  });

  app.post('/api/auth/login', authLimiter, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const identifier = String(body.identifier || body.email || body.username || '')
      .trim()
      .toLowerCase();
    const password = String(body.password || '');
    if (!identifier || !password) {
      res.status(400).json({ error: 'Escribe usuario o correo y contraseña.' });
      return;
    }

    const db = store.get();
    const user = db.users.find(
      (u) =>
        u.accountType === 'real' &&
        (u.email === identifier || u.username.toLowerCase() === identifier),
    );
    if (!user) {
      res.status(401).json({ error: 'Credenciales no válidas.' });
      return;
    }
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      res.status(401).json({ error: 'Credenciales no válidas.' });
      return;
    }
    const session = createSession(user.id, false);
    setSessionCookie(res, session.id);
    res.json({
      ok: true,
      message: 'Inicio de sesión correcto.',
      user: publicUser(user),
    });
  });

  app.post('/api/auth/demo', demoLimiter, (_req, res) => {
    pruneExpiredState();
    const sessionId = crypto.randomBytes(32).toString('hex');
    const sandboxId = cloneDemoSandbox(store, sessionId);
    store.mutate((db) => {
      db.sessions.push({
        id: sessionId,
        userId: sandboxId,
        isDemo: true,
        createdAt: Date.now(),
        expiresAt: Date.now() + SESSION_MS,
      });
    });
    setSessionCookie(res, sessionId);
    const user = store.get().users.find((u) => u.id === sandboxId);
    res.json({
      ok: true,
      message: 'Modo DEMO aislado. Los cambios no tocan cuentas reales ni la plantilla.',
      user: publicUser(user),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = req.cookies?.[COOKIE] as string | undefined;
    if (token) {
      store.mutate((db) => {
        const session = db.sessions.find((s) => s.id === token);
        db.sessions = db.sessions.filter((s) => s.id !== token);
        if (session?.isDemo) {
          const sandboxId = session.userId;
          db.users = db.users.filter((u) => u.id !== sandboxId);
          db.projects = db.projects.filter((p) => p.ownerId !== sandboxId);
          db.achievements = db.achievements.filter((a) => a.ownerId !== sandboxId);
          db.challenges = db.challenges.filter((c) => c.ownerId !== sandboxId);
          db.xpEvents = db.xpEvents.filter((e) => e.userId !== sandboxId);
          db.activity = db.activity.filter((a) => a.userId !== sandboxId);
        }
      });
    }
    clearSessionCookie(res);
    res.json({ ok: true, message: 'Sesión cerrada.' });
  });

  app.post('/api/auth/recover', authLimiter, (req, res) => {
    pruneExpiredState();
    const body = (req.body || {}) as Record<string, unknown>;
    const email = normalizeEmail(body.email);
    const generic: { ok: boolean; message: string; devResetToken?: string } = {
      ok: true,
      message: 'Si el correo existe, preparamos instrucciones de recuperación.',
    };
    if (validateEmail(email)) {
      res.json(generic);
      return;
    }

    const user = store.get().users.find((u) => u.accountType === 'real' && u.email === email);
    if (!user) {
      res.json(generic);
      return;
    }

    const token = crypto.randomBytes(24).toString('hex');
    store.mutate((db) => {
      db.passwordResets = db.passwordResets.filter((row) => row.userId !== user.id);
      db.passwordResets.push({
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt: Date.now() + 30 * 60 * 1000,
      });
    });

    const payload = { ...generic };
    if (
      process.env.NODE_ENV !== 'production' &&
      (allowDevReset || process.env.ALLOW_DEV_RESET === 'true')
    ) {
      payload.devResetToken = token;
      payload.message =
        'Recuperación en modo desarrollo: usa el token temporal en /recuperar-password.';
    }
    res.json(payload);
  });

  app.post('/api/auth/reset', authLimiter, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const token = String(body.token || '');
    const password = String(body.password || '');
    const passwordError = validatePassword(password);
    if (!token || passwordError) {
      res.status(400).json({ error: passwordError || 'Token y contraseña son obligatorios.' });
      return;
    }
    const tokenHash = hashToken(token);
    const reset = store
      .get()
      .passwordResets.find((row) => row.tokenHash === tokenHash && row.expiresAt > Date.now());
    if (!reset) {
      res.status(400).json({ error: 'El enlace de recuperación no es válido o caducó.' });
      return;
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    store.mutate((db) => {
      const user = db.users.find((u) => u.id === reset.userId && u.accountType === 'real');
      if (user) user.passwordHash = passwordHash;
      db.passwordResets = db.passwordResets.filter((row) => row.userId !== reset.userId);
      db.sessions = db.sessions.filter((s) => s.userId !== reset.userId);
    });
    res.json({ ok: true, message: 'Contraseña actualizada. Ya puedes iniciar sesión.' });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: publicUser(req.auth!.user) });
  });

  app.patch('/api/me/profile', requireAuth, (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.xp != null || body.nivel != null || body.level != null) {
        res.status(403).json({ error: 'El cliente no puede asignar nivel ni XP.' });
        return;
      }
      const patch = sanitizeProfilePatch(body);
      const auth = req.auth!;
      store.mutate((db) => {
        const user = db.users.find((u) => u.id === auth.user.id);
        if (user) {
          Object.assign(user, patch);
          auth.user = user;
        }
      });
      res.json({
        ok: true,
        message: 'Perfil actualizado.',
        user: publicUser(auth.user),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Solicitud no válida.';
      res.status(400).json({ error: message });
    }
  });

  app.get('/api/dashboard', requireAuth, (req, res) => {
    res.json(dashboardPayload(req.auth!.user));
  });

  app.get('/api/profiles/:username', (req, res) => {
    const rawParam = Array.isArray(req.params.username)
      ? req.params.username[0]
      : req.params.username;
    const username = decodeURIComponent(rawParam || '');
    const db = store.get();
    const user = db.users.find(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() &&
        (u.accountType === 'real' || u.accountType === 'demo-template'),
    );
    if (!user) {
      res.status(404).json({ error: 'Perfil no encontrado.' });
      return;
    }
    const payload = dashboardPayload(user);
    if (payload.user?.email) delete payload.user.email;
    res.json(payload);
  });

  app.post('/api/projects', requireAuth, (req, res) => {
    const auth = req.auth!;
    let parsed;
    try {
      parsed = sanitizeProjectInput((req.body || {}) as Record<string, unknown>, {
        partial: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Datos inválidos.';
      res.status(400).json({ error: message });
      return;
    }
    if (store.get().projects.filter((p) => p.ownerId === auth.user.id).length >= 30) {
      res.status(429).json({ error: 'Llegaste al límite de 30 proyectos por cuenta.' });
      return;
    }
    const project: DbProject = {
      id: `proj_${crypto.randomUUID()}`,
      ownerId: auth.user.id,
      accountType: auth.user.accountType,
      slug: parsed.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 48),
      title: parsed.title,
      description: parsed.description,
      stack: parsed.stack,
      category: parsed.category,
      status: parsed.status,
      date: new Date().toISOString(),
      demoUrl: parsed.demoUrl,
      fictional: auth.user.accountType !== 'real',
    };
    store.mutate((db) => {
      db.projects.unshift(project);
    });
    const xp = awardXp(
      auth.user.id,
      `project.publish:${project.id}`,
      XP_REWARDS['project.publish'],
      `Proyecto publicado: ${parsed.title}`,
      auth.user.accountType,
    );
    res.status(201).json({
      ok: true,
      message: xp.duplicated
        ? 'Proyecto guardado.'
        : 'Proyecto publicado y XP acreditada en servidor.',
      project,
      user: publicUser(xp.user),
    });
  });

  app.patch('/api/projects/:id', requireAuth, (req, res) => {
    const auth = req.auth!;
    const projectId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const db = store.get();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) {
      res.status(404).json({ error: 'Proyecto no encontrado.' });
      return;
    }
    if (project.ownerId !== auth.user.id) {
      res.status(403).json({ error: 'No puedes editar proyectos de otra cuenta.' });
      return;
    }
    if (project.accountType === 'demo-template') {
      res.status(403).json({ error: 'La plantilla DEMO es de solo lectura.' });
      return;
    }
    let patch;
    try {
      patch = sanitizeProjectInput((req.body || {}) as Record<string, unknown>, { partial: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Datos inválidos.';
      res.status(400).json({ error: message });
      return;
    }
    store.mutate((state) => {
      const row = state.projects.find((p) => p.id === projectId);
      if (row) Object.assign(row, patch);
    });
    res.json({ ok: true, message: 'Proyecto actualizado.' });
  });

  app.delete('/api/projects/:id', requireAuth, (req, res) => {
    const auth = req.auth!;
    const projectId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const db = store.get();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) {
      res.status(404).json({ error: 'Proyecto no encontrado.' });
      return;
    }
    if (project.ownerId !== auth.user.id) {
      res.status(403).json({ error: 'No puedes borrar proyectos de otra cuenta.' });
      return;
    }
    const publishKey = `project.publish:${project.id}`;
    let updatedUser: DbUser = auth.user;
    store.mutate((state) => {
      state.projects = state.projects.filter((p) => p.id !== projectId);
      const awarded = state.xpEvents.find(
        (e) => e.userId === auth.user.id && e.key === publishKey,
      );
      if (awarded) {
        const user = state.users.find((u) => u.id === auth.user.id);
        if (user) {
          user.xp = Math.max(0, (user.xp || 0) - Number(awarded.amount || 0));
          updatedUser = user;
        }
        state.xpEvents = state.xpEvents.filter(
          (e) => !(e.userId === auth.user.id && e.key === publishKey),
        );
      }
    });
    res.json({
      ok: true,
      message: 'Proyecto eliminado de tu cuenta.',
      user: publicUser(updatedUser),
    });
  });

  app.post('/api/challenges/:id/complete', requireAuth, (req, res) => {
    const auth = req.auth!;
    const challengeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const db = store.get();
    const challenge = db.challenges.find((c) => c.id === challengeId);
    if (!challenge || challenge.ownerId !== auth.user.id) {
      res.status(404).json({ error: 'Reto no encontrado en tu cuenta.' });
      return;
    }
    if (challenge.status === 'completed') {
      res.json({
        ok: true,
        message: 'Ese reto ya estaba completado. No se duplica XP.',
        user: publicUser(auth.user),
      });
      return;
    }
    const userProjects = db.projects.filter((p) => p.ownerId === auth.user.id);
    if (userProjects.length === 0) {
      res.status(400).json({
        error:
          'Debes contar con al menos un proyecto publicado en tu cuenta para acreditar retos.',
      });
      return;
    }
    store.mutate((state) => {
      const row = state.challenges.find((c) => c.id === challengeId);
      if (row) {
        row.status = 'completed';
        row.completedAt = new Date().toISOString();
      }
    });
    const xp = awardXp(
      auth.user.id,
      `challenge.complete:${challenge.id}`,
      XP_REWARDS['challenge.complete'],
      `Reto completado: ${challenge.title}`,
      auth.user.accountType,
    );
    res.json({
      ok: true,
      message: 'Reto completado. XP acreditada en servidor.',
      user: publicUser(xp.user),
    });
  });

  app.post('/api/xp/grant', requireAuth, (_req, res) => {
    res.status(403).json({
      error: 'El frontend no puede otorgar experiencia ni niveles de forma arbitraria.',
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Error interno del gabinete de cuentas.' });
  });

  return { app, store, ready };
}

export interface StartServerOptions extends CreateAppOptions {
  port?: number;
}

export async function startServer({
  port = Number(process.env.PORT) || 8787,
  dataDir,
  allowDevReset,
}: StartServerOptions = {}) {
  const { app, store, ready } = createApp({ dataDir, allowDevReset });
  await ready;
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(port, () => resolve()));
  const boundAddress = server.address() as AddressInfo | null;
  const actualPort = boundAddress?.port ?? port;
  return { app, store, server, port: actualPort };
}

const isMain =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 8787;
  void startServer({ port }).then(({ port: bound }) => {
    console.log(`CHERO-NIX cuentas escuchando en http://localhost:${bound}`);
  });
}
