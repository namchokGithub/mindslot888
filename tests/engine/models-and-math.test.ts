import { describe, expect, it } from 'vitest';
import {
  SLOT_SYMBOLS,
  classifySlotReels,
  computeTheoreticalMetrics,
  createBatchRunner,
  createLotteryModel,
  createSlotModel,
  createTrialSession,
  runBatch,
  type ExperimentConfig,
  type LotteryBet,
  type SlotScenarioId,
  type SlotSymbol,
} from '@/engine';

describe('Theoretical values and ways', () => {
  it('matches exact RTP, house edge, SD, and frequencies for all four slot scenarios', () => {
    const expected: Record<
      SlotScenarioId,
      { rtp: number; houseEdge: number; sd: number; hit: number; netWin: number }
    > = {
      'slot-standard': {
        rtp: 0.950943,
        houseEdge: 0.049057,
        sd: 6.9065,
        hit: 0.41275,
        netWin: 0.07904,
      },
      'slot-low-return': {
        rtp: 0.882889,
        houseEdge: 0.117111,
        sd: 5.4222,
        hit: 0.41275,
        netWin: 0.07904,
      },
      'slot-low-volatility': {
        rtp: 0.951111,
        houseEdge: 0.048889,
        sd: 2.7207,
        hit: 0.53659,
        netWin: 0.13605,
      },
      'slot-high-volatility': {
        rtp: 0.94812,
        houseEdge: 0.05188,
        sd: 38.4703,
        hit: 0.0556,
        netWin: 0.0556,
      },
    };

    for (const [scenarioId, exp] of Object.entries(expected) as [
      SlotScenarioId,
      (typeof expected)[SlotScenarioId],
    ][]) {
      const model = createSlotModel(scenarioId);
      const dist = model.distribution();
      const totalWays = dist.reduce((sum, d) => sum + d.ways, 0);
      expect(totalWays).toBe(32_768);

      const m = computeTheoreticalMetrics(dist);
      expect(m.rtp).toBeCloseTo(exp.rtp, 6);
      expect(m.houseEdge).toBeCloseTo(exp.houseEdge, 6);
      expect(m.standardDeviation).toBeCloseTo(exp.sd, 4);
      expect(m.hitFrequency).toBeCloseTo(exp.hit, 5);
      expect(m.netWinFrequency).toBeCloseTo(exp.netWin, 5);
    }
  });

  it('matches exact RTP and SD for lottery scenarios across all four bet types', () => {
    const cases: {
      scenarioId: 'lottery-standard' | 'lottery-higher-payout';
      bet: LotteryBet;
      rtp: number;
      sd: number;
    }[] = [
      { scenarioId: 'lottery-standard', bet: { type: 'twoDigit', pick: '37' }, rtp: 0.7, sd: 6.965 },
      {
        scenarioId: 'lottery-standard',
        bet: { type: 'threeStraight', pick: '537' },
        rtp: 0.5,
        sd: 15.803,
      },
      {
        scenarioId: 'lottery-standard',
        bet: { type: 'threeAnyOrder', pick: '123' },
        rtp: 0.6,
        sd: 7.723,
      },
      { scenarioId: 'lottery-standard', bet: { type: 'runDigit', pick: '7' }, rtp: 0.6504, sd: 1.067 },
      {
        scenarioId: 'lottery-higher-payout',
        bet: { type: 'twoDigit', pick: '37' },
        rtp: 0.9,
        sd: 8.955,
      },
      {
        scenarioId: 'lottery-higher-payout',
        bet: { type: 'threeStraight', pick: '537' },
        rtp: 0.8,
        sd: 25.286,
      },
      {
        scenarioId: 'lottery-higher-payout',
        bet: { type: 'threeAnyOrder', pick: '123' },
        rtp: 0.78,
        sd: 10.04,
      },
      {
        scenarioId: 'lottery-higher-payout',
        bet: { type: 'runDigit', pick: '7' },
        rtp: 0.8672,
        sd: 1.422,
      },
    ];

    for (const c of cases) {
      const model = createLotteryModel(c.scenarioId, c.bet);
      const dist = model.distribution();
      const totalWays = dist.reduce((sum, d) => sum + d.ways, 0);
      expect(totalWays).toBe(1_000);
      const m = computeTheoreticalMetrics(dist);
      expect(m.rtp).toBeCloseTo(c.rtp, 4);
      expect(m.standardDeviation).toBeCloseTo(c.sd, 3);
    }
  });
});

