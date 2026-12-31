import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { startServer } from './index.ts';
import { DEMO_XP, nivelDesdeXp } from './progression.ts';
import type { AuthStore } from './types.ts';

interface ApiCallOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
  clearCookie?: boolean;
}

interface TestContext {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  api: (pathname: string, options?: ApiCallOptions) => Promise<{ res: Response; data: any }>;
  jar: { cookie: string };
  store: AuthStore;
  base: string;
}

async function withServer(fn: (ctx: TestContext) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dp-auth-'));
  const { server, store } = await startServer({
    port: 0,
    dataDir: dir,
    allowDevReset: true,
  });
  const address = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${address.port}`;
  const jar = { cookie: '' };

  async function api(pathname: string, options: ApiCallOptions = {}) {
    const headers: Record<string, string> = { ...(options.headers || {}) };
    if (jar.cookie) headers.cookie = jar.cookie;
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${base}${pathname}`, { ...options, headers });
    const setCookie = res.headers.getSetCookie?.() || [];
    if (setCookie.length) {
      jar.cookie = setCookie.map((c) => c.split(';')[0]).join('; ');
    }
    if (options.clearCookie) jar.cookie = '';
    const data = await res.json().catch(() => ({}));
    return { res, data };
  }

  try {
    await fn({ api, jar, store, base });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await store.persist();
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 30 });
  }
}

void test('registro, sesión, dashboard privado y persistencia', async () => {
  await withServer(async ({ api, store }) => {
    const bad = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'ab', email: 'no', password: '123', displayName: 'A' }),
    });
    assert.equal(bad.res.status, 400);

    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Pixel_Coder',
        email: 'pixel@example.test',
        password: 'arcade90',
        displayName: 'Pixel Coder',
      }),
    });
    assert.equal(reg.res.status, 201);
    assert.equal(reg.data.user.nivel, 1);

    const me = await api('/api/auth/me');
    assert.equal(me.data.user.username, 'Pixel_Coder');

    const dash = await api('/api/dashboard');
    assert.equal(dash.res.status, 200);
    assert.equal(dash.data.user.xp, 0);

    await store.persist();
    const disk = store.get();
    assert.ok(disk.users.some((u) => u.username === 'Pixel_Coder'));
  });
});

void test('login, logout y rutas privadas', async () => {
  await withServer(async ({ api, jar }) => {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Nube_Dev',
        email: 'nube@example.test',
        password: 'nube1234',
        displayName: 'Nube Dev',
      }),
    });
    await api('/api/auth/logout', { method: 'POST' });
    jar.cookie = '';

    const denied = await api('/api/dashboard');
    assert.equal(denied.res.status, 401);

    const login = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: 'nube@example.test', password: 'nube1234' }),
    });
    assert.equal(login.res.status, 200);
    const dash = await api('/api/dashboard');
    assert.equal(dash.res.status, 200);
  });
});

void test('recuperación de contraseña en modo desarrollo', async () => {
  await withServer(async ({ api, jar }) => {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Reset_Dev',
        email: 'reset@example.test',
        password: 'antigua1',
        displayName: 'Reset Dev',
      }),
    });
    await api('/api/auth/logout', { method: 'POST' });
    jar.cookie = '';

    const recover = await api('/api/auth/recover', {
      method: 'POST',
      body: JSON.stringify({ email: 'reset@example.test' }),
    });
    assert.ok(recover.data.devResetToken);

    const reset = await api('/api/auth/reset', {
      method: 'POST',
      body: JSON.stringify({ token: recover.data.devResetToken, password: 'nueva1234' }),
    });
    assert.equal(reset.res.status, 200);

    const login = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: 'Reset_Dev', password: 'nueva1234' }),
    });
    assert.equal(login.res.status, 200);
  });
});

