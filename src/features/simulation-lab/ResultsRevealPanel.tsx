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
import {
  formatCredits,
  formatNumber,
  formatPercent,
  minorToCredits,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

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
        name: lang === 'th' ? 'รอบที่' : 'Trial',
        nameLocation: 'middle',
        nameGap: 30,
        min: 0,
        axisLabel: { color: axisLabelColor },
        nameTextStyle: { color: axisLabelColor },
        splitLine: { lineStyle: { color: gridColor, opacity: 0.4 } },
      },
      yAxis: {
        type: 'value',
        name: lang === 'th' ? 'เครดิตจำลอง' : 'Credits',
        nameTextStyle: { color: axisLabelColor },
        axisLabel: { color: axisLabelColor },
        splitLine: { lineStyle: { color: gridColor, opacity: 0.4 } },
      },
      series: [
        {
          name: lang === 'th' ? 'ยอดเครดิตจำลอง' : 'Virtual balance',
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
              formatter: lang === 'th' ? 'ยอดเริ่มต้น' : 'Start',
              color: refColor,
              position: 'insideEndTop',
            },
            data: [{ yAxis: initialCredits }],
          },
        },
      ],
    };

    const tableHeaders =
      lang === 'th'
        ? ['รอบที่', 'ยอดเครดิตจำลอง (เครดิต)']
        : ['Trial', 'Virtual balance (credits)'];

    const tableRows = seriesPoints.map((p) => [
      formatNumber(p.trial, lang, 0),
      formatNumber(p.balanceCredits, lang, 2),
    ]);

    const chartSummary =
      lang === 'th'
        ? `เริ่มต้นที่ ${formatCredits(config.initialBalance, lang)} และสิ้นสุดที่ ${formatCredits(summary.finalBalance, lang)} หลังผ่านไป ${formatNumber(summary.trials, lang, 0)} รอบ`
        : `Started at ${formatCredits(config.initialBalance, lang)} and ended at ${formatCredits(summary.finalBalance, lang)} after ${formatNumber(summary.trials, lang, 0)} trials.`;

    return { option, tableHeaders, tableRows, chartSummary };
  }, [summary, config, lang, theme]);

  if (!summary || !config || !metrics) {
    return (
      <section className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
        <h2 className="font-heading text-base font-semibold text-ms-gold">
          {lang === 'th' ? 'ผลการทดลองและการวิเคราะห์' : 'Results & Analysis'}
        </h2>
        <p className="mt-2 max-w-md text-sm text-ms-muted">
          {lang === 'th'
            ? 'เริ่มทดลอง 1 ครั้ง หรือกด "เริ่มการจำลอง" เพื่อดูสรุปผลสุทธิ กราฟยอดเครดิต และเปรียบเทียบกับค่าคาดหมายทางคณิตศาสตร์'
            : 'Run a single trial or press "Start simulation" to view net results, the balance chart, and the mathematical expectation comparison.'}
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
        title={
          lang === 'th' ? `สรุปผลการทดลอง (${modeLabel})` : `Experiment summary (${modeLabel})`
        }
      />

      {chartData && (
        <Chart
          title={lang === 'th' ? 'กราฟยอดเครดิตจำลองตามจำนวนรอบ' : 'Virtual balance over trials'}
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
            {lang === 'th' ? 'เบื้องหลังเกม: ผลจริงเทียบกับค่าคาดหมาย' : 'Behind the Game: Actual vs Expected'}
          </h2>
          <span className="text-xs text-ms-muted tabular-nums">
            {lang === 'th' ? 'ความได้เปรียบของเจ้ามือ ' : 'House edge '}
            <strong className="text-ms-loss">{formatPercent(metrics.houseEdge, lang, 2)}</strong>
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-3 tabular-nums sm:grid-cols-3">
          <div className="rounded-lg border border-ms-border bg-black/25 p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ผลสุทธิที่คาดหมายทางคณิตศาสตร์' : 'Expected net'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatCredits(expectedNetMinor, lang, { signed: true })}
            </dd>
            <p className="mt-0.5 text-[11px] text-ms-muted">
              {lang === 'th'
                ? '-(เครดิตที่ลงรวม × ความได้เปรียบเจ้ามือ)'
                : '-(Total wagered × House edge)'}
            </p>
          </div>

          <div className="rounded-lg border border-ms-border bg-black/25 p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ผลสุทธิที่เกิดขึ้นจริง' : 'Actual net'}
            </dt>
            <dd
              className={`mt-1 text-base font-semibold ${
                summary.net < 0
                  ? 'text-ms-loss'
                  : summary.net > 0
                    ? 'text-ms-gain'
                    : 'text-ms-text'
              }`}
            >
              {formatCredits(summary.net, lang, { signed: true })}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-black/25 p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ส่วนต่างจากค่าคาดหมาย (ความผันผวน)' : 'Difference (variance)'}
            </dt>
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
          {lang === 'th'
            ? 'ในจำนวนรอบน้อย ความผันผวนอาจทำให้ผลจริงสูงกว่าหรือต่ำกว่าค่าคาดหมายได้ แต่เมื่อจำนวนรอบและยอดลงเครดิตรวมเพิ่มขึ้น ผลลัพธ์เฉลี่ยจะเข้าใกล้ค่าคาดหมายที่ติดลบเสมอ'
            : 'Over small samples, variance can push actual results above or below expectation. As total trials and wagered credits grow, average returns move closer to the negative mathematical expectation.'}
        </p>

        <div>
          <Link
            to={`/behind/${modelId}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-gold-highlight px-4 text-sm font-medium text-ms-gold-highlight transition-colors hover:bg-black/20"
          >
            <span>
              {lang === 'th' ? 'ดูกลไกและตารางความน่าจะเป็นฉบับเต็ม' : 'Explore full Behind the Game'}
            </span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
