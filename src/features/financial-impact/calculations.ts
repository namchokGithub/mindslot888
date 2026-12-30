import {
  FAIRNESS_SCENARIOS,
  computeTheoreticalMetrics,
  createModelForSelection,
  type ExperimentRecord,
  type GameSelection,
  type MinorUnits,
} from '@/engine';

export const DEFAULT_SLOT_INPUTS = {
  wager: 10,
  roundsPerHour: 600,
  hoursPerDay: 1,
  daysPerWeek: 3,
} as const;

export const DEFAULT_LOTTERY_INPUTS = {
  wager: 10,
  betsPerDraw: 5,
  drawsPerMonth: 2,
} as const;

export const WORKDAY_HOURS = 8;
export const WEEKS_PER_YEAR = 52;
export const MONTHS_PER_YEAR = 12;
export const DAYS_PER_YEAR = 365;

export interface SlotEstimateInputs {
  wager: number;
  roundsPerHour: number;
  hoursPerDay: number;
  daysPerWeek: number;
}

export interface LotteryEstimateInputs {
  wager: number;
  betsPerDraw: number;
  drawsPerMonth: number;
}

export interface FinancialImpactResult {
  rtp: number;
  houseEdge: number;
  roundsPerDay: number;
  roundsPerMonth: number;
  roundsPerYear: number;
  turnoverDay: number;
  turnoverMonth: number;
  turnoverYear: number;
  expectedLossDay: number;
  expectedLossMonth: number;
  expectedLossYear: number;
  time: {
    hoursPerWeek: number;
    hoursPerMonth: number;
    hoursPerYear: number;
    workdaysPerYear: number;
  } | null;
}

function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function computeSlotFinancialImpact(
  game: GameSelection,
  inputs: SlotEstimateInputs,
): FinancialImpactResult {
  const metrics = computeTheoreticalMetrics(createModelForSelection(game).distribution());
  const wager = clampNonNegative(inputs.wager);
  const roundsPerHour = clampNonNegative(inputs.roundsPerHour);
  const hoursPerDay = clampNonNegative(inputs.hoursPerDay);
  const daysPerWeek = Math.min(7, clampNonNegative(inputs.daysPerWeek));

  const roundsPerWeek = roundsPerHour * hoursPerDay * daysPerWeek;
  const roundsPerYear = roundsPerWeek * WEEKS_PER_YEAR;
  const roundsPerMonth = roundsPerYear / MONTHS_PER_YEAR;
  const roundsPerDay = roundsPerYear / DAYS_PER_YEAR;

  const turnoverDay = roundsPerDay * wager;
  const turnoverMonth = roundsPerMonth * wager;
  const turnoverYear = roundsPerYear * wager;

  const expectedLossDay = turnoverDay * metrics.houseEdge;
  const expectedLossMonth = turnoverMonth * metrics.houseEdge;
  const expectedLossYear = turnoverYear * metrics.houseEdge;

  const hoursPerWeek = hoursPerDay * daysPerWeek;
  const hoursPerYear = hoursPerWeek * WEEKS_PER_YEAR;
  const hoursPerMonth = hoursPerYear / MONTHS_PER_YEAR;
  const workdaysPerYear = hoursPerYear / WORKDAY_HOURS;

  return {
    rtp: metrics.rtp,
    houseEdge: metrics.houseEdge,
    roundsPerDay,
    roundsPerMonth,
    roundsPerYear,
    turnoverDay,
    turnoverMonth,
    turnoverYear,
    expectedLossDay,
    expectedLossMonth,
    expectedLossYear,
    time: {
      hoursPerWeek,
      hoursPerMonth,
      hoursPerYear,
      workdaysPerYear,
    },
  };
}