void test('aislamiento de proyectos entre usuarios y denegación de XP arbitraria', async () => {
  await withServer(async ({ api, jar }) => {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Alice_Dev',
        email: 'alice@example.test',
        password: 'alice123',
        displayName: 'Alice',
      }),
    });
    const created = await api('/api/projects', {
      method: 'POST',
      body: JSON.stringify({
        title: 'API Alice',
        description: 'Proyecto de Alice',
        stack: 'Python',
        category: 'Backend',
      }),
    });
    const projectId: string = created.data.project.id;
    assert.equal(created.data.user.xp, 400);

    const grant = await api('/api/xp/grant', {
      method: 'POST',
      body: JSON.stringify({ xp: 99999, nivel: 99 }),
    });
    assert.equal(grant.res.status, 403);

    await api('/api/auth/logout', { method: 'POST' });
    jar.cookie = '';

    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Bob_Dev',
        email: 'bob@example.test',
        password: 'bob12345',
        displayName: 'Bob',
      }),
    });
    const steal = await api(`/api/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Hackeado' }),
    });
    assert.equal(steal.res.status, 403);
  });
});

void test('bloqueo de URLs inseguras y reversión de XP al eliminar proyecto', async () => {
  await withServer(async ({ api }) => {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Sec_Tester',
        email: 'sec@example.test',
        password: 'sec12345',
        displayName: 'Sec Tester',
      }),
    });

    const badUrl = await api('/api/projects', {
      method: 'POST',
      body: JSON.stringify({
        title: 'XSS Test',
        description: 'Intento javascript uri',
        stack: 'JS',
        demoUrl: 'javascript:alert(1)',
      }),
    });
    assert.equal(badUrl.res.status, 400);

    const created = await api('/api/projects', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Proyecto Seguro',
        description: 'URL válida',
        stack: 'Node.js',
        demoUrl: 'https://github.com/chero-nix/seguro',
      }),
    });
    assert.equal(created.res.status, 201);
    assert.equal(created.data.user.xp, 400);

    const removed = await api(`/api/projects/${created.data.project.id}`, { method: 'DELETE' });
    assert.equal(removed.res.status, 200);
    assert.equal(removed.data.user.xp, 0);
  });
});

void test('modo demo nivel 67, catálogo y aislamiento de plantilla', async () => {
  await withServer(async ({ api, store }) => {
    assert.equal(nivelDesdeXp(DEMO_XP), 67);

    const demo = await api('/api/auth/demo', { method: 'POST' });
    assert.equal(demo.res.status, 200);
    assert.equal(demo.data.user.username, 'dummy1');
    assert.equal(demo.data.user.nivel, 67);
    assert.equal(demo.data.user.accountLabel, 'CUENTA DEMO');

    const dash = await api('/api/dashboard');
    assert.ok(dash.data.projects.length >= 12);
    assert.ok(dash.data.achievements.length >= 18);
    assert.ok(dash.data.challenges.length >= 24);
    const cats = new Set((dash.data.projects as Array<{ category: string }>).map((p) => p.category));
    assert.ok(['Full Stack', 'Backend', 'DevOps', 'SecOps', 'AWS'].every((c) => cats.has(c)));

    const pending = (dash.data.challenges as Array<{ id: string; status: string }>).find(
      (c) => c.status === 'pending',
    );
    assert.ok(pending);
    const complete = await api(`/api/challenges/${pending.id}/complete`, { method: 'POST' });
    assert.equal(complete.data.user.xp, DEMO_XP + 150);
    assert.equal(complete.data.user.nivel >= 67, true);

    const again = await api(`/api/challenges/${pending.id}/complete`, { method: 'POST' });
    assert.equal(again.data.user.xp, DEMO_XP + 150);

    const template = store.get().users.find((u) => u.id === 'user_demo_template');
    assert.ok(template);
    assert.equal(template.xp, DEMO_XP);

    const publicProfile = await api('/api/profiles/dummy1');
    assert.equal(publicProfile.data.user.xp, DEMO_XP);
    assert.equal(publicProfile.data.user.nivel, 67);
  });
});
