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
import { getMessages } from '@/app/i18n/messages';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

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
  SEVEN: { th: inThai('psychologyLab:seven7'), en: inEnglish('psychologyLab:seven7') },
  CROWN: { th: inThai('psychologyLab:crown'), en: inEnglish('psychologyLab:crown') },
  BELL: { th: inThai('psychologyLab:bell'), en: inEnglish('psychologyLab:bell') },
  GEM: { th: inThai('psychologyLab:gem'), en: inEnglish('psychologyLab:gem') },
  CLOVER: { th: inThai('psychologyLab:clover'), en: inEnglish('psychologyLab:clover') },
  CHERRY: { th: inThai('psychologyLab:cherry'), en: inEnglish('psychologyLab:cherry') },
  BLANK: { th: inThai('psychologyLab:blank'), en: inEnglish('psychologyLab:blank') },
};

const NEAR_MISS_REELS: readonly [SlotSymbol, SlotSymbol, SlotSymbol] = ['SEVEN', 'SEVEN', 'GEM'];
const PLAIN_LOSS_REELS: readonly [SlotSymbol, SlotSymbol, SlotSymbol] = ['BLANK', 'BLANK', 'GEM'];

function NearMissDemo() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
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
            {msg('psychologyLab:nearMissPattern')}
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
            <span className="text-ms-muted">{msg('psychologyLab:wager10Credits')}</span>
            <span className="font-semibold text-ms-loss">{nearMissNet.primaryLabel}</span>
          </div>
        </div>

        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3">
          <p className="text-xs font-semibold text-ms-muted">
            {msg('psychologyLab:plainLossPattern')}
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
            <span className="text-ms-muted">{msg('psychologyLab:wager10Credits')}</span>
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
          ? msg('psychologyLab:calculationRevealed')
          : msg('psychologyLab:comparePayoutAndExactOdds')}
      </button>

      {revealed && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-2 text-sm">
          <p className="font-semibold text-ms-text tabular-nums">
            {msg('psychologyLab:bothOutcomesPay0Credits', {
              primaryLabel: nearMissNet.primaryLabel,
            })}
          </p>
          <p className="text-ms-muted leading-relaxed tabular-nums">
            {msg('psychologyLab:onStandardWeightsSlotStandardStopsPer', {
              totalStops: math.totalStops,
              totalCombos: formatNumber(math.totalCombos, lang, 0),
              thirdReelLossStops: math.thirdReelLossStops,
              nearMissWays: math.nearMissWays,
              nearMissProb: formatPercent(math.nearMissProb, lang, 3),
            })}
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
  const msg = getMessages(lang);
  const [guess, setGuess] = useState<'higher' | 'same' | 'lower' | null>(null);

  const stats = useMemo(() => {
    const demo = runGamblersFallacyDemo('mindslot-demo', 50_000);
    const theoretical = computeTheoreticalMetrics(createSlotModel('slot-standard').distribution());
    return { demo, theoretical };
  }, []);

  const options: { id: 'higher' | 'same' | 'lower'; th: string; en: string }[] = [
    {
      id: 'higher',
      th: inThai('psychologyLab:higherDueForAWin'),
      en: inEnglish('psychologyLab:higherDueForAWin'),
    },
    {
      id: 'same',
      th: inThai('psychologyLab:sameUnchanged'),
      en: inEnglish('psychologyLab:sameUnchanged'),
    },
    {
      id: 'lower',
      th: inThai('psychologyLab:lowerColdStreak'),
      en: inEnglish('psychologyLab:lowerColdStreak'),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3">
        <p className="text-xs font-semibold text-ms-muted">
          {msg('psychologyLab:last5Trials10CreditsPerTrial')}
        </p>
        <div className="grid grid-cols-5 gap-2 text-center text-xs tabular-nums">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="rounded-lg border border-ms-border bg-ms-surface px-2 py-2.5">
              <div className="text-ms-muted">{msg('psychologyLab:text', { n })}</div>
              <div className="mt-1 font-semibold text-ms-loss">-10</div>
            </div>
          ))}
        </div>
        <p className="text-sm font-medium text-ms-text">
          {msg('psychologyLab:after5ConsecutiveLossesWhatHappensTo')}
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
              ? msg('psychologyLab:correctTheChanceOnTheNextTrial')
              : msg('psychologyLab:actualAnswerSameEveryTrialIsStatistically')}
          </p>
          <p className="text-xs text-ms-muted leading-relaxed tabular-nums">
            {msg('psychologyLab:inSimulatedTrialsSeedMindslotDemoSlot', {
              totalTrials: formatNumber(stats.demo.totalTrials, lang, 0),
              streaksOfFiveFound: formatNumber(stats.demo.streaksOfFiveFound, lang, 0),
            })}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:netWinRateAfter5LossStreak')}
              </div>
              <div className="mt-1 text-lg font-semibold text-ms-text">
                {formatPercent(stats.demo.nextTrialNetWinRate, lang, 2)}
              </div>
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:theoreticalBaseline', {
                  netWinFrequency: formatPercent(stats.theoretical.netWinFrequency, lang, 2),
                })}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:anyPayoutRateAfter5LossStreak')}
              </div>
              <div className="mt-1 text-lg font-semibold text-ms-text">
                {formatPercent(stats.demo.nextTrialHitRate, lang, 2)}
              </div>
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:theoreticalBaseline2', {
                  hitFrequency: formatPercent(stats.theoretical.hitFrequency, lang, 2),
                })}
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
  const msg = getMessages(lang);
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
        name: msg('psychologyLab:trial'),
        nameLocation: 'middle',
        nameGap: 24,
        data: xLabels,
      },
      yAxis: {
        ...axisStyles,
        type: 'value',
        name: msg('psychologyLab:credits'),
      },
      series: [
        {
          name: msg('psychologyLab:flatWager10'),
          type: 'line',
          showSymbol: false,
          data: flatSeries,
          lineStyle: { color: flatColor, width: 2 },
          itemStyle: { color: flatColor },
        },
        {
          name: msg('psychologyLab:doubleAfterNetLoss'),
          type: 'line',
          showSymbol: false,
          data: doublingSeries,
          lineStyle: { color: doublingColor, width: 2 },
          itemStyle: { color: doublingColor },
        },
      ],
    };
  }, [comparison, theme, msg]);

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
        <p>{msg('psychologyLab:setup1000StartingCredits10Credit')}</p>
        <p>{msg('psychologyLab:doublingRuleInThisDemoDoubleAfter')}</p>
      </div>

      <button
        type="button"
        disabled={revealed}
        onClick={() => setRevealed(true)}
        className="btn-primary-gold min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {revealed
          ? msg('psychologyLab:comparisonRevealed')
          : msg('psychologyLab:compareFlatVsDoublingOver40Trials')}
      </button>

      {revealed && (
        <div className="space-y-4">
          <Chart
            title={msg('psychologyLab:balancePathFlatWagerVsDoublingAfter')}
            summary={msg('psychologyLab:balanceTrajectoryAcrossTheSame40Random')}
            option={chartOption}
            tableHeaders={[
              msg('psychologyLab:trial'),
              msg('psychologyLab:flatBalance'),
              msg('psychologyLab:doublingBalance'),
              msg('psychologyLab:doublingWager'),
            ]}
            tableRows={tableRows}
          />

          <div className="overflow-x-auto rounded-xl border border-ms-border bg-ms-bg">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead className="bg-ms-surface text-ms-muted">
                <tr>
                  <th scope="col" className="border-b border-ms-border px-3 py-2">
                    {msg('psychologyLab:metric')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2">
                    {msg('psychologyLab:flatWager')}
                  </th>
                  <th scope="col" className="border-b border-ms-border px-3 py-2">
                    {msg('psychologyLab:doublingAfterLoss')}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-ms-border/50">
                  <td className="px-3 py-2 text-ms-muted">{msg('psychologyLab:finalBalance')}</td>
                  <td className="px-3 py-2 font-medium text-ms-text">
                    {formatCredits(comparison.flat.finalBalance, lang)}
                  </td>
                  <td className="px-3 py-2 font-medium text-ms-text">
                    {formatCredits(comparison.doubling.finalBalance, lang)}
                  </td>
                </tr>
                <tr className="border-b border-ms-border/50">
                  <td className="px-3 py-2 text-ms-muted">{msg('psychologyLab:maxDrawdown')}</td>
                  <td className="px-3 py-2 font-medium text-ms-loss">
                    -{formatCredits(comparison.flat.maxDrawdown, lang)}
                  </td>
                  <td className="px-3 py-2 font-semibold text-ms-loss">
                    -{formatCredits(comparison.doubling.maxDrawdown, lang)}
                  </td>
                </tr>
                <tr className="border-b border-ms-border/50">
                  <td className="px-3 py-2 text-ms-muted">
                    {msg('psychologyLab:largestSingleWager')}
                  </td>
                  <td className="px-3 py-2 text-ms-text">
                    {formatCredits(comparison.flat.largestWager, lang)}
                  </td>
                  <td className="px-3 py-2 font-semibold text-ms-loss">
                    {formatCredits(comparison.doubling.largestWager, lang)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-ms-muted">{msg('psychologyLab:houseEdge')}</td>
                  <td className="px-3 py-2 text-ms-text">{formatPercent(houseEdge, lang, 2)}</td>
                  <td className="px-3 py-2 text-ms-text">{formatPercent(houseEdge, lang, 2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="rounded-xl border border-ms-border bg-ms-bg p-3 text-xs leading-relaxed text-ms-text">
            {msg('psychologyLab:importantDoublingIsNotAStrategyTo')}
          </p>
        </div>
      )}
    </div>
  );
}

function IllusionOfControlDemo() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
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
            {msg('psychologyLab:chooseA2DigitNumber0099')}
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
            ? msg('psychologyLab:comparedAcross100000Draws')
            : msg('psychologyLab:compareWithRandomPick100000Draws')}
        </button>
      </div>

      {!isValidPick && (
        <p className="text-xs text-ms-loss">{msg('psychologyLab:pleaseEnterExactly2DigitsEG')}</p>
      )}

      {result && (
        <div className="space-y-3 rounded-xl border border-ms-border bg-ms-bg p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3 space-y-1">
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:yourPick', { userPick: result.userPick })}
              </div>
              <div className="text-lg font-semibold text-ms-text">
                {formatNumber(result.userWins, lang, 0)}{' '}
                <span className="text-xs font-normal text-ms-muted">
                  / {formatNumber(result.trials, lang, 0)}
                </span>
              </div>
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:observedRtp', {
                  userObservedRtp: formatPercent(result.userObservedRtp, lang, 2),
                })}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3 space-y-1">
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:randomPick', { randomPick: result.randomPick })}
              </div>
              <div className="text-lg font-semibold text-ms-text">
                {formatNumber(result.randomWins, lang, 0)}{' '}
                <span className="text-xs font-normal text-ms-muted">
                  / {formatNumber(result.trials, lang, 0)}
                </span>
              </div>
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:observedRtp2', {
                  randomObservedRtp: formatPercent(result.randomObservedRtp, lang, 2),
                })}
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ms-muted tabular-nums">
            {msg('psychologyLab:theoreticalBaselineForStandard2Digit', {
              rtp: formatPercent(theoretical.rtp, lang, 2),
            })}
          </p>
        </div>
      )}
    </div>
  );
}

