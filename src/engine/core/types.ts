/** Integer. 100 minor units = 1 credit. */
export type MinorUnits = number;

/** Integer. 100 = 1.00x. The multiplier is the total returned, including the stake. */
export type MultiplierX100 = number;

export type SlotSymbol = 'SEVEN' | 'CROWN' | 'BELL' | 'GEM' | 'CLOVER' | 'CHERRY' | 'BLANK';

export type SlotOutcome =
  | 'SEVEN3'
  | 'CROWN3'
  | 'BELL3'
  | 'GEM3'
  | 'CLOVER3'
  | 'CHERRY3'
  | 'CHERRY2'
  | 'CHERRY1'
  | 'LOSS';

export type LotteryOutcome = 'WIN' | 'LOSS';

export type LotteryBet =
  | { type: 'twoDigit'; pick: string }
  | { type: 'threeStraight'; pick: string }
  | { type: 'threeAnyOrder'; pick: string }
  | { type: 'runDigit'; pick: string };

export type SlotScenarioId =
  | 'slot-standard'
  | 'slot-low-return'
  | 'slot-low-volatility'
  | 'slot-high-volatility';

export type LotteryScenarioId = 'lottery-standard' | 'lottery-higher-payout';

export type FairnessId = 'fair-control' | 'altered-odds' | 'short-pay' | 'biased-drum';

export type GameSelection =
  | { modelId: 'slot'; scenarioId: SlotScenarioId }
  | { modelId: 'lottery'; scenarioId: LotteryScenarioId; bet: LotteryBet };

export interface StopConditions {
  /** true: stop when the balance cannot cover the next wager. */
  stopWhenDepleted: boolean;
  /** Stop when balance - initialBalance >= this value. */
  profitTarget?: MinorUnits;
  /** Stop when initialBalance - balance >= this value. */
  lossLimit?: MinorUnits;
}

export interface ExperimentConfig {
  schemaVersion: 1;
  game: GameSelection;
  initialBalance: MinorUnits;
  wager: MinorUnits;
  trials: number;
  seed: string;
  stop: StopConditions;
}

export type StopReason = 'trialsCompleted' | 'depleted' | 'profitTarget' | 'lossLimit';

export interface TimelinePoint {
  trial: number;
  balance: MinorUnits;
}

export interface RtpTimelinePoint {
  trial: number;
  observedRtp: number;
}

export interface RunSummary {
  trials: number;
  totalWagered: MinorUnits;
  totalPaid: MinorUnits;
  net: MinorUnits;
  finalBalance: MinorUnits;
  observedRtp: number | null;
  outcomeCounts: Record<string, number>;
  netWinTrials: number;
  breakEvenTrials: number;
  partialReturnTrials: number;
  totalLossTrials: number;
  maxDrawdown: MinorUnits;
  payoutMismatches: number;
  stopReason: StopReason;
  timeline: TimelinePoint[];
  rtpTimeline: RtpTimelinePoint[];
}

export interface FairnessConfig {
  schemaVersion: 1;
  fairnessId: FairnessId;
  initialBalance: MinorUnits;
  wager: MinorUnits;
  trials: number;
  seed: string;
}

export type FairnessStatus =
  | 'insufficient'
  | 'consistent'
  | 'unusual'
  | 'inconsistent'
  | 'payoutMismatch';

export interface FairnessCategory {
  key: string;
  declaredProbability: number;
  observedCount: number;
}

export interface ChiSquaredResult {
  statistic: number;
  degreesOfFreedom: number;
  pValue: number;
}

export interface RtpTestResult {
  z: number;
  pValue: number;
}

export interface FairnessResult {
  actual: RunSummary;
  control: RunSummary;
  categories: FairnessCategory[];
  chiSquared: ChiSquaredResult | null;
  rtpTest: RtpTestResult;
  status: FairnessStatus;
}

export type TrialDetail =
  | { modelId: 'slot'; reels: [SlotSymbol, SlotSymbol, SlotSymbol] }
  | { modelId: 'lottery'; draw: string };

export interface TrialResult {
  index: number;
  outcome: string;
  detail: TrialDetail;
  wager: MinorUnits;
  payout: MinorUnits;
  balanceBefore: MinorUnits;
  balanceAfter: MinorUnits;
}

export interface RecordBase {
  id: string;
  createdAt: string;
  title: string;
  note: string;
  engineVersion: string;
  modelVersion: string;
}

export interface PopulationSummary {
  players: number;
  aheadPlayers: number;
  evenPlayers: number;
  behindPlayers: number;
  depletedPlayers: number;
  meanNet: number;
  medianNet: number;
  percentiles: Record<'p5' | 'p25' | 'p50' | 'p75' | 'p95', number>;
  houseProfit: MinorUnits;
  histogram: { from: number; to: number; count: number }[];
  samplePaths: TimelinePoint[][];
}

export type ExperimentRecord = RecordBase &
  (
    | {
        kind: 'single' | 'batch' | 'comparison';
        runs: { label: string; config: ExperimentConfig; summary: RunSummary }[];
      }
    | {
        kind: 'fairness';
        config: FairnessConfig;
        result: FairnessResult;
      }
    | {
        kind: 'population';
        config: ExperimentConfig;
        players: number;
        summary: PopulationSummary;
      }
  );

export interface SavedConfigRecord {
  id: string;
  name: string;
  createdAt: string;
  config: ExperimentConfig;
}

export interface DistributionEntry<Outcome extends string = string> {
  outcome: Outcome;
  ways: number;
  multiplier: MultiplierX100;
}

export interface AuditDistributionEntry {
  key: string;
  ways: number;
}

export interface GameModel<Outcome extends string = string, Detail = TrialDetail> {
  id: string;
  version: string;
  /** Exact probabilities. Each is ways / totalWays, using integers. */
  distribution(): DistributionEntry<Outcome>[];
  /** Consumes a fixed number of random values. */
  draw(rng: () => number): Detail;
  classify(detail: Detail): Outcome;
  /** Categories for the frequency test in section 9, with exact probabilities. */
  auditDistribution(): AuditDistributionEntry[];
  /** Maps one draw to a key in auditDistribution(). */
  auditKey(detail: Detail): string;
}

export interface TheoreticalMetrics {
  rtp: number;
  houseEdge: number;
  expectedValuePerUnit: number;
  hitFrequency: number;
  netWinFrequency: number;
  variance: number;
  standardDeviation: number;
}
