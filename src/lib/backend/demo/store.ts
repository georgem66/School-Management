import fs from "node:fs";
import path from "node:path";
import { createSeedData, type DemoDb } from "./seed";

interface DemoGlobal {
  __edumanageDemo?: { file: string; db: DemoDb };
  __edumanageDemoLock?: Promise<unknown>;
}

const globalStore = globalThis as unknown as DemoGlobal;

export function demoDataFile(): string {
  const fromEnv = process.env.DEMO_DATA_FILE?.trim();
  if (fromEnv) {
    return path.isAbsolute(fromEnv)
      ? fromEnv
      : path.join(/* turbopackIgnore: true */ process.cwd(), fromEnv);
  }
  if (process.env.VERCEL) return "/tmp/edumanage-demo.json";
  return path.join(process.cwd(), ".data", "demo-store.json");
}

function persist(file: string, db: DemoDb): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, file);
}

function loadDb(): DemoDb {
  const file = demoDataFile();
  if (globalStore.__edumanageDemo?.file === file) {
    return globalStore.__edumanageDemo.db;
  }
  if (fs.existsSync(file)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as DemoDb;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.schools)) {
        globalStore.__edumanageDemo = { file, db: parsed };
        return parsed;
      }
    } catch (error) {
      console.warn("[demo-store] Could not read store, re-seeding:", error);
    }
  }
  const seeded = createSeedData();
  try {
    persist(file, seeded);
  } catch (error) {
    console.warn("[demo-store] Could not persist store (running in memory):", error);
  }
  globalStore.__edumanageDemo = { file, db: seeded };
  return seeded;
}

/** Read-only access to the in-memory demo database. */
export function readDb(): DemoDb {
  return loadDb();
}

function runExclusive<T>(task: () => Promise<T>): Promise<T> {
  const previous = globalStore.__edumanageDemoLock ?? Promise.resolve();
  const next = previous.then(task, task);
  globalStore.__edumanageDemoLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

/**
 * Atomically mutate a copy of the demo database, persist it, then swap the cache.
 * Serialized per process so concurrent server actions cannot interleave writes.
 */
export async function mutateDb<T>(fn: (db: DemoDb) => T | Promise<T>): Promise<T> {
  return runExclusive(async () => {
    const file = demoDataFile();
    const working = structuredClone(loadDb());
    const result = await fn(working);
    try {
      persist(file, working);
    } catch (error) {
      console.warn("[demo-store] Could not persist store (running in memory):", error);
    }
    globalStore.__edumanageDemo = { file, db: working };
    return result;
  });
}

/** Restores the demo school to its original seeded state. */
export async function resetDemoDb(): Promise<void> {
  return runExclusive(async () => {
    const file = demoDataFile();
    const seeded = createSeedData();
    try {
      persist(file, seeded);
    } catch (error) {
      console.warn("[demo-store] Could not persist reset store:", error);
    }
    globalStore.__edumanageDemo = { file, db: seeded };
  });
}

/** Test helper — clears the in-process cache so the next read reloads from disk. */
export function resetDemoCacheForTests(): void {
  globalStore.__edumanageDemo = undefined;
  globalStore.__edumanageDemoLock = undefined;
}
