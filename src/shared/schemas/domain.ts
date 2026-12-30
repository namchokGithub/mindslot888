import './zod-setup';
import { z } from 'zod';
import type {
  ExperimentConfig,
  ExperimentRecord,
  FairnessConfig,
  FairnessResult,
  GameSelection,
  LotteryBet,
  PopulationSummary,
  RunSummary,
  SavedConfigRecord,
  StopConditions,
} from '@/engine';

export const minorUnitsSchema = z.number().int();

export const slotScenarioIdSchema = z.enum([
  'slot-standard',
  'slot-low-return',
  'slot-low-volatility',
  'slot-high-volatility',
]);

export const lotteryScenarioIdSchema = z.enum(['lottery-standard', 'lottery-higher-payout']);

export const fairnessIdSchema = z.enum([
  'fair-control',
  'altered-odds',
  'short-pay',
  'biased-drum',
]);

export const lotteryBetSchema: z.ZodType<LotteryBet> = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('twoDigit'),
    pick: z.string().regex(/^\d{2}$/),
  }),
  z.object({
    type: z.literal('threeStraight'),
    pick: z.string().regex(/^\d{3}$/),
  }),
  z.object({
    type: z.literal('threeAnyOrder'),
    pick: z
      .string()
      .regex(/^\d{3}$/)
      .refine((v) => new Set(v.split('')).size === 3, {
        message: 'threeAnyOrder pick must have three distinct digits',
      }),
  }),
  z.object({
    type: z.literal('runDigit'),
    pick: z.string().regex(/^\d$/),
  }),
]);

export const gameSelectionSchema: z.ZodType<GameSelection> = z.discriminatedUnion('modelId', [
  z.object({
    modelId: z.literal('slot'),
    scenarioId: slotScenarioIdSchema,
  }),
  z.object({
    modelId: z.literal('lottery'),
    scenarioId: lotteryScenarioIdSchema,
    bet: lotteryBetSchema,
  }),
]);

export const stopConditionsSchema: z.ZodType<StopConditions> = z.object({
  stopWhenDepleted: z.boolean(),
  profitTarget: minorUnitsSchema.positive().optional(),
  lossLimit: minorUnitsSchema.positive().optional(),
});

export const initialBalanceSchema = minorUnitsSchema.min(100).max(100_000_000);
export const wagerSchema = minorUnitsSchema
  .min(100)
  .max(100_000)
  .refine((v) => v % 100 === 0, { message: 'wager must be a multiple of 100 minor units' });
export const trialsSchema = z.number().int().min(1).max(1_000_000);
export const seedSchema = z.string().min(1).max(64);

export const experimentConfigSchema: z.ZodType<ExperimentConfig> = z.object({
  schemaVersion: z.literal(1),
  game: gameSelectionSchema,
  initialBalance: initialBalanceSchema,
  wager: wagerSchema,
  trials: trialsSchema,
  seed: seedSchema,
  stop: stopConditionsSchema,
});

export const fairnessConfigSchema: z.ZodType<FairnessConfig> = z.object({
  schemaVersion: z.literal(1),
  fairnessId: fairnessIdSchema,
  initialBalance: initialBalanceSchema,
  wager: wagerSchema,
  trials: trialsSchema,
  seed: seedSchema,
});

export const stopReasonSchema = z.enum([
  'trialsCompleted',
  'depleted',
  'profitTarget',
  'lossLimit',
]);

export const timelinePointSchema = z.object({
  trial: z.number().int().nonnegative(),
  balance: minorUnitsSchema,
});

export const rtpTimelinePointSchema = z.object({
  trial: z.number().int().positive(),
  observedRtp: z.number().finite(),
});

