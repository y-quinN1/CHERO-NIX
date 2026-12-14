import { handleLocalApiFallback } from './localAccountFallback';

// IMPORTANTE: Toda variable VITE_* se incrusta en el bundle público del navegador.
// Nunca coloques secretos ni llaves privadas en variables VITE_*.
const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/$/, '');

// El sandbox local solo se permite si se habilita explícitamente para despliegues estáticos de demostración.
const ALLOW_LOCAL_FALLBACK = import.meta.env.VITE_ENABLE_LOCAL_FALLBACK === 'true';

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
    if (ALLOW_LOCAL_FALLBACK) {
      return handleLocalApiFallback(path, { method, body });
    }
    throw new Error('No se pudo conectar con el servidor de cuentas.');
  }

  const contentType = String(res.headers.get('content-type') || '').toLowerCase();

  if (!contentType.includes('application/json')) {
    if (ALLOW_LOCAL_FALLBACK) {
      return handleLocalApiFallback(path, { method, body });
    }
    throw new Error('Respuesta inválida del servidor de cuentas (se esperaba JSON).');
  }

  const data = await res.json().catch(() => null);
  if (!data) {
    if (ALLOW_LOCAL_FALLBACK) {
      return handleLocalApiFallback(path, { method, body });
    }
    throw new Error('No se pudo leer la respuesta del servidor de cuentas.');
  }

  if (!res.ok) {
    throw new Error(data.error || 'No se pudo completar la operación.');
  }
  return data;
}
