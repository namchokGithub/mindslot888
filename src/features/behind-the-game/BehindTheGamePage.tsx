import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { EChartsCoreOption } from 'echarts/core';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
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
import { creditsToMinor, formatCredits, formatNumber, formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

const DEFAULT_SEED = 'mindslot-demo';
const DEFAULT_WAGER_CREDITS = 10;
const RNG_SAMPLE_COUNT = 5;

const OUTCOME_LABELS: Record<string, { th: string; en: string }> = {
  SEVEN3: { th: inThai('behindTheGame:seven3'), en: inEnglish('behindTheGame:seven3') },
  CROWN3: { th: inThai('behindTheGame:crown3'), en: inEnglish('behindTheGame:crown3') },
  BELL3: { th: inThai('behindTheGame:bell3'), en: inEnglish('behindTheGame:bell3') },
  GEM3: { th: inThai('behindTheGame:gem3'), en: inEnglish('behindTheGame:gem3') },
  CLOVER3: { th: inThai('behindTheGame:clover3'), en: inEnglish('behindTheGame:clover3') },
  CHERRY3: { th: inThai('behindTheGame:cherry3'), en: inEnglish('behindTheGame:cherry3') },
  CHERRY2: { th: inThai('behindTheGame:cherry2'), en: inEnglish('behindTheGame:cherry2') },
  CHERRY1: { th: inThai('behindTheGame:cherry1'), en: inEnglish('behindTheGame:cherry1') },
  WIN: {
    th: inThai('behindTheGame:winningDrawWin'),
    en: inEnglish('behindTheGame:winningDrawWin'),
  },
  LOSS: { th: inThai('behindTheGame:noPayoutLoss'), en: inEnglish('behindTheGame:noPayoutLoss') },
};

function getOutcomeLabel(outcome: string, lang: AppLanguage): string {
  const entry = OUTCOME_LABELS[outcome];
  return entry ? entry[lang] : outcome;
}

function getOutcomeShortLabel(outcome: string, lang: AppLanguage): string {
  const msg = getMessages(lang);
  if (outcome === 'WIN') return msg('behindTheGame:win');
  if (outcome === 'LOSS') return msg('behindTheGame:loss');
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
  const msg = getMessages(lang);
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

  usePageTitle(msg(modelId === 'slot' ? 'titles:behindSlot' : 'titles:behindLottery'));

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
        name: msg('behindTheGame:outcome'),
        nameLocation: 'middle',
        nameGap: 36,
        axisLabel: {
          color: axisColor,
          fontSize: 11,
          interval: 0,
          rotate: categories.length > 5 ? 24 : 0,
        },
        axisLine: { lineStyle: { color: splitLineColor } },
      },
      yAxis: {
        type: 'value',
        name: msg('behindTheGame:probability'),
        nameTextStyle: { color: axisColor },
        axisLabel: { color: axisColor, formatter: '{value}%' },
        splitLine: { lineStyle: { color: splitLineColor } },
      },
      series: [
        {
          name: msg('behindTheGame:probability'),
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
    msg,
  ]);

  const probabilityTableHeaders = useMemo(
    () => [
      msg('behindTheGame:outcome'),
      msg('behindTheGame:ways'),
      msg('behindTheGame:probability'),
      msg('behindTheGame:multiplierX'),
    ],
    [msg],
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
            ? msg('behindTheGame:per1CreditWagered', { value: formatNumber(value, lang, 4, 2) })
            : String(value),
      },
      grid: { left: 60, right: 16, top: 24, bottom: 52 },
      xAxis: {
        type: 'category',
        data: categories,
        name: msg('behindTheGame:scenario'),
        nameLocation: 'middle',
        nameGap: 36,
        axisLabel: { color: axisColor, fontSize: 11, interval: 0 },
        axisLine: { lineStyle: { color: splitLineColor } },
      },
      yAxis: {
        type: 'value',
        name: msg('behindTheGame:stdDeviationCredits1Credit'),
        nameTextStyle: { color: axisColor },
        axisLabel: { color: axisColor },
        splitLine: { lineStyle: { color: splitLineColor } },
      },
      series: [
        {
          name: msg('behindTheGame:standardDeviation'),
          type: 'bar',
          data: values,
          barMaxWidth: 52,
        },
      ],
    };
  }, [
    axisColor,
    barPrimaryColor,
    barSecondaryColor,
    lang,
    splitLineColor,
    volatilityComparison,
    msg,
  ]);

  const volatilityTableHeaders = useMemo(
    () => [
      msg('behindTheGame:scenario2'),
      msg('behindTheGame:rtp'),
      msg('behindTheGame:houseEdge'),
      msg('behindTheGame:stdDeviationPerUnit'),
      msg('behindTheGame:hitFrequency'),
      msg('behindTheGame:netWinFrequency'),
    ],
    [msg],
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
            <p className="text-xs font-medium text-ms-gold">{msg('behindTheGame:behindTheGame')}</p>
            <h1 className="font-heading text-2xl font-semibold text-ms-text sm:text-3xl">
              {modelId === 'slot'
                ? msg('behindTheGame:behindTheSlotTheNumbersAndMath')
                : msg('behindTheGame:behindTheLotteryProbabilitiesAndPayoutMath')}
            </h1>
          </div>

          <Link
            to={`/lab/${modelId}`}
            className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-sm font-semibold"
          >
            <span>
              {modelId === 'slot'
                ? msg('behindTheGame:openSlotLab')
                : msg('behindTheGame:openLotteryLab')}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Model switcher + Hypothetical notice */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label={msg('behindTheGame:switchGameModel')} className="flex gap-2">
            <Link
              to="/lab/behind/slot"
              aria-current={modelId === 'slot' ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-lg border px-4 text-sm font-medium ${
                modelId === 'slot'
                  ? 'surface-accent border-ms-gold-highlight text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-surface text-ms-text'
              }`}
            >
              {msg('behindTheGame:slotMath')}
            </Link>
            <Link
              to="/lab/behind/lottery"
              aria-current={modelId === 'lottery' ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-lg border px-4 text-sm font-medium ${
                modelId === 'lottery'
                  ? 'surface-accent border-ms-gold-highlight text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-surface text-ms-text'
              }`}
            >
              {msg('behindTheGame:lotteryMath')}
            </Link>
          </nav>

          <p className="rounded-lg border border-ms-border bg-ms-surface px-3 py-2 text-xs text-ms-muted">
            {msg('behindTheGame:hypotheticalScenarioNotBasedOnAReal')}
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
          {msg('behindTheGame:selectAScenarioToInspect')}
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
            {msg('behindTheGame:n1HowTheRandomNumberGeneratorRng')}
          </h2>
          <p className="mt-1 text-sm text-ms-text">
            {msg('behindTheGame:beforeAnyAnimationBeginsTheEngineDraws')}
          </p>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="rng-seed-input"
                className="mb-1 block text-xs font-medium text-ms-muted"
              >
                {msg('behindTheGame:seedValue')}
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
              <span>{msg('behindTheGame:draw5NumbersFromThisSeed')}</span>
            </button>
          </div>

          <div aria-live="polite" className="space-y-2">
            <p className="text-xs text-ms-muted">
              {msg('behindTheGame:first5ValuesFromSeedDrawThe', {
                lastDrawnSeed,
                rngDrawCount: formatNumber(rngDrawCount, lang, 0),
              })}
            </p>
            <ol className="grid grid-cols-1 gap-2 tabular-nums sm:grid-cols-5">
              {rngSamples.map((val, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-ms-border bg-ms-surface px-3 py-2 text-xs"
                >
                  <span className="block text-[11px] text-ms-muted">
                    {msg('behindTheGame:text', { idx: idx + 1 })}
                  </span>
                  <span className="font-mono text-sm font-semibold text-ms-text">
                    {val.toFixed(8)}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <p className="text-xs text-ms-muted">
            {msg('behindTheGame:noteThisGeneratorAleaPrngIsDesigned')}
          </p>
        </div>
      </section>

      {/* Section 2: Outcome Probabilities & Pay Table */}
      <section aria-labelledby="paytable-heading" className="space-y-4">
        <div>
          <h2 id="paytable-heading" className="font-heading text-lg font-semibold text-ms-gold">
            {msg('behindTheGame:n2OutcomeProbabilitiesAndPayTable')}
          </h2>
          <p className="mt-1 text-sm text-ms-text">
            {msg('behindTheGame:everyOutcomeProbabilityIsDerivedFromExact')}
          </p>
        </div>

        <Chart
          title={msg('behindTheGame:outcomeProbabilityDistribution')}
          summary={msg('behindTheGame:noPayoutOutcomesOccurOfTheTime', {
            lossProb: formatPercent(lossProb, lang, 2),
            totalWays: formatNumber(totalWays, lang, 0),
          })}
          option={probabilityChartOption}
          tableHeaders={probabilityTableHeaders}
          tableRows={probabilityTableRows}
          height={290}
        />

        <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-text">
            {msg('behindTheGame:payTableAndRtpContribution')}
          </h3>
          <div className="overflow-x-auto rounded-lg border border-ms-border">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs tabular-nums sm:text-sm">
              <thead className="bg-ms-bg text-ms-muted">
                <tr>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5">
                    {msg('behindTheGame:outcome')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {msg('behindTheGame:waysTotal')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {msg('behindTheGame:probability2')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {msg('behindTheGame:multiplierInclStake')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {msg('behindTheGame:probabilityMultiplier')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {payTableRows.map((row) => {
                  const isPartialReturn = row.entry.multiplier > 0 && row.entry.multiplier < 100;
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
                            {msg('behindTheGame:partialReturnLoss')}
                          </span>
                        )}
                      </th>
                      <td className="px-3 py-2 text-right text-ms-muted">
                        {formatNumber(row.entry.ways, lang, 0)} / {formatNumber(totalWays, lang, 0)}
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
                    {msg('behindTheGame:totalExactTheoreticalRtp')}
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
            {msg('behindTheGame:n3HouseEdgeAndExpectedValueEv')}
          </h2>
          <p className="mt-1 text-sm text-ms-text">
            {msg('behindTheGame:adjustTheWagerPerTrialToSee')}
          </p>
        </div>

        <div className="max-w-xs">
          <label
            htmlFor="behind-wager-input"
            className="mb-1 block text-xs font-medium text-ms-muted"
          >
            {msg('behindTheGame:wagerPerTrialCredits')}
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
              {msg('behindTheGame:expectedValuePerTrialEv')}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatCredits(Math.round(evPerTrialMinor), lang, { signed: true })}
            </dd>
            <p className="mt-0.5 text-[11px] text-ms-muted">
              {msg('behindTheGame:averageLossOfCreditsTrial', {
                evPerTrialMinor: formatNumber(Math.abs(evPerTrialMinor / 100), lang, 4, 2),
              })}
            </p>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {msg('behindTheGame:expectedLossPer100Trials')}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatCredits(Math.round(ev100Minor), lang, { signed: true })}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {msg('behindTheGame:expectedLossPer1000Trials')}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatCredits(Math.round(ev1000Minor), lang, { signed: true })}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('behindTheGame:houseEdge2')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-loss">
              {formatPercent(metrics.houseEdge, lang, 4)}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('behindTheGame:hitFrequency2')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-text">
              {formatPercent(metrics.hitFrequency, lang, 2)}
            </dd>
            <p className="mt-0.5 text-[11px] text-ms-muted">
              {msg('behindTheGame:includesPartialReturnsThatAreStillNet')}
            </p>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('behindTheGame:netWinFrequency2')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-gain">
              {formatPercent(metrics.netWinFrequency, lang, 2)}
            </dd>
            <p className="mt-0.5 text-[11px] text-ms-muted">
              {msg('behindTheGame:onlyTrialsReturningStrictlyMoreThanThe')}
            </p>
          </div>
        </dl>

        {/* Formulas: plain language first, symbols second */}
        <div className="space-y-3 rounded-lg border border-ms-border bg-ms-bg p-4">
          <h3 className="font-heading text-sm font-semibold text-ms-gold">
            {msg('behindTheGame:formulasPlainLanguageFirstMathematical')}
          </h3>
          <ul className="space-y-3 text-xs sm:text-sm">
            <li>
              <p className="text-ms-text">
                <strong>{msg('behindTheGame:returnToPlayerRtp')}</strong>
                {msg('behindTheGame:multiplyEachOutcomeProbabilityByItsPayout')}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ms-muted">
                RTP = Σ (p_i × m_i) = {formatPercent(metrics.rtp, lang, 4)}
              </p>
            </li>
            <li>
              <p className="text-ms-text">
                <strong>{msg('behindTheGame:houseEdge3')}</strong>
                {msg('behindTheGame:subtractTheTheoreticalRtpFrom100This')}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ms-muted">
                House Edge = 1 − RTP = 1 − {formatNumber(metrics.rtp, lang, 6, 4)} ={' '}
                {formatPercent(metrics.houseEdge, lang, 4)}
              </p>
            </li>
            <li>
              <p className="text-ms-text">
                <strong>{msg('behindTheGame:expectedValuePerTrial')}</strong>
                {msg('behindTheGame:multiplyTheWagerByRtpMinus1')}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ms-muted">
                EV = W × (RTP − 1) = {formatNumber(parsedWagerCredits, lang, 2)} × (
                {formatNumber(metrics.rtp, lang, 4, 4)} − 1) ={' '}
                {formatNumber(evPerTrialMinor / 100, lang, 4, 2)} {msg('behindTheGame:credits')}
              </p>
            </li>
            <li>
              <p className="text-ms-text">
                <strong>{msg('behindTheGame:expectedNetOverNTrials')}</strong>
                {msg('behindTheGame:multiplyTheNumberOfTrialsByThe')}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ms-muted">E[Net_N] = N × EV</p>
            </li>
          </ul>
        </div>
      </section>

      {/* Section 4: Volatility across public scenarios */}
      <section aria-labelledby="volatility-heading" className="space-y-4">
        <div>
          <h2 id="volatility-heading" className="font-heading text-lg font-semibold text-ms-gold">
            {msg('behindTheGame:n4VolatilityAcrossPublicScenarios')}
          </h2>
          <p className="mt-1 text-sm text-ms-text">
            {effectiveSelection.modelId === 'slot'
              ? msg('behindTheGame:standardDeviationPerUnitWageredMeasuresHow')
              : msg('behindTheGame:comparingVolatilityAcrossBothPublicLottery', {
                  name:
                    lang === 'th'
                      ? LOTTERY_BET_LABELS[effectiveSelection.bet.type].nameTh
                      : LOTTERY_BET_LABELS[effectiveSelection.bet.type].nameEn,
                })}
          </p>
        </div>

        <Chart
          title={msg('behindTheGame:standardDeviationPerUnitWageredVolatility')}
          summary={msg('behindTheGame:comparingPublicScenariosTheCurrently', {
            volatilityComparisonTotal: volatilityComparison.length,
          })}
          option={volatilityChartOption}
          tableHeaders={volatilityTableHeaders}
          tableRows={volatilityTableRows}
          height={280}
        />

        <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <h3 className="mb-3 font-heading text-base font-semibold text-ms-text">
            {msg('behindTheGame:scenarioComparisonTable')}
          </h3>
          <div className="overflow-x-auto rounded-lg border border-ms-border">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs tabular-nums sm:text-sm">
              <thead className="bg-ms-bg text-ms-muted">
                <tr>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5">
                    {msg('behindTheGame:scenario')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    RTP
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {msg('behindTheGame:houseEdge4')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {msg('behindTheGame:stdDeviation')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {msg('behindTheGame:hitFrequency3')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2.5 text-right">
                    {msg('behindTheGame:netWinFrequency3')}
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
                          {msg('behindTheGame:selected')}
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
