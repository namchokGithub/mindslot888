import {
  LOTTERY_PAY_TABLES,
  SLOT_PAY_TABLES,
  SLOT_SCENARIOS,
  computeTheoreticalMetrics,
  createLotteryModel,
  createSlotModel,
  DEFAULT_LOTTERY_BET,
  type MinorUnits,
} from '@/engine';
import { GAME_CATALOG, gamePath, type LotteryEntry, type SlotEntry } from './catalog';

interface GameFacts {
  path: string;
  maxMultiplier: number;
  /** RTP of the game. For the lottery, it is the RTP of the default bet type. */
  rtp: number;
}

export type SlotGame = SlotEntry & GameFacts;
export type LotteryGame = LotteryEntry & GameFacts;
export type CasinoGame = SlotGame | LotteryGame;

export const CASINO_GAMES: readonly CasinoGame[] = GAME_CATALOG.map((entry) => {
  const isSlot = entry.kind === 'slot';
  const multipliers = isSlot
    ? SLOT_PAY_TABLES[SLOT_SCENARIOS[entry.scenarioId].payTable]
    : LOTTERY_PAY_TABLES[entry.scenarioId];
  const model = isSlot
    ? createSlotModel(entry.scenarioId)
    : createLotteryModel(entry.scenarioId, DEFAULT_LOTTERY_BET);
  return {
    ...entry,
    path: gamePath(entry),
    maxMultiplier: Math.max(...Object.values(multipliers)) / 100,
    rtp: computeTheoreticalMetrics(model.distribution()).rtp,
  };
});

export function getCasinoGame(id: string | undefined): CasinoGame | undefined {
  return CASINO_GAMES.find((game) => game.id === id);
}

/** Wagers that a player can choose, in minor units. */
export const WAGER_STEPS: readonly MinorUnits[] = [
  1_00, 5_00, 10_00, 25_00, 50_00, 100_00, 250_00, 500_00, 1_000_00,
];
