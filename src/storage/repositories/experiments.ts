import { z } from 'zod';
import type { ExperimentRecord } from '@/engine';
import { experimentRecordSchema } from '@/shared/schemas/domain';
import { db, type MindslotDatabase } from '../database/db';

export interface ExperimentListFilter {
  kind?: ExperimentRecord['kind'];
  modelId?: 'slot' | 'lottery';
}

export interface ExperimentListResult {
  records: ExperimentRecord[];
  skippedCount: number;
  storageUnavailable: boolean;
}

export interface ExperimentGetResult {
  record: ExperimentRecord | null;
  invalid: boolean;
  storageUnavailable: boolean;
}

export interface ExperimentSaveResult {
  saved: boolean;
  storageUnavailable: boolean;
}

export interface ExperimentUpdateMetaResult {
  updated: boolean;
  storageUnavailable: boolean;
}

export interface ExperimentRemoveResult {
  deleted: boolean;
  storageUnavailable: boolean;
}

export interface ExperimentClearResult {
  cleared: boolean;
  storageUnavailable: boolean;
}

export interface ExperimentMetaPatch {
  title?: string;
  note?: string;
}

export interface ExperimentRepository {
  list(filter?: ExperimentListFilter): Promise<ExperimentListResult>;
  getById(id: string): Promise<ExperimentGetResult>;
  save(record: ExperimentRecord): Promise<ExperimentSaveResult>;
  updateMeta(id: string, patch: ExperimentMetaPatch): Promise<ExperimentUpdateMetaResult>;
  remove(id: string): Promise<ExperimentRemoveResult>;
  clearAll(): Promise<ExperimentClearResult>;
}

const updateMetaPatchSchema = z.object({
  title: z.string().optional(),
  note: z.string().max(2000).optional(),
});

function matchesModelId(record: ExperimentRecord, modelId: 'slot' | 'lottery'): boolean {
  switch (record.kind) {
    case 'single':
    case 'batch':
    case 'comparison':
      return record.runs.some((run) => run.config.game.modelId === modelId);
    case 'population':
      return record.config.game.modelId === modelId;
    case 'fairness': {
      const fairnessModelId = record.config.fairnessId === 'biased-drum' ? 'lottery' : 'slot';
      return fairnessModelId === modelId;
    }
  }
}

function compareCreatedAtDesc(a: { createdAt: string }, b: { createdAt: string }): number {
  return b.createdAt.localeCompare(a.createdAt);
}

export function createExperimentRepository(database: MindslotDatabase = db): ExperimentRepository {
  return {
    async list(filter?: ExperimentListFilter): Promise<ExperimentListResult> {
      try {
        const rawRows = await database.experiments.toArray();
        const records: ExperimentRecord[] = [];
        let skippedCount = 0;

        for (const row of rawRows) {
          const parsed = experimentRecordSchema.safeParse(row);
          if (!parsed.success) {
            skippedCount += 1;
            continue;
          }

          const record = parsed.data;
          if (filter?.kind !== undefined && record.kind !== filter.kind) {
            continue;
          }
          if (filter?.modelId !== undefined && !matchesModelId(record, filter.modelId)) {
            continue;
          }

          records.push(record);
        }

        records.sort(compareCreatedAtDesc);

        return {
          records,
          skippedCount,
          storageUnavailable: false,
        };
      } catch {
        return {
          records: [],
          skippedCount: 0,
          storageUnavailable: true,
        };
      }
    },

    async getById(id: string): Promise<ExperimentGetResult> {
      try {
        const raw = await database.experiments.get(id);
        if (raw === undefined) {
          return {
            record: null,
            invalid: false,
            storageUnavailable: false,
          };
        }

        const parsed = experimentRecordSchema.safeParse(raw);
        if (!parsed.success) {
          return {
            record: null,
            invalid: true,
            storageUnavailable: false,
          };
        }

        return {
          record: parsed.data,
          invalid: false,
          storageUnavailable: false,
        };
      } catch {
        return {
          record: null,
          invalid: false,
          storageUnavailable: true,
        };
      }
    },

    async save(record: ExperimentRecord): Promise<ExperimentSaveResult> {
      const validated = experimentRecordSchema.parse(record);

      try {
        await database.experiments.put(validated);
        return {
          saved: true,
          storageUnavailable: false,
        };
      } catch {
        return {
          saved: false,
          storageUnavailable: true,
        };
      }
    },

    async updateMeta(id: string, patch: ExperimentMetaPatch): Promise<ExperimentUpdateMetaResult> {
      const validatedPatch = updateMetaPatchSchema.parse(patch);

      try {
        const raw = await database.experiments.get(id);
        if (raw === undefined) {
          return {
            updated: false,
            storageUnavailable: false,
          };
        }

        const parsed = experimentRecordSchema.safeParse(raw);
        if (!parsed.success) {
          return {
            updated: false,
            storageUnavailable: false,
          };
        }

        const updatedRecord: ExperimentRecord = {
          ...parsed.data,
          ...(validatedPatch.title !== undefined ? { title: validatedPatch.title } : {}),
          ...(validatedPatch.note !== undefined ? { note: validatedPatch.note } : {}),
        };

        const validatedRecord = experimentRecordSchema.parse(updatedRecord);
        await database.experiments.put(validatedRecord);

        return {
          updated: true,
          storageUnavailable: false,
        };
      } catch {
        return {
          updated: false,
          storageUnavailable: true,
        };
      }
    },

    async remove(id: string): Promise<ExperimentRemoveResult> {
      try {
        const existing = await database.experiments.get(id);
        if (existing === undefined) {
          return {
            deleted: false,
            storageUnavailable: false,
          };
        }

        await database.experiments.delete(id);
        return {
          deleted: true,
          storageUnavailable: false,
        };
      } catch {
        return {
          deleted: false,
          storageUnavailable: true,
        };
      }
    },

    async clearAll(): Promise<ExperimentClearResult> {
      try {
        await database.experiments.clear();
        return {
          cleared: true,
          storageUnavailable: false,
        };
      } catch {
        return {
          cleared: false,
          storageUnavailable: true,
        };
      }
    },
  };
}

export const experimentRepository = createExperimentRepository();
