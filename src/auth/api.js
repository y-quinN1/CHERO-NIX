import { handleLocalApiFallback } from './localAccountFallback';

// IMPORTANTE: Toda variable VITE_* se incrusta en el bundle público del navegador.
// Nunca coloques secretos ni llaves privadas en variables VITE_*.
const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/$/, '');

// Fallback local en navegador habilitado por defecto para despliegues estáticos (ej. AWS Amplify sin Express).
// Solo se desactiva si VITE_ENABLE_LOCAL_FALLBACK se fija explícitamente en "false".
const ALLOW_LOCAL_FALLBACK = import.meta.env.VITE_ENABLE_LOCAL_FALLBACK !== 'false';

// En producción estática sin VITE_API_BASE_URL no existe servidor Express en /api/*:
// enruta directamente a localStorage sin esperar respuestas HTML ni exigir cookies HttpOnly.
export const IS_STATIC_LOCAL_MODE = import.meta.env.PROD && !API_BASE && ALLOW_LOCAL_FALLBACK;

export async function api(path, { method = 'GET', body } = {}) {
  if (IS_STATIC_LOCAL_MODE) {
    return handleLocalApiFallback(path, { method, body });
  }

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
    throw new Error('El servidor de cuentas no está disponible en este momento.');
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
