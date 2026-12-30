import Dexie, { type Table } from 'dexie';
import { applyV1Migration } from '../migrations/v1';

export const DATABASE_NAME = 'mindslot888';

export class MindslotDatabase extends Dexie {
  experiments!: Table<unknown, string>;
  configs!: Table<unknown, string>;

  constructor(name: string = DATABASE_NAME) {
    super(name);
    applyV1Migration(this);
  }
}

export function createDatabase(name: string = DATABASE_NAME): MindslotDatabase {
  return new MindslotDatabase(name);
}

export const db = createDatabase();

export async function isStorageAvailable(database: MindslotDatabase = db): Promise<boolean> {
  if (typeof globalThis.indexedDB === 'undefined' || globalThis.indexedDB === null) {
    return false;
  }

  try {
    await database.open();
    return true;
  } catch {
    return false;
  }
}

export interface StorageEstimate {
  usage: number;
  quota: number;
  ratio: number;
  isNearLimit: boolean;
}

export async function getStorageEstimate(): Promise<StorageEstimate | null> {
  if (typeof navigator === 'undefined' || typeof navigator.storage?.estimate !== 'function') {
    return null;
  }

  try {
    const estimate = await navigator.storage.estimate();
    const { usage, quota } = estimate;
    if (typeof usage !== 'number' || typeof quota !== 'number' || quota <= 0) {
      return null;
    }

    const ratio = usage / quota;
    return {
      usage,
      quota,
      ratio,
      isNearLimit: ratio >= 0.8,
    };
  } catch {
    return null;
  }
}
