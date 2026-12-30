import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION, SLOT_MODEL_VERSION, runBatch, type ExperimentRecord } from '@/engine';
import {
  createConfigRepository,
  createDatabase,
  createExperimentRepository,
} from '@/storage';

function makeValidRecord(id: string): ExperimentRecord {
  const config = {
    schemaVersion: 1 as const,
    game: { modelId: 'slot' as const, scenarioId: 'slot-standard' as const },
    initialBalance: 100_000,
    wager: 1_000,
    trials: 10,
    seed: 'storage-test',
    stop: { stopWhenDepleted: true },
  };
  return {
    id,
    createdAt: '2026-12-30T04:00:00.000Z',
    title: 'Slot test',
    note: 'Initial note',
    engineVersion: ENGINE_VERSION,
    modelVersion: SLOT_MODEL_VERSION,
    kind: 'batch',
    runs: [{ label: 'Run 1', config, summary: runBatch(config) }],
  };
}

describe('IndexedDB repositories (fake-indexeddb)', () => {
  it('round-trips experiment records, updates metadata, and skips invalid records', async () => {
    const db = createDatabase(`test-repo-${crypto.randomUUID()}`);
    const repo = createExperimentRepository(db);
    const valid = makeValidRecord('exp-1');

    const saveRes = await repo.save(valid);
    expect(saveRes).toEqual({ saved: true, storageUnavailable: false });

    // Inject a corrupted row directly into IndexedDB
    await db.experiments.put({ id: 'corrupt-1', kind: 'batch', broken: true });

    const listed = await repo.list();
    expect(listed.storageUnavailable).toBe(false);
    expect(listed.skippedCount).toBe(1);
    expect(listed.records).toHaveLength(1);
    expect(listed.records[0]!.id).toBe('exp-1');

    const updated = await repo.updateMeta('exp-1', { title: 'Renamed', note: 'Updated note' });
    expect(updated.updated).toBe(true);

    const fetched = await repo.getById('exp-1');
    expect(fetched.record?.title).toBe('Renamed');
    expect(fetched.record?.note).toBe('Updated note');

    const corruptFetch = await repo.getById('corrupt-1');
    expect(corruptFetch.record).toBeNull();
    expect(corruptFetch.invalid).toBe(true);

    const removed = await repo.remove('exp-1');
    expect(removed.deleted).toBe(true);
    await db.delete();
  });

  it('round-trips saved configs and skips corrupted configs', async () => {
    const db = createDatabase(`test-cfg-${crypto.randomUUID()}`);
    const repo = createConfigRepository(db);

    const cfg = {
      id: 'cfg-1',
      name: 'My Slot Setup',
      createdAt: '2026-12-30T04:00:00.000Z',
      config: {
        schemaVersion: 1 as const,
        game: { modelId: 'slot' as const, scenarioId: 'slot-standard' as const },
        initialBalance: 100_000,
        wager: 1_000,
        trials: 1_000,
        seed: 'cfg-seed',
        stop: { stopWhenDepleted: true },
      },
    };

    await repo.save(cfg);
    await db.configs.put({ id: 'bad-cfg', name: 123 });

    const listed = await repo.list();
    expect(listed.skippedCount).toBe(1);
    expect(listed.records).toHaveLength(1);
    expect(listed.records[0]!.name).toBe('My Slot Setup');
    await db.delete();
  });
});
