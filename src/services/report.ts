import {
  ENGINE_VERSION,
  FAIRNESS_SCENARIOS,
  computeDetectionSampleSize,
  computeTheoreticalMetrics,
  createModelForSelection,
  type ExperimentRecord,
  type TheoreticalMetrics,
} from '@/engine';
import { buildExperimentSharePath, buildFairnessSharePath } from './share-link';

export interface ExperimentReportView {
  record: ExperimentRecord;
  engineVersionMismatch: boolean;
  sharePath: string | null;
  theoretical: TheoreticalMetrics[];
  detectionSampleSize: number | null;
}

export function buildExperimentReport(record: ExperimentRecord): ExperimentReportView {
  const engineVersionMismatch = record.engineVersion !== ENGINE_VERSION;

  if (record.kind === 'fairness') {
    const scenario = FAIRNESS_SCENARIOS[record.config.fairnessId];
    const declaredMetrics = computeTheoreticalMetrics(scenario.createDeclaredModel().distribution());
    const actualMetrics = computeTheoreticalMetrics(scenario.createActualModel().distribution());
    const detectionSampleSize = computeDetectionSampleSize(
      declaredMetrics.rtp,
      declaredMetrics.standardDeviation,
      actualMetrics.rtp,
    );

    return {
      record,
      engineVersionMismatch,
      sharePath: buildFairnessSharePath(record.config),
      theoretical: [declaredMetrics, actualMetrics],
      detectionSampleSize,
    };
  }

  if (record.kind === 'population') {
    const model = createModelForSelection(record.config.game);
    return {
      record,
      engineVersionMismatch,
      sharePath: null,
      theoretical: [computeTheoreticalMetrics(model.distribution())],
      detectionSampleSize: null,
    };
  }

  const theoretical = record.runs.map((run) =>
    computeTheoreticalMetrics(createModelForSelection(run.config.game).distribution()),
  );

  const sharePath =
    record.kind === 'comparison' || record.runs.length !== 1
      ? null
      : buildExperimentSharePath(record.runs[0]!.config);

  return {
    record,
    engineVersionMismatch,
    sharePath,
    theoretical,
    detectionSampleSize: null,
  };
}
