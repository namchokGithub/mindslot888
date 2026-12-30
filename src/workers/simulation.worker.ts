import '@/shared/schemas/zod-setup';
import * as Comlink from 'comlink';
import {
  createBatchRunner,
  createComparisonRunner,
  createFairnessRunner,
  createPopulationRunner,
  type ComparisonArm,
  type ComparisonArmResult,
  type ExperimentConfig,
  type FairnessConfig,
  type FairnessResult,
  type PopulationSummary,
  type RunSummary,
} from '@/engine';
import type { ProgressCallback, SimulationWorkerApi, WorkerRunOutcome } from './types';

const CHUNK_SIZE = 10_000;
const PROGRESS_INTERVAL_MS = 100;

interface RunControl {
  paused: boolean;
  cancelled: boolean;
  resumeResolvers: (() => void)[];
}

function yieldMacrotask(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export function createSimulationWorkerApi(): SimulationWorkerApi {
  const controls = new Map<string, RunControl>();

  function getOrCreateControl(runId: string): RunControl {
    const existing = controls.get(runId);
    if (existing) {
      return existing;
    }
    const control: RunControl = {
      paused: false,
      cancelled: false,
      resumeResolvers: [],
    };
    controls.set(runId, control);
    return control;
  }

  function wakeResolvers(control: RunControl): void {
    const resolvers = control.resumeResolvers.splice(0, control.resumeResolvers.length);
    for (const resolve of resolvers) {
      resolve();
    }
  }

  async function waitWhilePaused(control: RunControl): Promise<void> {
    while (control.paused && !control.cancelled) {
      await new Promise<void>((resolve) => {
        control.resumeResolvers.push(resolve);
      });
    }
  }

  async function runChunked<T>(
    runId: string,
    stepFn: (chunkSize: number) => { done: boolean; completed: number; total: number },
    getResult: () => T,
    onProgress: ProgressCallback,
  ): Promise<WorkerRunOutcome<T>> {
    const control = getOrCreateControl(runId);
    let lastReportTime = 0;

    try {
      while (true) {
        if (control.cancelled) {
          return { status: 'cancelled', runId };
        }

        if (control.paused) {
          await waitWhilePaused(control);
          if (control.cancelled) {
            return { status: 'cancelled', runId };
          }
        }

        const step = stepFn(CHUNK_SIZE);
        const now = Date.now();
        if (step.done || now - lastReportTime >= PROGRESS_INTERVAL_MS) {
          lastReportTime = now;
          const ratio = step.total > 0 ? Math.min(1, step.completed / step.total) : 1;
          onProgress({
            runId,
            completed: step.completed,
            total: step.total,
            ratio,
          });
        }

        if (step.done) {
          if (control.cancelled) {
            return { status: 'cancelled', runId };
          }
          return { status: 'completed', runId, data: getResult() };
        }

        await yieldMacrotask();
      }
    } finally {
      controls.delete(runId);
    }
  }

  return {
    runBatch(
      runId: string,
      config: ExperimentConfig,
      onProgress: ProgressCallback,
    ): Promise<WorkerRunOutcome<RunSummary>> {
      const runner = createBatchRunner(config);
      return runChunked(
        runId,
        (chunk) => {
          const res = runner.step(chunk);
          return { done: res.done, completed: res.trialsRun, total: res.totalTrials };
        },
        () => runner.getSummary(),
        onProgress,
      );
    },

    runComparison(
      runId: string,
      arms: ComparisonArm[],
      onProgress: ProgressCallback,
    ): Promise<WorkerRunOutcome<ComparisonArmResult[]>> {
      const runner = createComparisonRunner(arms);
      return runChunked(
        runId,
        (chunk) => {
          const res = runner.step(chunk);
          return { done: res.done, completed: res.trialsRun, total: res.totalTrials };
        },
        () => runner.getResults(),
        onProgress,
      );
    },

    runFairness(
      runId: string,
      config: FairnessConfig,
      onProgress: ProgressCallback,
    ): Promise<WorkerRunOutcome<FairnessResult>> {
      const runner = createFairnessRunner(config);
      return runChunked(
        runId,
        (chunk) => {
          const res = runner.step(chunk);
          return { done: res.done, completed: res.trialsRun, total: res.totalTrials };
        },
        () => runner.getResult(),
        onProgress,
      );
    },

    runPopulation(
      runId: string,
      config: ExperimentConfig,
      players: number,
      onProgress: ProgressCallback,
    ): Promise<WorkerRunOutcome<PopulationSummary>> {
      const runner = createPopulationRunner(config, players);
      return runChunked(
        runId,
        (chunk) => {
          const res = runner.step(chunk);
          return { done: res.done, completed: res.trialsRun, total: res.totalTrials };
        },
        () => runner.getSummary(),
        onProgress,
      );
    },

    pause(runId: string): void {
      const control = controls.get(runId);
      if (control && !control.cancelled) {
        control.paused = true;
      }
    },

    resume(runId: string): void {
      const control = controls.get(runId);
      if (control && control.paused) {
        control.paused = false;
        wakeResolvers(control);
      }
    },

    cancel(runId: string): void {
      const control = getOrCreateControl(runId);
      control.cancelled = true;
      control.paused = false;
      wakeResolvers(control);
    },
  };
}

// Expose via Comlink when running inside a Web Worker context
if (
  typeof self !== 'undefined' &&
  typeof window === 'undefined' &&
  typeof self.postMessage === 'function'
) {
  Comlink.expose(createSimulationWorkerApi());
}
