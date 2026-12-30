import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, Info, ShieldAlert } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import type { ExperimentRecord, FairnessStatus, TheoreticalMetrics } from '@/engine';
import type { AppLanguage } from '@/app/i18n/setup';
import { Chart } from '@/shared/components/charts/Chart';
import { ResultSummary } from '@/shared/components/ResultSummary';
import { FAIRNESS_SCENARIO_LABELS } from '@/shared/constants/scenarios';
import { formatCredits, formatNumber, formatPercent, minorToCredits } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { getMessages } from '@/app/i18n/messages';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

type RunsRecord = Extract<ExperimentRecord, { kind: 'single' | 'batch' | 'comparison' }>;
type FairnessRecord = Extract<ExperimentRecord, { kind: 'fairness' }>;
type PopulationRecord = Extract<ExperimentRecord, { kind: 'population' }>;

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
    th: inThai('experimentReport:notEnoughTrialsToJudge'),
    en: inEnglish('experimentReport:notEnoughTrialsToJudge'),
    borderClass: 'border-ms-info',
    textClass: 'text-ms-info',
    Icon: HelpCircle,
  },
  consistent: {
    th: inThai('experimentReport:consistentWithTheDeclaredOdds'),
    en: inEnglish('experimentReport:consistentWithTheDeclaredOdds'),
    borderClass: 'border-ms-gain',
    textClass: 'text-ms-gain',
    Icon: CheckCircle2,
  },
  unusual: {
    th: inThai('experimentReport:unusualRepeatWithANewSeed'),
    en: inEnglish('experimentReport:unusualRepeatWithANewSeed'),
    borderClass: 'border-ms-gold',
    textClass: 'text-ms-gold',
    Icon: AlertTriangle,
  },
  inconsistent: {
    th: inThai('experimentReport:doesNotMatchTheDeclaredOdds'),
    en: inEnglish('experimentReport:doesNotMatchTheDeclaredOdds'),
    borderClass: 'border-ms-loss',
    textClass: 'text-ms-loss',
    Icon: ShieldAlert,
  },
  payoutMismatch: {
    th: inThai('experimentReport:paidDifferentlyFromTheDeclaredPayTable'),
    en: inEnglish('experimentReport:paidDifferentlyFromTheDeclaredPayTable'),
    borderClass: 'border-ms-loss',
    textClass: 'text-ms-loss',
    Icon: ShieldAlert,
  },
};

function formatPValue(pValue: number, lang: AppLanguage): string {
  if (!Number.isFinite(pValue)) return '—';
  if (pValue === 0) return '< 0.0001 (0)';
  if (pValue < 0.0001) return `< 0.0001 (${pValue.toExponential(2)})`;
  return formatNumber(pValue, lang, 4, 4);
}

function getPalette(theme: 'dark' | 'light') {
  return theme === 'dark'
    ? {
        series: ['#D4AF37', '#8FB8DE', '#7FC8A9', '#F08A8A'],
        gain: '#7FC8A9',
        loss: '#F08A8A',
        info: '#8FB8DE',
        gold: '#D4AF37',
        muted: '#C9B896',
        grid: '#49351C',
      }
    : {
        series: ['#7A5A12', '#2A5D8F', '#1F6B4A', '#A3262F'],
        gain: '#1F6B4A',
        loss: '#A3262F',
        info: '#2A5D8F',
        gold: '#7A5A12',
        muted: '#6B5636',
        grid: '#D4AF37',
      };
}

