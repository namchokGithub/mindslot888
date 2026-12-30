import {
  ENGINE_VERSION,
  FAIRNESS_SCENARIOS,
  createTrialSession,
  getModelVersion,
  getModelVersionById,
  type ComparisonArm,
  type ComparisonArmResult,
  type ExperimentConfig,
  type ExperimentRecord,
  type FairnessConfig,
  type FairnessResult,
  type PopulationSummary,
  type RunSummary,
  type TrialSession,
} from '@/engine';
import { experimentConfigSchema, fairnessConfigSchema } from '@/shared/schemas/domain';
import { experimentRepository, type ExperimentRepository } from '@/storage';
import { useSimulationStore, type SimulationStoreState } from '@/stores/simulation';
import { defaultWorkerClient, type SimulationWorkerClient } from '@/workers/client';

export interface SimulationServiceDeps {
  workerClient?: SimulationWorkerClient;
  repository?: ExperimentRepository;
  getStore?: () => SimulationStoreState;
}

export function generateDefaultSeed(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createSimulationService(deps: SimulationServiceDeps = {}) {
  const workerClient = deps.workerClient ?? defaultWorkerClient;
  const repository = deps.repository ?? experimentRepository;
  const getStore = deps.getStore ?? (() => useSimulationStore.getState());

  workerClient.onCrash((message) => {
    const store = getStore();
    store.markError(store.activeRunId, message);
  });

  function cancelActiveIfNeeded(): void {
    const activeRunId = getStore().activeRunId;
    if (activeRunId) {
      const handle = workerClient.getHandle();
      void handle.api.cancel(activeRunId);
      getStore().markCancelled(activeRunId);
    }
  }

  function nextRunId(): string {
    return crypto.randomUUID();
  }

  return {
    createSingleTrialSession(config: ExperimentConfig): TrialSession {
      const validated = experimentConfigSchema.parse(config);
      return createTrialSession(validated);
    },

    async saveSingleTrialSession(
      config: ExperimentConfig,
      session: TrialSession,
      title: string,
    ): Promise<{ record: ExperimentRecord; saved: boolean; storageUnavailable: boolean }> {
      const validated = experimentConfigSchema.parse(config);
      const trialsRun = session.getTrialsRun();
      const savedConfig: ExperimentConfig = {
        ...validated,
        trials: Math.max(1, trialsRun),
      };
      const record: ExperimentRecord = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        title,
        note: '',
        engineVersion: ENGINE_VERSION,
        modelVersion: getModelVersion(validated.game),
        kind: 'single',
        runs: [
          {
            label: title,
            config: savedConfig,
            summary: session.getSummary(),
          },
        ],
      };
      const res = await repository.save(record);
      return { record, saved: res.saved, storageUnavailable: res.storageUnavailable };
    },

    async runBatch(
      config: ExperimentConfig,
      options: { title?: string; autoSave?: boolean } = {},
    ): Promise<{ runId: string; summary: RunSummary; recordId: string | null } | null> {
      const validated = experimentConfigSchema.parse(config);
      cancelActiveIfNeeded();

      const runId = nextRunId();
      getStore().startRun(runId, 'batch', validated.trials);

      try {
        const handle = workerClient.getHandle();
        const onProgress = handle.wrapProgress((progress) => {
          getStore().updateProgress(progress);
        });
        const outcome = await handle.api.runBatch(runId, validated, onProgress);

        if (getStore().activeRunId !== runId) {
          return null;
        }
        if (outcome.status === 'cancelled') {
          getStore().markCancelled(runId);
          return null;
        }

        let recordId: string | null = null;
        if (options.autoSave !== false) {
          const title = options.title ?? `${validated.game.scenarioId} (${validated.trials})`;
          const record: ExperimentRecord = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            title,
            note: '',
            engineVersion: ENGINE_VERSION,
            modelVersion: getModelVersion(validated.game),
            kind: 'batch',
            runs: [{ label: title, config: validated, summary: outcome.data }],
          };
          const saved = await repository.save(record);
          if (saved.saved) {
            recordId = record.id;
          }
        }

        getStore().markDone(runId, 'batch', { kind: 'batch', summary: outcome.data }, recordId);
        return { runId, summary: outcome.data, recordId };
      } catch (err) {
        workerClient.resetOnCrash();
        const message = err instanceof Error ? err.message : 'Simulation worker error';
        getStore().markError(runId, message);
        return null;
      }
    },

    async runComparison(
      arms: ComparisonArm[],
      options: { title?: string; autoSave?: boolean } = {},
    ): Promise<{ runId: string; results: ComparisonArmResult[]; recordId: string | null } | null> {
      if (arms.length === 0) {
        throw new Error('Comparison requires at least one arm');
      }
      const validatedArms = arms.map((arm) => ({
        label: arm.label,
        config: experimentConfigSchema.parse(arm.config),
      }));
      cancelActiveIfNeeded();

      const total = validatedArms.reduce((sum, arm) => sum + arm.config.trials, 0);
      const runId = nextRunId();
      getStore().startRun(runId, 'comparison', total);

      try {
        const handle = workerClient.getHandle();
        const onProgress = handle.wrapProgress((progress) => {
          getStore().updateProgress(progress);
        });
        const outcome = await handle.api.runComparison(runId, validatedArms, onProgress);

        if (getStore().activeRunId !== runId) {
          return null;
        }
        if (outcome.status === 'cancelled') {
          getStore().markCancelled(runId);
          return null;
        }

        let recordId: string | null = null;
        if (options.autoSave !== false) {
          const title = options.title ?? 'Comparison';
          const record: ExperimentRecord = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            title,
            note: '',
            engineVersion: ENGINE_VERSION,
            modelVersion: getModelVersion(validatedArms[0]!.config.game),
            kind: 'comparison',
            runs: outcome.data,
          };
          const saved = await repository.save(record);
          if (saved.saved) {
            recordId = record.id;
          }
        }

        getStore().markDone(
          runId,
          'comparison',
          { kind: 'comparison', results: outcome.data },
          recordId,
        );
        return { runId, results: outcome.data, recordId };
      } catch (err) {
        workerClient.resetOnCrash();
        const message = err instanceof Error ? err.message : 'Simulation worker error';
        getStore().markError(runId, message);
        return null;
      }
    },

    async runFairness(
      config: FairnessConfig,
      options: { title?: string; autoSave?: boolean } = {},
    ): Promise<{ runId: string; result: FairnessResult; recordId: string | null } | null> {
      const validated = fairnessConfigSchema.parse(config);
      cancelActiveIfNeeded();

      const runId = nextRunId();
      getStore().startRun(runId, 'fairness', validated.trials * 2);

      try {
        const handle = workerClient.getHandle();
        const onProgress = handle.wrapProgress((progress) => {
          getStore().updateProgress(progress);
        });
        const outcome = await handle.api.runFairness(runId, validated, onProgress);

        if (getStore().activeRunId !== runId) {
          return null;
        }
        if (outcome.status === 'cancelled') {
          getStore().markCancelled(runId);
          return null;
        }

        let recordId: string | null = null;
        if (options.autoSave !== false) {
          const scenario = FAIRNESS_SCENARIOS[validated.fairnessId];
          const title = options.title ?? `Fairness: ${validated.fairnessId}`;
          const record: ExperimentRecord = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            title,
            note: '',
            engineVersion: ENGINE_VERSION,
            modelVersion: getModelVersionById(scenario.modelId),
            kind: 'fairness',
            config: validated,
            result: outcome.data,
          };
          const saved = await repository.save(record);
          if (saved.saved) {
            recordId = record.id;
          }
        }

        getStore().markDone(runId, 'fairness', { kind: 'fairness', result: outcome.data }, recordId);
        return { runId, result: outcome.data, recordId };
      } catch (err) {
        workerClient.resetOnCrash();
        const message = err instanceof Error ? err.message : 'Simulation worker error';
        getStore().markError(runId, message);
        return null;
      }
    },

    async runPopulation(
      config: ExperimentConfig,
      players: number,
      options: { title?: string; autoSave?: boolean } = {},
    ): Promise<{ runId: string; summary: PopulationSummary; recordId: string | null } | null> {
      const validated = experimentConfigSchema.parse(config);
      if (!Number.isInteger(players) || players < 1 || players > 10_000) {
        throw new Error('players must be an integer between 1 and 10,000');
      }
      cancelActiveIfNeeded();

      const runId = nextRunId();
      getStore().startRun(runId, 'population', validated.trials * players);

      try {
        const handle = workerClient.getHandle();
        const onProgress = handle.wrapProgress((progress) => {
          getStore().updateProgress(progress);
        });
        const outcome = await handle.api.runPopulation(runId, validated, players, onProgress);

        if (getStore().activeRunId !== runId) {
          return null;
        }
        if (outcome.status === 'cancelled') {
          getStore().markCancelled(runId);
          return null;
        }

        let recordId: string | null = null;
        if (options.autoSave !== false) {
          const title = options.title ?? `Population (${players} x ${validated.trials})`;
          const record: ExperimentRecord = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            title,
            note: '',
            engineVersion: ENGINE_VERSION,
            modelVersion: getModelVersion(validated.game),
            kind: 'population',
            config: validated,
            players,
            summary: outcome.data,
          };
          const saved = await repository.save(record);
          if (saved.saved) {
            recordId = record.id;
          }
        }

        getStore().markDone(
          runId,
          'population',
          { kind: 'population', summary: outcome.data },
          recordId,
        );
        return { runId, summary: outcome.data, recordId };
      } catch (err) {
        workerClient.resetOnCrash();
        const message = err instanceof Error ? err.message : 'Simulation worker error';
        getStore().markError(runId, message);
        return null;
      }
    },

    pause(): void {
      const activeRunId = getStore().activeRunId;
      if (!activeRunId) {
        return;
      }
      void workerClient.getHandle().api.pause(activeRunId);
      getStore().markPaused(activeRunId);
    },

    resume(): void {
      const activeRunId = getStore().activeRunId;
      if (!activeRunId) {
        return;
      }
      void workerClient.getHandle().api.resume(activeRunId);
      getStore().markResumed(activeRunId);
    },

    cancel(): void {
      cancelActiveIfNeeded();
    },
  };
}

export const simulationService = createSimulationService();
