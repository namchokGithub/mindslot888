import { describe, expect, it } from 'vitest';
import {
  createRng,
  createTrialSession,
  runBatch,
  runPopulation,
  type ExperimentConfig,
} from '@/engine';

const BASE_SLOT_CONFIG: ExperimentConfig = {
  schemaVersion: 1,
  game: { modelId: 'slot', scenarioId: 'slot-standard' },
  initialBalance: 100_000,
  wager: 1_000,
  trials: 1_000,
  seed: 'mindslot-demo',
  stop: { stopWhenDepleted: false },
};

describe('Golden values (CONTEXT.md section 8.4)', () => {
  it('matches raw alea generator sequence for mindslot-demo/0', () => {
    const rng = createRng('mindslot-demo', 0);
    expect(rng()).toBe(0.7047716956585646);
    expect(rng()).toBe(0.6803573169745505);
    expect(rng()).toBe(0.06201760075055063);
  });

  it('matches first five slot-standard trials', () => {
    const session = createTrialSession({ ...BASE_SLOT_CONFIG, trials: 5 });
    const expected = [
      { reels: ['CHERRY', 'CHERRY', 'SEVEN'], outcome: 'CHERRY2', payout: 3000 },
      { reels: ['BLANK', 'BLANK', 'GEM'], outcome: 'LOSS', payout: 0 },
      { reels: ['CLOVER', 'GEM', 'BLANK'], outcome: 'LOSS', payout: 0 },
      { reels: ['GEM', 'CHERRY', 'BLANK'], outcome: 'CHERRY1', payout: 500 },
      { reels: ['CHERRY', 'CLOVER', 'BELL'], outcome: 'CHERRY1', payout: 500 },
    ];

    for (const exp of expected) {
      const trial = session.nextTrial();
      expect(trial).not.toBeNull();
      expect(trial!.detail).toEqual({ modelId: 'slot', reels: exp.reels });
      expect(trial!.outcome).toBe(exp.outcome);
      expect(trial!.payout).toBe(exp.payout);
    }
  });

  it('matches 1,000 trials of slot-standard with stopWhenDepleted: false', () => {
    const summary = runBatch(BASE_SLOT_CONFIG);
    expect(summary.trials).toBe(1_000);
    expect(summary.finalBalance).toBe(20_500);
    expect(summary.totalPaid).toBe(920_500);
    expect(summary.maxDrawdown).toBe(157_000);
    expect(summary.stopReason).toBe('trialsCompleted');
    expect([
      summary.outcomeCounts.SEVEN3,
      summary.outcomeCounts.CROWN3,
      summary.outcomeCounts.BELL3,
      summary.outcomeCounts.GEM3,
      summary.outcomeCounts.CLOVER3,
      summary.outcomeCounts.CHERRY3,
      summary.outcomeCounts.CHERRY2,
      summary.outcomeCounts.CHERRY1,
      summary.outcomeCounts.LOSS,
    ]).toEqual([0, 0, 3, 5, 7, 5, 67, 327, 586]);
  });

  it('matches 1,000 trials of slot-standard with stopWhenDepleted: true', () => {
    const summary = runBatch({
      ...BASE_SLOT_CONFIG,
      stop: { stopWhenDepleted: true },
    });
    expect(summary.trials).toBe(180);
    expect(summary.stopReason).toBe('depleted');
    expect(summary.finalBalance).toBe(500);
    expect(summary.totalPaid).toBe(80_500);
    expect(summary.maxDrawdown).toBe(101_500);
  });

  it('matches 1,000,000 trials observed RTP across all four slot scenarios', () => {
    const expected: Record<
      'slot-standard' | 'slot-low-return' | 'slot-low-volatility' | 'slot-high-volatility',
      number
    > = {
      'slot-standard': 0.942339,
      'slot-low-return': 0.876849,
      'slot-low-volatility': 0.947937,
      'slot-high-volatility': 0.906762,
    };

    for (const [scenarioId, expectedRtp] of Object.entries(expected) as [
      keyof typeof expected,
      number,
    ][]) {
      const summary = runBatch({
        ...BASE_SLOT_CONFIG,
        game: { modelId: 'slot', scenarioId },
        trials: 1_000_000,
      });
      expect(summary.observedRtp).not.toBeNull();
      expect(summary.observedRtp!).toBeCloseTo(expectedRtp, 6);
    }
  });

  it('matches first ten lottery draws and payout for twoDigit pick 37', () => {
    const session = createTrialSession({
      schemaVersion: 1,
      game: {
        modelId: 'lottery',
        scenarioId: 'lottery-standard',
        bet: { type: 'twoDigit', pick: '37' },
      },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 10,
      seed: 'mindslot-demo',
      stop: { stopWhenDepleted: false },
    });

    const expectedDraws = ['760', '984', '537', '378', '652', '444', '925', '176', '997', '120'];
    const draws: string[] = [];
    const payouts: number[] = [];
    for (let i = 0; i < 10; i += 1) {
      const trial = session.nextTrial()!;
      expect(trial.detail.modelId).toBe('lottery');
      if (trial.detail.modelId === 'lottery') {
        draws.push(trial.detail.draw);
      }
      payouts.push(trial.payout);
    }
    expect(draws).toEqual(expectedDraws);
    expect(payouts).toEqual([0, 0, 70_000, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('matches population of 10,000 players x 1,000 trials', () => {
    const pop = runPopulation(
      {
        ...BASE_SLOT_CONFIG,
        stop: { stopWhenDepleted: true },
      },
      10_000,
    );
    expect(pop.players).toBe(10_000);
    expect(pop.aheadPlayers / pop.players).toBeCloseTo(0.2155, 4);
    expect(pop.depletedPlayers / pop.players).toBeCloseTo(0.7276, 4);
    expect(pop.meanNet).toBeCloseTo(-27_929.25, 2);
  });
});
