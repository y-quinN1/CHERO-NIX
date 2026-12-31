import type {
  AccountAchievement,
  AccountActivity,
  AccountChallenge,
  AccountProject,
  AccountType,
  AvailabilityStatus,
  DashboardPayload,
  PublicAccountUser,
} from '../types/domain';
import { calcularNivel } from '../utils/levels';
import { sanitizeSafeUrl } from '../utils/url';

const STORAGE_KEY = 'cheronix_local_accounts_v1';
const DEMO_XP = 108900; // Nivel 67 (25 * 66^2)

interface LocalAccountUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  passwordHash?: string;
  accountType: AccountType;
  accountLabel: string;
  bio: string;
  specialties: string[];
  technologies: string[];
  availability: AvailabilityStatus;
  xp: number;
  fictional: boolean;
}

interface LocalAccountsState {
  activeUserId: string | null;
  users: LocalAccountUser[];
  projects: AccountProject[];
  achievements: AccountAchievement[];
  challenges: AccountChallenge[];
  activity: AccountActivity[];
}

interface HttpStatusError extends Error {
  status: number;
}

function buildPublicUser(user: LocalAccountUser): PublicAccountUser {
  const lvl = calcularNivel(user.xp || 0);
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName || user.username,
    email: user.accountType === 'real' ? user.email : undefined,
    accountType: user.accountType,
    accountLabel: user.accountLabel || (user.accountType === 'real' ? 'CUENTA' : 'CUENTA DEMO'),
    bio: user.bio || '',
    specialties: user.specialties || [],
    technologies: user.technologies || [],
    availability: user.availability || 'disponible',
    fictional: Boolean(user.fictional),
    isDemo: user.accountType !== 'real',
    xp: lvl.xp,
    nivel: lvl.nivel,
    titulo: lvl.titulo,
    progreso: lvl.progreso,
    xpActualNivel: lvl.xpActualNivel,
    xpSiguiente: lvl.xpSiguiente,
    xpFaltante: lvl.xpFaltante,
  };
}

