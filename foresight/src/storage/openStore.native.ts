import * as SQLite from 'expo-sqlite';
import { FinanceStore, SqliteFinanceStore } from './repository';
import type { SqlDatabase } from './sql';

export const STORAGE_DESCRIPTION = 'SQLite database on this device (not encrypted by the app, not synced)';

export async function openStore(): Promise<FinanceStore> {
  const db = await SQLite.openDatabaseAsync('foresight.db');
  const adapter: SqlDatabase = {
    execAsync: (s) => db.execAsync(s),
    runAsync: (s, p) => db.runAsync(s, p),
    getAllAsync: <T,>(s: string, p: (string | number | null)[]) => db.getAllAsync<T>(s, p),
    withTransactionAsync: (task) => db.withTransactionAsync(task),
  };
  const store = new SqliteFinanceStore(adapter);
  await store.init();
  return store;
}
