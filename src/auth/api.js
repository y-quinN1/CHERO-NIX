import { handleLocalApiFallback } from './localAccountFallback';

const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/$/, '');

export async function api(path, { method = 'GET', body } = {}) {
  const url = `${API_BASE}${path}`;
  let res;

  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    // Si el servidor Express no está corriendo (p. ej. hosting estático en AWS Amplify / Netlify),
    // usamos automáticamente el motor sandbox local para que Login, Demo y Mi Perfil funcionen siempre.
    return handleLocalApiFallback(path, { method, body });
  }

  const contentType = String(res.headers.get('content-type') || '').toLowerCase();

  // En hosting estático SPA (_redirects /* /index.html 200), /api/* devuelve text/html o 404/405 sin JSON
  if (!contentType.includes('application/json')) {
    return handleLocalApiFallback(path, { method, body });
  }

  const data = await res.json().catch(() => null);
  if (!data) {
    return handleLocalApiFallback(path, { method, body });
  }

  if (!res.ok) {
    throw new Error(data.error || 'No se pudo completar la operación.');
  }
  return data;
}