export const runSummarySchema: z.ZodType<RunSummary> = z.object({
  trials: z.number().int().nonnegative(),
  totalWagered: minorUnitsSchema.nonnegative(),
  totalPaid: minorUnitsSchema.nonnegative(),
  net: minorUnitsSchema,
  finalBalance: minorUnitsSchema,
  observedRtp: z.number().finite().nullable(),
  outcomeCounts: z.record(z.string(), z.number().int().nonnegative()),
  netWinTrials: z.number().int().nonnegative(),
  breakEvenTrials: z.number().int().nonnegative(),
  partialReturnTrials: z.number().int().nonnegative(),
  totalLossTrials: z.number().int().nonnegative(),
  maxDrawdown: minorUnitsSchema.nonnegative(),
  payoutMismatches: z.number().int().nonnegative(),
  stopReason: stopReasonSchema,
  timeline: z.array(timelinePointSchema).max(501),
  rtpTimeline: z.array(rtpTimelinePointSchema).max(201),
});

export const fairnessStatusSchema = z.enum([
  'insufficient',
  'consistent',
  'unusual',
  'inconsistent',
  'payoutMismatch',
]);

export const fairnessResultSchema: z.ZodType<FairnessResult> = z.object({
  actual: runSummarySchema,
  control: runSummarySchema,
  categories: z.array(
    z.object({
      key: z.string(),
      declaredProbability: z.number().min(0).max(1),
      observedCount: z.number().int().nonnegative(),
    }),
  ),
  chiSquared: z
    .object({
      statistic: z.number().nonnegative(),
      degreesOfFreedom: z.number().int().positive(),
      pValue: z.number().min(0).max(1),
    })
    .nullable(),
  rtpTest: z.object({
    z: z.number().finite(),
    pValue: z.number().min(0).max(1),
  }),
  status: fairnessStatusSchema,
});

export const populationSummarySchema: z.ZodType<PopulationSummary> = z.object({
  players: z.number().int().positive(),
  aheadPlayers: z.number().int().nonnegative(),
  evenPlayers: z.number().int().nonnegative(),
  behindPlayers: z.number().int().nonnegative(),
  depletedPlayers: z.number().int().nonnegative(),
  meanNet: z.number().finite(),
  medianNet: z.number().finite(),
  percentiles: z.object({
    p5: z.number().finite(),
    p25: z.number().finite(),
    p50: z.number().finite(),
    p75: z.number().finite(),
    p95: z.number().finite(),
  }),
  houseProfit: minorUnitsSchema,
  histogram: z.array(
    z.object({
      from: z.number().finite(),
      to: z.number().finite(),
      count: z.number().int().nonnegative(),
    }),
  ),
  samplePaths: z.array(z.array(timelinePointSchema).max(101)).max(20),
});

const recordBaseFields = {
  id: z.string().min(1),
  createdAt: z.string().min(1),
  title: z.string(),
  note: z.string().max(2000),
  engineVersion: z.string().min(1),
  modelVersion: z.string().min(1),
};

export const experimentRecordSchema: z.ZodType<ExperimentRecord> = z.discriminatedUnion('kind', [
  z.object({
    ...recordBaseFields,
    kind: z.literal('single'),
    runs: z
      .array(
        z.object({
          label: z.string(),
          config: experimentConfigSchema,
          summary: runSummarySchema,
        }),
      )
      .min(1),
  }),
  z.object({
    ...recordBaseFields,
    kind: z.literal('batch'),
    runs: z
      .array(
        z.object({
          label: z.string(),
          config: experimentConfigSchema,
          summary: runSummarySchema,
        }),
      )
      .min(1),
  }),
  z.object({
    ...recordBaseFields,
    kind: z.literal('comparison'),
    runs: z
      .array(
        z.object({
          label: z.string(),
          config: experimentConfigSchema,
          summary: runSummarySchema,
        }),
      )
      .min(1),
  }),
  z.object({
    ...recordBaseFields,
    kind: z.literal('fairness'),
    config: fairnessConfigSchema,
    result: fairnessResultSchema,
  }),
  z.object({
    ...recordBaseFields,
    kind: z.literal('population'),
    config: experimentConfigSchema,
    players: z.number().int().min(1).max(10_000),
    summary: populationSummarySchema,
  }),
]);

export const savedConfigRecordSchema: z.ZodType<SavedConfigRecord> = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(120),
  createdAt: z.string().min(1),
  config: experimentConfigSchema,
});
