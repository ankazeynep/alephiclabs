import { emptyData } from '../domain/defaults';
import { COLLECTIONS, CollectionName, FinanceData, Workspace } from '../domain/types';
import { migrateData } from './migrations';
import { DB_VERSION, MIGRATIONS, sortKeyFor } from './schema';
import type { SqlDatabase } from './sql';

/**
 * Persistence for the financial dataset. Calculations never touch storage: the app loads a
 * workspace into memory, the domain layer computes from it, and changes are written back as
 * row-level upserts and deletes.
 *
 * Demo and personal data live in separate partitions of the same tables (column `workspace`),
 * so clearing one never affects the other.
 *
 * This is plain local storage on the device. It is not encrypted by the app, not tied to an
 * account and not synchronised anywhere.
 */
export interface FinanceStore {
  init(): Promise<void>;
  getActiveWorkspace(): Promise<Workspace | null>;
  setActiveWorkspace(ws: Workspace | null): Promise<void>;
  load(ws: Workspace): Promise<FinanceData | null>;
  /** Persist the difference between two versions of a workspace. */
  saveDiff(prev: FinanceData | null, next: FinanceData): Promise<void>;
  replace(data: FinanceData): Promise<void>;
  clear(ws: Workspace): Promise<void>;
  hasWorkspace(ws: Workspace): Promise<boolean>;
}

export class SqliteFinanceStore implements FinanceStore {
  constructor(private db: SqlDatabase) {}

  async init(): Promise<void> {
    await this.db.execAsync('PRAGMA journal_mode = WAL');
    await this.db.execAsync('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)');
    const rows = await this.db.getAllAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', ['db_version']);
    const current = rows.length ? Number(rows[0].value) : 0;
    for (const m of MIGRATIONS) {
      if (m.version <= current) continue;
      await this.db.withTransactionAsync(async () => {
        for (const s of m.statements) await this.db.execAsync(s);
        await this.db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', ['db_version', String(m.version)]);
      });
    }
    if (current > DB_VERSION) throw new Error('This database was created by a newer version of the app.');
  }

  async getActiveWorkspace(): Promise<Workspace | null> {
    const rows = await this.db.getAllAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', ['active_workspace']);
    const v = rows[0]?.value;
    return v === 'demo' || v === 'personal' ? v : null;
  }

  async setActiveWorkspace(ws: Workspace | null): Promise<void> {
    if (ws) await this.db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', ['active_workspace', ws]);
    else await this.db.runAsync('DELETE FROM meta WHERE key = ?', ['active_workspace']);
  }

  async hasWorkspace(ws: Workspace): Promise<boolean> {
    const rows = await this.db.getAllAsync<{ n: number }>('SELECT COUNT(*) AS n FROM workspaces WHERE workspace = ?', [ws]);
    return (rows[0]?.n ?? 0) > 0;
  }

  async load(ws: Workspace): Promise<FinanceData | null> {
    const head = await this.db.getAllAsync<{ prefs: string; meta: string; schema_version: number }>('SELECT prefs, meta, schema_version FROM workspaces WHERE workspace = ?', [ws]);
    if (!head.length) return null;
    const base = emptyData(ws, new Date().toISOString().slice(0, 10));
    const data: any = { ...base, schemaVersion: head[0].schema_version, workspace: ws, prefs: { ...base.prefs, ...JSON.parse(head[0].prefs) }, meta: JSON.parse(head[0].meta) };
    for (const c of COLLECTIONS) {
      const rows = await this.db.getAllAsync<{ data: string }>(`SELECT data FROM ${c} WHERE workspace = ? ORDER BY position, id`, [ws]);
      data[c] = rows.map((r) => JSON.parse(r.data));
    }
    return migrateData(data);
  }

