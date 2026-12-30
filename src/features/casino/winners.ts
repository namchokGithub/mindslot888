import { LOTTERY_PAY_TABLES, createSlotModel, type MinorUnits } from '@/engine';
import { CASINO_GAMES, WAGER_STEPS, type CasinoGame } from './games';

export interface SimulatedWinner {
  id: number;
  player: string;
  game: CasinoGame;
  amount: MinorUnits;
}

const LETTERS = 'abcdefghijkmnprstuvwxyz';
const MIN_MULTIPLIER_X100 = 200;

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

/** Picks one of the wins of a game, as often as its published odds pay it. */
function drawWinMultiplier(game: CasinoGame): number {
  if (game.kind === 'lottery') return LOTTERY_PAY_TABLES[game.scenarioId].twoDigit;
  const wins = createSlotModel(game.scenarioId)
    .distribution()
    .filter((entry) => entry.multiplier >= MIN_MULTIPLIER_X100);
  let ticket = Math.random() * wins.reduce((sum, entry) => sum + entry.ways, 0);
  for (const entry of wins) {
    ticket -= entry.ways;
    if (ticket < 0) return entry.multiplier;
  }
  return MIN_MULTIPLIER_X100;
}

let nextId = 1;

/** Makes one invented player. The page must label the list as simulated. */
export function createSimulatedWinner(): SimulatedWinner {
  const game = pick(CASINO_GAMES);
  return {
    id: nextId++,
    player: `${pick([...LETTERS])}${pick([...LETTERS])}****${Math.floor(Math.random() * 90 + 10)}`,
    game,
    amount: Math.round((pick(WAGER_STEPS) * drawWinMultiplier(game)) / 100),
  };
}
