import type {
  ComparisonArm,
  ComparisonArmResult,
  ExperimentConfig,
  FairnessConfig,
  FairnessResult,
  PopulationSummary,
  RunSummary,
} from '@/engine';

export interface SimulationProgress {
  runId: string;
  completed: number;
  total: number;
  ratio: number;
}

export type WorkerRunOutcome<T> =
  | { status: 'completed'; runId: string; data: T }
  | { status: 'cancelled'; runId: string };

export type ProgressCallback = (progress: SimulationProgress) => void;

export interface SimulationWorkerApi {
  runBatch(
    runId: string,
    config: ExperimentConfig,
    onProgress: ProgressCallback,
  ): Promise<WorkerRunOutcome<RunSummary>>;
  runComparison(
    runId: string,
    arms: ComparisonArm[],
    onProgress: ProgressCallback,
  ): Promise<WorkerRunOutcome<ComparisonArmResult[]>>;
  runFairness(
    runId: string,
    config: FairnessConfig,
    onProgress: ProgressCallback,
  ): Promise<WorkerRunOutcome<FairnessResult>>;
  runPopulation(
    runId: string,
    config: ExperimentConfig,
    players: number,
    onProgress: ProgressCallback,
  ): Promise<WorkerRunOutcome<PopulationSummary>>;
  pause(runId: string): void;
  resume(runId: string): void;
  cancel(runId: string): void;
}
