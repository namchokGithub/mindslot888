import type { GameModel, GameSelection, TrialDetail } from './types';
import { createSlotModel } from '../models/slot/index';
import { createLotteryModel } from '../models/lottery/index';
import { LOTTERY_MODEL_VERSION, SLOT_MODEL_VERSION } from './versions';

export type ModelFactory = (game: GameSelection) => GameModel<string, TrialDetail>;

interface RegisteredModel {
  version: string;
  create: ModelFactory;
}

const modelRegistry: Record<GameSelection['modelId'], RegisteredModel> = {
  slot: {
    version: SLOT_MODEL_VERSION,
    create: (game) => {
      if (game.modelId !== 'slot') {
        throw new Error(`Expected slot selection, got ${game.modelId}`);
      }
      return createSlotModel(game.scenarioId);
    },
  },
  lottery: {
    version: LOTTERY_MODEL_VERSION,
    create: (game) => {
      if (game.modelId !== 'lottery') {
        throw new Error(`Expected lottery selection, got ${game.modelId}`);
      }
      return createLotteryModel(game.scenarioId, game.bet);
    },
  },
};

export function createModelForSelection(game: GameSelection): GameModel<string, TrialDetail> {
  return modelRegistry[game.modelId].create(game);
}

export function getModelVersion(game: GameSelection): string {
  return modelRegistry[game.modelId].version;
}

export function getModelVersionById(modelId: GameSelection['modelId']): string {
  return modelRegistry[modelId].version;
}
