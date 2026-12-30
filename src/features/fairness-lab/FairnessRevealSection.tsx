import { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  Scale,
  ShieldAlert,
} from 'lucide-react';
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

const GUESS_LABELS: Record<PreRevealGuess, { th: string; en: string }> = {
  yes: { th: 'ใช่', en: 'Yes' },
  no: { th: 'ไม่ใช่', en: 'No' },
  unsure: { th: 'บอกไม่ได้', en: 'Cannot tell' },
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
  if (modelId === 'lottery') {
    return lang === 'th' ? `หลักหน่วย ${key}` : `Units ${key}`;
  }
  return key;
}

export function FairnessRevealSection({
  config,
  result,
  userGuess,
}: FairnessRevealSectionProps) {
  const lang = useSettingsStore((s) => s.language);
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
        data: [
          lang === 'th' ? 'ความน่าจะเป็นที่ประกาศ (%)' : 'Declared probability (%)',
          lang === 'th' ? 'ความถี่ที่เกิดขึ้นจริง (%)' : 'Observed frequency (%)',
        ],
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
          name: lang === 'th' ? 'ความน่าจะเป็นที่ประกาศ (%)' : 'Declared probability (%)',
          type: 'bar',
          data: categoryRows.map((row) => Number((row.declaredProbability * 100).toFixed(3))),
          itemStyle: { color: declaredColor, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: lang === 'th' ? 'ความถี่ที่เกิดขึ้นจริง (%)' : 'Observed frequency (%)',
          type: 'bar',
          data: categoryRows.map((row) => Number((row.observedProbability * 100).toFixed(3))),
          itemStyle: { color: observedColor, borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  }, [categoryRows, lang, theme]);

  const tableHeaders =
    lang === 'th'
      ? ['หมวดหมู่', 'ที่ประกาศ (%)', 'ที่สังเกตได้ (%)', 'จำนวนคาดหวัง', 'จำนวนที่เกิดจริง']
      : ['Category', 'Declared (%)', 'Observed (%)', 'Expected count', 'Observed count'];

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
              {lang === 'th' ? 'เปิดเผยเบื้องหลังสถานการณ์สมมติ' : 'Hypothetical Scenario Reveal'}
            </h2>
          </div>
          <span className="rounded-lg border border-ms-border bg-ms-bg px-3 py-1 text-xs text-ms-muted">
            {lang === 'th'
              ? `คำตอบก่อนเปิดเผยของคุณ: ${GUESS_LABELS[userGuess].th} (ไม่มีการให้คะแนน)`
              : `Your pre-reveal impression: ${GUESS_LABELS[userGuess].en} (not scored)`}
          </span>
        </div>

        {/* Status badge + mandatory limitation text */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div
            className={`rounded-xl border-2 bg-ms-bg p-4 ${statusMeta.borderClass}`}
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
                ? 'สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง'
                : 'Hypothetical scenario. Not based on a real website.'}
            </p>
          </div>

          <div className="rounded-xl border border-ms-border bg-ms-bg p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ms-gold">
              <Info className="size-4 shrink-0" aria-hidden="true" />
              <span>{lang === 'th' ? 'ข้อจำกัดสำคัญที่ต้องทราบ' : 'Important limitation'}</span>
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
          </div>
        </div>

        {/* Hidden rules explanation */}
        <div className="surface-accent space-y-2 rounded-xl border border-ms-border p-4">
          <h3 className="font-heading text-base font-semibold text-ms-gold-highlight">
            {lang === 'th' ? 'กติกาจริงเบื้องหลังสถานการณ์นี้' : 'Actual hidden rules behind this scenario'}
          </h3>
          <p className="text-sm font-medium text-ms-text">
            {lang === 'th' ? scenarioLabel.actualTh : scenarioLabel.actualEn}
          </p>
          <p className="text-xs leading-relaxed text-ms-muted">
            {lang === 'th' ? scenarioLabel.noteTh : scenarioLabel.noteEn}
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-3 pt-2 text-xs tabular-nums sm:grid-cols-3">
            <div className="rounded-lg border border-ms-border/70 bg-black/20 p-3">
              <dt className="text-ms-muted">
                {lang === 'th' ? 'RTP ที่ประกาศ' : 'Declared RTP'}
              </dt>
              <dd className="mt-1 text-base font-semibold text-ms-gold-highlight">
                {formatPercent(declaredMetrics.rtp, lang, 2)}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border/70 bg-black/20 p-3">
              <dt className="text-ms-muted">
                {lang === 'th' ? 'RTP จริงตามโมเดลเบื้องหลัง' : 'Actual model RTP'}
              </dt>
              <dd className="mt-1 text-base font-semibold text-ms-text">
                {formatPercent(actualMetrics.rtp, lang, 2)}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border/70 bg-black/20 p-3">
              <dt className="text-ms-muted">
                {lang === 'th' ? 'RTP ที่สังเกตได้จากการทดลอง' : 'Observed RTP'}
              </dt>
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
          title={
            lang === 'th'
              ? 'เปรียบเทียบความน่าจะเป็นที่ประกาศกับความถี่ที่เกิดขึ้นจริง'
              : 'Declared probability vs observed frequency'
          }
          summary={
            scenario.modelId === 'lottery'
              ? lang === 'th'
                ? 'สัดส่วนหลักหน่วย 0–9 จากการทดลอง เทียบกับความน่าจะเป็นสม่ำเสมอ 10% ต่อหลัก'
                : 'Observed units-digit frequencies (0–9) compared against the declared 10% uniform distribution.'
              : lang === 'th'
                ? 'สัดส่วนผลลัพธ์แต่ละประเภทของสล็อต เทียบกับความน่าจะเป็นที่ประกาศ'
                : 'Observed slot outcome frequencies compared against declared probabilities.'
          }
          option={chartOption}
          height={300}
          tableHeaders={tableHeaders}
          tableRows={tableRows}
        />

        <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-gold">
            {lang === 'th'
              ? 'ตารางเปรียบเทียบความถี่ตามหมวดหมู่'
              : 'Category frequency comparison table'}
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
            {lang === 'th' ? 'รายละเอียดการทดสอบทางสถิติ' : 'Statistical test details'}
          </h3>
          <dl className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'ค่าสถิติ Chi-squared (χ²)' : 'Chi-squared statistic (χ²)'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {result.chiSquared ? formatNumber(result.chiSquared.statistic, lang, 4) : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'องศาเสรี (df)' : 'Degrees of freedom (df)'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {result.chiSquared
                  ? formatNumber(result.chiSquared.degreesOfFreedom, lang, 0)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'ค่า p-value (Chi-squared)' : 'Chi-squared p-value'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {result.chiSquared ? formatPValue(result.chiSquared.pValue, lang) : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'ค่า z-score ของ RTP' : 'RTP z-score'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {Number.isFinite(result.rtpTest.z)
                  ? formatNumber(result.rtpTest.z, lang, 4)
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th' ? 'ค่า p-value ของ RTP' : 'RTP p-value'}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ms-text">
                {formatPValue(result.rtpTest.pValue, lang)}
              </dd>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <dt className="text-xs text-ms-muted">
                {lang === 'th'
                  ? 'จำนวนรอบที่จ่ายไม่ตรงตาราง'
                  : 'Payout mismatches'}
              </dt>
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
              {lang === 'th'
                ? 'ไม่สามารถคำนวณ Chi-squared ได้เนื่องจากจำนวนรอบน้อยเกินกว่าจะจัดกลุ่มที่มีค่าคาดหวังอย่างน้อย 5 ได้ครบ 2 กลุ่ม'
                : 'Chi-squared test could not form at least two bins with an expected count of 5 or more.'}
            </p>
          )}
        </section>

        <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-gold">
            {lang === 'th'
              ? 'การวิเคราะห์ขนาดตัวอย่างที่ต้องใช้เพื่อตรวจจับความแตกต่าง'
              : 'Sample size needed to detect an RTP difference'}
          </h3>

          {detectionN === null ? (
            <div className="rounded-lg border border-ms-border bg-ms-bg p-4">
              <p className="text-sm font-semibold text-ms-text">
                {lang === 'th' ? 'ไม่มีความแตกต่างให้ตรวจจับ' : 'There is no difference to detect'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ms-muted">
                {lang === 'th'
                  ? 'สถานการณ์นี้ใช้กติกาเดียวกับที่ประกาศทุกประการ (RTP จริงเท่ากับ RTP ที่ประกาศ) จึงไม่มีความแตกต่างให้ตรวจจับด้วยสูตรขนาดตัวอย่าง'
                  : 'This scenario uses the exact declared rules (actual RTP equals declared RTP), so there is no difference to detect.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <dl className="grid grid-cols-1 gap-3 tabular-nums sm:grid-cols-3">
                <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                  <dt className="text-xs text-ms-muted">
                    {lang === 'th' ? 'จำนวนรอบโดยประมาณ' : 'Trials needed'}
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-ms-gold">
                    {formatNumber(detectionN, lang, 0)}
                  </dd>
                </div>
                <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                  <dt className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ยอดเครดิตที่ต้องหมุนเวียน' : 'Total wager cost'}
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-ms-text">
                    {detectionCostMinor !== null ? formatCredits(detectionCostMinor, lang) : '—'}
                  </dd>
                </div>
                <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                  <dt className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ขาดทุนคาดหมายระหว่างทดสอบ' : 'Expected loss'}
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-ms-loss">
                    {detectionExpectedLossMinor !== null
                      ? formatCredits(-Math.abs(detectionExpectedLossMinor), lang, { signed: true })
                      : '—'}
                  </dd>
                </div>
              </dl>
              <p className="text-xs leading-relaxed text-ms-muted">
                {lang === 'th'
                  ? 'คำนวณที่ระดับนัยสำคัญ α = 0.001 และอำนาจการทดสอบประมาณ 80% จะเห็นได้ว่าแม้เกมจะเสียเปรียบกว่าที่ประกาศมาก ผู้เล่นก็ต้องใช้เครดิตหมุนเวียนและยอมรับการขาดทุนจำนวนมากจึงจะตรวจพบความแตกต่างทางสถิติได้'
                  : 'Calculated for significance level α = 0.001 with ~80% power. Even with a large hidden disadvantage, detecting it statistically requires heavy turnover and substantial expected loss.'}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Side-by-side comparison: Actual vs Fair control (same seed) */}
      <section className="space-y-3">
        <div>
          <h3 className="font-heading text-base font-semibold text-ms-gold">
            {lang === 'th'
              ? 'เปรียบเทียบผลจากเกมจริงกับชุดควบคุมที่ยุติธรรม (ใช้ seed เดียวกัน)'
              : 'Side-by-side comparison: Actual game vs Fair control (same seed)'}
          </h3>
          <p className="mt-0.5 text-xs text-ms-muted">
            {lang === 'th'
              ? `ชุดควบคุมใช้เกมที่ประกาศ (${scenarioLabel.declaredTh}) ด้วย seed "${config.seed}" และจำนวนรอบเท่ากัน`
              : `The control runs the declared game (${scenarioLabel.declaredEn}) with the same seed "${config.seed}" and trial count.`}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ResultSummary
            summary={result.actual}
            theoreticalRtp={actualMetrics.rtp}
            title={
              lang === 'th'
                ? 'เกมที่ทดลอง (กติกาจริงเบื้องหลัง)'
                : 'Tested game (actual hidden rules)'
            }
          />
          <ResultSummary
            summary={result.control}
            theoreticalRtp={declaredMetrics.rtp}
            title={
              lang === 'th'
                ? 'ชุดควบคุม (เกมตามที่ประกาศ)'
                : 'Control (declared game, same seed)'
            }
          />
        </div>
      </section>
    </div>
  );
}
