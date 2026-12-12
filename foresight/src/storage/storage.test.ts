import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { SqliteFinanceStore, KeyValueFinanceStore } from './repository';
import type { SqlDatabase } from './sql';
import { buildDemoData } from '../domain/demo';
import { emptyData } from '../domain/defaults';
import { accountBalances } from '../domain/balances';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');

/** Wrap Node's built-in SQLite in the async interface expo-sqlite exposes. */
function nodeDb(): SqlDatabase {
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (s) => void db.exec(s),
    runAsync: async (s, p) => db.prepare(s).run(...p),
    getAllAsync: async (s, p) => db.prepare(s).all(...p) as any,
    withTransactionAsync: async (task) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

const TODAY = '2027-03-10';

describe('SQLite persistence', () => {
  it('migrates, saves and reloads a workspace exactly', async () => {
    const store = new SqliteFinanceStore(nodeDb());
    await store.init();
    await store.init(); // idempotent
    const demo = buildDemoData(TODAY);
    await store.replace(demo);
    await store.setActiveWorkspace('demo');
    const loaded = (await store.load('demo'))!;
    expect(await store.getActiveWorkspace()).toBe('demo');
    expect(loaded.transactions.length).toBe(demo.transactions.length);
    expect(accountBalances(loaded)).toEqual(accountBalances(demo));
    expect(loaded.prefs).toEqual(demo.prefs);
    expect(JSON.stringify(loaded.goals)).toBe(JSON.stringify(demo.goals));
  });

  it('persists row-level diffs: inserts, updates and deletes', async () => {
    const store = new SqliteFinanceStore(nodeDb());
    await store.init();
    const a = buildDemoData(TODAY);
    await store.replace(a);
    const b = { ...a, accounts: a.accounts.map((x, i) => (i === 0 ? { ...x, name: 'Renamed' } : x)), transactions: a.transactions.slice(1), prefs: { ...a.prefs, minReserve: 99900 } };
    await store.saveDiff(a, b);
    const loaded = (await store.load('demo'))!;
    expect(loaded.accounts.find((x) => x.id === a.accounts[0].id)!.name).toBe('Renamed');
    expect(loaded.transactions.length).toBe(a.transactions.length - 1);
    expect(loaded.prefs.minReserve).toBe(99900);
  });

  it('keeps demo and personal data isolated', async () => {
    const store = new SqliteFinanceStore(nodeDb());
    await store.init();
    await store.replace(buildDemoData(TODAY));
    const personal = emptyData('personal', TODAY);
    personal.accounts.push({ ...buildDemoData(TODAY).accounts[0], id: 'mine', name: 'My account' });
    await store.replace(personal);
    await store.clear('personal');
    expect(await store.load('personal')).toBeNull();
    expect((await store.load('demo'))!.accounts.length).toBe(7);
  });

  it('rolls back a failed transaction', async () => {
    const db = nodeDb();
    const store = new SqliteFinanceStore(db);
    await store.init();
    await store.replace(buildDemoData(TODAY));
    await expect(db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM accounts WHERE workspace = ?', ['demo']);
      throw new Error('boom');
    })).rejects.toThrow('boom');
    expect((await store.load('demo'))!.accounts.length).toBe(7);
  });
});

describe('key-value persistence (web preview)', () => {
  it('round-trips', async () => {
    const m = new Map<string, string>();
    const store = new KeyValueFinanceStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) });
    const d = buildDemoData(TODAY);
    await store.replace(d);
    expect((await store.load('demo'))!.transactions.length).toBe(d.transactions.length);
    await store.clear('demo');
    expect(await store.load('demo')).toBeNull();
  });
});
