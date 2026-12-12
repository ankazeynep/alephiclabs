import { FinanceStore, KeyValue, KeyValueFinanceStore } from './repository';

export const STORAGE_DESCRIPTION = 'Browser local storage (web preview only; not encrypted, not synced)';

const memory = new Map<string, string>();
const fallback: KeyValue = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
};

/** Web preview: browser localStorage. Native builds use SQLite (openStore.native.ts). */
export async function openStore(): Promise<FinanceStore> {
  const ls = typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  const store = new KeyValueFinanceStore(ls ?? fallback);
  await store.init();
  return store;
}