function buildDemoSeed(ownerId: string): {
  projects: AccountProject[];
  achievements: AccountAchievement[];
  challenges: AccountChallenge[];
  activity: AccountActivity[];
} {
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString();

  const projects: AccountProject[] = [
    {
      id: `proj_${ownerId}_lambda`,
      ownerId,
      title: 'Auditor Serverless con AWS Lambda + DynamoDB',
      category: 'AWS',
      stack: 'AWS Lambda, DynamoDB, Node.js, Python',
      status: 'publicado',
      date: daysAgo(2),
      demoUrl: 'https://github.com/y-quinN1/CHERO-NIX',
      description:
        'Proyecto de demostración: pipeline serverless con Function URL y persistencia NoSQL en tabla DevsocialPosting.',
    },
    {
      id: `proj_${ownerId}_amplify`,
      ownerId,
      title: 'Frontend Arcade 16-Bit en AWS Amplify',
      category: 'Full Stack',
      stack: 'React 19, Vite, Tailwind CSS, AWS Amplify',
      status: 'publicado',
      date: daysAgo(5),
      demoUrl: 'https://github.com/y-quinN1/CHERO-NIX',
      description:
        'Proyecto de demostración: SPA gamificada con temas Día/Noche, editor técnico Markdown y retos automáticos anti-farmeo.',
    },
    {
      id: `proj_${ownerId}_secops`,
      ownerId,
      title: 'Escáner Preventivo IAM & Guardián XSS',
      category: 'SecOps',
      stack: 'AWS IAM, Security, Node.js, CI/CD',
      status: 'publicado',
      date: daysAgo(9),
      demoUrl: 'https://github.com/y-quinN1/CHERO-NIX',
      description:
        'Proyecto de demostración: validación estricta de URLs seguras, sanitización sin dangerouslySetInnerHTML y cabeceras HTTP.',
    },
    {
      id: `proj_${ownerId}_devops`,
      ownerId,
      title: 'Infraestructura Reproducible Multi-Entorno',
      category: 'DevOps',
      stack: 'Docker, Terraform, CI/CD, Linux',
      status: 'publicado',
      date: daysAgo(14),
      demoUrl: 'https://github.com/y-quinN1/CHERO-NIX',
      description:
        'Proyecto de demostración: plantillas declarativas para despliegue continuo con mínimo consumo de recursos.',
    },
    {
      id: `proj_${ownerId}_backend`,
      ownerId,
      title: 'Motor de Progresión y Reputación Técnica',
      category: 'Backend',
      stack: 'Node.js, Express, REST API',
      status: 'publicado',
      date: daysAgo(20),
      demoUrl: 'https://github.com/y-quinN1/CHERO-NIX',
      description:
        'Proyecto de demostración: cálculo determinista de niveles XP = 25 × (nivel − 1)² con aislamiento de sesiones.',
    },
  ];

  const achievements: AccountAchievement[] = [
    {
      id: `ach_${ownerId}_1`,
      ownerId,
      title: 'Arquitecto Serverless AWS',
      description: 'Integrar AWS Lambda y Amazon DynamoDB en flujo productivo.',
    },
    {
      id: `ach_${ownerId}_2`,
      ownerId,
      title: 'Escudo Cero Vulnerabilidades',
      description: 'Superar 80/100 puntos en Revisión Técnica IA en Lista Blanca.',
    },
    {
      id: `ach_${ownerId}_3`,
      ownerId,
      title: 'Cuenta Demo Nivel 67',
      description: 'Perfil sandbox listo para evaluación rápida del jurado.',
    },
    {
      id: `ach_${ownerId}_4`,
      ownerId,
      title: 'Centinela SecOps',
      description: 'Protección contra inyección XSS y validación de enlaces seguros.',
    },
  ];

  const challenges: AccountChallenge[] = [
    {
      id: `chal_${ownerId}_1`,
      ownerId,
      title: 'Desplegar SPA conectada a AWS Lambda',
      category: 'AWS',
      status: 'completed',
      xpReward: 150,
    },
    {
      id: `chal_${ownerId}_2`,
      ownerId,
      title: 'Documentar diagrama de arquitectura serverless',
      category: 'Arquitectura',
      status: 'pending',
      xpReward: 150,
    },
    {
      id: `chal_${ownerId}_3`,
      ownerId,
      title: 'Auditar permisos mínimos en función Lambda',
      category: 'SecOps',
      status: 'pending',
      xpReward: 150,
    },
  ];

  const activity: AccountActivity[] = [
    {
      id: `act_${ownerId}_1`,
      userId: ownerId,
      text: 'Sesión DEMO iniciada en CHERO-NIX (sandbox aislado en navegador).',
      at: new Date(now).toISOString(),
    },
    {
      id: `act_${ownerId}_2`,
      userId: ownerId,
      text: 'Se cargó el portafolio de demostración AWS Lambda + DynamoDB.',
      at: daysAgo(1),
    },
    {
      id: `act_${ownerId}_3`,
      userId: ownerId,
      text: 'Insignia Arquitecto Serverless AWS verificada.',
      at: daysAgo(2),
    },
  ];

  return { projects, achievements, challenges, activity };
}

function createInitialState(): LocalAccountsState {
  const demoId = 'user_demo_sandbox';
  const seed = buildDemoSeed(demoId);
  const demoUser: LocalAccountUser = {
    id: demoId,
    username: 'dummy1',
    displayName: 'dummy1',
    email: 'demo@chero-nix.local',
    accountType: 'demo-sandbox',
    accountLabel: 'CUENTA DEMO',
    bio: 'Perfil de demostración de CHERO-NIX. Explora cómo luce un portafolio auditado con progresión de XP, insignias técnicas y conexión serverless con AWS.',
    specialties: ['Full Stack', 'AWS', 'Backend', 'DevOps', 'SecOps'],
    technologies: [
      'React',
      'AWS Lambda',
      'DynamoDB',
      'AWS Amplify',
      'Node.js',
      'Docker',
      'Python',
      'TypeScript',
    ],
    availability: 'disponible',
    xp: DEMO_XP,
    fictional: true,
  };

  return {
    activeUserId: null,
    users: [demoUser],
    projects: seed.projects,
    achievements: seed.achievements,
    challenges: seed.challenges,
    activity: seed.activity,
  };
}