export function RunsReportSection({
  record,
  theoretical,
}: {
  record: RunsRecord;
  theoretical: TheoreticalMetrics[];
}) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const theme = useSettingsStore((s) => s.theme);
  const palette = useMemo(() => getPalette(theme), [theme]);

  const timelineChart = useMemo(() => {
    const series = record.runs.map((run, idx) => {
      const initialCredits = minorToCredits(run.config.initialBalance);
      const raw = run.summary.timeline.map((pt) => [pt.trial, minorToCredits(pt.balance)]);
      const points =
        raw.length > 0 && raw[0]![0] === 0
          ? raw.slice(0, 501)
          : [[0, initialCredits], ...raw].slice(0, 501);
      const color = palette.series[idx % palette.series.length]!;
      return {
        name: run.label,
        type: 'line',
        showSymbol: points.length <= 25,
        symbolSize: 5,
        smooth: false,
        lineStyle: { width: 2, color },
        itemStyle: { color },
        data: points,
        ...(record.runs.length === 1
          ? {
              markLine: {
                silent: true,
                symbol: ['none', 'none'],
                lineStyle: { type: 'dashed', color: palette.info },
                label: {
                  formatter: msg('experimentReport:start'),
                  color: palette.info,
                  position: 'insideEndTop',
                },
                data: [{ yAxis: initialCredits }],
              },
            }
          : {}),
      };
    });

    const option: EChartsCoreOption = {
      grid: { top: record.runs.length > 1 ? 42 : 24, right: 20, bottom: 48, left: 68 },
      tooltip: { trigger: 'axis' },
      ...(record.runs.length > 1
        ? {
            legend: {
              top: 0,
              data: record.runs.map((r) => r.label),
            },
          }
        : {}),
      xAxis: {
        type: 'value',
        name: msg('experimentReport:trial'),
        nameLocation: 'middle',
        nameGap: 30,
        min: 0,
        axisLabel: { color: palette.muted },
        nameTextStyle: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.4 } },
      },
      yAxis: {
        type: 'value',
        name: msg('experimentReport:credits'),
        nameTextStyle: { color: palette.muted },
        axisLabel: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.4 } },
      },
      series,
    };

    const tableHeaders =
      record.runs.length === 1
        ? [msg('experimentReport:trial'), msg('experimentReport:virtualBalanceCredits')]
        : [
            msg('experimentReport:run'),
            msg('experimentReport:trials'),
            msg('experimentReport:initial'),
            msg('experimentReport:final'),
            msg('experimentReport:net'),
          ];

    const tableRows =
      record.runs.length === 1
        ? (series[0]?.data ?? []).map((pt) => [
            formatNumber(pt[0]!, lang, 0),
            formatNumber(pt[1]!, lang, 2),
          ])
        : record.runs.map((run) => [
            run.label,
            formatNumber(run.summary.trials, lang, 0),
            formatCredits(run.config.initialBalance, lang, { showUnit: false }),
            formatCredits(run.summary.finalBalance, lang, { showUnit: false }),
            formatCredits(run.summary.net, lang, { signed: true, showUnit: false }),
          ]);

    const first = record.runs[0];
    const summary =
      record.runs.length === 1 && first
        ? msg('experimentReport:startedAtAndEndedAtAfterTrials', {
            initialBalance: formatCredits(first.config.initialBalance, lang),
            finalBalance: formatCredits(first.summary.finalBalance, lang),
            trials: formatNumber(first.summary.trials, lang, 0),
          })
        : msg('experimentReport:balanceTimelineComparisonAcrossRuns', {
            runsTotal: formatNumber(record.runs.length, lang, 0),
          });

    return { option, tableHeaders, tableRows, summary };
  }, [record.runs, lang, palette, msg]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {record.runs.map((run, idx) => (
          <ResultSummary
            key={`${run.label}-${idx}`}
            summary={run.summary}
            theoreticalRtp={theoretical[idx]?.rtp}
            title={run.label}
          />
        ))}
      </div>

      <Chart
        title={msg('experimentReport:virtualBalanceTimeline')}
        summary={timelineChart.summary}
        option={timelineChart.option}
        height={300}
        tableHeaders={timelineChart.tableHeaders}
        tableRows={timelineChart.tableRows}
      />
    </div>
  );
}

