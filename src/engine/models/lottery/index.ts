import type {
  AuditDistributionEntry,
  DistributionEntry,
  GameModel,
  LotteryBet,
  LotteryOutcome,
  LotteryScenarioId,
  MultiplierX100,
} from '../../core/types';
import { LOTTERY_MODEL_VERSION } from '../../core/versions';
import { nextInt } from '../../rng/index';

export type LotteryDetail = { modelId: 'lottery'; draw: string };

export const DEFAULT_LOTTERY_BET: LotteryBet = { type: 'twoDigit', pick: '37' };

export const LOTTERY_PAY_TABLES: Record<
  LotteryScenarioId,
  Record<LotteryBet['type'], MultiplierX100>
> = {
  'lottery-standard': {
    twoDigit: 7000,
    threeStraight: 50000,
    threeAnyOrder: 10000,
    runDigit: 240,
  },
  'lottery-higher-payout': {
    twoDigit: 9000,
    threeStraight: 80000,
    threeAnyOrder: 13000,
    runDigit: 320,
  },
};

export const UNIFORM_DIGIT_WEIGHTS: readonly number[] = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
export const BIASED_DRUM_UNITS_WEIGHTS: readonly number[] = [14, 14, 14, 14, 14, 6, 6, 6, 6, 6];

function buildDigitLookup(weights: readonly number[]): string[] {
  const lookup: string[] = [];
  for (let digit = 0; digit < weights.length; digit += 1) {
    const count = weights[digit]!;
    const label = String(digit);
    for (let i = 0; i < count; i += 1) {
      lookup.push(label);
    }
  }
  return lookup;
}

function computeLotteryWinWays(
  bet: LotteryBet,
  unitsWeights: readonly number[],
  unitsTotal: number,
): { winWays: number; totalWays: number } {
  const totalWays = 100 * unitsTotal;

  switch (bet.type) {
    case 'twoDigit': {
      const unitsDigit = Number(bet.pick[1]);
      const winWays = 10 * (unitsWeights[unitsDigit] ?? 0);
      return { winWays, totalWays };
    }
    case 'threeStraight': {
      const unitsDigit = Number(bet.pick[2]);
      const winWays = unitsWeights[unitsDigit] ?? 0;
      return { winWays, totalWays };
    }
    case 'threeAnyOrder': {
      const d0 = Number(bet.pick[0]);
      const d1 = Number(bet.pick[1]);
      const d2 = Number(bet.pick[2]);
      const winWays =
        2 * ((unitsWeights[d0] ?? 0) + (unitsWeights[d1] ?? 0) + (unitsWeights[d2] ?? 0));
      return { winWays, totalWays };
    }
    case 'runDigit': {
      const digit = Number(bet.pick[0]);
      const weight = unitsWeights[digit] ?? 0;
      const lossWays = 81 * (unitsTotal - weight);
      return { winWays: totalWays - lossWays, totalWays };
    }
  }
}

export function classifyLotteryDraw(draw: string, bet: LotteryBet): LotteryOutcome {
  switch (bet.type) {
    case 'twoDigit':
      return draw[1] === bet.pick[0] && draw[2] === bet.pick[1] ? 'WIN' : 'LOSS';
    case 'threeStraight':
      return draw === bet.pick ? 'WIN' : 'LOSS';
    case 'threeAnyOrder': {
      const d0 = draw[0]!;
      const d1 = draw[1]!;
      const d2 = draw[2]!;
      if (d0 === d1 || d0 === d2 || d1 === d2) {
        return 'LOSS';
      }
      const p0 = bet.pick[0]!;
      const p1 = bet.pick[1]!;
      const p2 = bet.pick[2]!;
      const match0 = d0 === p0 || d0 === p1 || d0 === p2;
      const match1 = d1 === p0 || d1 === p1 || d1 === p2;
      const match2 = d2 === p0 || d2 === p1 || d2 === p2;
      return match0 && match1 && match2 ? 'WIN' : 'LOSS';
    }
    case 'runDigit': {
      const p = bet.pick[0]!;
      return draw[0] === p || draw[1] === p || draw[2] === p ? 'WIN' : 'LOSS';
    }
  }
}

export function createCustomLotteryModel(
  id: string,
  scenarioId: LotteryScenarioId,
  bet: LotteryBet,
  unitsWeights: readonly number[] = UNIFORM_DIGIT_WEIGHTS,
): GameModel<LotteryOutcome, LotteryDetail> {
  const multiplier = LOTTERY_PAY_TABLES[scenarioId][bet.type];
  const unitsLookup = buildDigitLookup(unitsWeights);
  const unitsTotal = unitsLookup.length;
  const { winWays, totalWays } = computeLotteryWinWays(bet, unitsWeights, unitsTotal);

  const dist: DistributionEntry<LotteryOutcome>[] = [
    { outcome: 'WIN', ways: winWays, multiplier },
    { outcome: 'LOSS', ways: totalWays - winWays, multiplier: 0 },
  ];

  const auditDist: AuditDistributionEntry[] = unitsWeights.map((ways, digit) => ({
    key: String(digit),
    ways,
  }));

  return {
    id,
    version: LOTTERY_MODEL_VERSION,
    distribution(): DistributionEntry<LotteryOutcome>[] {
      return dist.map((entry) => ({ ...entry }));
    },
    draw(rng: () => number): LotteryDetail {
      const d0 = String(nextInt(rng, 10));
      const d1 = String(nextInt(rng, 10));
      const d2 = unitsLookup[nextInt(rng, unitsTotal)]!;
      return { modelId: 'lottery', draw: `${d0}${d1}${d2}` };
    },
    classify(detail: LotteryDetail): LotteryOutcome {
      return classifyLotteryDraw(detail.draw, bet);
    },
    auditDistribution(): AuditDistributionEntry[] {
      return auditDist.map((entry) => ({ ...entry }));
    },
    auditKey(detail: LotteryDetail): string {
      return detail.draw[2]!;
    },
  };
}

export function createLotteryModel(
  scenarioId: LotteryScenarioId,
  bet: LotteryBet,
): GameModel<LotteryOutcome, LotteryDetail> {
  return createCustomLotteryModel(scenarioId, scenarioId, bet, UNIFORM_DIGIT_WEIGHTS);
}
