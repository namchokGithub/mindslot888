import type Dexie from 'dexie';

export const V1_SCHEMA = {
  experiments: 'id, createdAt, kind',
  configs: 'id, createdAt',
} as const;

export function applyV1Migration(database: Dexie): void {
  database.version(1).stores(V1_SCHEMA);
}
