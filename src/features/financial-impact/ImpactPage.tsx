import { useCallback, useEffect, useMemo, useState } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  Calculator,
  Clock,
  FolderOpen,
  Info,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { ExperimentRecord, GameSelection } from '@/engine';
import { experimentService } from '@/services/experiment';
import { ScenarioPicker } from '@/shared/components/ScenarioPicker';
import { Chart } from '@/shared/components/charts/Chart';
import { THAILAND_MENTAL_HEALTH_HOTLINE } from '@/shared/constants/help';
import {
  LOTTERY_BET_LABELS,
  LOTTERY_SCENARIO_LABELS,
  SLOT_SCENARIO_LABELS,
} from '@/shared/constants/scenarios';
import {
  formatBaht,
  formatCredits,
  formatDateTime,
  formatNumber,
  formatPercent,
  minorToCredits,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import {
  DEFAULT_LOTTERY_INPUTS,
  DEFAULT_SLOT_INPUTS,
  WORKDAY_HOURS,
  computeAlternativeCount,
  computeLotteryFinancialImpact,
  computeSlotFinancialImpact,
  extractExperimentImpact,
} from './calculations';

type SourceMode = 'estimate' | 'experiment';
type EstimateChartMetric = 'loss' | 'turnover';

type DefaultAlternativeKey = 'meal' | 'phone' | 'course';

interface AlternativeItem {
  id: string;
  name: string;
  price: string;
  defaultKey?: DefaultAlternativeKey;
}

const MAX_ALTERNATIVE_ITEMS = 5;

function getDefaultAlternativeName(key: DefaultAlternativeKey, lang: 'th' | 'en'): string {
  if (key === 'meal') {
    return lang === 'th' ? 'อาหาร 1 มื้อ (ราคาสมมติ)' : 'A meal (hypothetical price)';
  }
  if (key === 'phone') {
    return lang === 'th'
      ? 'ค่าโทรศัพท์รายเดือน (ราคาสมมติ)'
      : 'Monthly phone plan (hypothetical price)';
  }
  return lang === 'th'
    ? 'คอร์สเรียนระยะสั้น (ราคาสมมติ)'
    : 'Short course (hypothetical price)';
}

function createDefaultAlternatives(): AlternativeItem[] {
  return [
    { id: 'alt-meal', name: '', price: '60', defaultKey: 'meal' },
    { id: 'alt-phone', name: '', price: '300', defaultKey: 'phone' },
    { id: 'alt-course', name: '', price: '3000', defaultKey: 'course' },
  ];
}

function parseNumericInput(raw: string): number {
  if (raw.trim() === '') return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export default function ImpactPage() {
  const lang = useSettingsStore((s) => s.language);
  const theme = useSettingsStore((s) => s.theme);

  // All inputs stay strictly in component state — never auto-saved to IndexedDB or localStorage.
  const [sourceMode, setSourceMode] = useState<SourceMode>('estimate');
  const [game, setGame] = useState<GameSelection>({
    modelId: 'slot',
    scenarioId: 'slot-standard',
  });

  // Slot & Lottery inputs stored as strings for smooth editing
  const [wagerInput, setWagerInput] = useState<string>(String(DEFAULT_SLOT_INPUTS.wager));
  const [roundsPerHourInput, setRoundsPerHourInput] = useState<string>(
    String(DEFAULT_SLOT_INPUTS.roundsPerHour),
  );
  const [hoursPerDayInput, setHoursPerDayInput] = useState<string>(
    String(DEFAULT_SLOT_INPUTS.hoursPerDay),
  );
  const [daysPerWeekInput, setDaysPerWeekInput] = useState<string>(
    String(DEFAULT_SLOT_INPUTS.daysPerWeek),
  );
  const [betsPerDrawInput, setBetsPerDrawInput] = useState<string>(
    String(DEFAULT_LOTTERY_INPUTS.betsPerDraw),
  );
  const [drawsPerMonthInput, setDrawsPerMonthInput] = useState<string>(
    String(DEFAULT_LOTTERY_INPUTS.drawsPerMonth),
  );

  const [estimateChartMetric, setEstimateChartMetric] = useState<EstimateChartMetric>('loss');

  // Alternative uses (up to 5 items)
  const [alternatives, setAlternatives] = useState<AlternativeItem[]>(() =>
    createDefaultAlternatives(),
  );
  const [nextAltSeq, setNextAltSeq] = useState(1);

  // Saved experiment mode state
  const [experiments, setExperiments] = useState<ExperimentRecord[]>([]);
  const [loadingExperiments, setLoadingExperiments] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [selectedExpId, setSelectedExpId] = useState<string>('');
  const [selectedRunIdx, setSelectedRunIdx] = useState<number>(0);

  useEffect(() => {
    document.title =
      lang === 'th'
        ? 'ผลกระทบด้านการเงินและเวลา | MindsLot888'
        : 'Financial and Time Impact | MindsLot888';
  }, [lang]);

  const loadExperiments = useCallback(async () => {
    setLoadingExperiments(true);
    try {
      const res = await experimentService.listExperiments();
      setExperiments(res.records);
      setStorageUnavailable(res.storageUnavailable);
      setSelectedExpId((current) => {
        if (current && res.records.some((r) => r.id === current)) {
          return current;
        }
        return res.records[0]?.id ?? '';
      });
    } finally {
      setLoadingExperiments(false);
    }
  }, []);

  function handleSelectSourceMode(nextMode: SourceMode) {
    setSourceMode(nextMode);
    if (nextMode === 'experiment') {
      void loadExperiments();
    }
  }

  // Real-life estimate calculations
  const wager = parseNumericInput(wagerInput);
  const roundsPerHour = parseNumericInput(roundsPerHourInput);
  const hoursPerDay = parseNumericInput(hoursPerDayInput);
  const daysPerWeek = Math.min(7, parseNumericInput(daysPerWeekInput));
  const betsPerDraw = parseNumericInput(betsPerDrawInput);
  const drawsPerMonth = parseNumericInput(drawsPerMonthInput);

  const estimateImpact = useMemo(() => {
    if (game.modelId === 'slot') {
      return computeSlotFinancialImpact(game, {
        wager,
        roundsPerHour,
        hoursPerDay,
        daysPerWeek,
      });
    }
    return computeLotteryFinancialImpact(game, {
      wager,
      betsPerDraw,
      drawsPerMonth,
    });
  }, [game, wager, roundsPerHour, hoursPerDay, daysPerWeek, betsPerDraw, drawsPerMonth]);

  const selectedExperiment = useMemo(
    () => experiments.find((r) => r.id === selectedExpId) ?? null,
    [experiments, selectedExpId],
  );

  const experimentImpact = useMemo(() => {
    if (!selectedExperiment) return null;
    return extractExperimentImpact(selectedExperiment, selectedRunIdx);
  }, [selectedExperiment, selectedRunIdx]);

  const scenarioLabel = useMemo(() => {
    if (game.modelId === 'slot') {
      const info = SLOT_SCENARIO_LABELS[game.scenarioId];
      return lang === 'th' ? info.nameTh : info.nameEn;
    }
    const scInfo = LOTTERY_SCENARIO_LABELS[game.scenarioId];
    const betInfo = LOTTERY_BET_LABELS[game.bet.type];
    return lang === 'th'
      ? `${scInfo.nameTh} — ${betInfo.nameTh}`
      : `${scInfo.nameEn} — ${betInfo.nameEn}`;
  }, [game, lang]);

  function handleResetDefaults() {
    setGame({ modelId: 'slot', scenarioId: 'slot-standard' });
    setWagerInput(String(DEFAULT_SLOT_INPUTS.wager));
    setRoundsPerHourInput(String(DEFAULT_SLOT_INPUTS.roundsPerHour));
    setHoursPerDayInput(String(DEFAULT_SLOT_INPUTS.hoursPerDay));
    setDaysPerWeekInput(String(DEFAULT_SLOT_INPUTS.daysPerWeek));
    setBetsPerDrawInput(String(DEFAULT_LOTTERY_INPUTS.betsPerDraw));
    setDrawsPerMonthInput(String(DEFAULT_LOTTERY_INPUTS.drawsPerMonth));
  }

  function handleAddAlternative() {
    if (alternatives.length >= MAX_ALTERNATIVE_ITEMS) return;
    const id = `alt-custom-${nextAltSeq}`;
    setNextAltSeq((n) => n + 1);
    setAlternatives((prev) => [
      ...prev,
      {
        id,
        name:
          lang === 'th'
            ? `รายการสมมติ ${prev.length + 1}`
            : `Hypothetical item ${prev.length + 1}`,
        price: '500',
      },
    ]);
  }

  function handleUpdateAlternative(id: string, field: 'name' | 'price', value: string) {
    setAlternatives((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'name') {
          return { ...item, name: value, defaultKey: undefined };
        }
        return { ...item, price: value };
      }),
    );
  }

  function handleRemoveAlternative(id: string) {
    setAlternatives((prev) => prev.filter((item) => item.id !== id));
  }

  // Chart configuration for Real-life estimate mode (baht)
  const estimateChartOption: EChartsCoreOption = useMemo(() => {
    const lossColor = theme === 'dark' ? '#F08A8A' : '#A3262F';
    const infoColor = theme === 'dark' ? '#8FB8DE' : '#2A5D8F';
    const mutedColor = theme === 'dark' ? '#C9B896' : '#6B5636';
    const gridBorder = theme === 'dark' ? '#49351C' : '#D4AF37';

    const categories =
      lang === 'th' ? ['เฉลี่ยต่อวัน', 'เฉลี่ยต่อเดือน', 'ต่อปี'] : ['Daily avg', 'Monthly avg', 'Yearly'];
    const data =
      estimateChartMetric === 'loss'
        ? [
            Math.round(estimateImpact.expectedLossDay),
            Math.round(estimateImpact.expectedLossMonth),
            Math.round(estimateImpact.expectedLossYear),
          ]
        : [
            Math.round(estimateImpact.turnoverDay),
            Math.round(estimateImpact.turnoverMonth),
            Math.round(estimateImpact.turnoverYear),
          ];

    const seriesName =
      estimateChartMetric === 'loss'
        ? lang === 'th'
          ? 'ขาดทุนสุทธิคาดหมาย (บาท)'
          : 'Expected net loss (THB)'
        : lang === 'th'
          ? 'ยอดหมุนเวียนรวม (บาท)'
          : 'Total turnover (THB)';

    return {
      grid: { left: 72, right: 20, top: 28, bottom: 42 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { color: mutedColor },
        axisLine: { lineStyle: { color: gridBorder } },
      },
      yAxis: {
        type: 'value',
        name: lang === 'th' ? 'บาท' : 'THB',
        nameTextStyle: { color: mutedColor },
        axisLabel: { color: mutedColor },
        splitLine: { lineStyle: { color: gridBorder, opacity: 0.35 } },
      },
      series: [
        {
          name: seriesName,
          type: 'bar',
          barMaxWidth: 56,
          itemStyle: {
            color: estimateChartMetric === 'loss' ? lossColor : infoColor,
            borderRadius: [6, 6, 0, 0],
          },
          data,
        },
      ],
    };
  }, [estimateImpact, estimateChartMetric, lang, theme]);

  const estimateTableHeaders =
    lang === 'th'
      ? ['ช่วงเวลา', 'จำนวนรอบ (ประมาณ)', 'ยอดหมุนเวียน (บาท)', 'ขาดทุนสุทธิคาดหมาย (บาท)']
      : ['Period', 'Estimated rounds', 'Turnover (THB)', 'Expected net loss (THB)'];

  const estimateTableRows = [
    [
      lang === 'th' ? 'เฉลี่ยต่อวัน (ปี ÷ 365)' : 'Daily avg (year ÷ 365)',
      formatNumber(estimateImpact.roundsPerDay, lang, 1),
      formatBaht(estimateImpact.turnoverDay, lang),
      `-${formatBaht(estimateImpact.expectedLossDay, lang)}`,
    ],
    [
      lang === 'th' ? 'เฉลี่ยต่อเดือน (ปี ÷ 12)' : 'Monthly avg (year ÷ 12)',
      formatNumber(estimateImpact.roundsPerMonth, lang, 0),
      formatBaht(estimateImpact.turnoverMonth, lang),
      `-${formatBaht(estimateImpact.expectedLossMonth, lang)}`,
    ],
    [
      lang === 'th' ? 'ต่อปี (52 สัปดาห์ / 12 เดือน)' : 'Yearly (52 weeks / 12 months)',
      formatNumber(estimateImpact.roundsPerYear, lang, 0),
      formatBaht(estimateImpact.turnoverYear, lang),
      `-${formatBaht(estimateImpact.expectedLossYear, lang)}`,
    ],
  ];

  // Chart configuration for Saved experiment mode (virtual credits — NEVER baht)
  const experimentChartOption: EChartsCoreOption = useMemo(() => {
    if (!experimentImpact) return {};
    const lossColor = theme === 'dark' ? '#F08A8A' : '#A3262F';
    const gainColor = theme === 'dark' ? '#7FC8A9' : '#1F6B4A';
    const infoColor = theme === 'dark' ? '#8FB8DE' : '#2A5D8F';
    const mutedColor = theme === 'dark' ? '#C9B896' : '#6B5636';
    const gridBorder = theme === 'dark' ? '#49351C' : '#D4AF37';

    const totalWagered = minorToCredits(experimentImpact.totalWageredMinor);
    const expectedLoss = minorToCredits(experimentImpact.expectedLossMinor);
    const actualNet = minorToCredits(experimentImpact.actualNetMinor);

    const categories =
      lang === 'th'
        ? ['ยอดเดิมพันรวม', 'ขาดทุนคาดหมายตามทฤษฎี', 'ผลสุทธิที่เกิดขึ้นจริง']
        : ['Total wagered', 'Expected loss (theory)', 'Actual net result'];

    return {
      grid: { left: 76, right: 20, top: 28, bottom: 48 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { color: mutedColor, interval: 0 },
        axisLine: { lineStyle: { color: gridBorder } },
      },
      yAxis: {
        type: 'value',
        name: lang === 'th' ? 'เครดิตจำลอง' : 'credits',
        nameTextStyle: { color: mutedColor },
        axisLabel: { color: mutedColor },
        splitLine: { lineStyle: { color: gridBorder, opacity: 0.35 } },
      },
      series: [
        {
          name: lang === 'th' ? 'เครดิตจำลอง' : 'Virtual credits',
          type: 'bar',
          barMaxWidth: 56,
          data: [
            { value: Number(totalWagered.toFixed(2)), itemStyle: { color: infoColor } },
            { value: Number((-expectedLoss).toFixed(2)), itemStyle: { color: lossColor } },
            {
              value: Number(actualNet.toFixed(2)),
              itemStyle: { color: actualNet >= 0 ? gainColor : lossColor },
            },
          ],
        },
      ],
    };
  }, [experimentImpact, lang, theme]);

  const experimentTableHeaders =
    lang === 'th' ? ['รายการ', 'จำนวน (เครดิตจำลอง)'] : ['Metric', 'Amount (virtual credits)'];

  const experimentTableRows = experimentImpact
    ? [
        [
          lang === 'th' ? 'ยอดเดิมพันรวม (ยอดหมุนเวียน)' : 'Total wagered (turnover)',
          formatCredits(experimentImpact.totalWageredMinor, lang),
        ],
        [
          lang === 'th' ? 'ขาดทุนสุทธิคาดหมายตามทฤษฎี' : 'Theoretical expected net loss',
          formatCredits(-experimentImpact.expectedLossMinor, lang),
        ],
        [
          lang === 'th' ? 'ผลสุทธิที่เกิดขึ้นจริง' : 'Actual net result',
          formatCredits(experimentImpact.actualNetMinor, lang, { signed: true }),
        ],
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
          {lang === 'th' ? 'ผลกระทบด้านการเงินและเวลา' : 'Financial and Time Impact'}
        </h1>
        <p className="max-w-3xl text-sm text-ms-muted">
          {lang === 'th'
            ? 'ประเมินยอดหมุนเวียน ขาดทุนสุทธิคาดหมาย และเวลาที่สะสมจากการเล่นระยะยาว เพื่อเห็นภาพต้นทุนจริงที่มักถูกมองข้าม'
            : 'Estimate cumulative turnover, expected net loss, and time spent over a year to see how small sessions add up.'}
        </p>
        <p className="inline-flex items-center gap-1.5 rounded-lg border border-ms-border bg-ms-surface px-3 py-1.5 text-xs text-ms-muted">
          <Info className="h-3.5 w-3.5 shrink-0 text-ms-info" aria-hidden="true" />
          <span>
            {lang === 'th'
              ? 'ค่าที่คุณกรอกในหน้านี้จะอยู่ในหน้าจอนี้เท่านั้น และจะไม่ถูกบันทึกอัตโนมัติลงในอุปกรณ์'
              : 'Inputs entered on this page stay on screen only and are never saved automatically.'}
          </span>
        </p>
      </header>

      {/* Source Mode Toggle */}
      <div
        role="group"
        aria-label={lang === 'th' ? 'เลือกแหล่งข้อมูล' : 'Select data source'}
        className="grid grid-cols-1 gap-2 rounded-xl border border-ms-border bg-ms-surface p-2 sm:grid-cols-2"
      >
        <button
          type="button"
          aria-pressed={sourceMode === 'estimate'}
          onClick={() => handleSelectSourceMode('estimate')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
            sourceMode === 'estimate'
              ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
              : 'border-transparent bg-ms-bg text-ms-text hover:border-ms-border-control'
          }`}
        >
          <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {lang === 'th' ? 'ประมาณการจากชีวิตจริง (บาท)' : 'Real-life estimate (THB)'}
          </span>
        </button>

        <button
          type="button"
          aria-pressed={sourceMode === 'experiment'}
          onClick={() => handleSelectSourceMode('experiment')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
            sourceMode === 'experiment'
              ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
              : 'border-transparent bg-ms-bg text-ms-text hover:border-ms-border-control'
          }`}
        >
          <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {lang === 'th'
              ? 'จากการทดลองที่บันทึกไว้ (เครดิตจำลอง)'
              : 'From a saved experiment (virtual credits)'}
          </span>
        </button>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Inputs */}
        <section
          aria-label={lang === 'th' ? 'ตั้งค่าการคำนวณ' : 'Calculation inputs'}
          className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5 lg:col-span-5"
        >
          {sourceMode === 'estimate' ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-semibold text-ms-gold">
                  {lang === 'th' ? 'ข้อมูลสมมติฐานของคุณ' : 'Your estimate inputs'}
                </h2>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text hover:border-ms-gold-highlight"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'th' ? 'ค่าเริ่มต้น' : 'Reset defaults'}</span>
                </button>
              </div>

              <ScenarioPicker value={game} onChange={setGame} allowModelSwitch />

              <div className="space-y-3 border-t border-ms-border pt-4">
                <div>
                  <label
                    htmlFor="impact-wager"
                    className="mb-1 block text-xs font-medium text-ms-muted"
                  >
                    {game.modelId === 'slot'
                      ? lang === 'th'
                        ? 'จำนวนเงินเดิมพันต่อรอบ (บาท)'
                        : 'Wager per round (THB)'
                      : lang === 'th'
                        ? 'จำนวนเงินซื้อต่อรายการ (บาท)'
                        : 'Wager per bet (THB)'}
                  </label>
                  <input
                    id="impact-wager"
                    type="number"
                    min="0"
                    step="1"
                    inputMode="decimal"
                    value={wagerInput}
                    onChange={(e) => setWagerInput(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                  />
                </div>

                {game.modelId === 'slot' ? (
                  <>
                    <div>
                      <label
                        htmlFor="impact-rounds-per-hour"
                        className="mb-1 block text-xs font-medium text-ms-muted"
                      >
                        {lang === 'th' ? 'จำนวนรอบต่อชั่วโมง' : 'Rounds per hour'}
                      </label>
                      <input
                        id="impact-rounds-per-hour"
                        type="number"
                        min="0"
                        step="10"
                        inputMode="numeric"
                        value={roundsPerHourInput}
                        onChange={(e) => setRoundsPerHourInput(e.target.value)}
                        className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="impact-hours-per-day"
                          className="mb-1 block text-xs font-medium text-ms-muted"
                        >
                          {lang === 'th' ? 'ชั่วโมงต่อวัน' : 'Hours per day'}
                        </label>
                        <input
                          id="impact-hours-per-day"
                          type="number"
                          min="0"
                          max="24"
                          step="0.5"
                          inputMode="decimal"
                          value={hoursPerDayInput}
                          onChange={(e) => setHoursPerDayInput(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="impact-days-per-week"
                          className="mb-1 block text-xs font-medium text-ms-muted"
                        >
                          {lang === 'th' ? 'วันต่อสัปดาห์ (0–7)' : 'Days per week (0–7)'}
                        </label>
                        <input
                          id="impact-days-per-week"
                          type="number"
                          min="0"
                          max="7"
                          step="0.5"
                          inputMode="decimal"
                          value={daysPerWeekInput}
                          onChange={(e) => setDaysPerWeekInput(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="impact-bets-per-draw"
                        className="mb-1 block text-xs font-medium text-ms-muted"
                      >
                        {lang === 'th' ? 'จำนวนรายการต่องวด' : 'Bets per draw'}
                      </label>
                      <input
                        id="impact-bets-per-draw"
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                        value={betsPerDrawInput}
                        onChange={(e) => setBetsPerDrawInput(e.target.value)}
                        className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="impact-draws-per-month"
                        className="mb-1 block text-xs font-medium text-ms-muted"
                      >
                        {lang === 'th' ? 'จำนวนงวดต่อเดือน' : 'Draws per month'}
                      </label>
                      <input
                        id="impact-draws-per-month"
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                        value={drawsPerMonthInput}
                        onChange={(e) => setDrawsPerMonthInput(e.target.value)}
                        className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-semibold text-ms-gold">
                  {lang === 'th' ? 'เลือกการทดลองที่บันทึกไว้' : 'Select a saved experiment'}
                </h2>
                <button
                  type="button"
                  onClick={() => void loadExperiments()}
                  disabled={loadingExperiments}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'th' ? 'โหลดใหม่' : 'Refresh'}</span>
                </button>
              </div>

              <p className="text-xs text-ms-muted">
                {lang === 'th'
                  ? 'โหมดนี้แสดงผลเป็นเครดิตจำลองเท่านั้น ไม่แสดงเป็นเงินบาท เพราะข้อมูลมาจากแบบจำลองในแอป'
                  : 'This mode shows virtual credits only (never THB), because totals come from in-app simulations.'}
              </p>

              {storageUnavailable && (
                <div className="rounded-lg border border-ms-border bg-ms-bg p-3 text-xs text-ms-loss">
                  {lang === 'th'
                    ? 'เบราว์เซอร์นี้ไม่รองรับการจัดเก็บประวัติ (IndexedDB) จึงไม่สามารถอ่านการทดลองที่บันทึกไว้ได้'
                    : 'Local storage (IndexedDB) is unavailable in this browser, so saved experiments cannot be loaded.'}
                </div>
              )}

              {loadingExperiments ? (
                <p className="py-4 text-sm text-ms-muted">
                  {lang === 'th' ? 'กำลังโหลดประวัติการทดลอง...' : 'Loading saved experiments...'}
                </p>
              ) : experiments.length === 0 ? (
                <div className="space-y-2 rounded-lg border border-ms-border bg-ms-bg p-4 text-sm">
                  <p className="font-medium text-ms-text">
                    {lang === 'th' ? 'ยังไม่มีการทดลองที่บันทึกไว้' : 'No saved experiments yet'}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {lang === 'th'
                      ? 'ลองรันการทดลองในห้องทดลองจำลองแล้วบันทึกผล หรือสลับกลับไปใช้โหมดประมาณการจากชีวิตจริง (บาท)'
                      : 'Run and save an experiment in the Simulation Lab first, or switch back to Real-life estimate mode.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="impact-experiment-select"
                      className="mb-1 block text-xs font-medium text-ms-muted"
                    >
                      {lang === 'th' ? 'รายการทดลอง' : 'Saved experiment'}
                    </label>
                    <select
                      id="impact-experiment-select"
                      value={selectedExpId}
                      onChange={(e) => {
                        setSelectedExpId(e.target.value);
                        setSelectedRunIdx(0);
                      }}
                      className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                    >
                      {experiments.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.title} ({formatDateTime(rec.createdAt, lang)})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedExperiment &&
                    (selectedExperiment.kind === 'single' ||
                      selectedExperiment.kind === 'batch' ||
                      selectedExperiment.kind === 'comparison') &&
                    selectedExperiment.runs.length > 1 && (
                      <div>
                        <label
                          htmlFor="impact-run-select"
                          className="mb-1 block text-xs font-medium text-ms-muted"
                        >
                          {lang === 'th' ? 'ชุดข้อมูลในการเปรียบเทียบ' : 'Run in comparison'}
                        </label>
                        <select
                          id="impact-run-select"
                          value={selectedRunIdx}
                          onChange={(e) => setSelectedRunIdx(Number(e.target.value))}
                          className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                        >
                          {selectedExperiment.runs.map((run, idx) => (
                            <option key={`${run.label}-${idx}`} value={idx}>
                              {run.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Column: Results & Explanations */}
        <section
          aria-label={lang === 'th' ? 'ผลลัพธ์การประเมิน' : 'Impact results'}
          className="space-y-4 lg:col-span-7"
        >
          {sourceMode === 'estimate' ? (
            <>
              {/* Estimate Notice + Assumptions */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-semibold text-ms-gold">
                    {lang === 'th'
                      ? 'ค่าประมาณตามทฤษฎี (สมมติฐานที่ใช้งานอยู่)'
                      : 'Theoretical estimate (active assumptions)'}
                  </h2>
                  <span className="rounded-md border border-ms-border bg-ms-bg px-2 py-0.5 text-xs text-ms-muted">
                    {lang === 'th' ? 'สถานการณ์สมมติ ไม่ใช่คำทำนายผลจริง' : 'Hypothetical estimate'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-ms-muted">
                  {lang === 'th'
                    ? 'ตัวเลขทั้งหมดเป็นค่าคาดหมายเฉลี่ยตามหลักคณิตศาสตร์ ผลจริงของแต่ละคนอาจผันผวนสูงหรือต่ำกว่านี้ได้ในระยะสั้น'
                    : 'All figures are long-run mathematical averages. Individual outcomes vary in the short term.'}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-ms-border bg-ms-bg p-3 text-xs tabular-nums sm:grid-cols-3">
                  <div>
                    <dt className="text-ms-muted">{lang === 'th' ? 'เกม / แบบจำลอง' : 'Scenario'}</dt>
                    <dd className="font-medium text-ms-text">{scenarioLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">RTP</dt>
                    <dd className="font-medium text-ms-gold">
                      {formatPercent(estimateImpact.rtp, lang, 4)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">
                      {lang === 'th' ? 'ความได้เปรียบเจ้ามือ' : 'House edge'}
                    </dt>
                    <dd className="font-medium text-ms-loss">
                      {formatPercent(estimateImpact.houseEdge, lang, 4)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">
                      {lang === 'th' ? 'เดิมพันต่อรอบ' : 'Wager / round'}
                    </dt>
                    <dd className="font-medium text-ms-text">{formatBaht(wager, lang)}</dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">
                      {lang === 'th' ? 'จำนวนรอบต่อปี' : 'Rounds / year'}
                    </dt>
                    <dd className="font-medium text-ms-text">
                      {formatNumber(estimateImpact.roundsPerYear, lang, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">
                      {lang === 'th' ? 'ยอดหมุนเวียนต่อปี' : 'Yearly turnover'}
                    </dt>
                    <dd className="font-medium text-ms-info">
                      {formatBaht(estimateImpact.turnoverYear, lang)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Financial Summary Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ขาดทุนคาดหมายเฉลี่ย / วัน' : 'Expected net loss / day'}
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-ms-loss">
                    -{formatBaht(estimateImpact.expectedLossDay, lang)}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-ms-muted">
                    {lang === 'th' ? 'ยอดหมุนเวียน: ' : 'Turnover: '}
                    {formatBaht(estimateImpact.turnoverDay, lang)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ขาดทุนคาดหมายเฉลี่ย / เดือน' : 'Expected net loss / month'}
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-ms-loss">
                    -{formatBaht(estimateImpact.expectedLossMonth, lang)}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-ms-muted">
                    {lang === 'th' ? 'ยอดหมุนเวียน: ' : 'Turnover: '}
                    {formatBaht(estimateImpact.turnoverMonth, lang)}
                  </p>
                </div>

                <div className="surface-accent rounded-xl border border-ms-gold-highlight p-4">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ขาดทุนคาดหมาย / ปี (ประมาณ)' : 'Expected net loss / year (est.)'}
                  </p>
                  <p className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ms-loss">
                    -{formatBaht(estimateImpact.expectedLossYear, lang)}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-ms-muted">
                    {lang === 'th' ? 'ยอดหมุนเวียน: ' : 'Turnover: '}
                    {formatBaht(estimateImpact.turnoverYear, lang)}
                  </p>
                </div>
              </div>

              {/* Turnover Explanation */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <h3 className="font-heading text-sm font-semibold text-ms-gold">
                  {lang === 'th'
                    ? 'ทำไม "ยอดหมุนเวียน" จึงมากกว่าเงินที่พกมาเล่น?'
                    : 'Why is "turnover" larger than the money you bring?'}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ms-text">
                  {lang === 'th'
                    ? 'ยอดหมุนเวียน (Turnover) คือผลรวมของเงินเดิมพันในทุกรอบ เพราะเงินที่ได้คืนระหว่างเล่นมักถูกนำไปวางเดิมพันซ้ำอีกหลายครั้ง ความได้เปรียบของเจ้ามือจะคิดจากยอดหมุนเวียนทั้งหมด ไม่ใช่แค่เงินทุนก้อนแรกที่นำมาเล่น'
                    : 'Turnover is the sum of every wager placed. Because returned money is wagered again and again, total turnover becomes much larger than the starting cash you bring, and the house edge applies to every unit wagered.'}
                </p>
              </div>

              {/* Time Impact Section — Slot ONLY, hidden for Lottery */}
              {estimateImpact.time && (
                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-ms-gold" aria-hidden="true" />
                    <h3 className="font-heading text-base font-semibold text-ms-gold">
                      {lang === 'th' ? 'ผลกระทบด้านเวลา (ประมาณการ)' : 'Time impact (estimate)'}
                    </h3>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                      <p className="text-xs text-ms-muted">
                        {lang === 'th' ? 'เวลาต่อสัปดาห์' : 'Hours per week'}
                      </p>
                      <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-text">
                        {formatNumber(estimateImpact.time.hoursPerWeek, lang, 1)}{' '}
                        <span className="text-xs font-normal text-ms-muted">
                          {lang === 'th' ? 'ชั่วโมง' : 'hours'}
                        </span>
                      </p>
                    </div>
                    <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                      <p className="text-xs text-ms-muted">
                        {lang === 'th' ? 'เวลาต่อปี (52 สัปดาห์)' : 'Hours per year (52 weeks)'}
                      </p>
                      <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-gold">
                        {formatNumber(estimateImpact.time.hoursPerYear, lang, 1)}{' '}
                        <span className="text-xs font-normal text-ms-muted">
                          {lang === 'th' ? 'ชั่วโมง' : 'hours'}
                        </span>
                      </p>
                    </div>
                    <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                      <p className="text-xs text-ms-muted">
                        {lang === 'th'
                          ? `เทียบเท่าวันทำงาน (${WORKDAY_HOURS} ชม./วัน)`
                          : `Equivalent ${WORKDAY_HOURS}-hour workdays`}
                      </p>
                      <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-info">
                        {formatNumber(estimateImpact.time.workdaysPerYear, lang, 1)}{' '}
                        <span className="text-xs font-normal text-ms-muted">
                          {lang === 'th' ? 'วันทำงาน' : 'workdays'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Chart with Metric Toggle */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    aria-pressed={estimateChartMetric === 'loss'}
                    onClick={() => setEstimateChartMetric('loss')}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-medium ${
                      estimateChartMetric === 'loss'
                        ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                        : 'border-ms-border-control bg-ms-surface text-ms-text'
                    }`}
                  >
                    {lang === 'th' ? 'กราฟขาดทุนคาดหมาย' : 'Expected loss chart'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={estimateChartMetric === 'turnover'}
                    onClick={() => setEstimateChartMetric('turnover')}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-medium ${
                      estimateChartMetric === 'turnover'
                        ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                        : 'border-ms-border-control bg-ms-surface text-ms-text'
                    }`}
                  >
                    {lang === 'th' ? 'กราฟยอดหมุนเวียน' : 'Turnover chart'}
                  </button>
                </div>

                <Chart
                  title={
                    estimateChartMetric === 'loss'
                      ? lang === 'th'
                        ? 'ขาดทุนสุทธิคาดหมายตามช่วงเวลา (บาท)'
                        : 'Estimated expected net loss by period (THB)'
                      : lang === 'th'
                        ? 'ยอดหมุนเวียนสะสมตามช่วงเวลา (บาท)'
                        : 'Estimated turnover by period (THB)'
                  }
                  summary={
                    lang === 'th'
                      ? `ค่าประมาณรายปี: ขาดทุนคาดหมาย -${formatBaht(estimateImpact.expectedLossYear, lang)} จากยอดหมุนเวียน ${formatBaht(estimateImpact.turnoverYear, lang)} (ความได้เปรียบเจ้ามือ ${formatPercent(estimateImpact.houseEdge, lang, 2)})`
                      : `Yearly estimate: expected net loss -${formatBaht(estimateImpact.expectedLossYear, lang)} on ${formatBaht(estimateImpact.turnoverYear, lang)} turnover (${formatPercent(estimateImpact.houseEdge, lang, 2)} house edge).`
                  }
                  option={estimateChartOption}
                  tableHeaders={estimateTableHeaders}
                  tableRows={estimateTableRows}
                />
              </div>
            </>
          ) : experimentImpact && selectedExperiment ? (
            <>
              {/* Saved Experiment Summary (virtual credits ONLY — never baht) */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-semibold text-ms-gold">
                    {selectedExperiment.title}
                  </h2>
                  <span className="rounded-md border border-ms-border bg-ms-bg px-2 py-0.5 text-xs text-ms-muted">
                    {lang === 'th' ? 'หน่วย: เครดิตจำลองเท่านั้น' : 'Unit: virtual credits only'}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-ms-border bg-ms-bg p-3 text-xs tabular-nums sm:grid-cols-4">
                  <div>
                    <dt className="text-ms-muted">{lang === 'th' ? 'จำนวนรอบ' : 'Trials'}</dt>
                    <dd className="font-medium text-ms-text">
                      {formatNumber(experimentImpact.trials, lang, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">RTP</dt>
                    <dd className="font-medium text-ms-gold">
                      {formatPercent(experimentImpact.rtp, lang, 2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">
                      {lang === 'th' ? 'ความได้เปรียบเจ้ามือ' : 'House edge'}
                    </dt>
                    <dd className="font-medium text-ms-loss">
                      {formatPercent(experimentImpact.houseEdge, lang, 2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">
                      {lang === 'th' ? 'เครดิตต่อรอบ' : 'Wager / trial'}
                    </dt>
                    <dd className="font-medium text-ms-text">
                      {formatCredits(experimentImpact.wagerPerTrialMinor, lang)}
                    </dd>
                  </div>
                </dl>
                {experimentImpact.isPopulationAggregate && (
                  <p className="mt-2 text-xs text-ms-muted">
                    {lang === 'th'
                      ? `เป็นการรวมผลผู้เล่นจำลอง ${formatNumber(experimentImpact.players ?? 0, lang, 0)} คน ยอดเดิมพันรวมคำนวณจากจำนวนรอบสูงสุดตามที่ตั้งค่า`
                      : `Aggregated across ${formatNumber(experimentImpact.players ?? 0, lang, 0)} simulated players. Total wagered reflects configured maximum trials.`}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ยอดเดิมพันรวม (ยอดหมุนเวียน)' : 'Total wagered (turnover)'}
                  </p>
                  <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-info">
                    {formatCredits(experimentImpact.totalWageredMinor, lang)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ขาดทุนคาดหมายตามทฤษฎี' : 'Theoretical expected loss'}
                  </p>
                  <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-loss">
                    {formatCredits(-experimentImpact.expectedLossMinor, lang)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {experimentImpact.actualNetMinor > 0
                      ? lang === 'th'
                        ? 'กำไรสุทธิที่เกิดขึ้นจริง'
                        : 'Actual net gain'
                      : experimentImpact.actualNetMinor < 0
                        ? lang === 'th'
                          ? 'ขาดทุนสุทธิที่เกิดขึ้นจริง'
                          : 'Actual net loss'
                        : lang === 'th'
                          ? 'ผลสุทธิ (เท่าทุน)'
                          : 'Actual net (break even)'}
                  </p>
                  <p
                    className={`mt-1 font-heading text-lg font-semibold tabular-nums ${
                      experimentImpact.actualNetMinor > 0
                        ? 'text-ms-gain'
                        : experimentImpact.actualNetMinor < 0
                          ? 'text-ms-loss'
                          : 'text-ms-text'
                    }`}
                  >
                    {formatCredits(experimentImpact.actualNetMinor, lang, { signed: true })}
                  </p>
                </div>
              </div>

              {/* Turnover Explanation */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <h3 className="font-heading text-sm font-semibold text-ms-gold">
                  {lang === 'th'
                    ? 'ยอดหมุนเวียนเทียบกับผลสุทธิในการทดลอง'
                    : 'Turnover compared with net result'}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ms-text">
                  {lang === 'th'
                    ? 'แม้เครดิตเริ่มต้นจะไม่มาก แต่การวางเดิมพันซ้ำด้วยเครดิตที่ได้คืนทำให้ยอดหมุนเวียนรวมสูงขึ้นมาก และขาดทุนคาดหมายจะเพิ่มขึ้นตามยอดหมุนเวียนนี้'
                    : 'Even with a modest starting balance, re-wagering returned credits produces a much larger total turnover, and expected loss scales with that turnover.'}
                </p>
              </div>

              <Chart
                title={
                  lang === 'th'
                    ? 'เปรียบเทียบยอดหมุนเวียน ขาดทุนคาดหมาย และผลสุทธิจริง (เครดิตจำลอง)'
                    : 'Turnover, expected loss, and actual net result (virtual credits)'
                }
                summary={
                  lang === 'th'
                    ? `ยอดเดิมพันรวม ${formatCredits(experimentImpact.totalWageredMinor, lang)}, ขาดทุนคาดหมาย ${formatCredits(-experimentImpact.expectedLossMinor, lang)}, ผลสุทธิจริง ${formatCredits(experimentImpact.actualNetMinor, lang, { signed: true })}`
                    : `Total wagered ${formatCredits(experimentImpact.totalWageredMinor, lang)}, expected loss ${formatCredits(-experimentImpact.expectedLossMinor, lang)}, actual net ${formatCredits(experimentImpact.actualNetMinor, lang, { signed: true })}.`
                }
                option={experimentChartOption}
                tableHeaders={experimentTableHeaders}
                tableRows={experimentTableRows}
              />
            </>
          ) : (
            <div className="rounded-xl border border-ms-border bg-ms-surface p-6 text-center text-sm text-ms-muted">
              {lang === 'th'
                ? 'เลือกการทดลองจากด้านซ้ายเพื่อดูสรุปยอดหมุนเวียนและขาดทุนเป็นเครดิตจำลอง'
                : 'Select a saved experiment on the left to inspect its turnover and net loss in virtual credits.'}
            </div>
          )}
        </section>
      </div>

      {/* Alternative Uses Section (Baht — Real-life estimate mode) */}
      {sourceMode === 'estimate' && (
        <section
          aria-label={lang === 'th' ? 'ทางเลือกการใช้จ่ายอื่น' : 'Alternative uses'}
          className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-semibold text-ms-gold">
                {lang === 'th'
                  ? 'หากนำขาดทุนคาดหมายต่อปีไปใช้กับอย่างอื่น'
                  : 'What the yearly expected loss could pay for instead'}
              </h2>
              <p className="mt-0.5 text-xs text-ms-muted">
                {lang === 'th'
                  ? `เปรียบเทียบจากขาดทุนคาดหมายต่อปี ${formatBaht(estimateImpact.expectedLossYear, lang)} รายการตัวอย่างใช้ราคาสมมติ คุณสามารถแก้ไขหรือเพิ่มได้สูงสุด ${MAX_ALTERNATIVE_ITEMS} รายการ`
                  : `Compared against the estimated yearly loss of ${formatBaht(estimateImpact.expectedLossYear, lang)}. Default examples use hypothetical prices. Edit or add up to ${MAX_ALTERNATIVE_ITEMS} items.`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddAlternative}
              disabled={alternatives.length >= MAX_ALTERNATIVE_ITEMS}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>
                {lang === 'th'
                  ? `เพิ่มรายการ (${alternatives.length}/${MAX_ALTERNATIVE_ITEMS})`
                  : `Add item (${alternatives.length}/${MAX_ALTERNATIVE_ITEMS})`}
              </span>
            </button>
          </div>

          <div className="space-y-3">
            {alternatives.map((item, idx) => {
              const displayName = item.defaultKey
                ? getDefaultAlternativeName(item.defaultKey, lang)
                : item.name;
              const price = parseNumericInput(item.price);
              const count = computeAlternativeCount(estimateImpact.expectedLossYear, price);
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-1 items-end gap-3 rounded-lg border border-ms-border bg-ms-bg p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`alt-name-${item.id}`}
                      className="mb-1 block text-xs font-medium text-ms-muted"
                    >
                      {lang === 'th' ? `รายการที่ ${idx + 1}` : `Item ${idx + 1}`}
                    </label>
                    <input
                      id={`alt-name-${item.id}`}
                      type="text"
                      value={displayName}
                      onChange={(e) => handleUpdateAlternative(item.id, 'name', e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-surface px-3 text-sm text-ms-text"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`alt-price-${item.id}`}
                      className="mb-1 block text-xs font-medium text-ms-muted"
                    >
                      {lang === 'th' ? 'ราคาสมมติ (บาท)' : 'Hypothetical price (THB)'}
                    </label>
                    <input
                      id={`alt-price-${item.id}`}
                      type="number"
                      min="1"
                      step="1"
                      inputMode="decimal"
                      value={item.price}
                      onChange={(e) => handleUpdateAlternative(item.id, 'price', e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-surface px-3 text-sm tabular-nums text-ms-text"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:col-span-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-ms-muted">
                        {lang === 'th' ? 'เทียบเท่าประมาณ' : 'Equals approx.'}
                      </p>
                      <p className="font-heading text-lg font-semibold tabular-nums text-ms-gold">
                        {formatNumber(count, lang, 0)}{' '}
                        <span className="text-xs font-normal text-ms-muted">
                          {lang === 'th' ? 'ครั้ง / หน่วย' : 'units'}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveAlternative(item.id)}
                      aria-label={
                        lang === 'th'
                          ? `ลบรายการ ${displayName}`
                          : `Remove ${displayName}`
                      }
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-surface text-ms-muted hover:text-ms-loss"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Calm, Non-Judgmental Help Resource */}
      <aside
        aria-label={lang === 'th' ? 'ช่องทางขอความช่วยเหลือ' : 'Support resource'}
        className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-heading text-base font-semibold text-ms-gold">
              {lang === 'th'
                ? 'หากรู้สึกว่าการเล่นเริ่มส่งผลต่อชีวิตหรือความสบายใจ'
                : 'If gambling is affecting your finances, time, or wellbeing'}
            </h2>
            <p className="text-sm text-ms-text">
              {lang === 'th'
                ? `${THAILAND_MENTAL_HEALTH_HOTLINE.nameTh} — มีรายงานข่าวในไทยระบุว่าให้บริการฟรี ตลอด 24 ชั่วโมง และให้คำปรึกษาเรื่องการพนันได้`
                : `${THAILAND_MENTAL_HEALTH_HOTLINE.nameEn} — Thai news reports describe this service as free, open 24 hours, and offering advice about gambling.`}
            </p>
            <p className="text-xs text-ms-muted">
              {lang === 'th'
                ? `ตรวจสอบข้อมูลล่าสุดเมื่อ ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked} โปรดตรวจสอบเวลาให้บริการปัจจุบันอีกครั้ง`
                : `Last checked ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked}. Please confirm current operating hours.`}
            </p>
          </div>

          <a
            href={THAILAND_MENTAL_HEALTH_HOTLINE.href}
            className="btn-primary-gold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>
              {lang === 'th'
                ? `โทร ${THAILAND_MENTAL_HEALTH_HOTLINE.number} (ขอความช่วยเหลือ)`
                : `Call ${THAILAND_MENTAL_HEALTH_HOTLINE.number} (Get help)`}
            </span>
          </a>
        </div>
      </aside>
    </div>
  );
}
