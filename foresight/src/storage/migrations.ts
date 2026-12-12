import { SCHEMA_VERSION } from '../domain/defaults';
import type { FinanceData } from '../domain/types';

/**
 * Data-shape migrations, applied to a loaded dataset whose schemaVersion is older than the
 * app's. Each step receives the data at version n and returns version n + 1. None exist yet;
 * add steps here when a model changes, and bump SCHEMA_VERSION.
 */
const STEPS: Record<number, (d: any) => any> = {};

export function migrateData(data: any): FinanceData {
  let d = data;
  let v: number = d.schemaVersion ?? 1;
  while (v < SCHEMA_VERSION) {
    const step = STEPS[v];
    if (!step) throw new Error(`No migration from data schema ${v}`);
    d = step(d);
    v += 1;
    d.schemaVersion = v;
  }
  return d as FinanceData;
}