  private async writeHead(d: FinanceData) {
    await this.db.runAsync('INSERT OR REPLACE INTO workspaces (workspace, prefs, meta, schema_version, updated_at) VALUES (?, ?, ?, ?, ?)', [d.workspace, JSON.stringify(d.prefs), JSON.stringify(d.meta), d.schemaVersion, new Date().toISOString()]);
  }

  private async upsert(ws: Workspace, c: CollectionName, item: { id: string }, position: number) {
    await this.db.runAsync(`INSERT OR REPLACE INTO ${c} (workspace, id, data, sort_key, position, updated_at) VALUES (?, ?, ?, ?, ?, ?)`, [ws, item.id, JSON.stringify(item), sortKeyFor(c, item), position, new Date().toISOString()]);
  }

  async saveDiff(prev: FinanceData | null, next: FinanceData): Promise<void> {
    if (!prev || prev.workspace !== next.workspace) return this.replace(next);
    const ws = next.workspace;
    await this.db.withTransactionAsync(async () => {
      if (prev.prefs !== next.prefs || prev.meta !== next.meta || prev.schemaVersion !== next.schemaVersion) await this.writeHead(next);
      for (const c of COLLECTIONS) {
        const a = prev[c] as { id: string }[];
        const b = next[c] as { id: string }[];
        if (a === b) continue;
        const before = new Map(a.map((x) => [x.id, x]));
        const after = new Set<string>();
        const prevIndex = new Map(a.map((x, i) => [x.id, i]));
        for (let i = 0; i < b.length; i++) {
          const item = b[i];
          after.add(item.id);
          if (before.get(item.id) !== item || prevIndex.get(item.id) !== i) await this.upsert(ws, c, item, i);
        }
        for (const id of before.keys()) if (!after.has(id)) await this.db.runAsync(`DELETE FROM ${c} WHERE workspace = ? AND id = ?`, [ws, id]);
      }
    });
  }

  async replace(data: FinanceData): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const c of COLLECTIONS) await this.db.runAsync(`DELETE FROM ${c} WHERE workspace = ?`, [data.workspace]);
      await this.writeHead(data);
      for (const c of COLLECTIONS) {
        const items = data[c] as { id: string }[];
        for (let i = 0; i < items.length; i++) await this.upsert(data.workspace, c, items[i], i);
      }
    });
  }

  async clear(ws: Workspace): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const c of COLLECTIONS) await this.db.runAsync(`DELETE FROM ${c} WHERE workspace = ?`, [ws]);
      await this.db.runAsync('DELETE FROM workspaces WHERE workspace = ?', [ws]);
    });
  }
}

/** Key-value persistence (one JSON document per workspace). Used for the web preview. */
export interface KeyValue {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
  removeItem(key: string): void | Promise<void>;
}

export class KeyValueFinanceStore implements FinanceStore {
  constructor(private kv: KeyValue, private prefix = 'foresight') {}
  async init() {}
  async getActiveWorkspace(): Promise<Workspace | null> {
    const v = await this.kv.getItem(`${this.prefix}:active`);
    return v === 'demo' || v === 'personal' ? v : null;
  }
  async setActiveWorkspace(ws: Workspace | null) {
    if (ws) await this.kv.setItem(`${this.prefix}:active`, ws);
    else await this.kv.removeItem(`${this.prefix}:active`);
  }
  async hasWorkspace(ws: Workspace) {
    return (await this.kv.getItem(`${this.prefix}:ws:${ws}`)) != null;
  }
  async load(ws: Workspace) {
    const raw = await this.kv.getItem(`${this.prefix}:ws:${ws}`);
    return raw ? migrateData(JSON.parse(raw)) : null;
  }
  async saveDiff(_prev: FinanceData | null, next: FinanceData) {
    await this.replace(next);
  }
  async replace(data: FinanceData) {
    await this.kv.setItem(`${this.prefix}:ws:${data.workspace}`, JSON.stringify(data));
  }
  async clear(ws: Workspace) {
    await this.kv.removeItem(`${this.prefix}:ws:${ws}`);
  }
}
