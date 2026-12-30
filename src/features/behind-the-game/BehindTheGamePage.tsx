import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { EChartsCoreOption } from 'echarts/core';
import { ArrowRight, RefreshCw } from 'lucide-react';
import {
  computeExpectedValue,
  computeTheoreticalMetrics,
  createModelForSelection,
  createRng,
  type DistributionEntry,
  type GameSelection,
  type LotteryBet,
  type MinorUnits,
} from '@/engine';
import type { AppLanguage } from '@/app/i18n/setup';
import { Chart } from '@/shared/components/charts/Chart';
import { ScenarioPicker } from '@/shared/components/ScenarioPicker';
import {
  LOTTERY_BET_LABELS,
  LOTTERY_SCENARIO_LABELS,
  LOTTERY_SCENARIO_LIST,
  SLOT_SCENARIO_LABELS,
  SLOT_SCENARIO_LIST,
} from '@/shared/constants/scenarios';
import {
  creditsToMinor,
  formatCredits,
  formatNumber,
  formatPercent,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

const DEFAULT_SEED = 'mindslot-demo';
const DEFAULT_WAGER_CREDITS = 10;
const RNG_SAMPLE_COUNT = 5;

const OUTCOME_LABELS: Record<string, { th: string; en: string }> = {
  SEVEN3: { th: '777 (SEVEN 3 ตัว)', en: 'SEVEN × 3' },
  CROWN3: { th: 'มงกุฎ (CROWN 3 ตัว)', en: 'CROWN × 3' },
  BELL3: { th: 'ระฆัง (BELL 3 ตัว)', en: 'BELL × 3' },
  GEM3: { th: 'อัญมณี (GEM 3 ตัว)', en: 'GEM × 3' },
  CLOVER3: { th: 'ใบโคลเวอร์ (CLOVER 3 ตัว)', en: 'CLOVER × 3' },
  CHERRY3: { th: 'เชอร์รี่ (CHERRY 3 ตัว)', en: 'CHERRY × 3' },
  CHERRY2: { th: 'เชอร์รี่ 2 ตัว (CHERRY × 2)', en: 'CHERRY × 2' },
  CHERRY1: { th: 'เชอร์รี่ 1 ตัว (CHERRY × 1)', en: 'CHERRY × 1' },
  WIN: { th: 'ถูกรางวัล (WIN)', en: 'Winning draw (WIN)' },
  LOSS: { th: 'ไม่ได้รางวัล (LOSS)', en: 'No payout (LOSS)' },
};

function getOutcomeLabel(outcome: string, lang: AppLanguage): string {
  const entry = OUTCOME_LABELS[outcome];
  return entry ? entry[lang] : outcome;
}

function getOutcomeShortLabel(outcome: string, lang: AppLanguage): string {
  if (outcome === 'WIN') return lang === 'th' ? 'ถูกรางวัล' : 'WIN';
  if (outcome === 'LOSS') return lang === 'th' ? 'ไม่ได้รางวัล' : 'LOSS';
  return outcome;
}

function normalizeLotteryBet(bet: LotteryBet): LotteryBet {
  const fallback = LOTTERY_BET_LABELS[bet.type].defaultPick;
  const requiredLen = bet.type === 'runDigit' ? 1 : bet.type === 'twoDigit' ? 2 : 3;
  if (bet.pick.length !== requiredLen) {
    return { type: bet.type, pick: fallback };
  }
  if (bet.type === 'threeAnyOrder') {
    const [d0, d1, d2] = bet.pick;
    if (d0 === d1 || d0 === d2 || d1 === d2) {
      return { type: bet.type, pick: fallback };
    }
  }
  return bet;
}

function normalizeSelection(selection: GameSelection): GameSelection {
  if (selection.modelId === 'slot') {
    return selection;
  }
  return {
    ...selection,
    bet: normalizeLotteryBet(selection.bet),
  };
}

function drawFiveFromSeed(seed: string): number[] {
  const rng = createRng(seed, 0);
  const values: number[] = [];
  for (let i = 0; i < RNG_SAMPLE_COUNT; i += 1) {
    values.push(rng());
  }
  return values;
}

interface PayTableRow {
  entry: DistributionEntry;
  probability: number;
  multiplierRatio: number;
  contribution: number;
}

export default function BehindTheGamePage() {
  const { modelId: rawModelId } = useParams<{ modelId: string }>();
  const modelId: 'slot' | 'lottery' = rawModelId === 'lottery' ? 'lottery' : 'slot';
  const lang = useSettingsStore((s) => s.language);
  const theme = useSettingsStore((s) => s.theme);

  const [slotSelection, setSlotSelection] = useState<Extract<GameSelection, { modelId: 'slot' }>>({
    modelId: 'slot',
    scenarioId: 'slot-standard',
  });
  const [lotterySelection, setLotterySelection] = useState<
    Extract<GameSelection, { modelId: 'lottery' }>
  >({
    modelId: 'lottery',
    scenarioId: 'lottery-standard',
    bet: { type: 'twoDigit', pick: '37' },
  });
  const [rngSeed, setRngSeed] = useState<string>(DEFAULT_SEED);
  const [rngSamples, setRngSamples] = useState<number[]>(() => drawFiveFromSeed(DEFAULT_SEED));
  const [rngDrawCount, setRngDrawCount] = useState<number>(1);
  const [lastDrawnSeed, setLastDrawnSeed] = useState<string>(DEFAULT_SEED);
  const [wagerInput, setWagerInput] = useState<string>(String(DEFAULT_WAGER_CREDITS));

  const selection: GameSelection = modelId === 'lottery' ? lotterySelection : slotSelection;

  function handleSelectionChange(next: GameSelection) {
    if (next.modelId === 'slot') {
      setSlotSelection(next);
    } else {
      setLotterySelection(next);
    }
  }

  useEffect(() => {
    const pageTitle =
      modelId === 'slot'
        ? lang === 'th'
          ? 'เบื้องหลังเกม: สล็อต | MindsLot888'
          : 'Behind the Game: Slot | MindsLot888'
        : lang === 'th'
          ? 'เบื้องหลังเกม: หวย | MindsLot888'
          : 'Behind the Game: Lottery | MindsLot888';
    document.title = pageTitle;
  }, [lang, modelId]);

  const effectiveSelection = useMemo(() => normalizeSelection(selection), [selection]);

  const { distribution, totalWays, metrics, payTableRows } = useMemo(() => {
    const model = createModelForSelection(effectiveSelection);
    const dist = model.distribution();
    const waysSum = dist.reduce((acc, item) => acc + item.ways, 0);
    const theoretical = computeTheoreticalMetrics(dist);
    const rows: PayTableRow[] = dist.map((entry) => {
      const probability = waysSum > 0 ? entry.ways / waysSum : 0;
      const multiplierRatio = entry.multiplier / 100;
      return {
        entry,
        probability,
        multiplierRatio,
        contribution: probability * multiplierRatio,
      };
    });
    return {
      distribution: dist,
      totalWays: waysSum,
      metrics: theoretical,
      payTableRows: rows,
    };
  }, [effectiveSelection]);

  const parsedWagerCredits = useMemo(() => {
    const parsed = Number(wagerInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return DEFAULT_WAGER_CREDITS;
    }
    return Math.min(parsed, 1_000_000);
  }, [wagerInput]);

  const wagerMinor: MinorUnits = creditsToMinor(parsedWagerCredits);
  const evPerTrialMinor = computeExpectedValue(wagerMinor, metrics.rtp);
  const ev100Minor = evPerTrialMinor * 100;
  const ev1000Minor = evPerTrialMinor * 1000;

  const volatilityComparison = useMemo(() => {
    if (effectiveSelection.modelId === 'slot') {
      return SLOT_SCENARIO_LIST.map((scenarioId) => {
        const scSelection: GameSelection = { modelId: 'slot', scenarioId };
        const scMetrics = computeTheoreticalMetrics(
          createModelForSelection(scSelection).distribution(),
        );
        return {
          id: scenarioId,
          name:
            lang === 'th'
              ? SLOT_SCENARIO_LABELS[scenarioId].nameTh
              : SLOT_SCENARIO_LABELS[scenarioId].nameEn,
          shortName:
            lang === 'th'
              ? SLOT_SCENARIO_LABELS[scenarioId].nameTh.split(' (')[0]!
              : SLOT_SCENARIO_LABELS[scenarioId].nameEn.split(' (')[0]!,
          isSelected: effectiveSelection.scenarioId === scenarioId,
          metrics: scMetrics,
        };
      });
    }

    return LOTTERY_SCENARIO_LIST.map((scenarioId) => {
      const scSelection: GameSelection = {
        modelId: 'lottery',
        scenarioId,
        bet: effectiveSelection.bet,
      };
      const scMetrics = computeTheoreticalMetrics(
        createModelForSelection(scSelection).distribution(),
      );
      return {
        id: scenarioId,
        name:
          lang === 'th'
            ? LOTTERY_SCENARIO_LABELS[scenarioId].nameTh
            : LOTTERY_SCENARIO_LABELS[scenarioId].nameEn,
        shortName:
          lang === 'th'
            ? LOTTERY_SCENARIO_LABELS[scenarioId].nameTh.split(' (')[0]!
            : LOTTERY_SCENARIO_LABELS[scenarioId].nameEn.split(' (')[0]!,
        isSelected: effectiveSelection.scenarioId === scenarioId,
        metrics: scMetrics,
      };
    });
  }, [effectiveSelection, lang]);

  const axisColor = theme === 'dark' ? '#C9B896' : '#6B5636';
  const splitLineColor = theme === 'dark' ? '#49351C' : '#E4D2A4';
  const barPrimaryColor = theme === 'dark' ? '#D4AF37' : '#7A5A12';
  const barSecondaryColor = theme === 'dark' ? '#8FB8DE' : '#2A5D8F';
  const barLossColor = theme === 'dark' ? '#F08A8A' : '#A3262F';

  const probabilityChartOption = useMemo<EChartsCoreOption>(() => {
    const categories = payTableRows.map((row) => getOutcomeShortLabel(row.entry.outcome, lang));
    const values = payTableRows.map((row) => ({
      value: Number((row.probability * 100).toFixed(4)),
      itemStyle: {
        color:
          row.entry.multiplier === 0
            ? barLossColor
            : row.entry.multiplier < 100
              ? barSecondaryColor
              : barPrimaryColor,
      },
    }));

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (value: unknown) =>
          typeof value === 'number' ? `${formatNumber(value, lang, 4, 2)}%` : String(value),
      },
      grid: { left: 56, right: 16, top: 24, bottom: 52 },
      xAxis: {
        type: 'category',
        data: categories,
        name: lang === 'th' ? 'ผลลัพธ์' : 'Outcome',
        nameLocation: 'middle',
        nameGap: 36,
        axisLabel: { color: axisColor, fontSize: 11, interval: 0, rotate: categories.length > 5 ? 24 : 0 },
        axisLine: { lineStyle: { color: splitLineColor } },
      },
      yAxis: {
        type: 'value',
        name: lang === 'th' ? 'ความน่าจะเป็น (%)' : 'Probability (%)',
        nameTextStyle: { color: axisColor },
        axisLabel: { color: axisColor, formatter: '{value}%' },
        splitLine: { lineStyle: { color: splitLineColor } },
      },
      series: [
        {
          name: lang === 'th' ? 'ความน่าจะเป็น (%)' : 'Probability (%)',
          type: 'bar',
          data: values,
          barMaxWidth: 44,
        },
      ],
    };
  }, [
    axisColor,
    barLossColor,
    barPrimaryColor,
    barSecondaryColor,
    lang,
    payTableRows,
    splitLineColor,
  ]);

  const probabilityTableHeaders = useMemo(
    () =>
      lang === 'th'
        ? ['ผลลัพธ์', 'จำนวนวิธี', 'ความน่าจะเป็น (%)', 'อัตราจ่าย (เท่า)']
        : ['Outcome', 'Ways', 'Probability (%)', 'Multiplier (x)'],
    [lang],
  );

  const probabilityTableRows = useMemo(
    () =>
      payTableRows.map((row) => [
        getOutcomeLabel(row.entry.outcome, lang),
        `${formatNumber(row.entry.ways, lang, 0)} / ${formatNumber(totalWays, lang, 0)}`,
        formatPercent(row.probability, lang, 4),
        `${formatNumber(row.multiplierRatio, lang, 2, 2)}x`,
      ]),
    [lang, payTableRows, totalWays],
  );

  const volatilityChartOption = useMemo<EChartsCoreOption>(() => {
    const categories = volatilityComparison.map((item) => item.shortName);
    const values = volatilityComparison.map((item) => ({
      value: Number(item.metrics.standardDeviation.toFixed(4)),
      itemStyle: {
        color: item.isSelected ? barPrimaryColor : barSecondaryColor,
      },
    }));

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (value: unknown) =>
          typeof value === 'number'
            ? lang === 'th'
              ? `${formatNumber(value, lang, 4, 2)} เท่าของเงินเดิมพัน`
              : `${formatNumber(value, lang, 4, 2)} per 1 credit wagered`
            : String(value),
      },
      grid: { left: 60, right: 16, top: 24, bottom: 52 },
      xAxis: {
        type: 'category',
        data: categories,
        name: lang === 'th' ? 'สถานการณ์จำลอง' : 'Scenario',
        nameLocation: 'middle',
        nameGap: 36,
        axisLabel: { color: axisColor, fontSize: 11, interval: 0 },
        axisLine: { lineStyle: { color: splitLineColor } },
      },
      yAxis: {
        type: 'value',
        name: lang === 'th' ? 'ส่วนเบี่ยงเบนมาตรฐาน (เท่า)' : 'Std. deviation (credits / 1 credit)',
        nameTextStyle: { color: axisColor },
        axisLabel: { color: axisColor },
        splitLine: { lineStyle: { color: splitLineColor } },
      },
      series: [
        {
          name: lang === 'th' ? 'ส่วนเบี่ยงเบนมาตรฐาน' : 'Standard deviation',
          type: 'bar',
          data: values,
          barMaxWidth: 52,
        },
      ],
    };
  }, [axisColor, barPrimaryColor, barSecondaryColor, lang, splitLineColor, volatilityComparison]);

  const volatilityTableHeaders = useMemo(
    () =>
      lang === 'th'
        ? [
            'สถานการณ์',
            'RTP (%)',
            'ความได้เปรียบเจ้ามือ (%)',
            'ส่วนเบี่ยงเบนมาตรฐาน (เท่า)',
            'ความถี่ที่ได้คืน (%)',
            'ความถี่ที่กำไรสุทธิ (%)',
          ]
        : [
            'Scenario',
            'RTP (%)',
            'House edge (%)',
            'Std. deviation (per unit)',
            'Hit frequency (%)',
            'Net-win frequency (%)',
          ],
    [lang],
  );

  const volatilityTableRows = useMemo(
    () =>
      volatilityComparison.map((item) => [
        item.name,
        formatPercent(item.metrics.rtp, lang, 4),
        formatPercent(item.metrics.houseEdge, lang, 4),
        formatNumber(item.metrics.standardDeviation, lang, 4, 4),
        formatPercent(item.metrics.hitFrequency, lang, 2),
        formatPercent(item.metrics.netWinFrequency, lang, 2),
      ]),
    [lang, volatilityComparison],
  );

  function handleDrawRng() {
    const normalizedSeed = rngSeed.trim() || DEFAULT_SEED;
    setRngSamples(drawFiveFromSeed(normalizedSeed));
    setLastDrawnSeed(normalizedSeed);
    setRngDrawCount((prev) => prev + 1);
  }

  const lossEntry = distribution.find((d) => d.multiplier === 0);
  const lossProb = lossEntry && totalWays > 0 ? lossEntry.ways / totalWays : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* Header & Navigation */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-ms-gold">
              {lang === 'th' ? 'เบื้องหลังเกม' : 'Behind the Game'}
            </p>
            <h1 className="font-heading text-2xl font-semibold text-ms-text sm:text-3xl">
              {modelId === 'slot'
                ? lang === 'th'
                  ? 'เบื้องหลังเกมสล็อต: ตัวเลขและคณิตศาสตร์ที่กำหนดผลลัพธ์'
                  : 'Behind the Slot: The Numbers and Math Governing Outcomes'
                : lang === 'th'
                  ? 'เบื้องหลังเกมหวย: ความน่าจะเป็นและอัตราจ่ายจำลอง'
                  : 'Behind the Lottery: Probabilities and Payout Math'}
            </h1>
          </div>

          <Link
            to={`/lab/${modelId}`}
            className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-sm font-semibold"
          >
            <span>
              {modelId === 'slot'
                ? lang === 'th'
                  ? 'ไปที่ห้องทดลองสล็อต'
                  : 'Open Slot Lab'
                : lang === 'th'
                  ? 'ไปที่ห้องทดลองหวย'
                  : 'Open Lottery Lab'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Model switcher + Hypothetical notice */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label={lang === 'th' ? 'เลือกเกมเพื่อดูเบื้องหลัง' : 'Switch game model'}
            className="flex gap-2"
          >
            <Link
              to="/behind/slot"
              aria-current={modelId === 'slot' ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-lg border px-4 text-sm font-medium ${
                modelId === 'slot'
                  ? 'surface-accent border-ms-gold-highlight text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-surface text-ms-text'
              }`}
            >
              {lang === 'th' ? 'เบื้องหลังสล็อต' : 'Slot Math'}
            </Link>
            <Link
              to="/behind/lottery"
              aria-current={modelId === 'lottery' ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-lg border px-4 text-sm font-medium ${
                modelId === 'lottery'
                  ? 'surface-accent border-ms-gold-highlight text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-surface text-ms-text'
              }`}
            >
              {lang === 'th' ? 'เบื้องหลังหวย' : 'Lottery Math'}
            </Link>
          </nav>

          <p className="rounded-lg border border-ms-border bg-ms-surface px-3 py-2 text-xs text-ms-muted">
            {lang === 'th'
              ? 'สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง'
              : 'Hypothetical scenario. Not based on a real website.'}
          </p>
        </div>
      </header>

      {/* Scenario Selector */}
      <section
        aria-labelledby="scenario-selector-heading"
        className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
      >
        <h2
          id="scenario-selector-heading"
          className="mb-3 font-heading text-lg font-semibold text-ms-gold"
        >
          {lang === 'th' ? 'เลือกสถานการณ์จำลองที่ต้องการตรวจสอบ' : 'Select a Scenario to Inspect'}
        </h2>
        <ScenarioPicker value={selection} onChange={handleSelectionChange} />
      </section>

      {/* Section 1: RNG Explainer */}
      <section
        aria-labelledby="rng-heading"
        className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
      >
        <div>
          <h2 id="rng-heading" className="font-heading text-lg font-semibold text-ms-gold">
            {lang === 'th'
              ? '1. ตัวสร้างตัวเลขสุ่ม (RNG) ทำงานอย่างไร'
              : '1. How the Random Number Generator (RNG) Works'}
          </h2>
          <p className="mt-1 text-sm text-ms-text">
            {lang === 'th'
              ? 'ทุกครั้งที่กดเล่น ระบบจะคำนวณผลลัพธ์ล่วงหน้าจากตัวเลขสุ่มในช่วง 0 ถึง 1 ก่อนที่ภาพแอนิเมชันจะเริ่มหมุน แอนิเมชันจึงไม่มีผลต่อผลลัพธ์และไม่มีความจำเกี่ยวกับรอบก่อนหน้า'
              : 'Before any animation begins, the engine draws numbers between 0 and 1 to determine the outcome. Animation never influences the result, and each trial has no memory of previous trials.'}
          </p>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="rng-seed-input"
                className="mb-1 block text-xs font-medium text-ms-muted"
              >
                {lang === 'th' ? 'ค่าเริ่มต้น (Seed)' : 'Seed value'}
              </label>
              <input
                id="rng-seed-input"
                type="text"
                value={rngSeed}
                onChange={(e) => setRngSeed(e.target.value)}
                placeholder={DEFAULT_SEED}
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-surface px-3 text-sm text-ms-text"
              />
            </div>
            <button
              type="button"
              onClick={handleDrawRng}
              className="btn-primary-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>
                {lang === 'th' ? 'สุ่มตัวเลข 5 ค่าจาก Seed นี้' : 'Draw 5 numbers from this seed'}
              </span>
            </button>
          </div>

          <div aria-live="polite" className="space-y-2">
            <p className="text-xs text-ms-muted">
              {lang === 'th'
                ? `ลำดับตัวเลข 5 ค่าแรกจาก seed "${lastDrawnSeed}" (กดสุ่มครั้งที่ ${formatNumber(rngDrawCount, lang, 0)} — หากใช้ seed เดิม จะได้ตัวเลขเดิมทุกครั้ง):`
                : `First 5 values from seed "${lastDrawnSeed}" (draw #${formatNumber(rngDrawCount, lang, 0)} — the same seed always produces the exact same sequence):`}
            </p>
            <ol className="grid grid-cols-1 gap-2 tabular-nums sm:grid-cols-5">
              {rngSamples.map((val, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-ms-border bg-ms-surface px-3 py-2 text-xs"
                >
                  <span className="block text-[11px] text-ms-muted">
                    {lang === 'th' ? `ค่าที่ ${idx + 1}` : `#${idx + 1}`}
                  </span>
                  <span className="font-mono text-sm font-semibold text-ms-text">
                    {val.toFixed(8)}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <p className="text-xs text-ms-muted">
            {lang === 'th'
              ? 'หมายเหตุ: ตัวสร้างตัวเลขสุ่มในแอปนี้ (Alea PRNG) ออกแบบมาเพื่อการทดลองที่ทำซ้ำผลลัพธ์ได้เท่านั้น ไม่ใช่ตัวสร้างตัวเลขสุ่มระดับการเข้ารหัส (not cryptographically secure)'
              : 'Note: This generator (Alea PRNG) is designed for reproducible educational experiments and is not cryptographically secure.'}
          </p>
        </div>
      </section>

      {/* Section 2: Outcome Probabilities & Pay Table */}
      <section aria-labelledby="paytable-heading" className="space-y-4">
        <div>
          <h2 id="paytable-heading" className="font-heading text-lg font-semibold text-ms-gold">
            {lang === 'th'
              ? '2. ความน่าจะเป็นของแต่ละผลลัพธ์และตารางจ่ายรางวัล'
              : '2. Outcome Probabilities and Pay Table'}
          </h2>
          <p className="mt-1 text-sm text-ms-text">
            {lang === 'th'
              ? 'ผลลัพธ์ทั้งหมดถูกคำนวณจากจำนวนวิธีที่เป็นไปได้ทั้งหมดอย่างแม่นยำ เมื่อนำ (ความน่าจะเป็น × อัตราจ่าย) ของทุกแถวมารวมกัน จะได้อัตราผลตอบแทนตามทฤษฎี (RTP)'
              : 'Every outcome probability is derived from exact integer counts of possible combinations. Summing (probability × multiplier) across all rows produces the exact theoretical RTP.'}
          </p>
        </div>

        <Chart
          title={
            lang === 'th'
              ? 'กราฟความน่าจะเป็นของแต่ละผลลัพธ์ (%)'
              : 'Outcome Probability Distribution (%)'
          }
          summary={
            lang === 'th'
              ? `ผลลัพธ์ที่ไม่ได้รางวัลมีโอกาส ${formatPercent(lossProb, lang, 2)} จากทั้งหมด ${formatNumber(totalWays, lang, 0)} วิธี`
              : `No-payout outcomes occur ${formatPercent(lossProb, lang, 2)} of the time out of ${formatNumber(totalWays, lang, 0)} total ways.`
          }
          option={probabilityChartOption}
          tableHeaders={probabilityTableHeaders}
          tableRows={probabilityTableRows}
          height={290}
        />

        <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-text">
            {lang === 'th'
              ? 'ตารางจ่ายรางวัลและการคำนวณ RTP'
              : 'Pay Table and RTP Contribution'}
          </h3>
          <div className="overflow-x-auto rounded-lg border border-ms-border">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs tabular-nums sm:text-sm">
              <thead className="bg-ms-bg text-ms-muted">
                <tr>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5">
                    {lang === 'th' ? 'ผลลัพธ์' : 'Outcome'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {lang === 'th' ? 'จำนวนวิธี / ทั้งหมด' : 'Ways / Total'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {lang === 'th' ? 'ความน่าจะเป็น' : 'Probability'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {lang === 'th' ? 'อัตราจ่าย (รวมทุน)' : 'Multiplier (incl. stake)'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {lang === 'th' ? 'ความน่าจะเป็น × อัตราจ่าย' : 'Probability × Multiplier'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {payTableRows.map((row) => {
                  const isPartialReturn =
                    row.entry.multiplier > 0 && row.entry.multiplier < 100;
                  const isNetWin = row.entry.multiplier > 100;
                  return (
                    <tr
                      key={row.entry.outcome}
                      className="border-b border-ms-border/50 last:border-b-0"
                    >
                      <th scope="row" className="px-3 py-2 font-medium text-ms-text">
                        <span>{getOutcomeLabel(row.entry.outcome, lang)}</span>
                        {isPartialReturn && (
                          <span className="ml-2 inline-block rounded bg-ms-bg px-1.5 py-0.5 text-[11px] font-normal text-ms-loss">
                            {lang === 'th' ? 'ได้คืนบางส่วน (ยังขาดทุน)' : 'Partial return (loss)'}
                          </span>
                        )}
                      </th>
                      <td className="px-3 py-2 text-right text-ms-muted">
                        {formatNumber(row.entry.ways, lang, 0)} /{' '}
                        {formatNumber(totalWays, lang, 0)}
                      </td>
                      <td className="px-3 py-2 text-right text-ms-text">
                        {formatPercent(row.probability, lang, 4)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-medium ${
                          isNetWin
                            ? 'text-ms-gain'
                            : row.entry.multiplier === 0
                              ? 'text-ms-loss'
                              : 'text-ms-text'
                        }`}
                      >
                        {formatNumber(row.multiplierRatio, lang, 2, 2)}x
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-ms-text">
                        {formatPercent(row.contribution, lang, 4)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-ms-bg font-semibold text-ms-text">
                <tr className="border-t border-ms-border">
                  <th scope="row" className="px-3 py-2.5 text-left">
                    {lang === 'th'
                      ? 'รวมทั้งหมด (อัตราผลตอบแทนตามทฤษฎี / RTP)'
                      : 'Total (Exact Theoretical RTP)'}
                  </th>
                  <td className="px-3 py-2.5 text-right">
                    {formatNumber(totalWays, lang, 0)} / {formatNumber(totalWays, lang, 0)}
                  </td>
                  <td className="px-3 py-2.5 text-right">{formatPercent(1, lang, 2)}</td>
                  <td className="px-3 py-2.5 text-right text-ms-muted">—</td>
                  <td className="px-3 py-2.5 text-right text-ms-gold">
                    {formatPercent(metrics.rtp, lang, 4)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: House Edge & Expected Value */}
      <section
        aria-labelledby="ev-heading"
        className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
      >
        <div>
          <h2 id="ev-heading" className="font-heading text-lg font-semibold text-ms-gold">
            {lang === 'th'
              ? '3. ความได้เปรียบของเจ้ามือและค่าคาดหมาย (House Edge & EV)'
              : '3. House Edge and Expected Value (EV)'}
          </h2>
          <p className="mt-1 text-sm text-ms-text">
            {lang === 'th'
              ? 'ลองปรับเครดิตต่อรอบเพื่อดูค่าคาดหมายเฉลี่ยต่อรอบ และยอดขาดทุนคาดหมายเมื่อเล่น 100 รอบ และ 1,000 รอบ'
              : 'Adjust the wager per trial to see the average expected value per trial and the expected net loss over 100 and 1,000 trials.'}
          </p>
        </div>

        <div className="max-w-xs">
          <label
            htmlFor="behind-wager-input"
            className="mb-1 block text-xs font-medium text-ms-muted"
          >
            {lang === 'th' ? 'เครดิตต่อรอบ (เครดิตจำลอง)' : 'Wager per trial (credits)'}
          </label>
          <input
            id="behind-wager-input"
            type="number"
            min={1}
            max={1000000}
            step={1}
            inputMode="decimal"
            value={wagerInput}
            onChange={(e) => setWagerInput(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
          />
        </div>

        <dl className="grid grid-cols-1 gap-3 tabular-nums sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ค่าคาดหมายต่อรอบ (EV)' : 'Expected value per trial (EV)'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatCredits(Math.round(evPerTrialMinor), lang, { signed: true })}
            </dd>
            <p className="mt-0.5 text-[11px] text-ms-muted">
              {lang === 'th'
                ? `ขาดทุนเฉลี่ย ${formatNumber(Math.abs(evPerTrialMinor / 100), lang, 4, 2)} เครดิตต่อรอบ`
                : `Average loss of ${formatNumber(Math.abs(evPerTrialMinor / 100), lang, 4, 2)} credits/trial`}
            </p>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ขาดทุนคาดหมายใน 100 รอบ' : 'Expected loss per 100 trials'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatCredits(Math.round(ev100Minor), lang, { signed: true })}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ขาดทุนคาดหมายใน 1,000 รอบ' : 'Expected loss per 1,000 trials'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatCredits(Math.round(ev1000Minor), lang, { signed: true })}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ความได้เปรียบของเจ้ามือ' : 'House edge'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatPercent(metrics.houseEdge, lang, 4)}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ความถี่ที่ออกรางวัล (Hit frequency)' : 'Hit frequency'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-text">
              {formatPercent(metrics.hitFrequency, lang, 2)}
            </dd>
            <p className="mt-0.5 text-[11px] text-ms-muted">
              {lang === 'th'
                ? 'รวมรอบที่ได้คืนบางส่วนซึ่งยังขาดทุนสุทธิ'
                : 'Includes partial returns that are still net losses'}
            </p>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'ความถี่ที่กำไรสุทธิ (Net-win frequency)' : 'Net-win frequency'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-gain">
              {formatPercent(metrics.netWinFrequency, lang, 2)}
            </dd>
            <p className="mt-0.5 text-[11px] text-ms-muted">
              {lang === 'th'
                ? 'เฉพาะรอบที่ได้คืนมากกว่าเครดิตที่ลง (> 1.00x)'
                : 'Only trials returning strictly more than the wager (> 1.00x)'}
            </p>
          </div>
        </dl>

        {/* Formulas: plain language first, symbols second */}
        <div className="space-y-3 rounded-lg border border-ms-border bg-ms-bg p-4">
          <h3 className="font-heading text-sm font-semibold text-ms-gold">
            {lang === 'th'
              ? 'สูตรคำนวณ (ภาษาทั่วไปก่อน แล้วตามด้วยสัญลักษณ์คณิตศาสตร์)'
              : 'Formulas (Plain language first, mathematical symbols second)'}
          </h3>
          <ul className="space-y-3 text-xs sm:text-sm">
            <li>
              <p className="text-ms-text">
                <strong>{lang === 'th' ? 'อัตราผลตอบแทนตามทฤษฎี (RTP): ' : 'Return to Player (RTP): '}</strong>
                {lang === 'th'
                  ? 'นำความน่าจะเป็นของแต่ละผลลัพธ์มาคูณกับอัตราจ่าย แล้วบวกรวมกันทุกผลลัพธ์'
                  : 'Multiply each outcome probability by its payout multiplier, then sum all outcomes.'}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ms-muted">
                RTP = Σ (p_i × m_i) = {formatPercent(metrics.rtp, lang, 4)}
              </p>
            </li>
            <li>
              <p className="text-ms-text">
                <strong>{lang === 'th' ? 'ความได้เปรียบของเจ้ามือ: ' : 'House edge: '}</strong>
                {lang === 'th'
                  ? 'นำ 100% ลบด้วยอัตราผลตอบแทนตามทฤษฎี (RTP) ส่วนต่างนี้คือสัดส่วนเฉลี่ยที่เจ้ามือได้เปรียบในระยะยาว'
                  : 'Subtract the theoretical RTP from 100%. This remainder is the house advantage over time.'}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ms-muted">
                House Edge = 1 − RTP = 1 − {formatNumber(metrics.rtp, lang, 6, 4)} ={' '}
                {formatPercent(metrics.houseEdge, lang, 4)}
              </p>
            </li>
            <li>
              <p className="text-ms-text">
                <strong>{lang === 'th' ? 'ค่าคาดหมายต่อรอบ: ' : 'Expected value per trial: '}</strong>
                {lang === 'th'
                  ? 'นำเครดิตต่อรอบคูณกับ (RTP ลบ 1) ค่าที่ได้ติดลบหมายถึงยอดขาดทุนเฉลี่ยในแต่ละรอบ'
                  : 'Multiply the wager by (RTP minus 1). A negative value means an average loss per trial.'}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ms-muted">
                EV = W × (RTP − 1) = {formatNumber(parsedWagerCredits, lang, 2)} × (
                {formatNumber(metrics.rtp, lang, 4, 4)} − 1) ={' '}
                {formatNumber(evPerTrialMinor / 100, lang, 4, 2)}{' '}
                {lang === 'th' ? 'เครดิต' : 'credits'}
              </p>
            </li>
            <li>
              <p className="text-ms-text">
                <strong>{lang === 'th' ? 'ผลสุทธิคาดหมายใน N รอบ: ' : 'Expected net over N trials: '}</strong>
                {lang === 'th'
                  ? 'นำจำนวนรอบทั้งหมดคูณกับค่าคาดหมายต่อรอบ ยิ่งเล่นหลายรอบ ยอดขาดทุนคาดหมายยิ่งเพิ่มขึ้น'
                  : 'Multiply the number of trials by the expected value per trial. More trials increase the expected loss.'}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ms-muted">
                E[Net_N] = N × EV
              </p>
            </li>
          </ul>
        </div>
      </section>

      {/* Section 4: Volatility across public scenarios */}
      <section aria-labelledby="volatility-heading" className="space-y-4">
        <div>
          <h2 id="volatility-heading" className="font-heading text-lg font-semibold text-ms-gold">
            {lang === 'th'
              ? '4. ความผันผวนเปรียบเทียบระหว่างสถานการณ์จำลอง'
              : '4. Volatility Across Public Scenarios'}
          </h2>
          <p className="mt-1 text-sm text-ms-text">
            {effectiveSelection.modelId === 'slot'
              ? lang === 'th'
                ? 'ส่วนเบี่ยงเบนมาตรฐานต่อ 1 เครดิตที่ลง บอกระดับการแกว่งของผลลัพธ์ เกมที่ผันผวนสูงมีโอกาสออกรางวัลน้อยกว่าแต่รางวัลใหญ่กว่า ทำให้ยอดเครดิตแกว่งแรงกว่า แม้ RTP จะใกล้เคียงกัน'
                : 'Standard deviation per unit wagered measures how wide outcomes swing. Higher-volatility games hit less often with larger prizes, creating sharper swings even when RTP is similar.'
              : lang === 'th'
                ? `เปรียบเทียบความผันผวนของตารางอัตราจ่ายหวยทั้ง 2 แบบ สำหรับประเภท "${LOTTERY_BET_LABELS[effectiveSelection.bet.type].nameTh}"`
                : `Comparing volatility across both public lottery pay tables for "${LOTTERY_BET_LABELS[effectiveSelection.bet.type].nameEn}".`}
          </p>
        </div>

        <Chart
          title={
            lang === 'th'
              ? 'ส่วนเบี่ยงเบนมาตรฐานต่อ 1 เครดิตที่ลง (ความผันผวน)'
              : 'Standard Deviation per Unit Wagered (Volatility)'
          }
          summary={
            lang === 'th'
              ? `เปรียบเทียบ ${volatilityComparison.length} สถานการณ์จำลอง โดยสถานการณ์ที่เลือกอยู่คือสีทอง`
              : `Comparing ${volatilityComparison.length} public scenarios; the currently selected scenario is highlighted in gold.`
          }
          option={volatilityChartOption}
          tableHeaders={volatilityTableHeaders}
          tableRows={volatilityTableRows}
          height={280}
        />

        <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-text">
            {lang === 'th' ? 'ตารางเปรียบเทียบค่าทางทฤษฎีทุกสถานการณ์' : 'Scenario Comparison Table'}
          </h3>
          <div className="overflow-x-auto rounded-lg border border-ms-border">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs tabular-nums sm:text-sm">
              <thead className="bg-ms-bg text-ms-muted">
                <tr>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5">
                    {lang === 'th' ? 'สถานการณ์จำลอง' : 'Scenario'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    RTP
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {lang === 'th' ? 'ความได้เปรียบเจ้ามือ' : 'House edge'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {lang === 'th' ? 'ส่วนเบี่ยงเบนมาตรฐาน' : 'Std. deviation'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {lang === 'th' ? 'ความถี่ออกรางวัล' : 'Hit frequency'}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {lang === 'th' ? 'ความถี่กำไรสุทธิ' : 'Net-win frequency'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {volatilityComparison.map((item) => (
                  <tr
                    key={item.id}
                    className={`border-b border-ms-border/50 last:border-b-0 ${
                      item.isSelected ? 'bg-ms-bg font-semibold' : ''
                    }`}
                  >
                    <th scope="row" className="px-3 py-2 text-ms-text">
                      <span>{item.name}</span>
                      {item.isSelected && (
                        <span className="ml-2 inline-block rounded border border-ms-border px-1.5 py-0.5 text-[11px] font-medium text-ms-gold">
                          {lang === 'th' ? 'เลือกอยู่' : 'Selected'}
                        </span>
                      )}
                    </th>
                    <td className="px-3 py-2 text-right text-ms-gold">
                      {formatPercent(item.metrics.rtp, lang, 4)}
                    </td>
                    <td className="px-3 py-2 text-right text-ms-loss">
                      {formatPercent(item.metrics.houseEdge, lang, 4)}
                    </td>
                    <td className="px-3 py-2 text-right text-ms-text">
                      {formatNumber(item.metrics.standardDeviation, lang, 4, 4)}
                    </td>
                    <td className="px-3 py-2 text-right text-ms-text">
                      {formatPercent(item.metrics.hitFrequency, lang, 2)}
                    </td>
                    <td className="px-3 py-2 text-right text-ms-gain">
                      {formatPercent(item.metrics.netWinFrequency, lang, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
