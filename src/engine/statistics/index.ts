import type { ChiSquaredResult, FairnessCategory, RtpTestResult } from '../core/types';

const LANCZOS_COEFFS = [
  0.99999999999980993,
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
];

function logGamma(z: number): number {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm1 = z - 1;
  let x = LANCZOS_COEFFS[0]!;
  for (let i = 1; i < LANCZOS_COEFFS.length; i += 1) {
    x += LANCZOS_COEFFS[i]! / (zm1 + i);
  }
  const t = zm1 + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm1 + 0.5) * Math.log(t) - t + Math.log(x);
}

const GAMMA_EPS = 1e-15;
const GAMMA_FPMIN = 1e-300;
const GAMMA_MAX_ITER = 1000;

function regularizedGammaPSeries(a: number, x: number): number {
  if (x <= 0) return 0;
  let ap = a;
  let del = 1 / a;
  let sum = del;
  for (let n = 1; n <= GAMMA_MAX_ITER; n += 1) {
    ap += 1;
    del *= x / ap;
    sum += del;
    if (Math.abs(del) < Math.abs(sum) * GAMMA_EPS) {
      break;
    }
  }
  return sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
}

function regularizedGammaQContinuedFraction(a: number, x: number): number {
  let b = x + 1 - a;
  let c = 1 / GAMMA_FPMIN;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= GAMMA_MAX_ITER; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < GAMMA_FPMIN) d = GAMMA_FPMIN;
    c = b + an / c;
    if (Math.abs(c) < GAMMA_FPMIN) c = GAMMA_FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < GAMMA_EPS) {
      break;
    }
  }
  return Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
}

/**
 * Upper regularized incomplete gamma function Q(a, x) = 1 - P(a, x).
 * Uses series expansion for x < a + 1 and Lentz continued fraction otherwise.
 */
export function regularizedGammaQ(a: number, x: number): number {
  if (a <= 0 || Number.isNaN(a) || Number.isNaN(x)) {
    return Number.NaN;
  }
  if (x <= 0) {
    return 1;
  }
  if (!Number.isFinite(x)) {
    return 0;
  }
  const value =
    x < a + 1
      ? 1 - regularizedGammaPSeries(a, x)
      : regularizedGammaQContinuedFraction(a, x);
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

/**
 * Chi-squared goodness-of-fit test.
 * Sorts categories by expected count ascending, merges from smallest until each bin
 * expects at least 5, and adds any leftover to the last bin.
 */
export function chiSquaredGoodnessOfFit(
  categories: readonly FairnessCategory[],
  totalTrials: number,
): ChiSquaredResult | null {
  if (totalTrials <= 0 || categories.length < 2) {
    return null;
  }

  const sorted = categories
    .map((c) => ({
      expected: c.declaredProbability * totalTrials,
      observed: c.observedCount,
    }))
    .sort((a, b) => a.expected - b.expected);

  const bins: { expected: number; observed: number }[] = [];
  let accExpected = 0;
  let accObserved = 0;

  for (const item of sorted) {
    accExpected += item.expected;
    accObserved += item.observed;
    if (accExpected >= 5) {
      bins.push({ expected: accExpected, observed: accObserved });
      accExpected = 0;
      accObserved = 0;
    }
  }

  if (accExpected > 0 || accObserved > 0) {
    if (bins.length === 0) {
      return null;
    }
    const lastBin = bins[bins.length - 1]!;
    lastBin.expected += accExpected;
    lastBin.observed += accObserved;
  }

  if (bins.length < 2) {
    return null;
  }

  let statistic = 0;
  for (const bin of bins) {
    const diff = bin.observed - bin.expected;
    statistic += (diff * diff) / bin.expected;
  }

  const degreesOfFreedom = bins.length - 1;
  const pValue = regularizedGammaQ(degreesOfFreedom / 2, statistic / 2);

  return {
    statistic,
    degreesOfFreedom,
    pValue,
  };
}

/**
 * Two-sided z-test comparing observed RTP against declared RTP and standard deviation.
 * Uses the exact identity: 2 * (1 - Phi(|z|)) = Q(0.5, z^2 / 2).
 */
export function rtpZTest(
  observedRtp: number,
  declaredRtp: number,
  declaredSd: number,
  n: number,
): RtpTestResult {
  if (n <= 0 || declaredSd <= 0) {
    if (observedRtp === declaredRtp) {
      return { z: 0, pValue: 1 };
    }
    return {
      z: observedRtp > declaredRtp ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY,
      pValue: 0,
    };
  }

  const se = declaredSd / Math.sqrt(n);
  const z = (observedRtp - declaredRtp) / se;
  const pValue = regularizedGammaQ(0.5, (z * z) / 2);

  return { z, pValue };
}
