import { COLLECTIONS, CollectionName } from '../domain/types';

/** Version of the SQLite layout. Each migration moves the database up by one version. */
export const DB_VERSION = 1;

export interface Migration {
  version: number;
  description: string;
  statements: string[];
}

const collectionTable = (name: CollectionName) =>
  `CREATE TABLE IF NOT EXISTS ${name} (
    workspace TEXT NOT NULL,
    id TEXT NOT NULL,
    data TEXT NOT NULL,
    sort_key TEXT,
    position INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (workspace, id)
  )`;

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    description: 'Initial layout: one table per collection, partitioned by workspace (demo / personal).',
    statements: [
      'CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
      'CREATE TABLE IF NOT EXISTS workspaces (workspace TEXT PRIMARY KEY NOT NULL, prefs TEXT NOT NULL, meta TEXT NOT NULL, schema_version INTEGER NOT NULL, updated_at TEXT NOT NULL)',
      ...COLLECTIONS.map(collectionTable),
      'CREATE INDEX IF NOT EXISTS transactions_by_date ON transactions (workspace, sort_key)',
    ],
  },
];

/** Column used for ordering/filtering in SQL (not used by calculations). */
export function sortKeyFor(collection: CollectionName, item: any): string | null {
  if (collection === 'transactions') return item.date ?? null;
  if (collection === 'forecastSnapshots') return item.startDate ?? null;
  if (collection === 'netWorthSnapshots') return item.date ?? null;
  if (collection === 'budgets') return item.period ?? null;
  return null;
}
