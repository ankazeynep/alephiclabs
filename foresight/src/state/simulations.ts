import { memo } from './derived';
import { evaluatePurchase } from '../domain/purchase';
import type { FinanceData, PurchaseSimulation } from '../domain/types';

/**
 * The dataset without the scheduled payments a committed simulation created, so a purchase
 * that is already in the plan is not counted twice when it is re-evaluated.
 */
export function dataExcludingSimulation(data: FinanceData, simId: string | null | undefined): FinanceData {
  if (!simId || !data.transactions.some((t) => t.link?.kind === 'simulation' && t.link.sourceId === simId)) return data;
  return memo(data, `without:${simId}`, () => ({ ...data, transactions: data.transactions.filter((t) => !(t.link?.kind === 'simulation' && t.link.sourceId === simId)) }));
}

export function liveInput(sim: PurchaseSimulation, today: string) {
  return sim.input.date < today ? { ...sim.input, date: today, firstPaymentDate: null } : sim.input;
}

/** A saved simulation re-evaluated against today's data (an uncommitted past date moves to today). */
export function simulationVerdict(data: FinanceData, sim: PurchaseSimulation, today: string) {
  return memo(data, `sim:${sim.id}:${sim.updatedAt}:${today}`, () => evaluatePurchase(dataExcludingSimulation(data, sim.id), liveInput(sim, today), { today, fast: true }));
}
