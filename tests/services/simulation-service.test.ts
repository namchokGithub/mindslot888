import { describe, expect, it, beforeEach } from 'vitest';
import type { ExperimentConfig } from '@/engine';
import { createSimulationService } from '@/services/simulation';
import { createDatabase, createExperimentRepository } from '@/storage';
import { useSimulationStore } from '@/stores/simulation';
import { createSimulationWorkerClient } from '@/workers/client';
import { createSimulationWorkerApi } from '@/workers/simulation.worker';

const SAMPLE_CONFIG: ExperimentConfig = {
  schemaVersion: 1,
  game: { modelId: 'slot', scenarioId: 'slot-standard' },
  initialBalance: 100_000,
  wager: 1_000,
  trials: 35_000,
  seed: 'worker-service-test',
  stop: { stopWhenDepleted: false },
};

describe('Simulation worker service', () => {
  beforeEach(() => {
    useSimulationStore.getState().reset();
  });

  it('reports progress, completes, and saves the experiment record', async () => {
    const db = createDatabase(`test-worker-${crypto.randomUUID()}`);
    const repo = createExperimentRepository(db);
    const workerApi = createSimulationWorkerApi();
    const client = createSimulationWorkerClient(() => ({
      api: workerApi,
      wrapProgress: (fn) => fn,
      terminate: () => {},
    }));

    const service = createSimulationService({ workerClient: client, repository: repo });
    const res = await service.runBatch(SAMPLE_CONFIG, { title: 'Batch Test' });

    expect(res).not.toBeNull();
    expect(res!.summary.trials).toBe(35_000);
    expect(res!.recordId).not.toBeNull();
    expect(useSimulationStore.getState().run.status).toBe('done');

    const listed = await repo.list();
    expect(listed.records).toHaveLength(1);
    expect(listed.records[0]!.id).toBe(res!.recordId);
    await db.delete();
  });

  it('cancels an active run and does not save cancelled runs', async () => {
    const db = createDatabase(`test-cancel-${crypto.randomUUID()}`);
    const repo = createExperimentRepository(db);
    const workerApi = createSimulationWorkerApi();
    const client = createSimulationWorkerClient(() => ({
      api: workerApi,
      wrapProgress: (fn) => fn,
      terminate: () => {},
    }));

    const service = createSimulationService({ workerClient: client, repository: repo });
    const promise = service.runBatch({ ...SAMPLE_CONFIG, trials: 200_000 });
    service.cancel();
    const result = await promise;

    expect(result).toBeNull();
    expect(useSimulationStore.getState().run.status).toBe('cancelled');
    const listed = await repo.list();
    expect(listed.records).toHaveLength(0);
    await db.delete();
  });

  it('ignores stale progress and stale results from an old runId', () => {
    const store = useSimulationStore.getState();
    store.startRun('run-new', 'batch', 10_000);
    store.updateProgress({ runId: 'run-old', completed: 5_000, total: 10_000, ratio: 0.5 });

    const state = useSimulationStore.getState();
    expect(state.run.status).toBe('running');
    if (state.run.status === 'running') {
      expect(state.run.runId).toBe('run-new');
      expect(state.run.progress.completed).toBe(0);
    }

    store.markCancelled('run-old');
    expect(useSimulationStore.getState().run.status).toBe('running');
  });
});
