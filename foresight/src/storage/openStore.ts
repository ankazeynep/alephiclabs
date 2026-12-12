import { FinanceStore, KeyValue, KeyValueFinanceStore } from './repository';

export const STORAGE_DESCRIPTION = 'Browser storage (web preview only; local storage when the browser allows it, otherwise kept in memory until the page closes; not encrypted, not synced)';

const memory = new Map<string, string>();
const fallback: KeyValue = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
};

/** localStorage if usable; sandboxed frames and private modes can block or throw on access. */
function browserStorage(): KeyValue | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const ls = window.localStorage;
    ls.setItem('__foresight_probe', '1');
    ls.removeItem('__foresight_probe');
    return ls;
  } catch {
    return null;
  }
}

/** Web preview: browser localStorage. Native builds use SQLite (openStore.native.ts). */
export async function openStore(): Promise<FinanceStore> {
  const store = new KeyValueFinanceStore(browserStorage() ?? fallback);
  await store.init();
  return store;
}
