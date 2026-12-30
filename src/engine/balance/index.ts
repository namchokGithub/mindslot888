import type { MinorUnits, MultiplierX100, StopConditions, StopReason } from '../core/types';

/**
 * Computes exact integer payout in minor units.
 * Wager is a multiple of 100 minor units, so (wager * multiplier) / 100 is exact.
 */
export function computePayout(wager: MinorUnits, multiplier: MultiplierX100): MinorUnits {
  return (wager * multiplier) / 100;
}

export function checkBeforeTrial(
  balance: MinorUnits,
  wager: MinorUnits,
  stop: StopConditions,
): StopReason | null {
  if (stop.stopWhenDepleted && balance < wager) {
    return 'depleted';
  }
  return null;
}

export function checkAfterTrial(
  balance: MinorUnits,
  initialBalance: MinorUnits,
  stop: StopConditions,
): StopReason | null {
  if (stop.profitTarget !== undefined && balance - initialBalance >= stop.profitTarget) {
    return 'profitTarget';
  }
  if (stop.lossLimit !== undefined && initialBalance - balance >= stop.lossLimit) {
    return 'lossLimit';
  }
  return null;
}