function SunkCostDemo() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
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
            {msg('psychologyLab:playerA')}
          </p>
          <div className="flex justify-between text-xs">
            <span className="text-ms-muted">{msg('psychologyLab:remainingBalance')}</span>
            <span className="font-semibold text-ms-text">
              {formatCredits(remainingBalance, lang)}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-ms-muted">{msg('psychologyLab:pastLosses')}</span>
            <span className="font-semibold text-ms-loss">{formatCredits(-20_000, lang)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-2">
          <p className="font-heading text-sm font-semibold text-ms-text">
            {msg('psychologyLab:playerB')}
          </p>
          <div className="flex justify-between text-xs">
            <span className="text-ms-muted">{msg('psychologyLab:remainingBalance')}</span>
            <span className="font-semibold text-ms-text">
              {formatCredits(remainingBalance, lang)}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-ms-muted">{msg('psychologyLab:pastLosses')}</span>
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
          ? msg('psychologyLab:futureExpectedValueCalculated')
          : msg('psychologyLab:calculateFutureExpectedValueForBoth')}
      </button>

      {revealed && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3 text-sm tabular-nums">
          <p className="font-semibold text-ms-gold">
            {msg('psychologyLab:futureExpectedValueIsIdenticalForBoth')}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-xs text-ms-muted">{msg('psychologyLab:evPer10CreditTrial')}</div>
              <div className="mt-1 text-base font-semibold text-ms-loss">
                {formatCredits(Math.round(evData.evPerTrial), lang, { signed: true })}
              </div>
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:playerAPlayerBRtp', {
                  rtp: formatPercent(evData.metrics.rtp, lang, 2),
                })}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:evOverNextTrials', { futureTrials })}
              </div>
              <div className="mt-1 text-base font-semibold text-ms-loss">
                {formatCredits(Math.round(evData.ev50Trials), lang, { signed: true })}
              </div>
              <div className="text-xs text-ms-muted">
                {msg('psychologyLab:pastLossesNeverImproveFutureOdds')}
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
  const msg = getMessages(lang);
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
        name: msg('psychologyLab:trial'),
        nameLocation: 'middle',
        nameGap: 24,
        data: labels,
      },
      yAxis: {
        ...axisStyles,
        type: 'value',
        name: msg('psychologyLab:payoutCredits'),
      },
      series: [
        {
          name: msg('psychologyLab:irregularPayoutEngine'),
          type: 'bar',
          data: irregular,
          itemStyle: { color: irregularColor },
        },
        {
          name: msg('psychologyLab:fixedPayoutSameTotal'),
          type: 'line',
          showSymbol: false,
          data: fixed,
          lineStyle: { color: fixedColor, width: 2, type: 'dashed' },
          itemStyle: { color: fixedColor },
        },
      ],
    };
  }, [data, theme, msg]);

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
          ? msg('psychologyLab:timelinesRevealed')
          : msg('psychologyLab:compareFixedVsIrregularTimelines20Trials')}
      </button>

      {revealed && (
        <div className="space-y-4">
          <Chart
            title={msg('psychologyLab:perTrialPayoutsFixedVsIrregularSchedule')}
            summary={msg('psychologyLab:bothTimelinesHaveTheExactSameWagered', {
              totalWagered: formatCredits(data.summary.totalWagered, lang),
              totalPaid: formatCredits(data.summary.totalPaid, lang),
            })}
            option={chartOption}
            tableHeaders={[
              msg('psychologyLab:trial'),
              msg('psychologyLab:fixedPayout'),
              msg('psychologyLab:irregularPayout'),
            ]}
            tableRows={tableRows}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs tabular-nums">
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <div className="text-ms-muted">{msg('psychologyLab:totalWageredBoth')}</div>
              <div className="mt-1 text-sm font-semibold text-ms-text">
                {formatCredits(data.summary.totalWagered, lang)}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <div className="text-ms-muted">{msg('psychologyLab:totalReturnedBoth')}</div>
              <div className="mt-1 text-sm font-semibold text-ms-text">
                {formatCredits(data.summary.totalPaid, lang)}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
              <div className="text-ms-muted">{msg('psychologyLab:totalNetBoth')}</div>
              <div
                className={`mt-1 text-sm font-semibold ${
                  data.summary.net < 0
                    ? 'text-ms-loss'
                    : data.summary.net > 0
                      ? 'text-ms-gain'
                      : 'text-ms-text'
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
  const msg = getMessages(lang);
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
          {msg('psychologyLab:n15SeededTrials10CreditsPerTrial')}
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
          {msg('psychologyLab:withoutACalculatorDoYouRecallThe')}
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
            {msg('psychologyLab:positiveNetGain')}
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
            {msg('psychologyLab:negativeNetLoss')}
          </button>
        </div>
      </div>

      {guess !== null && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3 text-sm tabular-nums">
          <p className="font-semibold text-ms-gold">
            {msg('psychologyLab:exact15TrialNet', {
              net: formatCredits(sessionData.summary.net, lang, { signed: true }),
              value: actualPositive ? msg('psychologyLab:netGain') : msg('psychologyLab:netLoss'),
            })}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-2.5">
              <div className="text-ms-muted">{msg('psychologyLab:netWinTrials')}</div>
              <div className="mt-1 font-semibold text-ms-gain">
                {sessionData.summary.netWinTrials}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-2.5">
              <div className="text-ms-muted">{msg('psychologyLab:partialReturnLoss')}</div>
              <div className="mt-1 font-semibold text-ms-loss">
                {sessionData.summary.partialReturnTrials}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-2.5">
              <div className="text-ms-muted">{msg('psychologyLab:totalLossTrials')}</div>
              <div className="mt-1 font-semibold text-ms-loss">
                {sessionData.summary.totalLossTrials}
              </div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-2.5">
              <div className="text-ms-muted">{msg('psychologyLab:wageredPaid')}</div>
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
  const msg = getMessages(lang);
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
          {msg('psychologyLab:toggleDisplayModeAcrossTheSame20')}
        </div>
        <div className="flex gap-2" role="group" aria-label={msg('psychologyLab:displayMode')}>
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
            {msg('psychologyLab:payoutShown')}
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
            {msg('psychologyLab:netShown')}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-ms-border bg-ms-bg p-3 text-xs text-ms-muted tabular-nums">
        {msg('psychologyLab:acrossThese20TrialsPartialReturnTrials', {
          partialReturnTrials: sessionData.summary.partialReturnTrials,
          netWinTrials: sessionData.summary.netWinTrials,
          net: formatCredits(sessionData.summary.net, lang, { signed: true }),
        })}
      </div>

      <div className="max-h-[340px] overflow-auto rounded-xl border border-ms-border bg-ms-bg">
        <table className="w-full border-collapse text-left text-xs tabular-nums">
          <thead className="sticky top-0 bg-ms-surface text-ms-muted">
            <tr>
              <th scope="col" className="border-b border-ms-border px-3 py-2">
                {msg('psychologyLab:trial')}
              </th>
              <th scope="col" className="border-b border-ms-border px-3 py-2">
                {msg('psychologyLab:outcome')}
              </th>
              <th scope="col" className="border-b border-ms-border px-3 py-2">
                {viewMode === 'payout'
                  ? msg('psychologyLab:payoutShownFramingExample')
                  : msg('psychologyLab:actualNetOutcome')}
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
                        <span
                          className={t.payout > 0 ? 'font-semibold text-ms-gold' : 'text-ms-muted'}
                        >
                          {t.payout > 0
                            ? msg('psychologyLab:paid', {
                                payout: formatCredits(t.payout, lang, { showUnit: false }),
                              })
                            : msg('psychologyLab:paid0')}
                        </span>
                        {isPartial && (
                          <span className="rounded border border-ms-border px-1.5 py-0.5 text-[11px] text-ms-loss">
                            {msg('psychologyLab:actuallyNet5')}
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
  const msg = getMessages(lang);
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
          {msg('psychologyLab:fictionalTeachingExampleNotARealPromotion')}
        </div>
        <div className="space-y-1">
          <p className="font-heading text-lg font-semibold text-ms-text">
            {msg('psychologyLab:fictionalHeadline100WelcomeBonus1000')}
          </p>
          <p className="text-xs text-ms-muted">
            {msg('psychologyLab:finePrint20xTurnoverRequirementOnStarting')}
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
          ? msg('psychologyLab:conditionsAnalyzed')
          : msg('psychologyLab:revealTurnoverMathExpectedLoss')}
      </button>

      {revealed && (
        <div className="rounded-xl border border-ms-border bg-ms-bg p-4 space-y-3 text-sm tabular-nums">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-ms-muted">{msg('psychologyLab:requiredTurnover20x')}</div>
              <div className="mt-1 text-base font-semibold text-ms-text">
                {formatCredits(calc.requiredTurnoverMinor, lang)}
              </div>
              <div className="text-ms-muted">{msg('psychologyLab:n1000100020')}</div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-ms-muted">{msg('psychologyLab:houseEdgeSlotStandard')}</div>
              <div className="mt-1 text-base font-semibold text-ms-text">
                {formatPercent(calc.houseEdge, lang, 2)}
              </div>
              <div className="text-ms-muted">{msg('psychologyLab:appliedToTotalTurnover')}</div>
            </div>
            <div className="rounded-lg border border-ms-border bg-ms-surface p-3">
              <div className="text-ms-muted">{msg('psychologyLab:expectedLossOverTurnover')}</div>
              <div className="mt-1 text-base font-semibold text-ms-loss">
                -{formatCredits(calc.expectedLossMinor, lang)}
              </div>
              <div className="text-ms-muted">
                {msg('psychologyLab:exceedsThe1000CreditFictionalBonus')}
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ms-muted">
            {msg('psychologyLab:assumptionsUsesTheSlotStandardModelHouse')}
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
