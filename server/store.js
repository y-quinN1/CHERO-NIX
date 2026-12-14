import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

const emptyDb = () => ({
  users: [],
  sessions: [],
  projects: [],
  achievements: [],
  challenges: [],
  xpEvents: [],
  activity: [],
  passwordResets: [],
});

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createStore(dataDir) {
  const filePath = path.join(dataDir, 'db.json');
  let db = emptyDb();
  let writeQueue = Promise.resolve();

  async function load() {
    await mkdir(dataDir, { recursive: true });
    try {
      const raw = await readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      db = { ...emptyDb(), ...parsed };
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      db = emptyDb();
      await persist();
    }
  }

  async function persist() {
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
          if ((err.code === 'EPERM' || err.code === 'EBUSY') && attempt < 2) {
            await delay(25);
            continue;
          }
          if (err.code === 'EPERM' || err.code === 'EBUSY') {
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

  function enqueueWrite() {
    writeQueue = writeQueue.then(persist).catch((err) => {
      if (err?.code !== 'ENOENT') {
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
    mutate(fn) {
      const result = fn(db);
      enqueueWrite();
      return result;
    },
  };
}