export function FairnessReportSection({
  record,
  theoretical,
  detectionSampleSize,
}: {
  record: FairnessRecord;
  theoretical: TheoreticalMetrics[];
  detectionSampleSize: number | null;
}) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const theme = useSettingsStore((s) => s.theme);
  const palette = useMemo(() => getPalette(theme), [theme]);

  const declaredMetrics = theoretical[0];
  const actualMetrics = theoretical[1];
  const scenarioLabel = FAIRNESS_SCENARIO_LABELS[record.config.fairnessId];
  const isLottery = record.config.fairnessId === 'biased-drum';
  const statusMeta = STATUS_META[record.result.status];
  const StatusIcon = statusMeta.Icon;

  const categoryChart = useMemo(() => {
    const totalTrials = record.result.actual.trials;
    const rows = record.result.categories.map((cat) => {
      const label = isLottery ? msg('experimentReport:units', { keyValue: cat.key }) : cat.key;
      const observedProb = totalTrials > 0 ? cat.observedCount / totalTrials : 0;
      const expectedCount = cat.declaredProbability * totalTrials;
      return {
        label,
        declaredProbability: cat.declaredProbability,
        observedProb,
        expectedCount,
        observedCount: cat.observedCount,
      };
    });

    const option: EChartsCoreOption = {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: {
        top: 0,
        data: [msg('experimentReport:declared'), msg('experimentReport:observed')],
      },
      grid: { left: 52, right: 16, top: 40, bottom: 56 },
      xAxis: {
        type: 'category',
        data: rows.map((r) => r.label),
        axisLabel: {
          color: palette.muted,
          rotate: rows.length > 6 ? 30 : 0,
          fontSize: 11,
        },
        axisLine: { lineStyle: { color: palette.grid } },
      },
      yAxis: {
        type: 'value',
        name: '%',
        nameTextStyle: { color: palette.muted },
        axisLabel: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.35 } },
      },
      series: [
        {
          name: msg('experimentReport:declared'),
          type: 'bar',
          data: rows.map((r) => Number((r.declaredProbability * 100).toFixed(3))),
          itemStyle: { color: palette.gold, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: msg('experimentReport:observed'),
          type: 'bar',
          data: rows.map((r) => Number((r.observedProb * 100).toFixed(3))),
          itemStyle: { color: palette.info, borderRadius: [4, 4, 0, 0] },
        },
      ],
    };

    const tableHeaders = [
      msg('experimentReport:category'),
      msg('experimentReport:declared'),
      msg('experimentReport:observed2'),
      msg('experimentReport:expectedCount'),
      msg('experimentReport:observedCount'),
    ];

    const tableRows = rows.map((r) => [
      r.label,
      formatPercent(r.declaredProbability, lang, 3),
      formatPercent(r.observedProb, lang, 3),
      formatNumber(r.expectedCount, lang, 1, 1),
      formatNumber(r.observedCount, lang, 0),
    ]);

    return { option, tableHeaders, tableRows };
  }, [record.result, isLottery, lang, palette, msg]);

  const detectionCostMinor =
    detectionSampleSize !== null ? detectionSampleSize * record.config.wager : null;
  const detectionExpectedLossMinor =
    detectionSampleSize !== null && actualMetrics
      ? Math.round(detectionSampleSize * record.config.wager * (1 - actualMetrics.rtp))
      : null;

  return (
    <div className="space-y-6">
      {/* Status & mandatory limitation */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section
          className={`rounded-xl border-2 bg-ms-surface p-4 ${statusMeta.borderClass}`}
          role="status"
        >
          <div className="text-xs font-medium text-ms-muted">
            {msg('experimentReport:statisticalAssessmentStatus')}
          </div>
          <div className={`mt-2 flex items-start gap-2.5 ${statusMeta.textClass}`}>
            <StatusIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span className="font-heading text-base font-semibold">{statusMeta[lang]}</span>
          </div>
          <p className="mt-2 text-xs text-ms-muted">
            {msg('experimentReport:hypotheticalScenarioNotBasedOnAReal', {
              name: lang === 'th' ? scenarioLabel.nameTh : scenarioLabel.nameEn,
            })}
          </p>
          <p className="mt-1 text-xs text-ms-text">
            {lang === 'th' ? scenarioLabel.actualTh : scenarioLabel.actualEn}
          </p>
        </section>

        <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ms-gold">
            <Info className="size-4 shrink-0" aria-hidden="true" />
            <span>{msg('experimentReport:statisticalLimitation')}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ms-text">
            {msg('experimentReport:aStatisticalDifferenceIsAReasonTo')}
          </p>
          <p className="mt-1.5 text-xs text-ms-muted">
            {msg('experimentReport:anOutsiderSeesOnlyTheirOwnResults')}
          </p>
        </section>
      </div>

      {/* Declared vs Actual summaries */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ResultSummary
          summary={record.result.actual}
          theoreticalRtp={actualMetrics?.rtp}
          title={msg('experimentReport:testedGameActualHiddenRules')}
        />
        <ResultSummary
          summary={record.result.control}
          theoreticalRtp={declaredMetrics?.rtp}
          title={msg('experimentReport:controlDeclaredGameSameSeed')}
        />
      </div>

      {/* Statistical tests + Detection sample size */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">
            {msg('experimentReport:statisticalTestResults')}
          </h2>
          <dl className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('experimentReport:chiSquared')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {record.result.chiSquared
                  ? formatNumber(record.result.chiSquared.statistic, lang, 4)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {msg('experimentReport:degreesOfFreedomDf')}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {record.result.chiSquared
                  ? formatNumber(record.result.chiSquared.degreesOfFreedom, lang, 0)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('experimentReport:chiSquaredPValue')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {record.result.chiSquared
                  ? formatPValue(record.result.chiSquared.pValue, lang)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('experimentReport:rtpZScore')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {Number.isFinite(record.result.rtpTest.z)
                  ? formatNumber(record.result.rtpTest.z, lang, 4)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('experimentReport:rtpPValue')}</dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {formatPValue(record.result.rtpTest.pValue, lang)}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('experimentReport:payoutMismatches')}</dt>
              <dd
                className={`mt-1 text-sm font-semibold ${
                  record.result.actual.payoutMismatches > 0 ? 'text-ms-loss' : 'text-ms-text'
                }`}
              >
                {formatNumber(record.result.actual.payoutMismatches, lang, 0)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">
            {msg('experimentReport:detectionSampleSize')}
          </h2>
          {detectionSampleSize === null ? (
            <div className="rounded-lg border border-ms-border bg-ms-bg p-4">
              <p className="text-sm font-semibold text-ms-text">
                {msg('experimentReport:thereIsNoDifferenceToDetect')}
              </p>
              <p className="mt-1 text-xs text-ms-muted">
                {msg('experimentReport:actualRtpEqualsDeclaredRtp')}
              </p>
            </div>
          ) : (
            <dl className="grid grid-cols-1 gap-3 tabular-nums sm:grid-cols-3">
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-xs text-ms-muted">{msg('experimentReport:trialsNeeded')}</dt>
                <dd className="mt-1 text-base font-semibold text-ms-gold">
                  {formatNumber(detectionSampleSize, lang, 0)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-xs text-ms-muted">{msg('experimentReport:totalWagerCost')}</dt>
                <dd className="mt-1 text-base font-semibold text-ms-text">
                  {detectionCostMinor !== null ? formatCredits(detectionCostMinor, lang) : '—'}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-xs text-ms-muted">{msg('experimentReport:expectedLoss')}</dt>
                <dd className="mt-1 text-base font-semibold text-ms-loss">
                  {detectionExpectedLossMinor !== null
                    ? formatCredits(-Math.abs(detectionExpectedLossMinor), lang, { signed: true })
                    : '—'}
                </dd>
              </div>
            </dl>
          )}
        </section>
      </div>

      <Chart
        title={msg('experimentReport:declaredProbabilityVsObservedFrequency')}
        summary={msg('experimentReport:observedCategoryFrequenciesComparedAgainst')}
        option={categoryChart.option}
        height={300}
        tableHeaders={categoryChart.tableHeaders}
        tableRows={categoryChart.tableRows}
      />
    </div>
  );
}

export function PopulationReportSection({
  record,
  theoretical,
}: {
  record: PopulationRecord;
  theoretical: TheoreticalMetrics[];
}) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const theme = useSettingsStore((s) => s.theme);
  const palette = useMemo(() => getPalette(theme), [theme]);
  const { summary } = record;
  const metrics = theoretical[0];

  const histogramChart = useMemo(() => {
    const labels = summary.histogram.map((bin) => {
      const fromC = minorToCredits(bin.from);
      const toC = minorToCredits(bin.to);
      if (Math.abs(toC - fromC) < 1e-6) {
        return formatNumber(fromC, lang, 1);
      }
      return `${formatNumber(fromC, lang, 0)}..${formatNumber(toC, lang, 0)}`;
    });

    const data = summary.histogram.map((bin) => {
      const midpoint = (bin.from + bin.to) / 2;
      const color =
        bin.from >= 0
          ? palette.gain
          : bin.to <= 0
            ? palette.loss
            : midpoint >= 0
              ? palette.gain
              : palette.loss;
      return { value: bin.count, itemStyle: { color } };
    });

    const option: EChartsCoreOption = {
      grid: { left: 56, right: 20, top: 24, bottom: 68 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: {
        type: 'category',
        data: labels,
        name: msg('experimentReport:netOutcomeCredits'),
        nameLocation: 'middle',
        nameGap: 50,
        axisLabel: { color: palette.muted, rotate: 35, fontSize: 10 },
        axisLine: { lineStyle: { color: palette.grid } },
      },
      yAxis: {
        type: 'value',
        name: msg('experimentReport:players'),
        nameTextStyle: { color: palette.muted },
        axisLabel: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.45 } },
      },
      series: [
        {
          type: 'bar',
          name: msg('experimentReport:players2'),
          data,
          barCategoryGap: '8%',
        },
      ],
    };

    const tableHeaders = [
      msg('experimentReport:netOutcomeRangeCredits'),
      msg('experimentReport:players'),
      msg('experimentReport:share'),
    ];

    const tableRows = summary.histogram.map((bin) => [
      `${formatCredits(bin.from, lang, { signed: true, showUnit: false })} – ${formatCredits(bin.to, lang, { signed: true, showUnit: false })}`,
      formatNumber(bin.count, lang, 0),
      formatPercent(summary.players > 0 ? bin.count / summary.players : 0, lang, 1),
    ]);

    return { option, tableHeaders, tableRows };
  }, [summary, lang, palette, msg]);

  const pct = (count: number) =>
    summary.players > 0 ? formatPercent(count / summary.players, lang, 1) : '0.0%';

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
        <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">
          {msg('experimentReport:populationSimulationSummary')}
        </h2>
        <dl className="grid grid-cols-2 gap-3 tabular-nums sm:grid-cols-3 lg:grid-cols-4">
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('experimentReport:finishedAhead')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-gain">
              {formatNumber(summary.aheadPlayers, lang, 0)} ({pct(summary.aheadPlayers)})
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('experimentReport:finishedBehind')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatNumber(summary.behindPlayers, lang, 0)} ({pct(summary.behindPlayers)})
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('experimentReport:depleted')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatNumber(summary.depletedPlayers, lang, 0)} ({pct(summary.depletedPlayers)})
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('experimentReport:houseProfit')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-gold">
              {formatCredits(summary.houseProfit, lang, { signed: true })}
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('experimentReport:meanNet')}</dt>
            <dd
              className={`mt-1 text-base font-semibold ${
                summary.meanNet < 0
                  ? 'text-ms-loss'
                  : summary.meanNet > 0
                    ? 'text-ms-gain'
                    : 'text-ms-text'
              }`}
            >
              {formatCredits(Math.round(summary.meanNet), lang, { signed: true })}
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('experimentReport:medianNet')}</dt>
            <dd
              className={`mt-1 text-base font-semibold ${
                summary.medianNet < 0
                  ? 'text-ms-loss'
                  : summary.medianNet > 0
                    ? 'text-ms-gain'
                    : 'text-ms-text'
              }`}
            >
              {formatCredits(Math.round(summary.medianNet), lang, { signed: true })}
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('experimentReport:breakEven')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-text">
              {formatNumber(summary.evenPlayers, lang, 0)} ({pct(summary.evenPlayers)})
            </dd>
          </div>
          {metrics && (
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">{msg('experimentReport:theoreticalRtp')}</dt>
              <dd className="mt-1 text-base font-semibold text-ms-gold">
                {formatPercent(metrics.rtp, lang, 2)}
              </dd>
            </div>
          )}
        </dl>

        {/* Percentiles */}
        <div className="mt-4 border-t border-ms-border pt-3">
          <h3 className="mb-2 text-xs font-semibold text-ms-muted">
            {msg('experimentReport:playerNetOutcomePercentiles')}
          </h3>
          <dl className="grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-5">
            {(['p5', 'p25', 'p50', 'p75', 'p95'] as const).map((key) => {
              const val = summary.percentiles[key];
              return (
                <div key={key} className="rounded-lg border border-ms-border bg-ms-bg p-2.5">
                  <dt className="uppercase text-ms-muted">{key}</dt>
                  <dd
                    className={`mt-0.5 font-semibold ${
                      val < 0 ? 'text-ms-loss' : val > 0 ? 'text-ms-gain' : 'text-ms-text'
                    }`}
                  >
                    {formatCredits(Math.round(val), lang, { signed: true })}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      <Chart
        title={msg('experimentReport:distributionOfPlayerNetOutcomesHistogram')}
        summary={msg('experimentReport:netOutcomeDistributionAcrossSimulated', {
          players: formatNumber(summary.players, lang, 0),
        })}
        option={histogramChart.option}
        height={300}
        tableHeaders={histogramChart.tableHeaders}
        tableRows={histogramChart.tableRows}
      />
    </div>
  );
}
