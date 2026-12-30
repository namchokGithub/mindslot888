import { useCallback, useMemo, useState } from 'react';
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
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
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
  const msg = getMessages(lang);
  if (key === 'meal') {
    return msg('financialImpact:aMealHypotheticalPrice');
  }
  if (key === 'phone') {
    return msg('financialImpact:monthlyPhonePlanHypotheticalPrice');
  }
  return msg('financialImpact:shortCourseHypotheticalPrice');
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
  const msg = getMessages(lang);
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

  usePageTitle(msg('titles:impact'));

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
  }, [setLoadingExperiments]);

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
    return msg('financialImpact:text', {
      name: lang === 'th' ? scInfo.nameTh : scInfo.nameEn,
      name2: lang === 'th' ? betInfo.nameTh : betInfo.nameEn,
    });
  }, [game, lang, msg]);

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
        name: msg('financialImpact:hypotheticalItem', { prevTotal: prev.length + 1 }),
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

    const categories = [
      msg('financialImpact:dailyAvg'),
      msg('financialImpact:monthlyAvg'),
      msg('financialImpact:yearly'),
    ];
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
        ? msg('financialImpact:expectedNetLossThb')
        : msg('financialImpact:totalTurnoverThb');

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
        name: msg('financialImpact:thb'),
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
  }, [estimateImpact, estimateChartMetric, theme, msg]);

  const estimateTableHeaders = [
    msg('financialImpact:period'),
    msg('financialImpact:estimatedRounds'),
    msg('financialImpact:turnoverThb'),
    msg('financialImpact:expectedNetLossThb'),
  ];

  const estimateTableRows = [
    [
      msg('financialImpact:dailyAvgYear365'),
      formatNumber(estimateImpact.roundsPerDay, lang, 1),
      formatBaht(estimateImpact.turnoverDay, lang),
      `-${formatBaht(estimateImpact.expectedLossDay, lang)}`,
    ],
    [
      msg('financialImpact:monthlyAvgYear12'),
      formatNumber(estimateImpact.roundsPerMonth, lang, 0),
      formatBaht(estimateImpact.turnoverMonth, lang),
      `-${formatBaht(estimateImpact.expectedLossMonth, lang)}`,
    ],
    [
      msg('financialImpact:yearly52Weeks12Months'),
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

    const categories = [
      msg('financialImpact:totalWagered'),
      msg('financialImpact:expectedLossTheory'),
      msg('financialImpact:actualNetResult'),
    ];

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
        name: msg('financialImpact:credits'),
        nameTextStyle: { color: mutedColor },
        axisLabel: { color: mutedColor },
        splitLine: { lineStyle: { color: gridBorder, opacity: 0.35 } },
      },
      series: [
        {
          name: msg('financialImpact:virtualCredits'),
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
  }, [experimentImpact, theme, msg]);

  const experimentTableHeaders = [
    msg('financialImpact:metric'),
    msg('financialImpact:amountVirtualCredits'),
  ];

  const experimentTableRows = experimentImpact
    ? [
        [
          msg('financialImpact:totalWageredTurnover'),
          formatCredits(experimentImpact.totalWageredMinor, lang),
        ],
        [
          msg('financialImpact:theoreticalExpectedNetLoss'),
          formatCredits(-experimentImpact.expectedLossMinor, lang),
        ],
        [
          msg('financialImpact:actualNetResult'),
          formatCredits(experimentImpact.actualNetMinor, lang, { signed: true }),
        ],
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
          {msg('financialImpact:financialAndTimeImpact')}
        </h1>
        <p className="max-w-3xl text-sm text-ms-muted">
          {msg('financialImpact:estimateCumulativeTurnoverExpectedNetLoss')}
        </p>
        <p className="inline-flex items-center gap-1.5 rounded-lg border border-ms-border bg-ms-surface px-3 py-1.5 text-xs text-ms-muted">
          <Info className="h-3.5 w-3.5 shrink-0 text-ms-info" aria-hidden="true" />
          <span>{msg('financialImpact:inputsEnteredOnThisPageStayOn')}</span>
        </p>
      </header>

      {/* Source Mode Toggle */}
      <div
        role="group"
        aria-label={msg('financialImpact:selectDataSource')}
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
          <span>{msg('financialImpact:realLifeEstimateThb')}</span>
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
          <span>{msg('financialImpact:fromASavedExperimentVirtualCredits')}</span>
        </button>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Inputs */}
        <section
          aria-label={msg('financialImpact:calculationInputs')}
          className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5 lg:col-span-5"
        >
          {sourceMode === 'estimate' ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-semibold text-ms-gold">
                  {msg('financialImpact:yourEstimateInputs')}
                </h2>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text hover:border-ms-gold-highlight"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{msg('financialImpact:resetDefaults')}</span>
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
                      ? msg('financialImpact:wagerPerRoundThb')
                      : msg('financialImpact:wagerPerBetThb')}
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
                        {msg('financialImpact:roundsPerHour')}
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
                          {msg('financialImpact:hoursPerDay')}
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
                          {msg('financialImpact:daysPerWeek07')}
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
                        {msg('financialImpact:betsPerDraw')}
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
                        {msg('financialImpact:drawsPerMonth')}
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
                  {msg('financialImpact:selectASavedExperiment')}
                </h2>
                <button
                  type="button"
                  onClick={() => void loadExperiments()}
                  disabled={loadingExperiments}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{msg('financialImpact:refresh')}</span>
                </button>
              </div>

              <p className="text-xs text-ms-muted">
                {msg('financialImpact:thisModeShowsVirtualCreditsOnlyNever')}
              </p>

              {storageUnavailable && (
                <div className="rounded-lg border border-ms-border bg-ms-bg p-3 text-xs text-ms-loss">
                  {msg('financialImpact:localStorageIndexeddbIsUnavailableInThis')}
                </div>
              )}

              {loadingExperiments ? (
                <p className="py-4 text-sm text-ms-muted">
                  {msg('financialImpact:loadingSavedExperiments')}
                </p>
              ) : experiments.length === 0 ? (
                <div className="space-y-2 rounded-lg border border-ms-border bg-ms-bg p-4 text-sm">
                  <p className="font-medium text-ms-text">
                    {msg('financialImpact:noSavedExperimentsYet')}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {msg('financialImpact:runAndSaveAnExperimentInThe')}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="impact-experiment-select"
                      className="mb-1 block text-xs font-medium text-ms-muted"
                    >
                      {msg('financialImpact:savedExperiment')}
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
                          {msg('financialImpact:runInComparison')}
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
          aria-label={msg('financialImpact:impactResults')}
          className="space-y-4 lg:col-span-7"
        >
          {sourceMode === 'estimate' ? (
            <>
              {/* Estimate Notice + Assumptions */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-semibold text-ms-gold">
                    {msg('financialImpact:theoreticalEstimateActiveAssumptions')}
                  </h2>
                  <span className="rounded-md border border-ms-border bg-ms-bg px-2 py-0.5 text-xs text-ms-muted">
                    {msg('financialImpact:hypotheticalEstimate')}
                  </span>
                </div>
                <p className="mt-2 text-xs text-ms-muted">
                  {msg('financialImpact:allFiguresAreLongRunMathematicalAverages')}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-ms-border bg-ms-bg p-3 text-xs tabular-nums sm:grid-cols-3">
                  <div>
                    <dt className="text-ms-muted">{msg('financialImpact:scenario')}</dt>
                    <dd className="font-medium text-ms-text">{scenarioLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">RTP</dt>
                    <dd className="font-medium text-ms-gold">
                      {formatPercent(estimateImpact.rtp, lang, 4)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">{msg('financialImpact:houseEdge')}</dt>
                    <dd className="font-medium text-ms-loss">
                      {formatPercent(estimateImpact.houseEdge, lang, 4)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">{msg('financialImpact:wagerRound')}</dt>
                    <dd className="font-medium text-ms-text">{formatBaht(wager, lang)}</dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">{msg('financialImpact:roundsYear')}</dt>
                    <dd className="font-medium text-ms-text">
                      {formatNumber(estimateImpact.roundsPerYear, lang, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">{msg('financialImpact:yearlyTurnover')}</dt>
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
                    {msg('financialImpact:expectedNetLossDay')}
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-ms-loss">
                    -{formatBaht(estimateImpact.expectedLossDay, lang)}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-ms-muted">
                    {msg('financialImpact:turnover')}
                    {formatBaht(estimateImpact.turnoverDay, lang)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {msg('financialImpact:expectedNetLossMonth')}
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-ms-loss">
                    -{formatBaht(estimateImpact.expectedLossMonth, lang)}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-ms-muted">
                    {msg('financialImpact:turnover')}
                    {formatBaht(estimateImpact.turnoverMonth, lang)}
                  </p>
                </div>

                <div className="surface-accent rounded-xl border border-ms-gold-highlight p-4">
                  <p className="text-xs text-ms-muted">
                    {msg('financialImpact:expectedNetLossYearEst')}
                  </p>
                  <p className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ms-loss">
                    -{formatBaht(estimateImpact.expectedLossYear, lang)}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-ms-muted">
                    {msg('financialImpact:turnover')}
                    {formatBaht(estimateImpact.turnoverYear, lang)}
                  </p>
                </div>
              </div>

              {/* Turnover Explanation */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <h3 className="font-heading text-sm font-semibold text-ms-gold">
                  {msg('financialImpact:whyIsTurnoverLargerThanTheMoney')}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ms-text">
                  {msg('financialImpact:turnoverIsTheSumOfEveryWager')}
                </p>
              </div>

              {/* Time Impact Section — Slot ONLY, hidden for Lottery */}
              {estimateImpact.time && (
                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-ms-gold" aria-hidden="true" />
                    <h3 className="font-heading text-base font-semibold text-ms-gold">
                      {msg('financialImpact:timeImpactEstimate')}
                    </h3>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                      <p className="text-xs text-ms-muted">{msg('financialImpact:hoursPerWeek')}</p>
                      <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-text">
                        {formatNumber(estimateImpact.time.hoursPerWeek, lang, 1)}{' '}
                        <span className="text-xs font-normal text-ms-muted">
                          {msg('financialImpact:hours')}
                        </span>
                      </p>
                    </div>
                    <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                      <p className="text-xs text-ms-muted">
                        {msg('financialImpact:hoursPerYear52Weeks')}
                      </p>
                      <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-gold">
                        {formatNumber(estimateImpact.time.hoursPerYear, lang, 1)}{' '}
                        <span className="text-xs font-normal text-ms-muted">
                          {msg('financialImpact:hours')}
                        </span>
                      </p>
                    </div>
                    <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                      <p className="text-xs text-ms-muted">
                        {msg('financialImpact:equivalentHourWorkdays', {
                          workdayHours: WORKDAY_HOURS,
                        })}
                      </p>
                      <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-info">
                        {formatNumber(estimateImpact.time.workdaysPerYear, lang, 1)}{' '}
                        <span className="text-xs font-normal text-ms-muted">
                          {msg('financialImpact:workdays')}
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
                    {msg('financialImpact:expectedLossChart')}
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
                    {msg('financialImpact:turnoverChart')}
                  </button>
                </div>

                <Chart
                  title={
                    estimateChartMetric === 'loss'
                      ? msg('financialImpact:estimatedExpectedNetLossByPeriodThb')
                      : msg('financialImpact:estimatedTurnoverByPeriodThb')
                  }
                  summary={msg('financialImpact:yearlyEstimateExpectedNetLossOnTurnover', {
                    expectedLossYear: formatBaht(estimateImpact.expectedLossYear, lang),
                    turnoverYear: formatBaht(estimateImpact.turnoverYear, lang),
                    houseEdge: formatPercent(estimateImpact.houseEdge, lang, 2),
                  })}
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
                    {msg('financialImpact:unitVirtualCreditsOnly')}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-ms-border bg-ms-bg p-3 text-xs tabular-nums sm:grid-cols-4">
                  <div>
                    <dt className="text-ms-muted">{msg('financialImpact:trials')}</dt>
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
                    <dt className="text-ms-muted">{msg('financialImpact:houseEdge')}</dt>
                    <dd className="font-medium text-ms-loss">
                      {formatPercent(experimentImpact.houseEdge, lang, 2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ms-muted">{msg('financialImpact:wagerTrial')}</dt>
                    <dd className="font-medium text-ms-text">
                      {formatCredits(experimentImpact.wagerPerTrialMinor, lang)}
                    </dd>
                  </div>
                </dl>
                {experimentImpact.isPopulationAggregate && (
                  <p className="mt-2 text-xs text-ms-muted">
                    {msg('financialImpact:aggregatedAcrossSimulatedPlayersTotal', {
                      players: formatNumber(experimentImpact.players ?? 0, lang, 0),
                    })}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {msg('financialImpact:totalWageredTurnover')}
                  </p>
                  <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-info">
                    {formatCredits(experimentImpact.totalWageredMinor, lang)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {msg('financialImpact:theoreticalExpectedLoss')}
                  </p>
                  <p className="mt-1 font-heading text-lg font-semibold tabular-nums text-ms-loss">
                    {formatCredits(-experimentImpact.expectedLossMinor, lang)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                  <p className="text-xs text-ms-muted">
                    {experimentImpact.actualNetMinor > 0
                      ? msg('financialImpact:actualNetGain')
                      : experimentImpact.actualNetMinor < 0
                        ? msg('financialImpact:actualNetLoss')
                        : msg('financialImpact:actualNetBreakEven')}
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
                  {msg('financialImpact:turnoverComparedWithNetResult')}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ms-text">
                  {msg('financialImpact:evenWithAModestStartingBalanceRe')}
                </p>
              </div>

              <Chart
                title={msg('financialImpact:turnoverExpectedLossAndActualNetResult')}
                summary={msg('financialImpact:totalWageredExpectedLossActualNet', {
                  totalWageredMinor: formatCredits(experimentImpact.totalWageredMinor, lang),
                  expectedLossMinor: formatCredits(-experimentImpact.expectedLossMinor, lang),
                  actualNetMinor: formatCredits(experimentImpact.actualNetMinor, lang, {
                    signed: true,
                  }),
                })}
                option={experimentChartOption}
                tableHeaders={experimentTableHeaders}
                tableRows={experimentTableRows}
              />
            </>
          ) : (
            <div className="rounded-xl border border-ms-border bg-ms-surface p-6 text-center text-sm text-ms-muted">
              {msg('financialImpact:selectASavedExperimentOnTheLeft')}
            </div>
          )}
        </section>
      </div>

      {/* Alternative Uses Section (Baht — Real-life estimate mode) */}
      {sourceMode === 'estimate' && (
        <section
          aria-label={msg('financialImpact:alternativeUses')}
          className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-semibold text-ms-gold">
                {msg('financialImpact:whatTheYearlyExpectedLossCouldPay')}
              </h2>
              <p className="mt-0.5 text-xs text-ms-muted">
                {msg('financialImpact:comparedAgainstTheEstimatedYearlyLossOf', {
                  expectedLossYear: formatBaht(estimateImpact.expectedLossYear, lang),
                  maxItems: MAX_ALTERNATIVE_ITEMS,
                })}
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
                {msg('financialImpact:addItem', {
                  alternativesTotal: alternatives.length,
                  maxItems: MAX_ALTERNATIVE_ITEMS,
                })}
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
                      {msg('financialImpact:item', { idx: idx + 1 })}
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
                      {msg('financialImpact:hypotheticalPriceThb')}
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
                        {msg('financialImpact:equalsApprox')}
                      </p>
                      <p className="font-heading text-lg font-semibold tabular-nums text-ms-gold">
                        {formatNumber(count, lang, 0)}{' '}
                        <span className="text-xs font-normal text-ms-muted">
                          {msg('financialImpact:units')}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveAlternative(item.id)}
                      aria-label={msg('financialImpact:remove', { displayName })}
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
        aria-label={msg('financialImpact:supportResource')}
        className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-heading text-base font-semibold text-ms-gold">
              {msg('financialImpact:ifGamblingIsAffectingYourFinancesTime')}
            </h2>
            <p className="text-sm text-ms-text">
              {msg('financialImpact:thaiNewsReportsDescribeThisServiceAs', {
                name:
                  lang === 'th'
                    ? THAILAND_MENTAL_HEALTH_HOTLINE.nameTh
                    : THAILAND_MENTAL_HEALTH_HOTLINE.nameEn,
              })}
            </p>
            <p className="text-xs text-ms-muted">
              {msg('financialImpact:lastCheckedPleaseConfirmCurrentOperating', {
                lastChecked: THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked,
              })}
            </p>
          </div>

          <a
            href={THAILAND_MENTAL_HEALTH_HOTLINE.href}
            className="btn-primary-gold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>
              {msg('financialImpact:callGetHelp', {
                number: THAILAND_MENTAL_HEALTH_HOTLINE.number,
              })}
            </span>
          </a>
        </div>
      </aside>
    </div>
  );
}
