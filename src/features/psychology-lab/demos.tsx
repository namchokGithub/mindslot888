import { useMemo, useState } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  SLOT_PAY_TABLES,
  SLOT_WEIGHT_SETS,
  classifySlotReels,
  computeExpectedValue,
  computeTheoreticalMetrics,
  createModelForSelection,
  createSlotModel,
  createTrialSession,
  runGamblersFallacyDemo,
  runIllusionOfControlDemo,
  runLossChasingComparison,
  type ExperimentConfig,
  type SlotSymbol,
  type TrialResult,
} from '@/engine';
import { Placeholder } from '@/shared/components/Placeholder';
import { Chart } from '@/shared/components/charts/Chart';
import type { PlaceholderAssetId } from '@/shared/constants/placeholders';
import {
  formatCredits,
  formatNetOutcome,
  formatNumber,
  formatPercent,
  minorToCredits,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import type { PsychologyTopicId } from './topics';

const SYMBOL_ASSET: Record<SlotSymbol, PlaceholderAssetId> = {
  SEVEN: 'symbol-seven',
  CROWN: 'symbol-crown',
  BELL: 'symbol-bell',
  GEM: 'symbol-gem',
  CLOVER: 'symbol-clover',
  CHERRY: 'symbol-cherry',
  BLANK: 'symbol-blank',
};

const SYMBOL_LABEL: Record<SlotSymbol, { th: string; en: string }> = {
  SEVEN: { th: 'SEVEN (7)', en: 'SEVEN (7)' },
  CROWN: { th: 'CROWN', en: 'CROWN' },
  BELL: { th: 'BELL', en: 'BELL' },
  GEM: { th: 'GEM', en: 'GEM' },
  CLOVER: { th: 'CLOVER', en: 'CLOVER' },
  CHERRY: { th: 'CHERRY', en: 'CHERRY' },
  BLANK: { th: 'BLANK', en: 'BLANK' },
};

const NEAR_MISS_REELS: readonly [SlotSymbol, SlotSymbol, SlotSymbol] = ['SEVEN', 'SEVEN', 'GEM'];
const PLAIN_LOSS_REELS: readonly [SlotSymbol, SlotSymbol, SlotSymbol] = ['BLANK', 'BLANK', 'GEM'];

function NearMissDemo() {
  const lang = useSettingsStore((s) => s.language);
  const [revealed, setRevealed] = useState(false);

  const wager = 1_000; // 10 credits

  const math = useMemo(() => {
    const weights = SLOT_WEIGHT_SETS.standard;
    const totalStops = Object.values(weights).reduce((acc, w) => acc + w, 0);
    const totalCombos = totalStops ** 3;
    const thirdReelLossStops = totalStops - weights.SEVEN - weights.CHERRY;
    const nearMissWays = weights.SEVEN * weights.SEVEN * thirdReelLossStops;
    const nearMissProb = nearMissWays / totalCombos;

    const nearMissOutcome = classifySlotReels(NEAR_MISS_REELS);
    const plainLossOutcome = classifySlotReels(PLAIN_LOSS_REELS);
    const nearMissPayout = Math.round((wager * SLOT_PAY_TABLES.standard[nearMissOutcome]) / 100);
    const plainLossPayout = Math.round((wager * SLOT_PAY_TABLES.standard[plainLossOutcome]) / 100);

    return {
      totalStops,
      totalCombos,
      thirdReelLossStops,
      nearMissWays,
      nearMissProb,
      nearMissPayout,
      plainLossPayout,
    };
  }, []);

  const nearMissNet = formatNetOutcome(math.nearMissPayout, wager, lang);
  const plainLossNet = formatNetOutcome(math.plainLossPayout, wager, lang);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3">
          <p className="text-xs font-semibold text-ms-gold">
            {lang === 'th' ? 'ผลลัพธ์แบบเกือบถูกรางวัล (Near Miss)' : 'Near-miss pattern'}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {NEAR_MISS_REELS.map((sym, idx) => (
              <Placeholder
                key={`${sym}-${idx}`}
                assetId={SYMBOL_ASSET[sym]}
                label={SYMBOL_LABEL[sym][lang]}
                className="text-xs"
              />
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-ms-border pt-2 text-xs tabular-nums">
            <span className="text-ms-muted">
              {lang === 'th' ? 'เดิมพัน 10 เครดิตจำลอง' : 'Wager: 10 credits'}
            </span>
            <span className="font-semibold text-ms-loss">{nearMissNet.primaryLabel}</span>
          </div>
        </div>

        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3">
          <p className="text-xs font-semibold text-ms-muted">
            {lang === 'th' ? 'ผลลัพธ์แพ้ธรรมดา (Plain Loss)' : 'Plain loss pattern'}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {PLAIN_LOSS_REELS.map((sym, idx) => (
              <Placeholder
                key={`${sym}-${idx}`}
                assetId={SYMBOL_ASSET[sym]}
                label={SYMBOL_LABEL[sym][lang]}
                className="text-xs"
              />
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-ms-border pt-2 text-xs tabular-nums">
            <span className="text-ms-muted">
              {lang === 'th' ? 'เดิมพัน 10 เครดิตจำลอง' : 'Wager: 10 credits'}
            </span>
            <span className="font-semibold text-ms-loss">{plainLossNet.primaryLabel}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={revealed}
        onClick={() => setRevealed(true)}
        className="btn-primary-gold min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {revealed
          ? lang === 'th'
            ? 'แสดงผลการคำนวณแล้ว'
            : 'Calculation revealed'
          : lang === 'th'
            ? 'เปรียบเทียบยอดจ่ายและความน่าจะเป็นจริง'
            : 'Compare payout and exact odds'}
      </button>

      {revealed && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-2 text-sm">
          <p className="font-semibold text-ms-text tabular-nums">
            {lang === 'th'
              ? `ทั้งสองแบบจ่าย 0 เครดิตจำลองเท่ากัน (${nearMissNet.primaryLabel})`
              : `Both outcomes pay 0 credits (${nearMissNet.primaryLabel})`}
          </p>
          <p className="text-ms-muted leading-relaxed tabular-nums">
            {lang === 'th'
              ? `ในน้ำหนักวงล้อมาตรฐาน (slot-standard, ${math.totalStops} ตำแหน่งต่อวงล้อ, ทั้งหมด ${formatNumber(math.totalCombos, lang, 0)} แบบ) โอกาสที่วงล้อ 1 และ 2 ออก SEVEN แล้ววงล้อ 3 ออกสัญลักษณ์ที่ทำให้จ่าย 0 คือ 2 × 2 × ${math.thirdReelLossStops} = ${math.nearMissWays}/${formatNumber(math.totalCombos, lang, 0)} หรือ ${formatPercent(math.nearMissProb, lang, 3)} โดยไม่นับ CHERRY ในช่องที่ 3 เพราะ CHERRY คืน 0.5x (ได้คืนบางส่วน แต่ยังขาดทุนสุทธิ)`
              : `On standard weights (slot-standard, ${math.totalStops} stops per reel, ${formatNumber(math.totalCombos, lang, 0)} total combinations), the exact chance of SEVEN, SEVEN followed by a symbol paying 0 is 2 × 2 × ${math.thirdReelLossStops} = ${math.nearMissWays}/${formatNumber(math.totalCombos, lang, 0)}, or ${formatPercent(math.nearMissProb, lang, 3)}. CHERRY in the 3rd position is excluded because it returns 0.5x (partial return, still a net loss).`}
          </p>
        </div>
      )}
    </div>
  );
}

function getAxisStyles(theme: 'dark' | 'light') {
  const muted = theme === 'dark' ? '#C9B896' : '#6B5636';
  const grid = theme === 'dark' ? '#49351C' : '#D4AF37';
  return {
    nameTextStyle: { color: muted },
    axisLabel: { color: muted },
    axisLine: { lineStyle: { color: grid } },
    splitLine: { lineStyle: { color: grid, opacity: 0.4 } },
  };
}

function GamblersFallacyDemo() {
  const lang = useSettingsStore((s) => s.language);
  const [guess, setGuess] = useState<'higher' | 'same' | 'lower' | null>(null);

  const stats = useMemo(() => {
    const demo = runGamblersFallacyDemo('mindslot-demo', 50_000);
    const theoretical = computeTheoreticalMetrics(createSlotModel('slot-standard').distribution());
    return { demo, theoretical };
  }, []);

  const options: { id: 'higher' | 'same' | 'lower'; th: string; en: string }[] = [
    { id: 'higher', th: 'สูงขึ้น (ถึงตาชนะแล้ว)', en: 'Higher (due for a win)' },
    { id: 'same', th: 'เท่าเดิม (ไม่เปลี่ยนแปลง)', en: 'Same (unchanged)' },
    { id: 'lower', th: 'ต่ำลง (กำลังมือตก)', en: 'Lower (cold streak)' },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3">
        <p className="text-xs font-semibold text-ms-muted">
          {lang === 'th' ? '5 รอบล่าสุด (เดิมพันรอบละ 10 เครดิตจำลอง)' : 'Last 5 trials (10 credits per trial)'}
        </p>
        <div className="grid grid-cols-5 gap-2 text-center text-xs tabular-nums">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="rounded-lg border border-ms-border bg-ms-surface px-2 py-2.5"
            >
              <div className="text-ms-muted">{lang === 'th' ? `รอบ ${n}` : `#${n}`}</div>
              <div className="mt-1 font-semibold text-ms-loss">-10</div>
            </div>
          ))}
        </div>
        <p className="text-sm font-medium text-ms-text">
          {lang === 'th'
            ? 'หลังแพ้ติดกัน 5 รอบ คุณคิดว่าโอกาสได้กำไรสุทธิในรอบที่ 6 เป็นอย่างไร?'
            : 'After 5 consecutive losses, what happens to the chance of a net win on trial 6?'}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={guess !== null}
              onClick={() => setGuess(opt.id)}
              className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                guess === opt.id
                  ? 'border-ms-gold bg-ms-accent text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-surface text-ms-text hover:border-ms-gold'
              } disabled:cursor-not-allowed`}
            >
              {opt[lang]}
            </button>
          ))}
        </div>
      </div>

      {guess !== null && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3 text-sm">
          <p className="font-semibold text-ms-gold">
            {guess === 'same'
              ? lang === 'th'
                ? 'ถูกต้อง: โอกาสในรอบถัดไปเท่าเดิมทุกประการ'
                : 'Correct: The chance on the next trial is completely unchanged.'
              : lang === 'th'
                ? 'คำตอบที่แท้จริงคือ "เท่าเดิม": ทุกรอบเป็นเหตุการณ์อิสระ'
                : 'Actual answer: "Same" — every trial is statistically independent.'}
          </p>
          <p className="text-xs text-ms-muted leading-relaxed tabular-nums">
            {lang === 'th'
              ? `จากการจำลอง ${formatNumber(stats.demo.totalTrials, lang, 0)} รอบด้วย seed "mindslot-demo" (slot-standard) พบช่วงแพ้ติดกันอย่างน้อย 5 รอบทั้งหมด ${formatNumber(stats.demo.streaksOfFiveFound, lang, 0)} ครั้ง`
              : `In ${formatNumber(stats.demo.totalTrials, lang, 0)} simulated trials (seed "mindslot-demo", slot-standard), there were ${formatNumber(stats.demo.streaksOfFiveFound, lang, 0)} trials immediately following 5 or more consecutive losses.`}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-xs text-ms-muted">
                {lang === 'th' ? 'อัตรากำไรสุทธิหลังแพ้ 5 ตาติด' : 'Net-win rate after 5-loss streak'}
              </div>
              <div className="mt-1 text-lg font-semibold text-ms-text">
                {formatPercent(stats.demo.nextTrialNetWinRate, lang, 2)}
              </div>
              <div className="text-xs text-ms-muted">
                {lang === 'th'
                  ? `ค่าทฤษฎีทุกรอบ: ${formatPercent(stats.theoretical.netWinFrequency, lang, 2)}`
                  : `Theoretical baseline: ${formatPercent(stats.theoretical.netWinFrequency, lang, 2)}`}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-xs text-ms-muted">
                {lang === 'th' ? 'อัตราจ่ายคืน (>0) หลังแพ้ 5 ตาติด' : 'Any-payout rate after 5-loss streak'}
              </div>
              <div className="mt-1 text-lg font-semibold text-ms-text">
                {formatPercent(stats.demo.nextTrialHitRate, lang, 2)}
              </div>
              <div className="text-xs text-ms-muted">
                {lang === 'th'
                  ? `ค่าทฤษฎีทุกรอบ: ${formatPercent(stats.theoretical.hitFrequency, lang, 2)}`
                  : `Theoretical baseline: ${formatPercent(stats.theoretical.hitFrequency, lang, 2)}`}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LossChasingDemo() {
  const lang = useSettingsStore((s) => s.language);
  const theme = useSettingsStore((s) => s.theme);
  const [revealed, setRevealed] = useState(false);

  const comparison = useMemo(
    () =>
      runLossChasingComparison({
        seed: 'mindslot-demo',
        initialBalance: 100_000,
        startingWager: 1_000,
        trials: 40,
      }),
    [],
  );

  const houseEdge = useMemo(
    () => computeTheoreticalMetrics(createSlotModel('slot-standard').distribution()).houseEdge,
    [],
  );

  const chartOption = useMemo<EChartsCoreOption>(() => {
    const maxLen = Math.max(comparison.flat.steps.length, comparison.doubling.steps.length);
    const xLabels = Array.from({ length: maxLen + 1 }, (_, i) => String(i));
    const flatSeries = [
      minorToCredits(100_000),
      ...comparison.flat.steps.map((s) => minorToCredits(s.balanceAfter)),
    ];
    const doublingSeries = [
      minorToCredits(100_000),
      ...comparison.doubling.steps.map((s) => minorToCredits(s.balanceAfter)),
    ];
    const flatColor = theme === 'dark' ? '#8FB8DE' : '#2A5D8F';
    const doublingColor = theme === 'dark' ? '#F08A8A' : '#A3262F';

    const axisStyles = getAxisStyles(theme);

    return {
      tooltip: { trigger: 'axis' },
      grid: { top: 24, left: 56, right: 20, bottom: 48 },
      xAxis: {
        ...axisStyles,
        splitLine: { show: false },
        type: 'category',
        name: lang === 'th' ? 'รอบ' : 'Trial',
        nameLocation: 'middle',
        nameGap: 24,
        data: xLabels,
      },
      yAxis: {
        ...axisStyles,
        type: 'value',
        name: lang === 'th' ? 'เครดิตจำลอง' : 'Credits',
      },
      series: [
        {
          name: lang === 'th' ? 'เดิมพันคงที่ (10)' : 'Flat wager (10)',
          type: 'line',
          showSymbol: false,
          data: flatSeries,
          lineStyle: { color: flatColor, width: 2 },
          itemStyle: { color: flatColor },
        },
        {
          name: lang === 'th' ? 'ทบสองเท่าเมื่อขาดทุน' : 'Double after net loss',
          type: 'line',
          showSymbol: false,
          data: doublingSeries,
          lineStyle: { color: doublingColor, width: 2 },
          itemStyle: { color: doublingColor },
        },
      ],
    };
  }, [comparison, lang, theme]);

  const tableRows = useMemo(() => {
    const maxLen = Math.max(comparison.flat.steps.length, comparison.doubling.steps.length);
    return Array.from({ length: maxLen }, (_, idx) => {
      const f = comparison.flat.steps[idx];
      const d = comparison.doubling.steps[idx];
      return [
        idx + 1,
        f ? formatCredits(f.balanceAfter, lang, { showUnit: false }) : '—',
        d ? formatCredits(d.balanceAfter, lang, { showUnit: false }) : '—',
        d ? formatCredits(d.wager, lang, { showUnit: false }) : '—',
      ];
    });
  }, [comparison, lang]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-ms-border bg-ms-bg p-4 text-xs text-ms-muted space-y-1 tabular-nums">
        <p>
          {lang === 'th'
            ? 'เงื่อนไขการจำลอง: ทุนเริ่มต้น 1,000 เครดิตจำลอง, เดิมพันเริ่มต้น 10 เครดิตจำลอง, 40 รอบบนลำดับผลสุ่มชุดเดียวกัน (slot-standard, seed "mindslot-demo")'
            : 'Setup: 1,000 starting credits, 10-credit base wager, 40 trials over the exact same outcome sequence (slot-standard, seed "mindslot-demo").'}
        </p>
        <p>
          {lang === 'th'
            ? 'กติกาการทบเงินในตัวอย่างนี้: ทบ 2 เท่าหลังขาดทุนสุทธิทุกครั้ง (รวมถึงการได้คืนบางส่วน), กลับไป 10 เมื่อได้กำไรสุทธิ, จำกัดเดิมพันไม่เกินยอดคงเหลือ (ปัดลงเป็นจำนวนเต็มเครดิต)'
            : 'Doubling rule in this demo: double after any net loss (including partial return), reset to 10 after a net gain, cap at remaining whole credits.'}
        </p>
      </div>

      <button
        type="button"
        disabled={revealed}
        onClick={() => setRevealed(true)}
        className="btn-primary-gold min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {revealed
          ? lang === 'th'
            ? 'แสดงผลเปรียบเทียบแล้ว'
            : 'Comparison revealed'
          : lang === 'th'
            ? 'เปรียบเทียบเดิมพันคงที่กับทบเงิน 40 รอบ'
            : 'Compare flat vs doubling over 40 trials'}
      </button>

      {revealed && (
        <div className="space-y-4">
          <Chart
            title={
              lang === 'th'
                ? 'เส้นทางยอดเครดิต: เดิมพันคงที่ vs ทบสองเท่า'
                : 'Balance path: Flat wager vs Doubling after loss'
            }
            summary={
              lang === 'th'
                ? 'เปรียบเทียบยอดคงเหลือบนลำดับผลสุ่มเดียวกัน 40 รอบ'
                : 'Balance trajectory across the same 40 random outcomes.'
            }
            option={chartOption}
            tableHeaders={
              lang === 'th'
                ? ['รอบ', 'คงเหลือ (คงที่)', 'คงเหลือ (ทบเงิน)', 'เดิมพัน (ทบเงิน)']
                : ['Trial', 'Flat balance', 'Doubling balance', 'Doubling wager']
            }
            tableRows={tableRows}
          />

          <div className="overflow-x-auto rounded-xl border border-ms-border bg-ms-bg">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead className="bg-ms-surface text-ms-muted">
                <tr>
                  <th scope="col" className="border-b border-ms-border px-3 py-2">
                    {lang === 'th' ? 'ตัวชี้วัด' : 'Metric'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2">
                    {lang === 'th' ? 'เดิมพันคงที่' : 'Flat wager'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2">
                    {lang === 'th' ? 'ทบสองเท่าเมื่อขาดทุน' : 'Doubling after loss'}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-ms-border/50">
                  <td className="px-3 py-2 text-ms-muted">
                    {lang === 'th' ? 'ยอดคงเหลือสุดท้าย' : 'Final balance'}
                  </td>
                  <td className="px-3 py-2 font-medium text-ms-text">
                    {formatCredits(comparison.flat.finalBalance, lang)}
                  </td>
                  <td className="px-3 py-2 font-medium text-ms-text">
                    {formatCredits(comparison.doubling.finalBalance, lang)}
                  </td>
                </tr>
                <tr className="border-b border-ms-border/50">
                  <td className="px-3 py-2 text-ms-muted">
                    {lang === 'th' ? 'การลดลงจากจุดสูงสุด (Max Drawdown)' : 'Max drawdown'}
                  </td>
                  <td className="px-3 py-2 font-medium text-ms-loss">
                    -{formatCredits(comparison.flat.maxDrawdown, lang)}
                  </td>
                  <td className="px-3 py-2 font-semibold text-ms-loss">
                    -{formatCredits(comparison.doubling.maxDrawdown, lang)}
                  </td>
                </tr>
                <tr className="border-b border-ms-border/50">
                  <td className="px-3 py-2 text-ms-muted">
                    {lang === 'th' ? 'เดิมพันสูงสุดในหนึ่งรอบ' : 'Largest single wager'}
                  </td>
                  <td className="px-3 py-2 text-ms-text">
                    {formatCredits(comparison.flat.largestWager, lang)}
                  </td>
                  <td className="px-3 py-2 font-semibold text-ms-loss">
                    {formatCredits(comparison.doubling.largestWager, lang)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-ms-muted">
                    {lang === 'th' ? 'ความได้เปรียบเจ้ามือ (House Edge)' : 'House edge'}
                  </td>
                  <td className="px-3 py-2 text-ms-text">{formatPercent(houseEdge, lang, 2)}</td>
                  <td className="px-3 py-2 text-ms-text">{formatPercent(houseEdge, lang, 2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="rounded-xl border border-ms-border bg-ms-bg p-3 text-xs leading-relaxed text-ms-text">
            {lang === 'th'
              ? 'ข้อสำคัญ: การทบเงินไม่ใช่กลยุทธ์การเล่นที่ควรใช้ และไม่ได้เปลี่ยนแปลงความได้เปรียบของเจ้ามือแม้แต่น้อย มันเพียงเปลี่ยนรูปความเสี่ยงให้เกิดโอกาสขาดทุนก้อนใหญ่เร็วขึ้นเมื่อเจอช่วงแพ้ติดกัน'
              : 'Important: Doubling is NOT a strategy to use and does not change the house edge at all. It only concentrates risk so that a losing run causes much larger losses.'}
          </p>
        </div>
      )}
    </div>
  );
}

function IllusionOfControlDemo() {
  const lang = useSettingsStore((s) => s.language);
  const [pick, setPick] = useState('37');
  const [result, setResult] = useState<ReturnType<typeof runIllusionOfControlDemo> | null>(null);

  const theoretical = useMemo(() => {
    const model = createModelForSelection({
      modelId: 'lottery',
      scenarioId: 'lottery-standard',
      bet: { type: 'twoDigit', pick: '37' },
    });
    return computeTheoreticalMetrics(model.distribution());
  }, []);

  const isValidPick = /^\d{2}$/.test(pick);

  function handleCompare() {
    if (!isValidPick || result !== null) return;
    setResult(runIllusionOfControlDemo(pick, 'mindslot-demo', 100_000));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-ms-border bg-ms-bg p-4">
        <div className="space-y-1.5">
          <label htmlFor="illusion-pick" className="block text-xs font-medium text-ms-muted">
            {lang === 'th' ? 'เลือกเลข 2 หลัก (00–99)' : 'Choose a 2-digit number (00–99)'}
          </label>
          <input
            id="illusion-pick"
            type="text"
            inputMode="numeric"
            maxLength={2}
            disabled={result !== null}
            value={pick}
            onChange={(e) => setPick(e.target.value.replace(/\D/g, '').slice(0, 2))}
            className="min-h-[44px] w-28 rounded-lg border border-ms-border-control bg-ms-surface px-3 text-center font-heading text-lg font-semibold text-ms-text tabular-nums disabled:opacity-60"
          />
        </div>
        <button
          type="button"
          disabled={!isValidPick || result !== null}
          onClick={handleCompare}
          className="btn-primary-gold min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {result !== null
            ? lang === 'th'
              ? 'เปรียบเทียบครบ 100,000 งวดแล้ว'
              : 'Compared across 100,000 draws'
            : lang === 'th'
              ? 'เปรียบเทียบกับเลขสุ่ม (100,000 งวด)'
              : 'Compare with random pick (100,000 draws)'}
        </button>
      </div>

      {!isValidPick && (
        <p className="text-xs text-ms-loss">
          {lang === 'th' ? 'กรุณากรอกตัวเลข 2 หลัก เช่น 07 หรือ 37' : 'Please enter exactly 2 digits (e.g. 07 or 37).'}
        </p>
      )}

      {result && (
        <div className="space-y-3 rounded-xl border border-ms-border bg-ms-bg p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3 space-y-1">
              <div className="text-xs text-ms-muted">
                {lang === 'th' ? `เลขที่คุณเลือก (${result.userPick})` : `Your pick (${result.userPick})`}
              </div>
              <div className="text-lg font-semibold text-ms-text">
                {formatNumber(result.userWins, lang, 0)}{' '}
                <span className="text-xs font-normal text-ms-muted">
                  / {formatNumber(result.trials, lang, 0)}
                </span>
              </div>
              <div className="text-xs text-ms-muted">
                {lang === 'th'
                  ? `RTP ที่สังเกตได้: ${formatPercent(result.userObservedRtp, lang, 2)}`
                  : `Observed RTP: ${formatPercent(result.userObservedRtp, lang, 2)}`}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3 space-y-1">
              <div className="text-xs text-ms-muted">
                {lang === 'th' ? `เลขที่ระบบสุ่ม (${result.randomPick})` : `Random pick (${result.randomPick})`}
              </div>
              <div className="text-lg font-semibold text-ms-text">
                {formatNumber(result.randomWins, lang, 0)}{' '}
                <span className="text-xs font-normal text-ms-muted">
                  / {formatNumber(result.trials, lang, 0)}
                </span>
              </div>
              <div className="text-xs text-ms-muted">
                {lang === 'th'
                  ? `RTP ที่สังเกตได้: ${formatPercent(result.randomObservedRtp, lang, 2)}`
                  : `Observed RTP: ${formatPercent(result.randomObservedRtp, lang, 2)}`}
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ms-muted tabular-nums">
            {lang === 'th'
              ? `ค่าทฤษฎีสำหรับสลาก 2 ตัวมาตรฐาน: โอกาสถูกรางวัล 1.00% (1 ใน 100) และ RTP ทางทฤษฎี ${formatPercent(theoretical.rtp, lang, 2)} สำหรับทุกหมายเลขเท่ากันหมด`
              : `Theoretical baseline for standard 2-digit lottery: 1.00% win probability (1 in 100) and ${formatPercent(theoretical.rtp, lang, 2)} theoretical RTP for every number equally.`}
          </p>
        </div>
      )}
    </div>
  );
}

function SunkCostDemo() {
  const lang = useSettingsStore((s) => s.language);
  const [revealed, setRevealed] = useState(false);

  const remainingBalance = 50_000; // 500 credits
  const nextWager = 1_000; // 10 credits
  const futureTrials = 50;

  const evData = useMemo(() => {
    const metrics = computeTheoreticalMetrics(createSlotModel('slot-standard').distribution());
    const evPerTrial = computeExpectedValue(nextWager, metrics.rtp);
    const ev50Trials = evPerTrial * futureTrials;
    return { metrics, evPerTrial, ev50Trials };
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 tabular-nums">
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-2">
          <p className="font-heading text-sm font-semibold text-ms-text">
            {lang === 'th' ? 'ผู้เล่น ก.' : 'Player A'}
          </p>
          <div className="flex justify-between text-xs">
            <span className="text-ms-muted">{lang === 'th' ? 'ยอดคงเหลือตอนนี้' : 'Remaining balance'}</span>
            <span className="font-semibold text-ms-text">{formatCredits(remainingBalance, lang)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-ms-muted">{lang === 'th' ? 'ขาดทุนสะสมที่ผ่านมา' : 'Past losses'}</span>
            <span className="font-semibold text-ms-loss">{formatCredits(-20_000, lang)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-2">
          <p className="font-heading text-sm font-semibold text-ms-text">
            {lang === 'th' ? 'ผู้เล่น ข.' : 'Player B'}
          </p>
          <div className="flex justify-between text-xs">
            <span className="text-ms-muted">{lang === 'th' ? 'ยอดคงเหลือตอนนี้' : 'Remaining balance'}</span>
            <span className="font-semibold text-ms-text">{formatCredits(remainingBalance, lang)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-ms-muted">{lang === 'th' ? 'ขาดทุนสะสมที่ผ่านมา' : 'Past losses'}</span>
            <span className="font-semibold text-ms-loss">{formatCredits(-200_000, lang)}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={revealed}
        onClick={() => setRevealed(true)}
        className="btn-primary-gold min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {revealed
          ? lang === 'th'
            ? 'คำนวณค่าคาดหวังในอนาคตแล้ว'
            : 'Future expected value calculated'
          : lang === 'th'
            ? 'คำนวณค่าคาดหวัง (EV) ของทั้งสองคน'
            : 'Calculate future expected value for both'}
      </button>

      {revealed && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3 text-sm tabular-nums">
          <p className="font-semibold text-ms-gold">
            {lang === 'th'
              ? 'ค่าคาดหวังในอนาคตของทั้งสองคนเท่ากันทุกประการ'
              : 'Future expected value is identical for both players.'}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-xs text-ms-muted">
                {lang === 'th' ? 'EV ต่อ 1 รอบ (เดิมพัน 10 เครดิตจำลอง)' : 'EV per 10-credit trial'}
              </div>
              <div className="mt-1 text-base font-semibold text-ms-loss">
                {formatCredits(Math.round(evData.evPerTrial), lang, { signed: true })}
              </div>
              <div className="text-xs text-ms-muted">
                {lang === 'th'
                  ? `ผู้เล่น ก. = ผู้เล่น ข. (RTP ${formatPercent(evData.metrics.rtp, lang, 2)})`
                  : `Player A = Player B (RTP ${formatPercent(evData.metrics.rtp, lang, 2)})`}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-xs text-ms-muted">
                {lang === 'th' ? `EV รวมในอีก ${futureTrials} รอบข้างหน้า` : `EV over next ${futureTrials} trials`}
              </div>
              <div className="mt-1 text-base font-semibold text-ms-loss">
                {formatCredits(Math.round(evData.ev50Trials), lang, { signed: true })}
              </div>
              <div className="text-xs text-ms-muted">
                {lang === 'th' ? 'เงินที่เสียไปแล้วไม่ช่วยเพิ่มโอกาสคืนทุน' : 'Past losses never improve future odds'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function VariableRewardsDemo() {
  const lang = useSettingsStore((s) => s.language);
  const theme = useSettingsStore((s) => s.theme);
  const [revealed, setRevealed] = useState(false);

  const data = useMemo(() => {
    const config: ExperimentConfig = {
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 20,
      seed: 'mindslot-variable-demo',
      stop: { stopWhenDepleted: true },
    };
    const session = createTrialSession(config);
    const trials: TrialResult[] = [];
    for (let i = 0; i < 20; i += 1) {
      const t = session.nextTrial();
      if (t) trials.push(t);
    }
    const summary = session.getSummary();
    const avgPayoutPerTrial = summary.totalPaid / trials.length;
    return { trials, summary, avgPayoutPerTrial };
  }, []);

  const chartOption = useMemo<EChartsCoreOption>(() => {
    const labels = data.trials.map((t) => String(t.index));
    const irregular = data.trials.map((t) => minorToCredits(t.payout));
    const fixed = data.trials.map(() => Number(minorToCredits(data.avgPayoutPerTrial).toFixed(2)));
    const fixedColor = theme === 'dark' ? '#8FB8DE' : '#2A5D8F';
    const irregularColor = theme === 'dark' ? '#D4AF37' : '#7A5A12';

    const axisStyles = getAxisStyles(theme);

    return {
      tooltip: { trigger: 'axis' },
      grid: { top: 24, left: 48, right: 16, bottom: 48 },
      xAxis: {
        ...axisStyles,
        splitLine: { show: false },
        type: 'category',
        name: lang === 'th' ? 'รอบ' : 'Trial',
        nameLocation: 'middle',
        nameGap: 24,
        data: labels,
      },
      yAxis: {
        ...axisStyles,
        type: 'value',
        name: lang === 'th' ? 'ยอดคืน (เครดิต)' : 'Payout (credits)',
      },
      series: [
        {
          name: lang === 'th' ? 'จ่ายไม่สม่ำเสมอ (จากเอนจิน)' : 'Irregular payout (engine)',
          type: 'bar',
          data: irregular,
          itemStyle: { color: irregularColor },
        },
        {
          name: lang === 'th' ? 'จ่ายคงที่ทุกตา (รวมเท่ากัน)' : 'Fixed payout (same total)',
          type: 'line',
          showSymbol: false,
          data: fixed,
          lineStyle: { color: fixedColor, width: 2, type: 'dashed' },
          itemStyle: { color: fixedColor },
        },
      ],
    };
  }, [data, lang, theme]);

  const tableRows = useMemo(
    () =>
      data.trials.map((t) => [
        t.index,
        formatCredits(Math.round(data.avgPayoutPerTrial), lang, { showUnit: false }),
        formatCredits(t.payout, lang, { showUnit: false }),
      ]),
    [data, lang],
  );

  return (
    <div className="space-y-4">
      <button
        type="button"
        disabled={revealed}
        onClick={() => setRevealed(true)}
        className="btn-primary-gold min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {revealed
          ? lang === 'th'
            ? 'แสดงเส้นทางเปรียบเทียบแล้ว'
            : 'Timelines revealed'
          : lang === 'th'
            ? 'เปรียบเทียบการจ่ายคงที่กับไม่สม่ำเสมอ (20 รอบ)'
            : 'Compare fixed vs irregular timelines (20 trials)'}
      </button>

      {revealed && (
        <div className="space-y-4">
          <Chart
            title={
              lang === 'th'
                ? 'ยอดคืนรายรอบ: จ่ายคงที่ vs จ่ายไม่สม่ำเสมอ'
                : 'Per-trial payouts: Fixed vs Irregular schedule'
            }
            summary={
              lang === 'th'
                ? `ทั้งสองแบบมียอดเดิมพันรวม ${formatCredits(data.summary.totalWagered, lang)} และยอดจ่ายคืนรวม ${formatCredits(data.summary.totalPaid, lang)} เท่ากัน`
                : `Both timelines have the exact same ${formatCredits(data.summary.totalWagered, lang)} wagered and ${formatCredits(data.summary.totalPaid, lang)} returned.`
            }
            option={chartOption}
            tableHeaders={
              lang === 'th'
                ? ['รอบ', 'จ่ายคงที่ (เครดิต)', 'จ่ายไม่สม่ำเสมอ (เครดิต)']
                : ['Trial', 'Fixed payout', 'Irregular payout']
            }
            tableRows={tableRows}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <div className="text-ms-muted">{lang === 'th' ? 'เดิมพันรวม (ทั้ง 2 แบบ)' : 'Total wagered (both)'}</div>
              <div className="mt-1 text-sm font-semibold text-ms-text">
                {formatCredits(data.summary.totalWagered, lang)}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <div className="text-ms-muted">{lang === 'th' ? 'ยอดคืนรวม (ทั้ง 2 แบบ)' : 'Total returned (both)'}</div>
              <div className="mt-1 text-sm font-semibold text-ms-text">
                {formatCredits(data.summary.totalPaid, lang)}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <div className="text-ms-muted">{lang === 'th' ? 'ผลสุทธิรวม (ทั้ง 2 แบบ)' : 'Total net (both)'}</div>
              <div
                className={`mt-1 text-sm font-semibold ${
                  data.summary.net < 0 ? 'text-ms-loss' : data.summary.net > 0 ? 'text-ms-gain' : 'text-ms-text'
                }`}
              >
                {formatCredits(data.summary.net, lang, { signed: true })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ConfirmationBiasDemo() {
  const lang = useSettingsStore((s) => s.language);
  const [guess, setGuess] = useState<'positive' | 'negative' | null>(null);

  const sessionData = useMemo(() => {
    const config: ExperimentConfig = {
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 15,
      seed: 'mindslot-confirm-demo',
      stop: { stopWhenDepleted: true },
    };
    const session = createTrialSession(config);
    const trials: TrialResult[] = [];
    for (let i = 0; i < 15; i += 1) {
      const t = session.nextTrial();
      if (t) trials.push(t);
    }
    return { trials, summary: session.getSummary() };
  }, []);

  const actualPositive = sessionData.summary.net >= 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3">
        <p className="text-xs font-semibold text-ms-muted">
          {lang === 'th'
            ? 'ผลลัพธ์ 15 รอบ (เดิมพันรอบละ 10 เครดิตจำลอง, slot-standard)'
            : '15 seeded trials (10 credits per trial, slot-standard)'}
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 text-xs tabular-nums">
          {sessionData.trials.map((t) => {
            const net = formatNetOutcome(t.payout, t.wager, lang);
            return (
              <div
                key={t.index}
                className="rounded-lg border border-ms-border bg-ms-surface p-2 text-center"
              >
                <div className="text-[11px] text-ms-muted">#{t.index}</div>
                <div
                  className={`mt-0.5 font-semibold ${
                    net.kind === 'gain'
                      ? 'text-ms-gain'
                      : net.kind === 'breakEven'
                        ? 'text-ms-text'
                        : 'text-ms-loss'
                  }`}
                >
                  {formatCredits(net.netMinor, lang, { signed: true, showUnit: false })}
                </div>
              </div>
            );
          })}
        </div>

        <p className="pt-1 text-sm font-medium text-ms-text">
          {lang === 'th'
            ? 'โดยไม่ใช้เครื่องคิดเลข คุณคิดว่าผลรวมสุทธิทั้ง 15 รอบนี้เป็นบวก (กำไร) หรือติดลบ (ขาดทุน)?'
            : 'Without a calculator, do you recall the total net across these 15 trials as positive or negative?'}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={guess !== null}
            onClick={() => setGuess('positive')}
            className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium ${
              guess === 'positive'
                ? 'border-ms-gold bg-ms-accent text-[#FFF4DC]'
                : 'border-ms-border-control bg-ms-surface text-ms-text hover:border-ms-gold'
            } disabled:cursor-not-allowed`}
          >
            {lang === 'th' ? 'น่าจะบวก (กำไรสุทธิ)' : 'Positive (net gain)'}
          </button>
          <button
            type="button"
            disabled={guess !== null}
            onClick={() => setGuess('negative')}
            className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium ${
              guess === 'negative'
                ? 'border-ms-gold bg-ms-accent text-[#FFF4DC]'
                : 'border-ms-border-control bg-ms-surface text-ms-text hover:border-ms-gold'
            } disabled:cursor-not-allowed`}
          >
            {lang === 'th' ? 'น่าจะติดลบ (ขาดทุนสุทธิ)' : 'Negative (net loss)'}
          </button>
        </div>
      </div>

      {guess !== null && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3 text-sm tabular-nums">
          <p className="font-semibold text-ms-gold">
            {lang === 'th'
              ? `ผลสุทธิจริงของ 15 รอบนี้คือ ${formatCredits(sessionData.summary.net, lang, { signed: true })} (${actualPositive ? 'กำไรสุทธิ' : 'ขาดทุนสุทธิ'})`
              : `Exact 15-trial net: ${formatCredits(sessionData.summary.net, lang, { signed: true })} (${actualPositive ? 'net gain' : 'net loss'})`}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-2.5">
              <div className="text-ms-muted">{lang === 'th' ? 'รอบที่ได้กำไรสุทธิ' : 'Net win trials'}</div>
              <div className="mt-1 font-semibold text-ms-gain">{sessionData.summary.netWinTrials}</div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-2.5">
              <div className="text-ms-muted">{lang === 'th' ? 'ได้คืนบางส่วน (ขาดทุน)' : 'Partial return (loss)'}</div>
              <div className="mt-1 font-semibold text-ms-loss">{sessionData.summary.partialReturnTrials}</div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-2.5">
              <div className="text-ms-muted">{lang === 'th' ? 'แพ้เต็มจำนวน' : 'Total loss trials'}</div>
              <div className="mt-1 font-semibold text-ms-loss">{sessionData.summary.totalLossTrials}</div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-2.5">
              <div className="text-ms-muted">{lang === 'th' ? 'เดิมพัน / จ่ายคืนรวม' : 'Wagered / Paid'}</div>
              <div className="mt-1 font-semibold text-ms-text">
                {formatCredits(sessionData.summary.totalWagered, lang, { showUnit: false })} /{' '}
                {formatCredits(sessionData.summary.totalPaid, lang, { showUnit: false })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LossesDisguisedAsWinsDemo() {
  const lang = useSettingsStore((s) => s.language);
  const [viewMode, setViewMode] = useState<'payout' | 'net'>('payout');

  const sessionData = useMemo(() => {
    const config: ExperimentConfig = {
      schemaVersion: 1,
      game: { modelId: 'slot', scenarioId: 'slot-standard' },
      initialBalance: 100_000,
      wager: 1_000,
      trials: 20,
      seed: 'mindslot-ldw-demo',
      stop: { stopWhenDepleted: true },
    };
    const session = createTrialSession(config);
    const trials: TrialResult[] = [];
    for (let i = 0; i < 20; i += 1) {
      const t = session.nextTrial();
      if (t) trials.push(t);
    }
    return { trials, summary: session.getSummary() };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ms-border bg-ms-bg p-3">
        <div className="text-xs text-ms-muted">
          {lang === 'th'
            ? 'สลับรูปแบบการแสดงผลเพื่อเปรียบเทียบ 20 รอบเดียวกัน (เดิมพันรอบละ 10 เครดิตจำลอง)'
            : 'Toggle display mode across the same 20 trials (10 credits wagered each).'}
        </div>
        <div className="flex gap-2" role="group" aria-label={lang === 'th' ? 'โหมดการแสดงผล' : 'Display mode'}>
          <button
            type="button"
            aria-pressed={viewMode === 'payout'}
            onClick={() => setViewMode('payout')}
            className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold ${
              viewMode === 'payout'
                ? 'border-ms-gold bg-ms-accent text-[#FFF4DC]'
                : 'border-ms-border-control bg-ms-surface text-ms-text'
            }`}
          >
            {lang === 'th' ? 'แสดงยอดจ่ายคืน (Payout shown)' : 'Payout shown'}
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'net'}
            onClick={() => setViewMode('net')}
            className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold ${
              viewMode === 'net'
                ? 'border-ms-gold bg-ms-accent text-[#FFF4DC]'
                : 'border-ms-border-control bg-ms-surface text-ms-text'
            }`}
          >
            {lang === 'th' ? 'แสดงผลลัพธ์สุทธิ (Net shown)' : 'Net shown'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-ms-border bg-ms-bg p-3 text-xs text-ms-muted tabular-nums">
        {lang === 'th'
          ? `ใน 20 รอบนี้ มีรอบที่ได้คืนบางส่วน (เดิมพัน 10 คืน 5 = ขาดทุนสุทธิ -5) จำนวน ${sessionData.summary.partialReturnTrials} รอบ และมีรอบที่ได้กำไรสุทธิจริง ${sessionData.summary.netWinTrials} รอบ รวมสุทธิทั้ง 20 รอบ: ${formatCredits(sessionData.summary.net, lang, { signed: true })}`
          : `Across these 20 trials: ${sessionData.summary.partialReturnTrials} partial-return trials (wager 10, return 5 = net loss -5), ${sessionData.summary.netWinTrials} true net-win trials, and overall net: ${formatCredits(sessionData.summary.net, lang, { signed: true })}.`}
      </div>

      <div className="max-h-[340px] overflow-auto rounded-xl border border-ms-border bg-ms-bg">
        <table className="w-full border-collapse text-left text-xs tabular-nums">
          <thead className="sticky top-0 bg-ms-surface text-ms-muted">
            <tr>
              <th scope="col" className="border-b border-ms-border px-3 py-2">
                {lang === 'th' ? 'รอบ' : 'Trial'}
              </th>
              <th scope="col" className="border-b border-ms-border px-3 py-2">
                {lang === 'th' ? 'ผลลัพธ์' : 'Outcome'}
              </th>
              <th scope="col" className="border-b border-ms-border px-3 py-2">
                {viewMode === 'payout'
                  ? lang === 'th'
                    ? 'แบบแสดงยอดจ่ายคืน (ตัวอย่างวิธีนำเสนอที่ชวนเข้าใจผิด)'
                    : 'Payout shown (framing example)'
                  : lang === 'th'
                    ? 'ผลลัพธ์สุทธิจริง'
                    : 'Actual net outcome'}
              </th>
            </tr>
          </thead>
          <tbody>
            {sessionData.trials.map((t) => {
              const net = formatNetOutcome(t.payout, t.wager, lang);
              const isPartial = net.kind === 'partialLoss';
              return (
                <tr
                  key={t.index}
                  className={`border-b border-ms-border/50 last:border-b-0 ${
                    isPartial ? 'bg-ms-surface/70' : ''
                  }`}
                >
                  <td className="px-3 py-2 text-ms-muted">#{t.index}</td>
                  <td className="px-3 py-2 text-ms-text">{t.outcome}</td>
                  <td className="px-3 py-2">
                    {viewMode === 'payout' ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={t.payout > 0 ? 'font-semibold text-ms-gold' : 'text-ms-muted'}>
                          {t.payout > 0
                            ? lang === 'th'
                              ? `จ่ายคืน ${formatCredits(t.payout, lang, { showUnit: false })}`
                              : `Paid ${formatCredits(t.payout, lang, { showUnit: false })}`
                            : lang === 'th'
                              ? 'จ่ายคืน 0'
                              : 'Paid 0'}
                        </span>
                        {isPartial && (
                          <span className="rounded border border-ms-border px-1.5 py-0.5 text-[11px] text-ms-loss">
                            {lang === 'th' ? 'แท้จริงขาดทุน -5' : 'Actually net -5'}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-semibold ${
                            net.kind === 'gain'
                              ? 'text-ms-gain'
                              : net.kind === 'breakEven'
                                ? 'text-ms-text'
                                : 'text-ms-loss'
                          }`}
                        >
                          {net.primaryLabel}
                        </span>
                        {net.secondaryLabel && (
                          <span className="text-[11px] text-ms-muted">({net.secondaryLabel})</span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdvertisingDemo() {
  const lang = useSettingsStore((s) => s.language);
  const [revealed, setRevealed] = useState(false);

  const calc = useMemo(() => {
    const metrics = computeTheoreticalMetrics(createSlotModel('slot-standard').distribution());
    const depositMinor = 100_000; // 1,000 credits
    const bonusMinor = 100_000; // 1,000 credits
    const turnoverMultiplier = 20;
    const requiredTurnoverMinor = (depositMinor + bonusMinor) * turnoverMultiplier; // 40,000 credits
    const expectedLossMinor = Math.round(requiredTurnoverMinor * metrics.houseEdge);
    return {
      houseEdge: metrics.houseEdge,
      depositMinor,
      bonusMinor,
      turnoverMultiplier,
      requiredTurnoverMinor,
      expectedLossMinor,
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-ms-gold bg-ms-bg p-4 space-y-3">
        <div className="inline-block rounded-md border border-ms-gold bg-ms-accent px-2.5 py-1 text-xs font-semibold text-[#FFF4DC]">
          {lang === 'th'
            ? 'ตัวอย่างสมมติเพื่อการศึกษา ไม่ใช่โปรโมชันจริง'
            : 'Fictional teaching example. Not a real promotion.'}
        </div>
        <div className="space-y-1">
          <p className="font-heading text-lg font-semibold text-ms-text">
            {lang === 'th'
              ? 'สมมติ: "โบนัสต้อนรับ 100% — เติม 1,000 รับเพิ่ม 1,000"'
              : 'Fictional headline: "100% Welcome Bonus — 1,000 + 1,000"'}
          </p>
          <p className="text-xs text-ms-muted">
            {lang === 'th'
              ? '*เงื่อนไขตัวเล็ก: ต้องทำยอดหมุนเวียน (Turnover) 20 เท่าของ (ยอดตั้งต้น + โบนัส) ก่อนดำเนินการถอน'
              : '*Fine print: 20x turnover requirement on (starting amount + bonus) before withdrawal.'}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={revealed}
        onClick={() => setRevealed(true)}
        className="btn-primary-gold min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {revealed
          ? lang === 'th'
            ? 'วิเคราะห์เงื่อนไขแล้ว'
            : 'Conditions analyzed'
          : lang === 'th'
            ? 'คำนวณยอดหมุนเวียนและผลขาดทุนคาดหวัง'
            : 'Reveal turnover math & expected loss'}
      </button>

      {revealed && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3 text-sm tabular-nums">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-ms-muted">
                {lang === 'th' ? 'ยอดหมุนเวียนที่ต้องทำ (20x)' : 'Required turnover (20x)'}
              </div>
              <div className="mt-1 text-base font-semibold text-ms-text">
                {formatCredits(calc.requiredTurnoverMinor, lang)}
              </div>
              <div className="text-ms-muted">
                {lang === 'th' ? '(1,000 + 1,000) × 20' : '(1,000 + 1,000) × 20'}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-ms-muted">
                {lang === 'th' ? 'ความได้เปรียบเจ้ามือ (slot-standard)' : 'House edge (slot-standard)'}
              </div>
              <div className="mt-1 text-base font-semibold text-ms-text">
                {formatPercent(calc.houseEdge, lang, 2)}
              </div>
              <div className="text-ms-muted">
                {lang === 'th' ? 'คิดจากยอดเดิมพันสะสมทั้งหมด' : 'Applied to total turnover'}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-ms-muted">
                {lang === 'th' ? 'ผลขาดทุนคาดหวังจากการทำเทิร์น' : 'Expected loss over turnover'}
              </div>
              <div className="mt-1 text-base font-semibold text-ms-loss">
                -{formatCredits(calc.expectedLossMinor, lang)}
              </div>
              <div className="text-ms-muted">
                {lang === 'th' ? 'สูงกว่าโบนัสสมมติ 1,000 เครดิต' : 'Exceeds the 1,000-credit fictional bonus'}
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ms-muted">
            {lang === 'th'
              ? 'สมมติฐาน: ใช้ความได้เปรียบเจ้ามือของแบบจำลอง slot-standard และนับยอดเดิมพันครบตามเงื่อนไข ตัวเลขนี้เป็นค่าคาดหวังทางคณิตศาสตร์เพื่อการศึกษาเท่านั้น ไม่ใช่โปรโมชันหรือคำแนะนำจากเว็บไซต์จริง'
              : 'Assumptions: Uses the slot-standard model house edge across the full required turnover. These figures are mathematical estimates for educational purposes only, not a real offer.'}
          </p>
        </div>
      )}
    </div>
  );
}

export function PsychologyTopicDemo({ topicId }: { topicId: PsychologyTopicId }) {
  switch (topicId) {
    case 'near-miss':
      return <NearMissDemo />;
    case 'gamblers-fallacy':
      return <GamblersFallacyDemo />;
    case 'loss-chasing':
      return <LossChasingDemo />;
    case 'illusion-of-control':
      return <IllusionOfControlDemo />;
    case 'sunk-cost':
      return <SunkCostDemo />;
    case 'variable-rewards':
      return <VariableRewardsDemo />;
    case 'confirmation-bias':
      return <ConfirmationBiasDemo />;
    case 'losses-disguised-as-wins':
      return <LossesDisguisedAsWinsDemo />;
    case 'advertising':
      return <AdvertisingDemo />;
  }
}
