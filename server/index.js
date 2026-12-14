import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { createStore } from './store.js';
import { cloneDemoSandbox, ensureDemoTemplate } from './seed.js';
import {
  normalizeEmail,
  normalizeUsername,
  sanitizeProfilePatch,
  sanitizeProjectInput,
  validateDisplayName,
  validateEmail,
  validatePassword,
  validateUsername,
} from './validation.js';
import { progresoDeXp, XP_REWARDS } from './progression.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COOKIE = 'dp_session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

function buildAllowedOrigins() {
  const envOrigins = String(process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_CORS_ORIGINS, ...envOrigins]);
}

function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();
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
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({
        error: message || 'Demasiadas solicitudes. Intenta de nuevo en unos minutos.',
      });
    }
    return next();
  };
}

export function createApp({ dataDir, allowDevReset = false } = {}) {
  const store = createStore(dataDir || path.join(__dirname, 'data'));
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

  const inFlightRegistrations = new Set();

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
          return callback(null, true);
        }
        return callback(null, false);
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

  function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  function publicUser(user) {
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

  function findSession(req) {
    const token = req.cookies?.[COOKIE];
    if (!token) return null;
    const db = store.get();
    const session = db.sessions.find((s) => s.id === token);
    if (!session || session.expiresAt < Date.now()) return null;
    const user = db.users.find((u) => u.id === session.userId);
    if (!user) return null;
    return { session, user };
  }

  function requireAuth(req, res, next) {
    const ctx = findSession(req);
    if (!ctx) {
      return res.status(401).json({ error: 'Necesitas iniciar sesión.' });
    }
    req.auth = ctx;
    return next();
  }

  function setSessionCookie(res, sessionId) {
    res.cookie(COOKIE, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_MS,
    });
  }

  function clearSessionCookie(res) {
    res.clearCookie(COOKIE, { path: '/', httpOnly: true, sameSite: 'lax' });
  }

  function pruneExpiredState() {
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

  function createSession(userId, isDemo) {
    pruneExpiredState();
    const session = {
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

  function awardXp(userId, key, amount, reason, accountType) {
    const db = store.get();
    if (db.xpEvents.some((event) => event.userId === userId && event.key === key)) {
      return { duplicated: true, user: db.users.find((u) => u.id === userId) };
    }
    let updated;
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

  function owned(db, collection, userId) {
    return db[collection].filter((row) => (row.ownerId || row.userId) === userId);
  }

  function dashboardPayload(user) {
    const db = store.get();
    return {
      user: publicUser(user),
      projects: owned(db, 'projects', user.id),
      achievements: owned(db, 'achievements', user.id),
      challenges: owned(db, 'challenges', user.id),
      xpHistory: owned(db, 'xpEvents', user.id).slice(0, 24),
      activity: owned(db, 'activity', user.id).slice(0, 12),
    };
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'chero-nix-accounts' });
  });

  app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
      const username = normalizeUsername(req.body?.username);
      const email = normalizeEmail(req.body?.email);
      const displayName = String(req.body?.displayName || username).trim();
      const password = String(req.body?.password || '');
      const errors = [
        validateUsername(username),
        validateEmail(email),
        validatePassword(password),
        validateDisplayName(displayName),
      ].filter(Boolean);
      if (errors.length) {
        return res.status(400).json({ error: errors[0] });
      }

      const unameKey = `u:${username.toLowerCase()}`;
      const emailKey = `e:${email}`;
      if (inFlightRegistrations.has(unameKey) || inFlightRegistrations.has(emailKey)) {
        return res.status(409).json({ error: 'Solicitud de registro en curso. Intenta de nuevo.' });
      }

      const db = store.get();
      if (
        db.users.some((u) => u.username.toLowerCase() === username.toLowerCase()) ||
        db.users.some((u) => u.email === email && u.accountType === 'real')
      ) {
        return res.status(409).json({
          error: 'No se pudo registrar con esos datos (usuario o correo no disponible).',
        });
      }

      inFlightRegistrations.add(unameKey);
      inFlightRegistrations.add(emailKey);
      let user;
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
            text: 'Cuenta creada. Bienvenido al gabinete CHERO-NIX.',
            at: user.createdAt,
            fictional: false,
          });
        });
        if (conflict) {
          return res.status(409).json({
            error: 'No se pudo registrar con esos datos (usuario o correo no disponible).',
          });
        }
      } finally {
        inFlightRegistrations.delete(unameKey);
        inFlightRegistrations.delete(emailKey);
      }

      const session = createSession(user.id, false);
      setSessionCookie(res, session.id);
      return res.status(201).json({
        ok: true,
        message: 'Registro completado. Sesión iniciada.',
        user: publicUser(user),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'No se pudo completar el registro.' });
    }
  });

  app.post('/api/auth/login', authLimiter, async (req, res) => {
    const identifier = String(req.body?.identifier || req.body?.email || req.body?.username || '')
      .trim()
      .toLowerCase();
    const password = String(req.body?.password || '');
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Escribe usuario o correo y contraseña.' });
    }

    const db = store.get();
    const user = db.users.find(
      (u) =>
        u.accountType === 'real' &&
        (u.email === identifier || u.username.toLowerCase() === identifier),
    );
    if (!user) {
      return res.status(401).json({ error: 'Credenciales no válidas.' });
    }
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: 'Credenciales no válidas.' });
    }
    const session = createSession(user.id, false);
    setSessionCookie(res, session.id);
    return res.json({
      ok: true,
      message: 'Inicio de sesión correcto.',
      user: publicUser(user),
    });
  });

  app.post('/api/auth/demo', demoLimiter, (req, res) => {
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
    return res.json({
      ok: true,
      message: 'Modo DEMO aislado. Los cambios no tocan cuentas reales ni la plantilla.',
      user: publicUser(user),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = req.cookies?.[COOKIE];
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
    return res.json({ ok: true, message: 'Sesión cerrada.' });
  });

  app.post('/api/auth/recover', authLimiter, (req, res) => {
    pruneExpiredState();
    const email = normalizeEmail(req.body?.email);
    const generic = {
      ok: true,
      message: 'Si el correo existe, preparamos instrucciones de recuperación.',
    };
    if (validateEmail(email)) return res.json(generic);

    const user = store.get().users.find((u) => u.accountType === 'real' && u.email === email);
    if (!user) return res.json(generic);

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
    return res.json(payload);
  });

  app.post('/api/auth/reset', authLimiter, async (req, res) => {
    const token = String(req.body?.token || '');
    const password = String(req.body?.password || '');
    const passwordError = validatePassword(password);
    if (!token || passwordError) {
      return res.status(400).json({ error: passwordError || 'Token y contraseña son obligatorios.' });
    }
    const tokenHash = hashToken(token);
    const reset = store.get().passwordResets.find(
      (row) => row.tokenHash === tokenHash && row.expiresAt > Date.now(),
    );
    if (!reset) {
      return res.status(400).json({ error: 'El enlace de recuperación no es válido o caducó.' });
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    store.mutate((db) => {
      const user = db.users.find((u) => u.id === reset.userId && u.accountType === 'real');
      if (user) user.passwordHash = passwordHash;
      db.passwordResets = db.passwordResets.filter((row) => row.userId !== reset.userId);
      db.sessions = db.sessions.filter((s) => s.userId !== reset.userId);
    });
    return res.json({ ok: true, message: 'Contraseña actualizada. Ya puedes iniciar sesión.' });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: publicUser(req.auth.user) });
  });

  app.patch('/api/me/profile', requireAuth, (req, res) => {
    try {
      if (req.body?.xp != null || req.body?.nivel != null || req.body?.level != null) {
        return res.status(403).json({ error: 'El cliente no puede asignar nivel ni XP.' });
      }
      const patch = sanitizeProfilePatch(req.body || {});
      store.mutate((db) => {
        const user = db.users.find((u) => u.id === req.auth.user.id);
        Object.assign(user, patch);
        req.auth.user = user;
      });
      return res.json({
        ok: true,
        message: 'Perfil actualizado.',
        user: publicUser(req.auth.user),
      });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/dashboard', requireAuth, (req, res) => {
    res.json(dashboardPayload(req.auth.user));
  });

  app.get('/api/profiles/:username', (req, res) => {
    const username = decodeURIComponent(req.params.username);
    const db = store.get();
    const user = db.users.find(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() &&
        (u.accountType === 'real' || u.accountType === 'demo-template'),
    );
    if (!user) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    const payload = dashboardPayload(user);
    if (payload.user.email) delete payload.user.email;
    return res.json(payload);
  });

  app.post('/api/projects', requireAuth, (req, res) => {
    let parsed;
    try {
      parsed = sanitizeProjectInput(req.body || {}, { partial: false });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
    if (owned(store.get(), 'projects', req.auth.user.id).length >= 30) {
      return res.status(429).json({ error: 'Llegaste al límite de 30 proyectos por cuenta.' });
    }
    const project = {
      id: `proj_${crypto.randomUUID()}`,
      ownerId: req.auth.user.id,
      accountType: req.auth.user.accountType,
      slug: parsed.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48),
      title: parsed.title,
      description: parsed.description,
      stack: parsed.stack,
      category: parsed.category,
      status: parsed.status,
      date: new Date().toISOString(),
      demoUrl: parsed.demoUrl,
      fictional: req.auth.user.accountType !== 'real',
    };
    store.mutate((db) => {
      db.projects.unshift(project);
    });
    const xp = awardXp(
      req.auth.user.id,
      `project.publish:${project.id}`,
      XP_REWARDS['project.publish'],
      `Proyecto publicado: ${parsed.title}`,
      req.auth.user.accountType,
    );
    return res.status(201).json({
      ok: true,
      message: xp.duplicated ? 'Proyecto guardado.' : 'Proyecto publicado y XP acreditada en servidor.',
      project,
      user: publicUser(xp.user),
    });
  });

  app.patch('/api/projects/:id', requireAuth, (req, res) => {
    const db = store.get();
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Proyecto no encontrado.' });
    if (project.ownerId !== req.auth.user.id) {
      return res.status(403).json({ error: 'No puedes editar proyectos de otra cuenta.' });
    }
    if (project.accountType === 'demo-template') {
      return res.status(403).json({ error: 'La plantilla DEMO es de solo lectura.' });
    }
    let patch;
    try {
      patch = sanitizeProjectInput(req.body || {}, { partial: true });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
    store.mutate((state) => {
      const row = state.projects.find((p) => p.id === req.params.id);
      Object.assign(row, patch);
    });
    return res.json({ ok: true, message: 'Proyecto actualizado.' });
  });

  app.delete('/api/projects/:id', requireAuth, (req, res) => {
    const db = store.get();
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Proyecto no encontrado.' });
    if (project.ownerId !== req.auth.user.id) {
      return res.status(403).json({ error: 'No puedes borrar proyectos de otra cuenta.' });
    }
    const publishKey = `project.publish:${project.id}`;
    let updatedUser = req.auth.user;
    store.mutate((state) => {
      state.projects = state.projects.filter((p) => p.id !== req.params.id);
      const awarded = state.xpEvents.find(
        (e) => e.userId === req.auth.user.id && e.key === publishKey,
      );
      if (awarded) {
        const user = state.users.find((u) => u.id === req.auth.user.id);
        if (user) {
          user.xp = Math.max(0, (user.xp || 0) - Number(awarded.amount || 0));
          updatedUser = user;
        }
        state.xpEvents = state.xpEvents.filter(
          (e) => !(e.userId === req.auth.user.id && e.key === publishKey),
        );
      }
    });
    return res.json({
      ok: true,
      message: 'Proyecto eliminado de tu cuenta.',
      user: publicUser(updatedUser),
    });
  });

  app.post('/api/challenges/:id/complete', requireAuth, (req, res) => {
    const db = store.get();
    const challenge = db.challenges.find((c) => c.id === req.params.id);
    if (!challenge || challenge.ownerId !== req.auth.user.id) {
      return res.status(404).json({ error: 'Reto no encontrado en tu cuenta.' });
    }
    if (challenge.status === 'completed') {
      return res.json({
        ok: true,
        message: 'Ese reto ya estaba completado. No se duplica XP.',
        user: publicUser(req.auth.user),
      });
    }
    const userProjects = owned(db, 'projects', req.auth.user.id);
    if (userProjects.length === 0) {
      return res.status(400).json({
        error: 'Debes contar con al menos un proyecto publicado en tu cuenta para acreditar retos.',
      });
    }
    store.mutate((state) => {
      const row = state.challenges.find((c) => c.id === req.params.id);
      row.status = 'completed';
      row.completedAt = new Date().toISOString();
    });
    const xp = awardXp(
      req.auth.user.id,
      `challenge.complete:${challenge.id}`,
      XP_REWARDS['challenge.complete'],
      `Reto completado: ${challenge.title}`,
      req.auth.user.accountType,
    );
    return res.json({
      ok: true,
      message: 'Reto completado. XP acreditada en servidor.',
      user: publicUser(xp.user),
    });
  });

  app.post('/api/xp/grant', requireAuth, (req, res) => {
    return res.status(403).json({
      error: 'El frontend no puede otorgar experiencia ni niveles de forma arbitraria.',
    });
  });

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Error interno del gabinete de cuentas.' });
  });

  return { app, store, ready };
}

export async function startServer({ port = Number(process.env.PORT) || 8787, dataDir, allowDevReset } = {}) {
  const { app, store, ready } = createApp({ dataDir, allowDevReset });
  await ready;
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(port, resolve));
  return { app, store, server, port };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 8787;
  startServer({ port }).then(({ port: bound }) => {
    console.log(`CHERO-NIX cuentas escuchando en http://localhost:${bound}`);
  });
}
