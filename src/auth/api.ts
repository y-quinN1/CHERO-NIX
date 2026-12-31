import { handleLocalApiFallback } from './localAccountFallback';

// IMPORTANTE: Toda variable VITE_* se incrusta en el bundle público del navegador.
// Nunca coloques secretos ni llaves privadas en variables VITE_*.
const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/$/, '');

const ALLOW_LOCAL_FALLBACK = import.meta.env.VITE_ENABLE_LOCAL_FALLBACK !== 'false';

export const IS_STATIC_LOCAL_MODE =
  Boolean(import.meta.env.PROD) && !API_BASE && ALLOW_LOCAL_FALLBACK;

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: Record<string, unknown>;
}

export async function api<T = Record<string, unknown>>(
  path: string,
  { method = 'GET', body }: ApiRequestOptions = {},
): Promise<T> {
  if (IS_STATIC_LOCAL_MODE) {
    return (await handleLocalApiFallback(path, { method, body })) as T;
  }

  const url = `${API_BASE}${path}`;
  let res: Response;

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
      return (await handleLocalApiFallback(path, { method, body })) as T;
    }
    throw new Error('No se pudo conectar con el servidor de cuentas.');
  }

  const contentType = String(res.headers.get('content-type') || '').toLowerCase();

  if (!contentType.includes('application/json')) {
    if (ALLOW_LOCAL_FALLBACK) {
      return (await handleLocalApiFallback(path, { method, body })) as T;
    }
    throw new Error('El servidor de cuentas no está disponible en este momento.');
  }

  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!data) {
    if (ALLOW_LOCAL_FALLBACK) {
      return (await handleLocalApiFallback(path, { method, body })) as T;
    }
    throw new Error('No se pudo leer la respuesta del servidor de cuentas.');
  }

  if (!res.ok) {
    throw new Error(data.error || 'No se pudo completar la operación.');
  }
  return data;
}
