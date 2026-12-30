import type { SavedConfigRecord } from '@/engine';
import { savedConfigRecordSchema } from '@/shared/schemas/domain';
import { db, type MindslotDatabase } from '../database/db';

export interface ConfigListResult {
  records: SavedConfigRecord[];
  skippedCount: number;
  storageUnavailable: boolean;
}

export interface ConfigGetResult {
  record: SavedConfigRecord | null;
  invalid: boolean;
  storageUnavailable: boolean;
}

export interface ConfigSaveResult {
  saved: boolean;
  storageUnavailable: boolean;
}

export interface ConfigRemoveResult {
  deleted: boolean;
  storageUnavailable: boolean;
}

export interface ConfigClearResult {
  cleared: boolean;
  storageUnavailable: boolean;
}

export interface ConfigRepository {
  list(): Promise<ConfigListResult>;
  getById(id: string): Promise<ConfigGetResult>;
  save(record: SavedConfigRecord): Promise<ConfigSaveResult>;
  remove(id: string): Promise<ConfigRemoveResult>;
  clearAll(): Promise<ConfigClearResult>;
}

function compareCreatedAtDesc(a: { createdAt: string }, b: { createdAt: string }): number {
  return b.createdAt.localeCompare(a.createdAt);
}

export function createConfigRepository(database: MindslotDatabase = db): ConfigRepository {
  return {
    async list(): Promise<ConfigListResult> {
      try {
        const rawRows = await database.configs.toArray();
        const records: SavedConfigRecord[] = [];
        let skippedCount = 0;

        for (const row of rawRows) {
          const parsed = savedConfigRecordSchema.safeParse(row);
          if (!parsed.success) {
            skippedCount += 1;
            continue;
          }

          records.push(parsed.data);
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

    async getById(id: string): Promise<ConfigGetResult> {
      try {
        const raw = await database.configs.get(id);
        if (raw === undefined) {
          return {
            record: null,
            invalid: false,
            storageUnavailable: false,
          };
        }

        const parsed = savedConfigRecordSchema.safeParse(raw);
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

    async save(record: SavedConfigRecord): Promise<ConfigSaveResult> {
      const validated = savedConfigRecordSchema.parse(record);

      try {
        await database.configs.put(validated);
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

    async remove(id: string): Promise<ConfigRemoveResult> {
      try {
        const existing = await database.configs.get(id);
        if (existing === undefined) {
          return {
            deleted: false,
            storageUnavailable: false,
          };
        }

        await database.configs.delete(id);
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

    async clearAll(): Promise<ConfigClearResult> {
      try {
        await database.configs.clear();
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

export const configRepository = createConfigRepository();
