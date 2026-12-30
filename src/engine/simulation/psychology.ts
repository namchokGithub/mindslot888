import { computePayout } from '../balance/index';
import { createModelForSelection } from '../core/registry';
import type {
  GameSelection,
  LotteryBet,
  MinorUnits,
  MultiplierX100,
  SlotScenarioId,
  TrialDetail,
} from '../core/types';
import { createRng } from '../rng/index';

export interface LossChasingStep {
  trial: number;
  outcome: string;
  multiplier: MultiplierX100;
  wager: MinorUnits;
  payout: MinorUnits;
  net: MinorUnits;
  balanceAfter: MinorUnits;
}

export interface LossChasingComparison {
  flat: {
    steps: LossChasingStep[];
    finalBalance: MinorUnits;
    maxDrawdown: MinorUnits;
    largestWager: MinorUnits;
    totalWagered: MinorUnits;
    totalPaid: MinorUnits;
  };
  doubling: {
    steps: LossChasingStep[];
    finalBalance: MinorUnits;
    maxDrawdown: MinorUnits;
    largestWager: MinorUnits;
    totalWagered: MinorUnits;
    totalPaid: MinorUnits;
  };
}

/**
 * Generates a fixed sequence of outcomes from the engine and compares flat wagering
 * against doubling after any net loss (including partial return) over the exact same outcomes.
 */
export function runLossChasingComparison(params: {
  scenarioId?: SlotScenarioId;
  seed: string;
  initialBalance: MinorUnits;
  startingWager: MinorUnits;
  trials: number;
}): LossChasingComparison {
  const selection: GameSelection = {
    modelId: 'slot',
    scenarioId: params.scenarioId ?? 'slot-standard',
  };
  const model = createModelForSelection(selection);
  const rng = createRng(params.seed, 0);
  const multipliers: Record<string, MultiplierX100> = {};
  for (const entry of model.distribution()) {
    multipliers[entry.outcome] = entry.multiplier;
  }

  const outcomes: { outcome: string; multiplier: MultiplierX100 }[] = [];
  for (let i = 0; i < params.trials; i += 1) {
    const detail = model.draw(rng);
    const outcome = model.classify(detail);
    outcomes.push({ outcome, multiplier: multipliers[outcome] ?? 0 });
  }

  function simulatePolicy(mode: 'flat' | 'doubling') {
    let balance = params.initialBalance;
    let peak = params.initialBalance;
    let maxDrawdown = 0;
    let wager = params.startingWager;
    let largestWager = 0;
    let totalWagered = 0;
    let totalPaid = 0;
    const steps: LossChasingStep[] = [];

    for (let i = 0; i < outcomes.length; i += 1) {
      const cappedWager = Math.min(wager, Math.floor(balance / 100) * 100);
      if (cappedWager <= 0) {
        break;
      }

      const { outcome, multiplier } = outcomes[i]!;
      const payout = computePayout(cappedWager, multiplier);
      const net = payout - cappedWager;
      balance += net;
      if (balance > peak) peak = balance;
      const dd = peak - balance;
      if (dd > maxDrawdown) maxDrawdown = dd;

      totalWagered += cappedWager;
      totalPaid += payout;
      if (cappedWager > largestWager) largestWager = cappedWager;

      steps.push({
        trial: i + 1,
        outcome,
        multiplier,
        wager: cappedWager,
        payout,
        net,
        balanceAfter: balance,
      });

      if (mode === 'doubling') {
        if (net < 0) {
          wager = cappedWager * 2;
        } else if (net > 0) {
          wager = params.startingWager;
        }
        // net === 0 keeps the current wager
      }
    }

    return {
      steps,
      finalBalance: balance,
      maxDrawdown,
      largestWager,
      totalWagered,
      totalPaid,
    };
  }

  return {
    flat: simulatePolicy('flat'),
    doubling: simulatePolicy('doubling'),
  };
}

export interface GamblersFallacyStats {
  totalTrials: number;
  streaksOfFiveFound: number;
  nextTrialNetWins: number;
  nextTrialHits: number;
  nextTrialNetWinRate: number;
  nextTrialHitRate: number;
}

/**
 * Measures outcomes immediately following streaks of 5 consecutive total losses.
 */
export function runGamblersFallacyDemo(seed: string, totalTrials = 50_000): GamblersFallacyStats {
  const model = createModelForSelection({ modelId: 'slot', scenarioId: 'slot-standard' });
  const rng = createRng(seed, 0);
  const multipliers: Record<string, MultiplierX100> = {};
  for (const entry of model.distribution()) {
    multipliers[entry.outcome] = entry.multiplier;
  }

  let consecutiveLosses = 0;
  let streaksOfFiveFound = 0;
  let nextTrialNetWins = 0;
  let nextTrialHits = 0;

  for (let i = 0; i < totalTrials; i += 1) {
    const detail = model.draw(rng);
    const outcome = model.classify(detail);
    const mult = multipliers[outcome] ?? 0;

    if (consecutiveLosses >= 5) {
      streaksOfFiveFound += 1;
      if (mult > 100) nextTrialNetWins += 1;
      if (mult > 0) nextTrialHits += 1;
    }

    if (mult === 0) {
      consecutiveLosses += 1;
    } else {
      consecutiveLosses = 0;
    }
  }

  return {
    totalTrials,
    streaksOfFiveFound,
    nextTrialNetWins,
    nextTrialHits,
    nextTrialNetWinRate: streaksOfFiveFound > 0 ? nextTrialNetWins / streaksOfFiveFound : 0,
    nextTrialHitRate: streaksOfFiveFound > 0 ? nextTrialHits / streaksOfFiveFound : 0,
  };
}

export interface IllusionOfControlResult {
  trials: number;
  userPick: string;
  randomPick: string;
  userWins: number;
  randomWins: number;
  userObservedRtp: number;
  randomObservedRtp: number;
}

/**
 * Compares a user's chosen 2-digit lottery number against a random 2-digit pick over 100,000 draws.
 */
export function runIllusionOfControlDemo(
  userPick: string,
  seed: string,
  trials = 100_000,
): IllusionOfControlResult {
  const cleanUserPick = /^\d{2}$/.test(userPick) ? userPick : '37';
  const pickRng = createRng(`${seed}/pick`, 0);
  const randomNum = Math.floor(pickRng() * 100);
  const randomPick = randomNum.toString().padStart(2, '0');

  const userBet: LotteryBet = { type: 'twoDigit', pick: cleanUserPick };
  const randomBet: LotteryBet = { type: 'twoDigit', pick: randomPick };
  const userModel = createModelForSelection({
    modelId: 'lottery',
    scenarioId: 'lottery-standard',
    bet: userBet,
  });
  const randomModel = createModelForSelection({
    modelId: 'lottery',
    scenarioId: 'lottery-standard',
    bet: randomBet,
  });

  const drawRng = createRng(seed, 0);
  let userWins = 0;
  let randomWins = 0;

  for (let i = 0; i < trials; i += 1) {
    const detail: TrialDetail = userModel.draw(drawRng);
    if (userModel.classify(detail) === 'WIN') userWins += 1;
    if (randomModel.classify(detail) === 'WIN') randomWins += 1;
  }

  return {
    trials,
    userPick: cleanUserPick,
    randomPick,
    userWins,
    randomWins,
    userObservedRtp: (userWins * 70) / trials,
    randomObservedRtp: (randomWins * 70) / trials,
  };
}
