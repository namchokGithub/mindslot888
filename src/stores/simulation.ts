import { create } from 'zustand';
import type {
  ComparisonArmResult,
  FairnessResult,
  PopulationSummary,
  RunSummary,
} from '@/engine';
import type { SimulationProgress } from '@/workers/types';

export type SimulationKind = 'batch' | 'comparison' | 'fairness' | 'population';

export type SimulationResultPayload =
  | { kind: 'batch'; summary: RunSummary }
  | { kind: 'comparison'; results: ComparisonArmResult[] }
  | { kind: 'fairness'; result: FairnessResult }
  | { kind: 'population'; summary: PopulationSummary };

export type SimulationRunState =
  | { status: 'idle' }
  | { status: 'running'; runId: string; kind: SimulationKind; progress: SimulationProgress }
  | { status: 'paused'; runId: string; kind: SimulationKind; progress: SimulationProgress }
  | {
      status: 'done';
      runId: string;
      kind: SimulationKind;
      recordId: string | null;
      result: SimulationResultPayload;
    }
  | { status: 'cancelled'; runId: string }
  | { status: 'error'; runId: string | null; message: string };

export interface SimulationStoreState {
  run: SimulationRunState;
  activeRunId: string | null;
  startRun: (runId: string, kind: SimulationKind, total: number) => void;
  updateProgress: (progress: SimulationProgress) => void;
  markPaused: (runId: string) => void;
  markResumed: (runId: string) => void;
  markDone: (
    runId: string,
    kind: SimulationKind,
    result: SimulationResultPayload,
    recordId: string | null,
  ) => void;
  markCancelled: (runId: string) => void;
  markError: (runId: string | null, message: string) => void;
  reset: () => void;
}

export const useSimulationStore = create<SimulationStoreState>((set, get) => ({
  run: { status: 'idle' },
  activeRunId: null,

  startRun: (runId, kind, total) =>
    set({
      activeRunId: runId,
      run: {
        status: 'running',
        runId,
        kind,
        progress: { runId, completed: 0, total, ratio: 0 },
      },
    }),

  updateProgress: (progress) => {
    const state = get();
    if (state.activeRunId !== progress.runId) {
      return;
    }
    if (state.run.status !== 'running' && state.run.status !== 'paused') {
      return;
    }
    set({
      run: {
        ...state.run,
        progress,
      },
    });
  },

  markPaused: (runId) => {
    const state = get();
    if (state.activeRunId !== runId || state.run.status !== 'running') {
      return;
    }
    set({
      run: {
        status: 'paused',
        runId,
        kind: state.run.kind,
        progress: state.run.progress,
      },
    });
  },

  markResumed: (runId) => {
    const state = get();
    if (state.activeRunId !== runId || state.run.status !== 'paused') {
      return;
    }
    set({
      run: {
        status: 'running',
        runId,
        kind: state.run.kind,
        progress: state.run.progress,
      },
    });
  },

  markDone: (runId, kind, result, recordId) => {
    if (get().activeRunId !== runId) {
      return;
    }
    set({
      activeRunId: null,
      run: {
        status: 'done',
        runId,
        kind,
        recordId,
        result,
      },
    });
  },

  markCancelled: (runId) => {
    if (get().activeRunId !== runId) {
      return;
    }
    set({
      activeRunId: null,
      run: {
        status: 'cancelled',
        runId,
      },
    });
  },

  markError: (runId, message) => {
    const active = get().activeRunId;
    if (runId !== null && active !== null && active !== runId) {
      return;
    }
    set({
      activeRunId: null,
      run: {
        status: 'error',
        runId,
        message,
      },
    });
  },

  reset: () => set({ activeRunId: null, run: { status: 'idle' } }),
}));
