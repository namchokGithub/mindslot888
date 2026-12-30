import type { GameSelection, MinorUnits, TrialSession } from '@/engine';
import { generateDefaultSeed, simulationService } from './simulation';

export const casinoService = {
  /**
   * Starts a run of rounds with fixed, published odds and a new random seed. The play site keeps
   * the balance itself, so the balance of this session is not used.
   */
  createGameSession(game: GameSelection, wager: MinorUnits): TrialSession {
    return simulationService.createSingleTrialSession({
      schemaVersion: 1,
      game,
      initialBalance: 1_000_00,
      wager,
      trials: 1_000_000,
      seed: generateDefaultSeed(),
      stop: { stopWhenDepleted: false },
    });
  },
};
