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

export function normalizeUsername(value) {
  return String(value || '').trim();
}

export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

export function validateUsername(username) {
  const value = normalizeUsername(username);
  if (value.length < 3 || value.length > 24) {
    return 'El usuario debe tener entre 3 y 24 caracteres.';
  }
  if (!/^[A-Za-z0-9_]+$/.test(value)) {
    return 'El usuario solo admite letras, números y guion bajo.';
  }
  if (RESERVED.has(value.toLowerCase())) {
    return 'Ese identificador está reservado para el sistema.';
  }
  return null;
}

export function validateEmail(email) {
  const value = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'El correo no tiene un formato válido.';
  }
  return null;
}

export function validatePassword(password) {
  const value = String(password || '');
  if (value.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return 'La contraseña debe incluir letras y números.';
  }
  return null;
}

export function validateDisplayName(name) {
  const value = String(name || '').trim();
  if (value.length < 2 || value.length > 40) {
    return 'El nombre visible debe tener entre 2 y 40 caracteres.';
  }
  return null;
}

export function sanitizeProfilePatch(body) {
  const next = {};
  if (body.displayName != null) {
    const err = validateDisplayName(body.displayName);
    if (err) throw new Error(err);
    next.displayName = String(body.displayName).trim();
  }
  if (body.bio != null) {
    next.bio = String(body.bio).trim().slice(0, 400);
  }
  if (Array.isArray(body.specialties)) {
    next.specialties = body.specialties.map((s) => String(s).trim()).filter(Boolean).slice(0, 8);
  }
  if (Array.isArray(body.technologies)) {
    next.technologies = body.technologies.map((s) => String(s).trim()).filter(Boolean).slice(0, 16);
  }
  if (body.availability != null) {
    next.availability = body.availability === 'ocupado' ? 'ocupado' : 'disponible';
  }
  return next;
}

const ALLOWED_PROJECT_STATUSES = new Set(['publicado', 'en curso', 'archivado']);

export function sanitizeHttpUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (raw.length > 500) {
    throw new Error('La URL del proyecto no puede superar 500 caracteres.');
  }
  let parsed;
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

export function sanitizeProjectInput(body, { partial = false } = {}) {
  const next = {};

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
    const rawStatus = String(body.status || 'publicado').trim().toLowerCase();
    next.status = ALLOWED_PROJECT_STATUSES.has(rawStatus) ? rawStatus : 'publicado';
  }

  if (!partial || body.demoUrl !== undefined) {
    next.demoUrl = sanitizeHttpUrl(body.demoUrl);
  }

  return next;
}