function readState(): LocalAccountsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as LocalAccountsState;
    if (!parsed || !Array.isArray(parsed.users)) return createInitialState();

    let changed = false;
    parsed.users.forEach((u) => {
      if (
        (u.id === 'user_demo_sandbox' || u.accountType === 'demo-sandbox') &&
        (u.username !== 'dummy1' || u.displayName !== 'dummy1')
      ) {
        u.username = 'dummy1';
        u.displayName = 'dummy1';
        changed = true;
      }
    });
    if (changed && Array.isArray(parsed.activity)) {
      const freshSeed = buildDemoSeed('user_demo_sandbox');
      parsed.activity = [
        ...parsed.activity.filter((item) => item.userId !== 'user_demo_sandbox'),
        ...freshSeed.activity,
      ];
    }
    if (changed) writeState(parsed);

    return parsed;
  } catch {
    return createInitialState();
  }
}

function writeState(state: LocalAccountsState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

async function hashSandboxPassword(password: string): Promise<string> {
  const input = `cheronix-sandbox::${password}`;
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function makeError(message: string, status = 400): HttpStatusError {
  const err = new Error(message) as HttpStatusError;
  err.status = status;
  return err;
}

function buildDashboard(state: LocalAccountsState, user: LocalAccountUser): DashboardPayload {
  return {
    user: buildPublicUser(user),
    projects: (state.projects || []).filter((p) => p.ownerId === user.id),
    achievements: (state.achievements || []).filter((a) => a.ownerId === user.id),
    challenges: (state.challenges || []).filter((c) => c.ownerId === user.id),
    activity: (state.activity || []).filter((a) => a.userId === user.id).slice(0, 12),
  };
}

export async function handleLocalApiFallback(
  path: string,
  { method = 'GET', body }: { method?: string; body?: Record<string, unknown> } = {},
): Promise<unknown> {
  const cleanPath = path.split('?')[0];
  const upperMethod = method.toUpperCase();
  const state = readState();

  const currentUser = state.activeUserId
    ? state.users.find((u) => u.id === state.activeUserId) || null
    : null;

  if (cleanPath === '/api/auth/me' && upperMethod === 'GET') {
    if (!currentUser) throw makeError('Sin sesión activa.', 401);
    return { ok: true, user: buildPublicUser(currentUser) };
  }

  if (cleanPath === '/api/auth/demo' && upperMethod === 'POST') {
    const demoId = 'user_demo_sandbox';
    const fresh = createInitialState();
    const demoUser = fresh.users[0];
    state.users = [demoUser, ...state.users.filter((u) => u.id !== demoId)];
    state.projects = [...fresh.projects, ...state.projects.filter((p) => p.ownerId !== demoId)];
    state.achievements = [
      ...fresh.achievements,
      ...state.achievements.filter((a) => a.ownerId !== demoId),
    ];
    state.challenges = [
      ...fresh.challenges,
      ...state.challenges.filter((c) => c.ownerId !== demoId),
    ];
    state.activity = [...fresh.activity, ...state.activity.filter((a) => a.userId !== demoId)];
    state.activeUserId = demoId;
    writeState(state);
    return {
      ok: true,
      message: 'Modo DEMO activado (sesión sandbox aislada).',
      user: buildPublicUser(demoUser),
    };
  }

  if (cleanPath === '/api/auth/register' && upperMethod === 'POST') {
    const username = String(body?.username || '').trim();
    const displayName = String(body?.displayName || username).trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (username.length < 3 || !/^[A-Za-z0-9_]+$/.test(username)) {
      throw makeError(
        'El usuario debe tener al menos 3 caracteres (letras, números o guion bajo).',
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw makeError('Ingresa un correo electrónico válido.');
    }
    if (password.length < 8) {
      throw makeError('La contraseña debe tener al menos 8 caracteres.');
    }
    if (
      state.users.some(
        (u) => u.username.toLowerCase() === username.toLowerCase() || u.email === email,
      )
    ) {
      throw makeError('Ese usuario o correo ya está registrado en este navegador.');
    }

    const passwordHash = await hashSandboxPassword(password);
    const newUser: LocalAccountUser = {
      id: `user_local_${Date.now()}`,
      username,
      displayName: displayName || username,
      email,
      passwordHash,
      accountType: 'real',
      accountLabel: 'SANDBOX LOCAL',
      bio: '',
      specialties: ['Desarrollo de Software'],
      technologies: ['React', 'TypeScript', 'AWS'],
      availability: 'disponible',
      xp: 0,
      fictional: false,
    };
    state.users.push(newUser);
    state.activity.unshift({
      id: `act_${Date.now()}`,
      userId: newUser.id,
      text: 'Cuenta creada en CHERO-NIX.',
      at: new Date().toISOString(),
    });
    state.activeUserId = newUser.id;
    writeState(state);
    return {
      ok: true,
      message: 'Registro completado. Sesión iniciada.',
      user: buildPublicUser(newUser),
    };
  }

  if (cleanPath === '/api/auth/login' && upperMethod === 'POST') {
    const identifier = String(body?.identifier || body?.email || body?.username || '')
      .trim()
      .toLowerCase();
    const password = String(body?.password || '');
    if (!identifier || !password) {
      throw makeError('Escribe usuario o correo y contraseña.');
    }
    if (identifier === 'dummy1' || identifier === 'demo@chero-nix.local') {
      return handleLocalApiFallback('/api/auth/demo', { method: 'POST' });
    }
    const passwordHash = await hashSandboxPassword(password);
    const found = state.users.find(
      (u) =>
        u.accountType === 'real' &&
        (u.username.toLowerCase() === identifier || u.email === identifier) &&
        u.passwordHash === passwordHash,
    );
    if (!found) {
      throw makeError(
        'Credenciales no encontradas en este navegador. Crea una cuenta nueva o pulsa "ENTRAR EN MODO DEMO".',
        401,
      );
    }
    state.activeUserId = found.id;
    writeState(state);
    return {
      ok: true,
      message: 'Inicio de sesión correcto.',
      user: buildPublicUser(found),
    };
  }

  if (cleanPath === '/api/auth/logout' && upperMethod === 'POST') {
    state.activeUserId = null;
    writeState(state);
    return { ok: true, message: 'Sesión cerrada.' };
  }

  if (cleanPath === '/api/auth/recover' && upperMethod === 'POST') {
    return {
      ok: true,
      message: 'Si el correo está registrado, recibirás las instrucciones de recuperación.',
    };
  }

  if (cleanPath === '/api/auth/reset' && upperMethod === 'POST') {
    throw makeError('El enlace o código de recuperación no es válido o expiró.', 400);
  }

  if (cleanPath.startsWith('/api/profiles/') && upperMethod === 'GET') {
    const rawUsername = decodeURIComponent(cleanPath.replace('/api/profiles/', ''))
      .trim()
      .toLowerCase();
    const targetUser = state.users.find((u) => u.username.toLowerCase() === rawUsername);
    if (!targetUser) throw makeError('Perfil no encontrado.', 404);
    const dash = buildDashboard(state, targetUser);
    return {
      ...dash,
      user: { ...dash.user, email: undefined },
    };
  }

  if (!currentUser) {
    throw makeError('Necesitas iniciar sesión.', 401);
  }

  if (cleanPath === '/api/dashboard' && upperMethod === 'GET') {
    return buildDashboard(state, currentUser);
  }

  if (cleanPath === '/api/me/profile' && upperMethod === 'PATCH') {
    if (body?.displayName != null) {
      const name = String(body.displayName).trim();
      if (name.length >= 2) currentUser.displayName = name.slice(0, 40);
    }
    if (body?.bio != null) currentUser.bio = String(body.bio).trim().slice(0, 400);
    if (Array.isArray(body?.specialties)) {
      currentUser.specialties = body.specialties
        .map((s) => String(s).trim())
        .filter(Boolean)
        .slice(0, 8);
    }
    if (Array.isArray(body?.technologies)) {
      currentUser.technologies = body.technologies
        .map((s) => String(s).trim())
        .filter(Boolean)
        .slice(0, 16);
    }
    if (body?.availability != null) {
      currentUser.availability = body.availability === 'ocupado' ? 'ocupado' : 'disponible';
    }
    state.activity.unshift({
      id: `act_${Date.now()}`,
      userId: currentUser.id,
      text: 'Actualizaste tu perfil técnico.',
      at: new Date().toISOString(),
    });
    writeState(state);
    return { ok: true, message: 'Perfil actualizado.', user: buildPublicUser(currentUser) };
  }

  if (cleanPath === '/api/projects' && upperMethod === 'POST') {
    const ownedCount = (state.projects || []).filter((p) => p.ownerId === currentUser.id).length;
    if (ownedCount >= 30) {
      throw makeError('Llegaste al límite de 30 proyectos por cuenta.', 429);
    }
    const title = String(body?.title || '').trim();
    const description = String(body?.description || '').trim();
    const stack = String(body?.stack || '').trim();
    if (!title || !description || !stack) {
      throw makeError('Título, descripción y stack son obligatorios.');
    }
    const rawDemoUrl = String(body?.demoUrl || '').trim();
    const safeUrl = rawDemoUrl ? sanitizeSafeUrl(rawDemoUrl) : null;
    if (rawDemoUrl && !safeUrl) {
      throw makeError('La URL del proyecto debe usar http:// o https://.');
    }
    const project: AccountProject = {
      id: `proj_${Date.now()}`,
      ownerId: currentUser.id,
      title: title.slice(0, 120),
      description: description.slice(0, 1000),
      stack: stack.slice(0, 200),
      category: String(body?.category || 'Full Stack').trim(),
      status: 'publicado',
      demoUrl: safeUrl,
      date: new Date().toISOString(),
    };
    state.projects.unshift(project);
    currentUser.xp = (currentUser.xp || 0) + 400;
    state.activity.unshift({
      id: `act_${Date.now()}`,
      userId: currentUser.id,
      text: `Proyecto registrado: "${project.title}" (+400 XP).`,
      at: new Date().toISOString(),
    });
    writeState(state);
    return { ok: true, project, user: buildPublicUser(currentUser) };
  }

  if (cleanPath.startsWith('/api/projects/') && upperMethod === 'DELETE') {
    const id = cleanPath.replace('/api/projects/', '');
    const idx = state.projects.findIndex((p) => p.id === id && p.ownerId === currentUser.id);
    if (idx === -1) throw makeError('Proyecto no encontrado.', 404);
    const [removed] = state.projects.splice(idx, 1);
    currentUser.xp = Math.max(0, (currentUser.xp || 0) - 400);
    state.activity.unshift({
      id: `act_${Date.now()}`,
      userId: currentUser.id,
      text: `Proyecto eliminado: "${removed.title}".`,
      at: new Date().toISOString(),
    });
    writeState(state);
    return { ok: true, user: buildPublicUser(currentUser) };
  }

  if (
    cleanPath.startsWith('/api/challenges/') &&
    cleanPath.endsWith('/complete') &&
    upperMethod === 'POST'
  ) {
    const ownedCount = (state.projects || []).filter((p) => p.ownerId === currentUser.id).length;
    if (ownedCount === 0) {
      throw makeError(
        'Debes contar con al menos un proyecto publicado en tu cuenta para acreditar retos.',
        400,
      );
    }
    const id = cleanPath.replace('/api/challenges/', '').replace('/complete', '');
    const chal = state.challenges.find((c) => c.id === id && c.ownerId === currentUser.id);
    if (!chal) throw makeError('Reto no encontrado.', 404);
    if (chal.status !== 'completed') {
      chal.status = 'completed';
      currentUser.xp = (currentUser.xp || 0) + (chal.xpReward || 150);
      state.activity.unshift({
        id: `act_${Date.now()}`,
        userId: currentUser.id,
        text: `Reto completado: "${chal.title}" (+${chal.xpReward || 150} XP).`,
        at: new Date().toISOString(),
      });
      writeState(state);
    }
    return { ok: true, user: buildPublicUser(currentUser) };
  }

  throw makeError('Operación no disponible.', 404);
}
