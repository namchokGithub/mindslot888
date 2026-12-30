import type {
  ExperimentConfig,
  FairnessCategory,
  FairnessConfig,
  FairnessId,
  FairnessResult,
  FairnessStatus,
  GameModel,
  GameSelection,
  MultiplierX100,
  TrialDetail,
} from '../core/types';
import { computeTheoreticalMetrics } from '../mathematics/index';
import {
  BIASED_DRUM_UNITS_WEIGHTS,
  DEFAULT_LOTTERY_BET,
  createCustomLotteryModel,
  createLotteryModel,
} from '../models/lottery/index';
import { createCustomSlotModel, createSlotModel } from '../models/slot/index';
import { createBatchRunner } from '../simulation/index';
import { chiSquaredGoodnessOfFit, rtpZTest } from '../statistics/index';

export interface FairnessScenarioMeta {
  id: FairnessId;
  modelId: GameSelection['modelId'];
  declaredGame: GameSelection;
  createDeclaredModel: () => GameModel<string, TrialDetail>;
  createActualModel: () => GameModel<string, TrialDetail>;
}

const FAIRNESS_MIN_TRIALS = 10_000;

export const FAIRNESS_SCENARIOS: Record<FairnessId, FairnessScenarioMeta> = {
  'fair-control': {
    id: 'fair-control',
    modelId: 'slot',
    declaredGame: { modelId: 'slot', scenarioId: 'slot-standard' },
    createDeclaredModel: () => createSlotModel('slot-standard'),
    createActualModel: () => createSlotModel('slot-standard'),
  },
  'altered-odds': {
    id: 'altered-odds',
    modelId: 'slot',
    declaredGame: { modelId: 'slot', scenarioId: 'slot-standard' },
    createDeclaredModel: () => createSlotModel('slot-standard'),
    createActualModel: () => createCustomSlotModel('altered-odds', 'altered', 'standard'),
  },
  'short-pay': {
    id: 'short-pay',
    modelId: 'slot',
    declaredGame: { modelId: 'slot', scenarioId: 'slot-standard' },
    createDeclaredModel: () => createSlotModel('slot-standard'),
    createActualModel: () => createCustomSlotModel('short-pay', 'standard', 'shortPay'),
  },
  'biased-drum': {
    id: 'biased-drum',
    modelId: 'lottery',
    declaredGame: {
      modelId: 'lottery',
      scenarioId: 'lottery-standard',
      bet: DEFAULT_LOTTERY_BET,
    },
    createDeclaredModel: () => createLotteryModel('lottery-standard', DEFAULT_LOTTERY_BET),
    createActualModel: () =>
      createCustomLotteryModel(
        'biased-drum',
        'lottery-standard',
        DEFAULT_LOTTERY_BET,
        BIASED_DRUM_UNITS_WEIGHTS,
      ),
  },
};

export function classifyFairnessStatus(
  trials: number,
  payoutMismatches: number,
  chiSquaredPValue: number | null,
  rtpPValue: number,
): FairnessStatus {
  if (payoutMismatches > 0) {
    return 'payoutMismatch';
  }
  if (trials < FAIRNESS_MIN_TRIALS || chiSquaredPValue === null) {
    return 'insufficient';
  }
  const minP = Math.min(chiSquaredPValue, rtpPValue);
  if (minP < 0.001) {
    return 'inconsistent';
  }
  if (minP < 0.01) {
    return 'unusual';
  }
  return 'consistent';
}

export interface FairnessStepResult {
  done: boolean;
  trialsRun: number;
  totalTrials: number;
}

export interface FairnessRunner {
  step(chunkSize: number): FairnessStepResult;
  isDone(): boolean;
  getResult(): FairnessResult;
}

export function createFairnessRunner(config: FairnessConfig): FairnessRunner {
  const scenario = FAIRNESS_SCENARIOS[config.fairnessId];
  const declaredModel = scenario.createDeclaredModel();
  const actualModel = scenario.createActualModel();

  const declaredMultipliers: Record<string, MultiplierX100> = {};
  for (const entry of declaredModel.distribution()) {
    declaredMultipliers[entry.outcome] = entry.multiplier;
  }

  const runConfig: ExperimentConfig = {
    schemaVersion: 1,
    game: scenario.declaredGame,
    initialBalance: config.initialBalance,
    wager: config.wager,
    trials: config.trials,
    seed: config.seed,
    stop: { stopWhenDepleted: false },
  };

  const actualRunner = createBatchRunner(runConfig, {
    model: actualModel,
    declaredMultipliers,
    trackAuditCounts: true,
    streamIndex: 0,
  });

  const controlRunner = createBatchRunner(runConfig, {
    model: declaredModel,
    streamIndex: 0,
  });

  const totalTrials = config.trials * 2;

  return {
    step(chunkSize: number): FairnessStepResult {
      const size = Math.max(1, chunkSize);
      if (!actualRunner.isDone()) {
        actualRunner.step(size);
      } else if (!controlRunner.isDone()) {
        controlRunner.step(size);
      }

      const done = actualRunner.isDone() && controlRunner.isDone();
      const trialsRun = actualRunner.getTrialsRun() + controlRunner.getTrialsRun();
      return { done, trialsRun, totalTrials };
    },

    isDone(): boolean {
      return actualRunner.isDone() && controlRunner.isDone();
    },

    getResult(): FairnessResult {
      const actual = actualRunner.getSummary();
      const control = controlRunner.getSummary();
      const auditCounts = actualRunner.getAuditCounts();
      const auditDist = declaredModel.auditDistribution();

      let totalAuditWays = 0;
      for (const entry of auditDist) {
        totalAuditWays += entry.ways;
      }

      const categories: FairnessCategory[] = auditDist.map((entry) => ({
        key: entry.key,
        declaredProbability: totalAuditWays > 0 ? entry.ways / totalAuditWays : 0,
        observedCount: auditCounts[entry.key] ?? 0,
      }));

      const chiSquared = chiSquaredGoodnessOfFit(categories, actual.trials);
      const declaredMetrics = computeTheoreticalMetrics(declaredModel.distribution());
      const rtpTest = rtpZTest(
        actual.observedRtp ?? 0,
        declaredMetrics.rtp,
        declaredMetrics.standardDeviation,
        actual.trials,
      );

      const status = classifyFairnessStatus(
        actual.trials,
        actual.payoutMismatches,
        chiSquared ? chiSquared.pValue : null,
        rtpTest.pValue,
      );

      return {
        actual,
        control,
        categories,
        chiSquared,
        rtpTest,
        status,
      };
    },
  };
}

export function runFairness(config: FairnessConfig): FairnessResult {
  const runner = createFairnessRunner(config);
  const stepSize = Math.max(1, config.trials);
  while (!runner.isDone()) {
    runner.step(stepSize);
  }
  return runner.getResult();
}
