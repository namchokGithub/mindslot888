import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, Info, Scale, ShieldAlert } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  FAIRNESS_SCENARIOS,
  computeDetectionSampleSize,
  computeTheoreticalMetrics,
  type FairnessConfig,
  type FairnessResult,
  type FairnessStatus,
} from '@/engine';
import type { AppLanguage } from '@/app/i18n/setup';
import { Chart } from '@/shared/components/charts/Chart';
import { ResultSummary } from '@/shared/components/ResultSummary';
import { FAIRNESS_SCENARIO_LABELS } from '@/shared/constants/scenarios';
import { formatCredits, formatNumber, formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { getMessages } from '@/app/i18n/messages';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

export type PreRevealGuess = 'yes' | 'no' | 'unsure';

export interface FairnessRevealSectionProps {
  config: FairnessConfig;
  result: FairnessResult;
  userGuess: PreRevealGuess;
}

const STATUS_META: Record<
  FairnessStatus,
  {
    th: string;
    en: string;
    borderClass: string;
    textClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  insufficient: {
    th: inThai('fairnessLab:notEnoughTrialsToJudge'),
    en: inEnglish('fairnessLab:notEnoughTrialsToJudge'),
    borderClass: 'border-ms-info',
    textClass: 'text-ms-info',
    Icon: HelpCircle,
  },
  consistent: {
    th: inThai('fairnessLab:consistentWithTheDeclaredOdds'),
    en: inEnglish('fairnessLab:consistentWithTheDeclaredOdds'),
    borderClass: 'border-ms-gain',
    textClass: 'text-ms-gain',
    Icon: CheckCircle2,
  },
  unusual: {
    th: inThai('fairnessLab:unusualRepeatWithANewSeed'),
    en: inEnglish('fairnessLab:unusualRepeatWithANewSeed'),
    borderClass: 'border-ms-gold',
    textClass: 'text-ms-gold',
    Icon: AlertTriangle,
  },
  inconsistent: {
    th: inThai('fairnessLab:doesNotMatchTheDeclaredOdds'),
    en: inEnglish('fairnessLab:doesNotMatchTheDeclaredOdds'),
    borderClass: 'border-ms-loss',
    textClass: 'text-ms-loss',
    Icon: ShieldAlert,
  },
  payoutMismatch: {
    th: inThai('fairnessLab:paidDifferentlyFromTheDeclaredPayTable'),
    en: inEnglish('fairnessLab:paidDifferentlyFromTheDeclaredPayTable'),
    borderClass: 'border-ms-loss',
    textClass: 'text-ms-loss',
    Icon: ShieldAlert,
  },
};

const GUESS_LABELS: Record<PreRevealGuess, { th: string; en: string }> = {
  yes: { th: inThai('fairnessLab:yes'), en: inEnglish('fairnessLab:yes') },
  no: { th: inThai('fairnessLab:no'), en: inEnglish('fairnessLab:no') },
  unsure: { th: inThai('fairnessLab:cannotTell'), en: inEnglish('fairnessLab:cannotTell') },
};

function formatPValue(pValue: number, lang: AppLanguage): string {
  if (!Number.isFinite(pValue)) {
    return '—';
  }
  if (pValue === 0) {
    return '< 0.0001 (0)';
  }
  if (pValue < 0.0001) {
    return `< 0.0001 (${pValue.toExponential(2)})`;
  }
  return formatNumber(pValue, lang, 4, 4);
}

function formatCategoryLabel(key: string, modelId: 'slot' | 'lottery', lang: AppLanguage): string {
  const msg = getMessages(lang);
  if (modelId === 'lottery') {
    return msg('fairnessLab:units', { keyValue: key });
  }
  return key;
}

export function FairnessRevealSection({ config, result, userGuess }: FairnessRevealSectionProps) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const theme = useSettingsStore((s) => s.theme);

  const scenario = FAIRNESS_SCENARIOS[config.fairnessId];
  const scenarioLabel = FAIRNESS_SCENARIO_LABELS[config.fairnessId];
  const statusMeta = STATUS_META[result.status];
  const StatusIcon = statusMeta.Icon;

  const { declaredMetrics, actualMetrics, detectionN } = useMemo(() => {
    const declaredModel = scenario.createDeclaredModel();
    const actualModel = scenario.createActualModel();
    const declared = computeTheoreticalMetrics(declaredModel.distribution());
    const actual = computeTheoreticalMetrics(actualModel.distribution());
    const sampleSize = computeDetectionSampleSize(
      declared.rtp,
      declared.standardDeviation,
      actual.rtp,
    );
    return {
      declaredMetrics: declared,
      actualMetrics: actual,
      detectionN: sampleSize,
    };
  }, [scenario]);

  const categoryRows = useMemo(() => {
    const totalTrials = result.actual.trials;
    return result.categories.map((cat) => {
      const observedProbability = totalTrials > 0 ? cat.observedCount / totalTrials : 0;
      const expectedCount = cat.declaredProbability * totalTrials;
      return {
        key: cat.key,
        label: formatCategoryLabel(cat.key, scenario.modelId, lang),
        declaredProbability: cat.declaredProbability,
        observedProbability,
        expectedCount,
        observedCount: cat.observedCount,
      };
    });
  }, [result.categories, result.actual.trials, scenario.modelId, lang]);

  const chartOption: EChartsCoreOption = useMemo(() => {
    const declaredColor = theme === 'dark' ? '#D4AF37' : '#7A5A12';
    const observedColor = theme === 'dark' ? '#8FB8DE' : '#2A5D8F';
    const gridBorder = theme === 'dark' ? '#49351C' : '#D4AF37';
    const mutedColor = theme === 'dark' ? '#C9B896' : '#6B5636';

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        top: 0,
        data: [msg('fairnessLab:declaredProbability'), msg('fairnessLab:observedFrequency')],
      },
      grid: { left: 52, right: 16, top: 40, bottom: 56 },
      xAxis: {
        type: 'category',
        data: categoryRows.map((row) => row.label),
        axisLabel: {
          color: mutedColor,
          rotate: categoryRows.length > 6 ? 30 : 0,
          fontSize: 11,
        },
        axisLine: { lineStyle: { color: gridBorder } },
      },
      yAxis: {
        type: 'value',
        name: '%',
        nameTextStyle: { color: mutedColor },
        axisLabel: { color: mutedColor },
        splitLine: { lineStyle: { color: gridBorder, opacity: 0.35 } },
      },
      series: [
        {
          name: msg('fairnessLab:declaredProbability'),
          type: 'bar',
          data: categoryRows.map((row) => Number((row.declaredProbability * 100).toFixed(3))),
          itemStyle: { color: declaredColor, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: msg('fairnessLab:observedFrequency'),
          type: 'bar',
          data: categoryRows.map((row) => Number((row.observedProbability * 100).toFixed(3))),
          itemStyle: { color: observedColor, borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  }, [categoryRows, theme, msg]);

  const tableHeaders = [
    msg('fairnessLab:category'),
    msg('fairnessLab:declared2'),
    msg('fairnessLab:observed'),
    msg('fairnessLab:expectedCount'),
    msg('fairnessLab:observedCount'),
  ];

  const tableRows = useMemo(
    () =>
      categoryRows.map((row) => [
        row.label,
        formatPercent(row.declaredProbability, lang, 3),
        formatPercent(row.observedProbability, lang, 3),
        formatNumber(row.expectedCount, lang, 1, 1),
        formatNumber(row.observedCount, lang, 0),
      ]),
    [categoryRows, lang],
  );

  const detectionCostMinor = detectionN !== null ? detectionN * config.wager : null;
  const detectionExpectedLossMinor =
    detectionN !== null ? Math.round(detectionN * config.wager * (1 - actualMetrics.rtp)) : null;

  return (
    <div className="space-y-6">
      {/* Reveal header & hidden rules */}
      <section className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="size-5 text-ms-gold" aria-hidden="true" />
            <h2 className="font-heading text-lg font-semibold text-ms-gold">
              {msg('fairnessLab:hypotheticalScenarioReveal')}
            </h2>
          </div>
          <span className="rounded-lg border border-ms-border bg-ms-bg px-3 py-1 text-xs text-ms-muted">
            {msg('fairnessLab:yourPreRevealImpressionNotScored', {
              value: GUESS_LABELS[userGuess][lang],
            })}
          </span>
        </div>

        {/* Status badge + mandatory limitation text */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div
            className={`rounded-xl border-2 bg-ms-bg p-4 ${statusMeta.borderClass}`}
            role="status"
          >
            <div className="text-xs font-medium text-ms-muted">
              {msg('fairnessLab:statisticalAssessmentStatus')}
            </div>
            <div className={`mt-2 flex items-start gap-2.5 ${statusMeta.textClass}`}>
              <StatusIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span className="font-heading text-base font-semibold">{statusMeta[lang]}</span>
            </div>
            <p className="mt-2 text-xs text-ms-muted">
              {msg('fairnessLab:hypotheticalScenarioNotBasedOnAReal')}
            </p>
          </div>

          <div className="rounded-xl border border-ms-border bg-ms-bg p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ms-gold">
              <Info className="size-4 shrink-0" aria-hidden="true" />
              <span>{msg('fairnessLab:importantLimitation')}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ms-text">
              {msg('fairnessLab:aStatisticalDifferenceIsAReasonTo')}
            </p>
            <p className="mt-1.5 text-xs text-ms-muted">
              {msg('fairnessLab:anOutsiderSeesOnlyTheirOwnResults')}
            </p>
          </div>
        </div>

        {/* Hidden rules explanation */}
        <div className="surface-accent space-y-2 rounded-xl border border-ms-border p-4">
          <h3 className="font-heading text-base font-semibold text-ms-gold-highlight">
            {msg('fairnessLab:actualHiddenRulesBehindThisScenario')}
          </h3>
          <p className="text-sm font-medium text-ms-text">
            {lang === 'th' ? scenarioLabel.actualTh : scenarioLabel.actualEn}
          </p>
          <p className="text-xs leading-relaxed text-ms-muted">
            {lang === 'th' ? scenarioLabel.noteTh : scenarioLabel.noteEn}
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-3 pt-2 text-xs tabular-nums sm:grid-cols-3">
            <div className="rounded-lg border border-ms-border/70 bg-black/20 p-3">
              <dt className="text-ms-muted">{msg('fairnessLab:declaredRtp3')}</dt>
              <dd className="mt-1 text-base font-semibold text-ms-gold-highlight">
                {formatPercent(declaredMetrics.rtp, lang, 2)}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border/70 bg-black/20 p-3">
              <dt className="text-ms-muted">{msg('fairnessLab:actualModelRtp')}</dt>
              <dd className="mt-1 text-base font-semibold text-ms-text">
                {formatPercent(actualMetrics.rtp, lang, 2)}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border/70 bg-black/20 p-3">
              <dt className="text-ms-muted">{msg('fairnessLab:observedRtp')}</dt>
              <dd className="mt-1 text-base font-semibold text-ms-text">
                {result.actual.observedRtp === null
                  ? '—'
                  : formatPercent(result.actual.observedRtp, lang, 2)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Declared probability vs Observed frequency chart + table */}
      <section className="space-y-4">
        <Chart
          title={msg('fairnessLab:declaredProbabilityVsObservedFrequency')}
          summary={
            scenario.modelId === 'lottery'
              ? msg('fairnessLab:observedUnitsDigitFrequencies09Compared')
              : msg('fairnessLab:observedSlotOutcomeFrequenciesCompared')
          }
          option={chartOption}
          height={300}
          tableHeaders={tableHeaders}
          tableRows={tableRows}
        />

        <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-gold">
            {msg('fairnessLab:categoryFrequencyComparisonTable')}
          </h3>
          <div className="overflow-x-auto rounded-lg border border-ms-border">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead className="bg-ms-bg text-ms-muted">
                <tr>
                  {tableHeaders.map((header) => (
                    <th key={header} scope="col" className="border-b border-ms-border px-3 py-2.5">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, rowIdx) => (
                  <tr
                    key={categoryRows[rowIdx]?.key ?? rowIdx}
                    className="border-b border-ms-border/50 last:border-b-0"
                  >
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className={`px-3 py-2 ${cellIdx === 0 ? 'font-medium text-ms-text' : 'text-ms-text'}`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Statistical details + Sample size analysis */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-gold">
            {msg('fairnessLab:statisticalTestDetails')}
          </h3>
          <dl className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('fairnessLab:chiSquaredStatistic')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {result.chiSquared ? formatNumber(result.chiSquared.statistic, lang, 4) : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('fairnessLab:degreesOfFreedomDf')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {result.chiSquared
                  ? formatNumber(result.chiSquared.degreesOfFreedom, lang, 0)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('fairnessLab:chiSquaredPValue')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {result.chiSquared ? formatPValue(result.chiSquared.pValue, lang) : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('fairnessLab:rtpZScore')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {Number.isFinite(result.rtpTest.z) ? formatNumber(result.rtpTest.z, lang, 4) : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('fairnessLab:rtpPValue')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {formatPValue(result.rtpTest.pValue, lang)}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('fairnessLab:payoutMismatches')}</dt>
              <dd
                className={`mt-1 text-sm font-semibold ${
                  result.actual.payoutMismatches > 0 ? 'text-ms-loss' : 'text-ms-text'
                }`}
              >
                {formatNumber(result.actual.payoutMismatches, lang, 0)}
              </dd>
            </div>
          </dl>
          {result.chiSquared === null && (
            <p className="mt-3 text-xs text-ms-muted">
              {msg('fairnessLab:chiSquaredTestCouldNotFormAt')}
            </p>
          )}
        </section>

        <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-gold">
            {msg('fairnessLab:sampleSizeNeededToDetectAnRtp')}
          </h3>

          {detectionN === null ? (
            <div className="rounded-lg border border-ms-border bg-ms-bg p-4">
              <p className="text-sm font-semibold text-ms-text">
                {msg('fairnessLab:thereIsNoDifferenceToDetect')}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ms-muted">
                {msg('fairnessLab:thisScenarioUsesTheExactDeclaredRules')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <dl className="grid grid-cols-1 gap-3 tabular-nums sm:grid-cols-3">
                <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                  <dt className="text-xs text-ms-muted">{msg('fairnessLab:trialsNeeded')}</dt>
                  <dd className="mt-1 text-base font-semibold text-ms-gold">
                    {formatNumber(detectionN, lang, 0)}
                  </dd>
                </div>
                <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                  <dt className="text-xs text-ms-muted">{msg('fairnessLab:totalWagerCost')}</dt>
                  <dd className="mt-1 text-base font-semibold text-ms-text">
                    {detectionCostMinor !== null ? formatCredits(detectionCostMinor, lang) : '—'}
                  </dd>
                </div>
                <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                  <dt className="text-xs text-ms-muted">{msg('fairnessLab:expectedLoss')}</dt>
                  <dd className="mt-1 text-base font-semibold text-ms-loss">
                    {detectionExpectedLossMinor !== null
                      ? formatCredits(-Math.abs(detectionExpectedLossMinor), lang, { signed: true })
                      : '—'}
                  </dd>
                </div>
              </dl>
              <p className="text-xs leading-relaxed text-ms-muted">
                {msg('fairnessLab:calculatedForSignificanceLevel0001With')}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Side-by-side comparison: Actual vs Fair control (same seed) */}
      <section className="space-y-3">
        <div>
          <h3 className="font-heading text-base font-semibold text-ms-gold">
            {msg('fairnessLab:sideBySideComparisonActualGameVs')}
          </h3>
          <p className="mt-0.5 text-xs text-ms-muted">
            {msg('fairnessLab:theControlRunsTheDeclaredGameWith', {
              declared: lang === 'th' ? scenarioLabel.declaredTh : scenarioLabel.declaredEn,
              seed: config.seed,
            })}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ResultSummary
            summary={result.actual}
            theoreticalRtp={actualMetrics.rtp}
            title={msg('fairnessLab:testedGameActualHiddenRules')}
          />
          <ResultSummary
            summary={result.control}
            theoreticalRtp={declaredMetrics.rtp}
            title={msg('fairnessLab:controlDeclaredGameSameSeed')}
          />
        </div>
      </section>
    </div>
  );
}
