import { create } from 'zustand';
import type { PurchaseInput } from '../domain/types';

/**
 * The purchase being edited in the simulator, shared by the input, result and strategy
 * screens. It lives only in memory until the user saves it as a simulation.
 */
interface DraftState {
  input: PurchaseInput | null;
  /** Saved simulation being edited, if any. */
  simulationId: string | null;
  set(input: PurchaseInput, simulationId?: string | null): void;
  patch(p: Partial<PurchaseInput>): void;
  clear(): void;
}

export const useDraft = create<DraftState>((set, get) => ({
  input: null,
  simulationId: null,
  set(input, simulationId = null) {
    set({ input, simulationId });
  },
  patch(p) {
    const cur = get().input;
    if (cur) set({ input: { ...cur, ...p } });
  },
  clear() {
    set({ input: null, simulationId: null });
  },
}));
