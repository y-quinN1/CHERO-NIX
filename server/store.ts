import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import type { AuthStore, LocalDatabase } from './types.ts';

const emptyDb = (): LocalDatabase => ({
  users: [],
  sessions: [],
  projects: [],
  achievements: [],
  challenges: [],
  xpEvents: [],
  activity: [],
  passwordResets: [],
});

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function getErrorCode(err: unknown): string | undefined {
  if (err && typeof err === 'object' && 'code' in err) {
    return String((err as { code?: unknown }).code);
  }
  return undefined;
}

export function createStore(dataDir: string): AuthStore {
  const filePath = path.join(dataDir, 'db.json');
  let db: LocalDatabase = emptyDb();
  let writeQueue: Promise<void> = Promise.resolve();

  async function load(): Promise<void> {
    await mkdir(dataDir, { recursive: true });
    try {
      const raw = await readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
      db = { ...emptyDb(), ...parsed };
    } catch (err) {
      if (getErrorCode(err) !== 'ENOENT') throw err;
      db = emptyDb();
      await persist();
    }
  }

  async function persist(): Promise<void> {
    await mkdir(dataDir, { recursive: true });
    const payload = JSON.stringify(db, null, 2);
    const tmp = `${filePath}.${process.pid}.${randomUUID().slice(0, 8)}.tmp`;
    try {
      await writeFile(tmp, payload, 'utf8');
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          await rename(tmp, filePath);
          return;
        } catch (err) {
          const code = getErrorCode(err);
          if ((code === 'EPERM' || code === 'EBUSY') && attempt < 2) {
            await delay(25);
            continue;
          }
          if (code === 'EPERM' || code === 'EBUSY') {
            await writeFile(filePath, payload, 'utf8');
            return;
          }
          throw err;
        }
      }
    } finally {
      await unlink(tmp).catch(() => {});
    }
  }

  function enqueueWrite(): Promise<void> {
    writeQueue = writeQueue.then(persist).catch((err: unknown) => {
      if (getErrorCode(err) !== 'ENOENT') {
        console.error('No se pudo persistir la base local:', err);
      }
    });
    return writeQueue;
  }

  return {
    filePath,
    load,
    persist: enqueueWrite,
    get() {
      return db;
    },
    mutate<T>(fn: (state: LocalDatabase) => T): T {
      const result = fn(db);
      void enqueueWrite();
      return result;
    },
  };
}
