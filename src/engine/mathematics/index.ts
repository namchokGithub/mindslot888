import Decimal from 'decimal.js';
import type { DistributionEntry, MinorUnits, TheoreticalMetrics } from '../core/types';

/**
 * Calculates exact theoretical metrics from an integer-weighted outcome distribution.
 * Adds integer totals first and divides once using Decimal to avoid floating-point drift.
 */
export function computeTheoreticalMetrics(
  distribution: readonly DistributionEntry[],
): TheoreticalMetrics {
  let totalWays = new Decimal(0);
  let sumWaysMul = new Decimal(0);
  let sumWaysMulSq = new Decimal(0);
  let hitWays = new Decimal(0);
  let netWinWays = new Decimal(0);

  for (const entry of distribution) {
    const ways = new Decimal(entry.ways);
    const mul = new Decimal(entry.multiplier);

    totalWays = totalWays.plus(ways);
    sumWaysMul = sumWaysMul.plus(ways.times(mul));
    sumWaysMulSq = sumWaysMulSq.plus(ways.times(mul).times(mul));

    if (entry.multiplier > 0) {
      hitWays = hitWays.plus(ways);
    }
    if (entry.multiplier > 100) {
      netWinWays = netWinWays.plus(ways);
    }
  }

  if (totalWays.isZero()) {
    return {
      rtp: 0,
      houseEdge: 1,
      expectedValuePerUnit: -1,
      hitFrequency: 0,
      netWinFrequency: 0,
      variance: 0,
      standardDeviation: 0,
    };
  }

  const rtpDec = sumWaysMul.div(totalWays.times(100));
  const houseEdgeDec = new Decimal(1).minus(rtpDec);
  const evPerUnitDec = rtpDec.minus(1);
  const hitFrequencyDec = hitWays.div(totalWays);
  const netWinFrequencyDec = netWinWays.div(totalWays);

  const secondMomentDec = sumWaysMulSq.div(totalWays.times(10_000));
  const rawVarianceDec = secondMomentDec.minus(rtpDec.times(rtpDec));
  const varianceDec = rawVarianceDec.isNegative() ? new Decimal(0) : rawVarianceDec;
  const standardDeviationDec = varianceDec.sqrt();

  return {
    rtp: rtpDec.toNumber(),
    houseEdge: houseEdgeDec.toNumber(),
    expectedValuePerUnit: evPerUnitDec.toNumber(),
    hitFrequency: hitFrequencyDec.toNumber(),
    netWinFrequency: netWinFrequencyDec.toNumber(),
    variance: varianceDec.toNumber(),
    standardDeviation: standardDeviationDec.toNumber(),
  };
}

export function computeExpectedValue(wager: MinorUnits, rtp: number): number {
  return new Decimal(wager).times(new Decimal(rtp).minus(1)).toNumber();
}

/**
 * Sample size needed to detect an RTP difference at alpha = 0.001 with ~80% power.
 * Returns null when declaredRtp === actualRtp (no difference to detect).
 */
export function computeDetectionSampleSize(
  declaredRtp: number,
  declaredSd: number,
  actualRtp: number,
): number | null {
  const diff = Math.abs(declaredRtp - actualRtp);
  if (diff === 0) {
    return null;
  }
  const ratio = ((3.2905 + 0.8416) * declaredSd) / diff;
  return Math.ceil(ratio * ratio);
}