export function computeLotteryFinancialImpact(
  game: GameSelection,
  inputs: LotteryEstimateInputs,
): FinancialImpactResult {
  const metrics = computeTheoreticalMetrics(createModelForSelection(game).distribution());
  const wager = clampNonNegative(inputs.wager);
  const betsPerDraw = clampNonNegative(inputs.betsPerDraw);
  const drawsPerMonth = clampNonNegative(inputs.drawsPerMonth);

  const roundsPerMonth = betsPerDraw * drawsPerMonth;
  const roundsPerYear = roundsPerMonth * MONTHS_PER_YEAR;
  const roundsPerDay = roundsPerYear / DAYS_PER_YEAR;

  const turnoverDay = roundsPerDay * wager;
  const turnoverMonth = roundsPerMonth * wager;
  const turnoverYear = roundsPerYear * wager;

  const expectedLossDay = turnoverDay * metrics.houseEdge;
  const expectedLossMonth = turnoverMonth * metrics.houseEdge;
  const expectedLossYear = turnoverYear * metrics.houseEdge;

  return {
    rtp: metrics.rtp,
    houseEdge: metrics.houseEdge,
    roundsPerDay,
    roundsPerMonth,
    roundsPerYear,
    turnoverDay,
    turnoverMonth,
    turnoverYear,
    expectedLossDay,
    expectedLossMonth,
    expectedLossYear,
    time: null,
  };
}

export interface ExperimentImpactSummary {
  trials: number;
  wagerPerTrialMinor: MinorUnits;
  totalWageredMinor: MinorUnits;
  actualNetMinor: MinorUnits;
  expectedLossMinor: MinorUnits;
  rtp: number;
  houseEdge: number;
  isPopulationAggregate: boolean;
  players?: number;
  runLabel?: string;
}

export function extractExperimentImpact(
  record: ExperimentRecord,
  runIndex = 0,
): ExperimentImpactSummary | null {
  if (record.kind === 'single' || record.kind === 'batch' || record.kind === 'comparison') {
    const run = record.runs[runIndex] ?? record.runs[0];
    if (!run) return null;
    const metrics = computeTheoreticalMetrics(createModelForSelection(run.config.game).distribution());
    const expectedLossMinor = Math.round(run.summary.totalWagered * metrics.houseEdge);
    return {
      trials: run.summary.trials,
      wagerPerTrialMinor: run.config.wager,
      totalWageredMinor: run.summary.totalWagered,
      actualNetMinor: run.summary.net,
      expectedLossMinor,
      rtp: metrics.rtp,
      houseEdge: metrics.houseEdge,
      isPopulationAggregate: false,
      runLabel: run.label,
    };
  }

  if (record.kind === 'fairness') {
    const scenario = FAIRNESS_SCENARIOS[record.config.fairnessId];
    const actualMetrics = computeTheoreticalMetrics(scenario.createActualModel().distribution());
    const totalWageredMinor = record.result.actual.totalWagered;
    const expectedLossMinor = Math.round(totalWageredMinor * actualMetrics.houseEdge);
    return {
      trials: record.result.actual.trials,
      wagerPerTrialMinor: record.config.wager,
      totalWageredMinor,
      actualNetMinor: record.result.actual.net,
      expectedLossMinor,
      rtp: actualMetrics.rtp,
      houseEdge: actualMetrics.houseEdge,
      isPopulationAggregate: false,
    };
  }

  if (record.kind === 'population') {
    const metrics = computeTheoreticalMetrics(
      createModelForSelection(record.config.game).distribution(),
    );
    const maxWageredMinor = record.players * record.config.trials * record.config.wager;
    const expectedLossMinor = Math.round(maxWageredMinor * metrics.houseEdge);
    return {
      trials: record.players * record.config.trials,
      wagerPerTrialMinor: record.config.wager,
      totalWageredMinor: maxWageredMinor,
      actualNetMinor: -record.summary.houseProfit,
      expectedLossMinor,
      rtp: metrics.rtp,
      houseEdge: metrics.houseEdge,
      isPopulationAggregate: true,
      players: record.players,
    };
  }

  return null;
}

export function computeAlternativeCount(yearlyLoss: number, price: number): number {
  if (!Number.isFinite(yearlyLoss) || !Number.isFinite(price) || yearlyLoss <= 0 || price <= 0) {
    return 0;
  }
  return Math.floor(yearlyLoss / price);
}
