import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import seedSql from './seed.sql?raw';

/**
 * SQLite real en WebAssembly (sql.js) con persistencia en IndexedDB.
 * Cada mutación exporta la base de datos completa y la guarda, de modo que
 * los cambios hechos durante la demo sobreviven a recargas.
 */
const IDB_NAME = 'hospitaldata';
const IDB_STORE = 'sqlite';
const IDB_KEY = 'db-v1';

let db: Database | null = null;

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(): Promise<Uint8Array | null> {
  try {
    const conn = await idb();
    return await new Promise((resolve) => {
      const r = conn.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(IDB_KEY);
      r.onsuccess = () => resolve((r.result as Uint8Array) ?? null);
      r.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbPut(data: Uint8Array | null): Promise<void> {
  try {
    const conn = await idb();
    await new Promise<void>((resolve) => {
      const store = conn.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE);
      const r = data ? store.put(data, IDB_KEY) : store.delete(IDB_KEY);
      r.onsuccess = () => resolve();
      r.onerror = () => resolve();
    });
  } catch {
    /* almacenamiento no disponible (modo privado): la demo sigue en memoria */
  }
}

export async function openDatabase(): Promise<Database> {
  if (db) return db;
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  const saved = await idbGet();
  if (saved) {
    try {
      db = new SQL.Database(saved);
      db.exec('SELECT count(*) FROM expedientes_alta');
      return db;
    } catch {
      db = null;
    }
  }
  db = new SQL.Database();
  db.exec(seedSql);
  await idbPut(db.export());
  return db;
}

export async function resetDatabase(): Promise<void> {
  db?.close();
  db = null;
  await idbPut(null);
  await openDatabase();
}

export function getDb(): Database {
  if (!db) throw new Error('Base de datos no inicializada');
  return db;
}

export function all<T>(sql: string, params: SqlValue[] = []): T[] {
  const stmt = getDb().prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) rows.push(stmt.getAsObject() as T);
  stmt.free();
  return rows;
}

export function one<T>(sql: string, params: SqlValue[] = []): T | undefined {
  return all<T>(sql, params)[0];
}

export function run(sql: string, params: SqlValue[] = []): void {
  getDb().run(sql, params);
}

export function persist(): Promise<void> {
  return idbPut(getDb().export());
}
