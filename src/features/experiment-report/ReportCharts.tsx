import { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  ShieldAlert,
} from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import type {
  ExperimentRecord,
  FairnessStatus,
  TheoreticalMetrics,
} from '@/engine';
import type { AppLanguage } from '@/app/i18n/setup';
import { Chart } from '@/shared/components/charts/Chart';
import { ResultSummary } from '@/shared/components/ResultSummary';
import { FAIRNESS_SCENARIO_LABELS } from '@/shared/constants/scenarios';
import {
  formatCredits,
  formatNumber,
  formatPercent,
  minorToCredits,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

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
    th: 'จำนวนรอบยังไม่เพียงพอสำหรับการประเมิน',
    en: 'Not enough trials to judge',
    borderClass: 'border-ms-info',
    textClass: 'text-ms-info',
    Icon: HelpCircle,
  },
  consistent: {
    th: 'สอดคล้องกับอัตราต่อรองที่ประกาศ',
    en: 'Consistent with the declared odds',
    borderClass: 'border-ms-gain',
    textClass: 'text-ms-gain',
    Icon: CheckCircle2,
  },
  unusual: {
    th: 'ผิดปกติ ควรทดลองซ้ำด้วย seed ใหม่',
    en: 'Unusual. Repeat with a new seed',
    borderClass: 'border-ms-gold',
    textClass: 'text-ms-gold',
    Icon: AlertTriangle,
  },
  inconsistent: {
    th: 'ไม่ตรงกับอัตราต่อรองที่ประกาศ',
    en: 'Does not match the declared odds',
    borderClass: 'border-ms-loss',
    textClass: 'text-ms-loss',
    Icon: ShieldAlert,
  },
  payoutMismatch: {
    th: 'จ่ายรางวัลไม่ตรงกับตารางที่ประกาศ',
    en: 'Paid differently from the declared pay table',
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
                  formatter: lang === 'th' ? 'ยอดเริ่มต้น' : 'Start',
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
        name: lang === 'th' ? 'รอบที่' : 'Trial',
        nameLocation: 'middle',
        nameGap: 30,
        min: 0,
        axisLabel: { color: palette.muted },
        nameTextStyle: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.4 } },
      },
      yAxis: {
        type: 'value',
        name: lang === 'th' ? 'เครดิตจำลอง' : 'Credits',
        nameTextStyle: { color: palette.muted },
        axisLabel: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.4 } },
      },
      series,
    };

    const tableHeaders =
      record.runs.length === 1
        ? lang === 'th'
          ? ['รอบที่', 'ยอดเครดิตจำลอง (เครดิต)']
          : ['Trial', 'Virtual balance (credits)']
        : [
            lang === 'th' ? 'ชุดการทดลอง' : 'Run',
            lang === 'th' ? 'จำนวนรอบ' : 'Trials',
            lang === 'th' ? 'ยอดเริ่มต้น' : 'Initial',
            lang === 'th' ? 'ยอดสิ้นสุด' : 'Final',
            lang === 'th' ? 'ผลสุทธิ' : 'Net',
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
        ? lang === 'th'
          ? `เริ่มต้นที่ ${formatCredits(first.config.initialBalance, lang)} และสิ้นสุดที่ ${formatCredits(first.summary.finalBalance, lang)} หลังผ่านไป ${formatNumber(first.summary.trials, lang, 0)} รอบ`
          : `Started at ${formatCredits(first.config.initialBalance, lang)} and ended at ${formatCredits(first.summary.finalBalance, lang)} after ${formatNumber(first.summary.trials, lang, 0)} trials.`
        : lang === 'th'
          ? `เปรียบเทียบเส้นทางยอดเครดิตจำลองของ ${formatNumber(record.runs.length, lang, 0)} ชุดการทดลอง`
          : `Balance timeline comparison across ${formatNumber(record.runs.length, lang, 0)} runs.`;

    return { option, tableHeaders, tableRows, summary };
  }, [record.runs, lang, palette]);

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
        title={lang === 'th' ? 'กราฟยอดเครดิตจำลองตามจำนวนรอบ' : 'Virtual balance timeline'}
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
      const label = isLottery
        ? lang === 'th'
          ? `หลักหน่วย ${cat.key}`
          : `Units ${cat.key}`
        : cat.key;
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
        data: [
          lang === 'th' ? 'ที่ประกาศ (%)' : 'Declared (%)',
          lang === 'th' ? 'ที่เกิดขึ้นจริง (%)' : 'Observed (%)',
        ],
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
          name: lang === 'th' ? 'ที่ประกาศ (%)' : 'Declared (%)',
          type: 'bar',
          data: rows.map((r) => Number((r.declaredProbability * 100).toFixed(3))),
          itemStyle: { color: palette.gold, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: lang === 'th' ? 'ที่เกิดขึ้นจริง (%)' : 'Observed (%)',
          type: 'bar',
          data: rows.map((r) => Number((r.observedProb * 100).toFixed(3))),
          itemStyle: { color: palette.info, borderRadius: [4, 4, 0, 0] },
        },
      ],
    };

    const tableHeaders =
      lang === 'th'
        ? ['หมวดหมู่', 'ที่ประกาศ (%)', 'ที่สังเกตได้ (%)', 'จำนวนคาดหวัง', 'จำนวนที่เกิดจริง']
        : ['Category', 'Declared (%)', 'Observed (%)', 'Expected count', 'Observed count'];

    const tableRows = rows.map((r) => [
      r.label,
      formatPercent(r.declaredProbability, lang, 3),
      formatPercent(r.observedProb, lang, 3),
      formatNumber(r.expectedCount, lang, 1, 1),
      formatNumber(r.observedCount, lang, 0),
    ]);

    return { option, tableHeaders, tableRows };
  }, [record.result, isLottery, lang, palette]);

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
            {lang === 'th' ? 'สถานะการตรวจสอบทางสถิติ' : 'Statistical assessment status'}
          </div>
          <div className={`mt-2 flex items-start gap-2.5 ${statusMeta.textClass}`}>
            <StatusIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span className="font-heading text-base font-semibold">{statusMeta[lang]}</span>
          </div>
          <p className="mt-2 text-xs text-ms-muted">
            {lang === 'th'
              ? `${scenarioLabel.nameTh} — สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง`
              : `${scenarioLabel.nameEn} — Hypothetical scenario. Not based on a real website.`}
          </p>
          <p className="mt-1 text-xs text-ms-text">
            {lang === 'th' ? scenarioLabel.actualTh : scenarioLabel.actualEn}
          </p>
        </section>

        <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ms-gold">
            <Info className="size-4 shrink-0" aria-hidden="true" />
            <span>{lang === 'th' ? 'ข้อจำกัดการตรวจสอบ' : 'Statistical limitation'}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ms-text">
            {lang === 'th'
              ? 'ความแตกต่างทางสถิติเป็นเหตุผลให้ตรวจสอบเพิ่มเติม แต่ไม่ได้พิสูจน์ว่ามีการโกง และผลที่สอดคล้องกันก็ไม่ได้พิสูจน์ว่าเกมยุติธรรม'
              : 'A statistical difference is a reason to investigate. It does not prove cheating. A matching result does not prove fairness.'}
          </p>
          <p className="mt-1.5 text-xs text-ms-muted">
            {lang === 'th'
              ? 'ผู้เล่นภายนอกมองเห็นเฉพาะผลของตนเอง และไม่สามารถทดลองจำนวนมากขนาดนี้ได้โดยไม่ขาดทุนสูง'
              : 'An outsider sees only their own results and could not run a test this large without heavy losses.'}
          </p>
        </section>
      </div>

      {/* Declared vs Actual summaries */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ResultSummary
          summary={record.result.actual}
          theoreticalRtp={actualMetrics?.rtp}
          title={
            lang === 'th'
              ? 'เกมที่ทดลอง (กติกาจริงเบื้องหลัง)'
              : 'Tested game (actual hidden rules)'
          }
        />
        <ResultSummary
          summary={record.result.control}
          theoreticalRtp={declaredMetrics?.rtp}
          title={
            lang === 'th'
              ? 'ชุดควบคุม (เกมตามที่ประกาศ)'
              : 'Control (declared game, same seed)'
          }
        />
      </div>

      {/* Statistical tests + Detection sample size */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">
            {lang === 'th' ? 'ค่าสถิติการทดสอบ' : 'Statistical test results'}
          </h2>
          <dl className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'Chi-squared (χ²)' : 'Chi-squared (χ²)'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {record.result.chiSquared
                  ? formatNumber(record.result.chiSquared.statistic, lang, 4)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'องศาเสรี (df)' : 'Degrees of freedom (df)'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {record.result.chiSquared
                  ? formatNumber(record.result.chiSquared.degreesOfFreedom, lang, 0)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'p-value (Chi-squared)' : 'Chi-squared p-value'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {record.result.chiSquared
                  ? formatPValue(record.result.chiSquared.pValue, lang)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'ค่า z-score ของ RTP' : 'RTP z-score'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {Number.isFinite(record.result.rtpTest.z)
                  ? formatNumber(record.result.rtpTest.z, lang, 4)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'p-value ของ RTP' : 'RTP p-value'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {formatPValue(record.result.rtpTest.pValue, lang)}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'รอบที่จ่ายไม่ตรงตาราง' : 'Payout mismatches'}
              </dt>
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
            {lang === 'th'
              ? 'ขนาดตัวอย่างที่ต้องใช้เพื่อตรวจจับความแตกต่าง'
              : 'Detection sample size'}
          </h2>
          {detectionSampleSize === null ? (
            <div className="rounded-lg border border-ms-border bg-ms-bg p-4">
              <p className="text-sm font-semibold text-ms-text">
                {lang === 'th' ? 'ไม่มีความแตกต่างให้ตรวจจับ' : 'There is no difference to detect'}
              </p>
              <p className="mt-1 text-xs text-ms-muted">
                {lang === 'th'
                  ? 'RTP จริงเท่ากับ RTP ที่ประกาศทุกประการ'
                  : 'Actual RTP equals declared RTP.'}
              </p>
            </div>
          ) : (
            <dl className="grid grid-cols-1 gap-3 tabular-nums sm:grid-cols-3">
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-xs text-ms-muted">
                  {lang === 'th' ? 'จำนวนรอบโดยประมาณ' : 'Trials needed'}
                </dt>
                <dd className="mt-1 text-base font-semibold text-ms-gold">
                  {formatNumber(detectionSampleSize, lang, 0)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-xs text-ms-muted">
                  {lang === 'th' ? 'ยอดหมุนเวียนที่ต้องใช้' : 'Total wager cost'}
                </dt>
                <dd className="mt-1 text-base font-semibold text-ms-text">
                  {detectionCostMinor !== null ? formatCredits(detectionCostMinor, lang) : '—'}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-xs text-ms-muted">
                  {lang === 'th' ? 'ขาดทุนคาดหมาย' : 'Expected loss'}
                </dt>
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
        title={
          lang === 'th'
            ? 'เปรียบเทียบความน่าจะเป็นที่ประกาศกับความถี่ที่เกิดขึ้นจริง'
            : 'Declared probability vs observed frequency'
        }
        summary={
          lang === 'th'
            ? 'สัดส่วนผลลัพธ์แต่ละหมวดหมู่จากการทดลอง เทียบกับความน่าจะเป็นที่ประกาศ'
            : 'Observed category frequencies compared against declared probabilities.'
        }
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
        name: lang === 'th' ? 'ผลสุทธิ (เครดิตจำลอง)' : 'Net outcome (credits)',
        nameLocation: 'middle',
        nameGap: 50,
        axisLabel: { color: palette.muted, rotate: 35, fontSize: 10 },
        axisLine: { lineStyle: { color: palette.grid } },
      },
      yAxis: {
        type: 'value',
        name: lang === 'th' ? 'จำนวนผู้เล่น' : 'Players',
        nameTextStyle: { color: palette.muted },
        axisLabel: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.45 } },
      },
      series: [
        {
          type: 'bar',
          name: lang === 'th' ? 'ผู้เล่น' : 'Players',
          data,
          barCategoryGap: '8%',
        },
      ],
    };

    const tableHeaders =
      lang === 'th'
        ? ['ช่วงผลสุทธิ (เครดิตจำลอง)', 'จำนวนผู้เล่น', 'สัดส่วน']
        : ['Net outcome range (credits)', 'Players', 'Share'];

    const tableRows = summary.histogram.map((bin) => [
      `${formatCredits(bin.from, lang, { signed: true, showUnit: false })} – ${formatCredits(bin.to, lang, { signed: true, showUnit: false })}`,
      formatNumber(bin.count, lang, 0),
      formatPercent(summary.players > 0 ? bin.count / summary.players : 0, lang, 1),
    ]);

    return { option, tableHeaders, tableRows };
  }, [summary, lang, palette]);

  const pct = (count: number) =>
    summary.players > 0 ? formatPercent(count / summary.players, lang, 1) : '0.0%';

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
        <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">
          {lang === 'th' ? 'สรุปผลการจำลองผู้เล่นหลายคน' : 'Population simulation summary'}
        </h2>
        <dl className="grid grid-cols-2 gap-3 tabular-nums sm:grid-cols-3 lg:grid-cols-4">
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ผู้เล่นที่จบกำไร' : 'Finished ahead'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-gain">
              {formatNumber(summary.aheadPlayers, lang, 0)} ({pct(summary.aheadPlayers)})
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ผู้เล่นที่จบขาดทุน' : 'Finished behind'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatNumber(summary.behindPlayers, lang, 0)} ({pct(summary.behindPlayers)})
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'เครดิตหมดก่อนครบ' : 'Depleted'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatNumber(summary.depletedPlayers, lang, 0)} ({pct(summary.depletedPlayers)})
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'กำไรสุทธิเจ้ามือ' : 'House profit'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-gold">
              {formatCredits(summary.houseProfit, lang, { signed: true })}
            </dd>
          </div>
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ผลสุทธิเฉลี่ย (Mean)' : 'Mean net'}
            </dt>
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
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ค่ามัธยฐาน (Median)' : 'Median net'}
            </dt>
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
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'เท่าทุน (Even)' : 'Break even'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-text">
              {formatNumber(summary.evenPlayers, lang, 0)} ({pct(summary.evenPlayers)})
            </dd>
          </div>
          {metrics && (
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'RTP ตามทฤษฎี' : 'Theoretical RTP'}
              </dt>
              <dd className="mt-1 text-base font-semibold text-ms-gold">
                {formatPercent(metrics.rtp, lang, 2)}
              </dd>
            </div>
          )}
        </dl>

        {/* Percentiles */}
        <div className="mt-4 border-t border-ms-border pt-3">
          <h3 className="mb-2 text-xs font-semibold text-ms-muted">
            {lang === 'th' ? 'เปอร์เซ็นไทล์ของผลสุทธิผู้เล่น' : 'Player net outcome percentiles'}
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
        title={
          lang === 'th'
            ? 'ฮิสโตแกรมการกระจายผลสุทธิของผู้เล่น'
            : 'Distribution of player net outcomes (histogram)'
        }
        summary={
          lang === 'th'
            ? `การกระจายผลสุทธิของผู้เล่นจำลอง ${formatNumber(summary.players, lang, 0)} คน`
            : `Net outcome distribution across ${formatNumber(summary.players, lang, 0)} simulated players.`
        }
        option={histogramChart.option}
        height={300}
        tableHeaders={histogramChart.tableHeaders}
        tableRows={histogramChart.tableRows}
      />
    </div>
  );
}