describe('Exhaustive classification', () => {
  it('classifies all 343 slot symbol combinations accurately', () => {
    let checked = 0;
    for (const a of SLOT_SYMBOLS) {
      for (const b of SLOT_SYMBOLS) {
        for (const c of SLOT_SYMBOLS) {
          const reels: [SlotSymbol, SlotSymbol, SlotSymbol] = [a, b, c];
          const actual = classifySlotReels(reels);
          const cherries = reels.filter((s) => s === 'CHERRY').length;

          let expected: string;
          if (a === b && b === c && a !== 'BLANK') {
            expected = `${a}3`;
          } else if (cherries === 2) {
            expected = 'CHERRY2';
          } else if (cherries === 1) {
            expected = 'CHERRY1';
          } else {
            expected = 'LOSS';
          }

          expect(actual).toBe(expected);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(343);
  });

  it('classifies all 1,000 lottery draws accurately for every bet type', () => {
    const bets: { bet: LotteryBet; expectedWins: number }[] = [
      { bet: { type: 'twoDigit', pick: '37' }, expectedWins: 10 },
      { bet: { type: 'threeStraight', pick: '537' }, expectedWins: 1 },
      { bet: { type: 'threeAnyOrder', pick: '123' }, expectedWins: 6 },
      { bet: { type: 'runDigit', pick: '7' }, expectedWins: 271 },
    ];

    for (const { bet, expectedWins } of bets) {
      const model = createLotteryModel('lottery-standard', bet);
      let wins = 0;
      for (let n = 0; n < 1_000; n += 1) {
        const draw = n.toString().padStart(3, '0');
        if (model.classify({ modelId: 'lottery', draw }) === 'WIN') {
          wins += 1;
        }
      }
      expect(wins).toBe(expectedWins);
    }
  });
});

describe('Determinism, balance, stop conditions, and statistical convergence', () => {
  it('produces deeply equal results for uninterrupted, chunked, and single-session runs', () => {
    const config: ExperimentConfig = {
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 250,
      seed: 'determinism-check',
      stop: { stopWhenDepleted: false },
    };

    const batchA = runBatch(config);
    const batchB = runBatch(config);
    expect(batchA).toEqual(batchB);

    const chunked = createBatchRunner(config);
    while (!chunked.isDone()) {
      chunked.step(37);
    }
    expect(chunked.getSummary()).toEqual(batchA);

    const session = createTrialSession(config);
    for (let i = 0; i < 250; i += 1) {
      session.nextTrial();
    }
    expect(session.getSummary()).toEqual(batchA);
  });

  it('enforces integer balance and all stop conditions cleanly', () => {
    // 1 trial
    const oneTrial = runBatch({
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 1_000,
      wager: 1_000,
      trials: 1,
      seed: 'mindslot-demo',
      stop: { stopWhenDepleted: true },
    });
    expect(oneTrial.trials).toBe(1);
    expect(Number.isInteger(oneTrial.finalBalance)).toBe(true);
    expect(oneTrial.stopReason).toBe('trialsCompleted');

    // Wager above balance -> immediate depletion, 0 trials
    const aboveBalance = runBatch({
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 500,
      wager: 1_000,
      trials: 10,
      seed: 'mindslot-demo',
      stop: { stopWhenDepleted: true },
    });
    expect(aboveBalance.trials).toBe(0);
    expect(aboveBalance.observedRtp).toBeNull();
    expect(aboveBalance.stopReason).toBe('depleted');

    // Profit target (trial 1 on mindslot-demo wins +2,000 net)
    const profitTarget = runBatch({
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 100,
      seed: 'mindslot-demo',
      stop: { stopWhenDepleted: true, profitTarget: 2_000 },
    });
    expect(profitTarget.trials).toBe(1);
    expect(profitTarget.stopReason).toBe('profitTarget');

    // Loss limit
    const lossLimit = runBatch({
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 1_000,
      seed: 'mindslot-demo',
      stop: { stopWhenDepleted: true, lossLimit: 5_000 },
    });
    expect(lossLimit.stopReason).toBe('lossLimit');
    expect(100_000 - lossLimit.finalBalance).toBeGreaterThanOrEqual(5_000);
  });

  it('converges within 4 standard errors over 1,000,000 trials with fixed seeds', () => {
    const slotModel = createSlotModel('slot-standard');
    const slotMetrics = computeTheoreticalMetrics(slotModel.distribution());
    const slotRun = runBatch({
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 1_000_000,
      seed: 'stat-fixed-seed-slot',
      stop: { stopWhenDepleted: false },
    });
    const slotSe = slotMetrics.standardDeviation / Math.sqrt(1_000_000);
    expect(Math.abs(slotRun.observedRtp! - slotMetrics.rtp)).toBeLessThan(4 * slotSe);

    const lotteryBet: LotteryBet = { type: 'twoDigit', pick: '37' };
    const lotteryModel = createLotteryModel('lottery-standard', lotteryBet);
    const lotteryMetrics = computeTheoreticalMetrics(lotteryModel.distribution());
    const lotteryRun = runBatch({
      schemaVersion: 1,
      game: { modelId: 'lottery', scenarioId: 'lottery-standard', bet: lotteryBet },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 1_000_000,
      seed: 'stat-fixed-seed-lottery',
      stop: { stopWhenDepleted: false },
    });
    const lotterySe = lotteryMetrics.standardDeviation / Math.sqrt(1_000_000);
    expect(Math.abs(lotteryRun.observedRtp! - lotteryMetrics.rtp)).toBeLessThan(4 * lotterySe);
  });
});
