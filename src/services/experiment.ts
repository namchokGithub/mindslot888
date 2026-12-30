import type { ExperimentRecord, SavedConfigRecord } from '@/engine';
import {
  configRepository,
  experimentRepository,
  getStorageEstimate,
  isStorageAvailable,
  type ConfigListResult,
  type ExperimentListFilter,
  type ExperimentListResult,
  type ExperimentMetaPatch,
  type StorageEstimate,
} from '@/storage';
import { useCasinoStore } from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';

export interface StorageStatus {
  available: boolean;
  estimate: StorageEstimate | null;
}

export const experimentService = {
  listExperiments(filter?: ExperimentListFilter): Promise<ExperimentListResult> {
    return experimentRepository.list(filter);
  },

  getExperiment(id: string) {
    return experimentRepository.getById(id);
  },

  saveExperiment(record: ExperimentRecord) {
    return experimentRepository.save(record);
  },

  updateExperimentMeta(id: string, patch: ExperimentMetaPatch) {
    return experimentRepository.updateMeta(id, patch);
  },

  deleteExperiment(id: string) {
    return experimentRepository.remove(id);
  },

  clearHistory() {
    return experimentRepository.clearAll();
  },

  listSavedConfigs(): Promise<ConfigListResult> {
    return configRepository.list();
  },

  saveConfig(record: SavedConfigRecord) {
    return configRepository.save(record);
  },

  deleteConfig(id: string) {
    return configRepository.remove(id);
  },

  async resetAllData(): Promise<{ storageUnavailable: boolean }> {
    const [expRes, cfgRes] = await Promise.all([
      experimentRepository.clearAll(),
      configRepository.clearAll(),
    ]);
    useSettingsStore.getState().resetSettings();
    useCasinoStore.getState().resetCasino();
    return { storageUnavailable: expRes.storageUnavailable || cfgRes.storageUnavailable };
  },

  async getStorageStatus(): Promise<StorageStatus> {
    const [available, estimate] = await Promise.all([
      isStorageAvailable(),
      getStorageEstimate(),
    ]);
    return { available, estimate };
  },
};
