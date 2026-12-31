const POST_TOKENS_KEY = 'cheronix_my_post_tokens';
const VOTER_TOKEN_KEY = 'cheronix_voter_token';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

function generateOpaqueToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  throw new Error('Web Crypto API no disponible para generar token seguro.');
}

function readPostTokensMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(POST_TOKENS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, string>;
  } catch {
    return {};
  }
}

export function getOrCreateVoterToken(): string {
  try {
    const existing = localStorage.getItem(VOTER_TOKEN_KEY)?.trim() || '';
    if (TOKEN_PATTERN.test(existing)) {
      return existing;
    }
    const created = generateOpaqueToken(32);
    localStorage.setItem(VOTER_TOKEN_KEY, created);
    return created;
  } catch {
    return generateOpaqueToken(32);
  }
}

export function savePostDeleteToken(postId: string, deleteToken: string): void {
  if (!postId || !TOKEN_PATTERN.test(deleteToken)) return;
  try {
    const current = readPostTokensMap();
    localStorage.setItem(POST_TOKENS_KEY, JSON.stringify({ ...current, [postId]: deleteToken }));
  } catch {
    // ignore storage errors
  }
}

export function getPostDeleteToken(postId?: string): string {
  if (!postId) return '';
  const token = readPostTokensMap()[postId];
  return typeof token === 'string' && TOKEN_PATTERN.test(token) ? token : '';
}

export function hasPostDeleteToken(postId?: string): boolean {
  return Boolean(getPostDeleteToken(postId));
}

export function removePostDeleteToken(postId?: string): void {
  if (!postId) return;
  try {
    const current = readPostTokensMap();
    if (!(postId in current)) return;
    const next = { ...current };
    delete next[postId];
    localStorage.setItem(POST_TOKENS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}
