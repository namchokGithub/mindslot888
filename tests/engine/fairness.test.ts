import { describe, expect, it } from 'vitest';
import {
  FAIRNESS_SCENARIOS,
  computeDetectionSampleSize,
  computeTheoreticalMetrics,
  regularizedGammaQ,
  runFairness,
  type FairnessId,
  type FairnessStatus,
} from '@/engine';

describe('Statistics and Fairness analysis (CONTEXT.md section 9)', () => {
  it('matches regularizedGammaQ reference values within 1e-6', () => {
    expect(regularizedGammaQ(0.5, 3.841459 / 2)).toBeCloseTo(0.05, 6);
    expect(regularizedGammaQ(1, 9.21034 / 2)).toBeCloseTo(0.01, 6);
    expect(regularizedGammaQ(4, 26.12448 / 2)).toBeCloseTo(0.001, 6);
  });

  it('computes detection sample sizes matching section 9', () => {
    const declared = computeTheoreticalMetrics(
      FAIRNESS_SCENARIOS['fair-control'].createDeclaredModel().distribution(),
    );
    const altered = computeTheoreticalMetrics(
      FAIRNESS_SCENARIOS['altered-odds'].createActualModel().distribution(),
    );
    const shortPay = computeTheoreticalMetrics(
      FAIRNESS_SCENARIOS['short-pay'].createActualModel().distribution(),
    );

    expect(
      computeDetectionSampleSize(declared.rtp, declared.standardDeviation, declared.rtp),
    ).toBeNull();
    expect(computeDetectionSampleSize(declared.rtp, declared.standardDeviation, altered.rtp)).toBe(
      12_306,
    );
    expect(
      computeDetectionSampleSize(declared.rtp, declared.standardDeviation, shortPay.rtp),
    ).toBe(33_100);
  });

  it('returns expected fairness status for all four scenarios at 100,000 trials with mindslot-demo', () => {
    const expected: [FairnessId, FairnessStatus][] = [
      ['fair-control', 'consistent'],
      ['altered-odds', 'inconsistent'],
      ['short-pay', 'payoutMismatch'],
      ['biased-drum', 'inconsistent'],
    ];

    for (const [fairnessId, expectedStatus] of expected) {
      const result = runFairness({
        schemaVersion: 1,
        fairnessId,
        initialBalance: 100_000,
        wager: 1_000,
        trials: 100_000,
        seed: 'mindslot-demo',
      });
      expect(result.status).toBe(expectedStatus);
      expect(result.actual.trials).toBe(100_000);
      expect(result.control.trials).toBe(100_000);
    }
  });

  it('returns insufficient below 10,000 trials unless payoutMismatch occurs', () => {
    const fairSmall = runFairness({
      schemaVersion: 1,
      fairnessId: 'fair-control',
      initialBalance: 100_000,
      wager: 1_000,
      trials: 5_000,
      seed: 'mindslot-demo',
    });
    expect(fairSmall.status).toBe('insufficient');

    const shortPaySmall = runFairness({
      schemaVersion: 1,
      fairnessId: 'short-pay',
      initialBalance: 100_000,
      wager: 1_000,
      trials: 5_000,
      seed: 'mindslot-demo',
    });
    expect(shortPaySmall.status).toBe('payoutMismatch');
  });
});
