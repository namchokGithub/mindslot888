import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  computeTheoreticalMetrics,
  createModelForSelection,
  type ExperimentConfig,
  type RunSummary,
} from '@/engine';
import { ResultSummary } from '@/shared/components/ResultSummary';
import { Chart } from '@/shared/components/charts/Chart';
import { formatCredits, formatNumber, formatPercent, minorToCredits } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { getMessages } from '@/app/i18n/messages';

export interface ResultsRevealPanelProps {
  modelId: 'slot' | 'lottery';
  summary: RunSummary | null;
  config: ExperimentConfig | null;
  modeLabel: string;
}

export function ResultsRevealPanel({
  modelId,
  summary,
  config,
  modeLabel,
}: ResultsRevealPanelProps) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const theme = useSettingsStore((s) => s.theme);

  const metrics = useMemo(() => {
    if (!config) return null;
    try {
      return computeTheoreticalMetrics(createModelForSelection(config.game).distribution());
    } catch {
      return null;
    }
  }, [config]);

  const chartData = useMemo(() => {
    if (!summary || !config) return null;

    const initialCredits = minorToCredits(config.initialBalance);
    const rawPoints = summary.timeline.map((pt) => ({
      trial: pt.trial,
      balanceCredits: minorToCredits(pt.balance),
    }));

    const seriesPoints =
      rawPoints.length > 0 && rawPoints[0]!.trial === 0
        ? rawPoints.slice(0, 501)
        : [{ trial: 0, balanceCredits: initialCredits }, ...rawPoints].slice(0, 501);

    const lineColor = theme === 'dark' ? '#D4AF37' : '#7A5A12';
    const refColor = theme === 'dark' ? '#8FB8DE' : '#2A5D8F';
    const gridColor = theme === 'dark' ? '#49351C' : '#E3D2A5';
    const axisLabelColor = theme === 'dark' ? '#C9B896' : '#6B5636';

    const option: EChartsCoreOption = {
      grid: { top: 24, right: 20, bottom: 48, left: 68 },
      tooltip: {
        trigger: 'axis',
      },
      xAxis: {
        type: 'value',
        name: msg('simulationLab:trial'),
        nameLocation: 'middle',
        nameGap: 30,
        min: 0,
        axisLabel: { color: axisLabelColor },
        nameTextStyle: { color: axisLabelColor },
        splitLine: { lineStyle: { color: gridColor, opacity: 0.4 } },
      },
      yAxis: {
        type: 'value',
        name: msg('simulationLab:credits'),
        nameTextStyle: { color: axisLabelColor },
        axisLabel: { color: axisLabelColor },
        splitLine: { lineStyle: { color: gridColor, opacity: 0.4 } },
      },
      series: [
        {
          name: msg('simulationLab:virtualBalance'),
          type: 'line',
          showSymbol: seriesPoints.length <= 25,
          symbolSize: 5,
          smooth: false,
          lineStyle: { width: 2, color: lineColor },
          itemStyle: { color: lineColor },
          data: seriesPoints.map((p) => [p.trial, p.balanceCredits]),
          markLine: {
            silent: true,
            symbol: ['none', 'none'],
            lineStyle: { type: 'dashed', color: refColor },
            label: {
              formatter: msg('simulationLab:start'),
              color: refColor,
              position: 'insideEndTop',
            },
            data: [{ yAxis: initialCredits }],
          },
        },
      ],
    };

    const tableHeaders = [msg('simulationLab:trial'), msg('simulationLab:virtualBalanceCredits')];

    const tableRows = seriesPoints.map((p) => [
      formatNumber(p.trial, lang, 0),
      formatNumber(p.balanceCredits, lang, 2),
    ]);

    const chartSummary = msg('simulationLab:startedAtAndEndedAtAfterTrials', {
      initialBalance: formatCredits(config.initialBalance, lang),
      finalBalance: formatCredits(summary.finalBalance, lang),
      trials: formatNumber(summary.trials, lang, 0),
    });

    return { option, tableHeaders, tableRows, chartSummary };
  }, [summary, config, lang, theme, msg]);

  if (!summary || !config || !metrics) {
    return (
      <section className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
        <h2 className="font-heading text-base font-semibold text-ms-gold">
          {msg('simulationLab:resultsAnalysis')}
        </h2>
        <p className="mt-2 max-w-md text-sm text-ms-muted">
          {msg('simulationLab:runASingleTrialOrPressStart')}
        </p>
      </section>
    );
  }

  const expectedNetMinor = Math.round(-summary.totalWagered * metrics.houseEdge);
  const varianceDiffMinor = summary.net - expectedNetMinor;

  return (
    <div className="space-y-4">
      <ResultSummary
        summary={summary}
        theoreticalRtp={metrics.rtp}
        title={msg('simulationLab:experimentSummary', { modeLabel })}
      />

      {chartData && (
        <Chart
          title={msg('simulationLab:virtualBalanceOverTrials')}
          summary={chartData.chartSummary}
          option={chartData.option}
          tableHeaders={chartData.tableHeaders}
          tableRows={chartData.tableRows}
        />
      )}

      {/* Behind the Game reveal panel */}
      <section
        aria-labelledby="behind-reveal-heading"
        className="surface-accent space-y-3 rounded-xl border border-ms-border p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="behind-reveal-heading"
            className="font-heading text-base font-semibold text-ms-gold"
          >
            {msg('simulationLab:behindTheGameActualVsExpected')}
          </h2>
          <span className="text-xs text-ms-muted tabular-nums">
            {msg('simulationLab:houseEdge')}
            <strong className="text-ms-loss">{formatPercent(metrics.houseEdge, lang, 2)}</strong>
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-3 tabular-nums sm:grid-cols-3">
          <div className="rounded-lg border border-ms-border bg-black/25 p-3">
            <dt className="text-xs text-ms-muted">{msg('simulationLab:expectedNet')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatCredits(expectedNetMinor, lang, { signed: true })}
            </dd>
            <p className="mt-0.5 text-[11px] text-ms-muted">
              {msg('simulationLab:totalWageredHouseEdge')}
            </p>
          </div>

          <div className="rounded-lg border border-ms-border bg-black/25 p-3">
            <dt className="text-xs text-ms-muted">{msg('simulationLab:actualNet')}</dt>
            <dd
              className={`mt-1 text-base font-semibold ${
                summary.net < 0 ? 'text-ms-loss' : summary.net > 0 ? 'text-ms-gain' : 'text-ms-text'
              }`}
            >
              {formatCredits(summary.net, lang, { signed: true })}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-black/25 p-3">
            <dt className="text-xs text-ms-muted">{msg('simulationLab:differenceVariance')}</dt>
            <dd
              className={`mt-1 text-base font-semibold ${
                varianceDiffMinor < 0
                  ? 'text-ms-loss'
                  : varianceDiffMinor > 0
                    ? 'text-ms-gain'
                    : 'text-ms-text'
              }`}
            >
              {formatCredits(varianceDiffMinor, lang, { signed: true })}
            </dd>
          </div>
        </dl>

        <p className="text-xs leading-relaxed text-ms-muted">
          {msg('simulationLab:overSmallSamplesVarianceCanPushActual')}
        </p>

        <div>
          <Link
            to={`/lab/behind/${modelId}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-gold-highlight px-4 text-sm font-medium text-ms-gold-highlight transition-colors hover:bg-black/20"
          >
            <span>{msg('simulationLab:exploreFullBehindTheGame')}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
