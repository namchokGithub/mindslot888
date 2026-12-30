import { useMemo, useState } from 'react';
import { Dices, Play } from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import {
  computeTheoreticalMetrics,
  createModelForSelection,
  type ComparisonArm,
  type ComparisonArmResult,
  type ExperimentConfig,
  type GameSelection,
  type LotteryBet,
  type LotteryScenarioId,
  type RunSummary,
  type SlotScenarioId,
} from '@/engine';
import { generateDefaultSeed, simulationService } from '@/services/simulation';
import { Chart } from '@/shared/components/charts/Chart';
import { ResultSummary } from '@/shared/components/ResultSummary';
import { RunControls } from '@/shared/components/RunControls';
import { ScenarioPicker } from '@/shared/components/ScenarioPicker';
import {
  LOTTERY_BET_LABELS,
  LOTTERY_BET_TYPES,
  LOTTERY_SCENARIO_LABELS,
  LOTTERY_SCENARIO_LIST,
  SLOT_SCENARIO_LABELS,
  SLOT_SCENARIO_LIST,
} from '@/shared/constants/scenarios';
import { creditsToMinor, formatCredits, formatNumber, formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { useSimulationStore } from '@/stores/simulation';
import {
  buildBankrollTimelineChart,
  buildComparisonNetChart,
  buildComparisonRtpChart,
  buildCumulativeNetChart,
  buildOutcomeDistributionChart,
  buildRtpConvergenceChart,
} from './chartOptions';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

type ViewMode = 'scale' | 'compare' | 'bankroll';

const SCALE_TRIAL_SIZES = [100, 10_000, 1_000_000] as const;
const COMPARE_TRIAL_OPTIONS = [10_000, 100_000, 1_000_000] as const;
const BANKROLL_TRIAL_OPTIONS = [1_000, 10_000, 100_000, 1_000_000] as const;

const MEASUREMENT_INITIAL_BALANCE_CREDITS = 1_000;

function validateLotteryBet(bet: LotteryBet, lang: 'th' | 'en'): string | null {
  const msg = getMessages(lang);
  if (bet.type === 'twoDigit' && !/^\d{2}$/.test(bet.pick)) {
    return msg('longTerm:enter2Digits0099');
  }
  if (bet.type === 'threeStraight' && !/^\d{3}$/.test(bet.pick)) {
    return msg('longTerm:enter3Digits000999');
  }
  if (bet.type === 'threeAnyOrder') {
    if (!/^\d{3}$/.test(bet.pick) || new Set(bet.pick.split('')).size !== 3) {
      return msg('longTerm:n3DigitAnyOrderPickMustHave');
    }
  }
  if (bet.type === 'runDigit' && !/^\d$/.test(bet.pick)) {
    return msg('longTerm:enter1Digit09');
  }
  return null;
}

function getSelectionLabel(game: GameSelection, lang: 'th' | 'en'): string {
  if (game.modelId === 'slot') {
    return lang === 'th'
      ? SLOT_SCENARIO_LABELS[game.scenarioId].nameTh
      : SLOT_SCENARIO_LABELS[game.scenarioId].nameEn;
  }
  const base =
    lang === 'th'
      ? LOTTERY_SCENARIO_LABELS[game.scenarioId].nameTh
      : LOTTERY_SCENARIO_LABELS[game.scenarioId].nameEn;
  const betLabel =
    lang === 'th'
      ? LOTTERY_BET_LABELS[game.bet.type].nameTh
      : LOTTERY_BET_LABELS[game.bet.type].nameEn;
  return `${base} — ${betLabel} (${game.bet.pick})`;
}

export default function LongTermPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const theme = useSettingsStore((s) => s.theme);
  const runState = useSimulationStore((s) => s.run);
  const isBusy = runState.status === 'running' || runState.status === 'paused';

  const [mode, setMode] = useState<ViewMode>('scale');
  const [formError, setFormError] = useState<string | null>(null);

  // Shared seed & wager controls
  const [seed, setSeed] = useState<string>(() => generateDefaultSeed());
  const [wagerCredits, setWagerCredits] = useState<number>(10);

  // Mode 1: Scale convergence (100 vs 10,000 vs 1,000,000)
  const [scaleGame, setScaleGame] = useState<GameSelection>({
    modelId: 'slot',
    scenarioId: 'slot-standard',
  });
  const [scaleResults, setScaleResults] = useState<{
    game: GameSelection;
    seed: string;
    wager: number;
    results: ComparisonArmResult[];
  } | null>(null);

  // Mode 2: Scenario comparison (2 to 4 scenarios, same seed)
  const [compareModel, setCompareModel] = useState<'slot' | 'lottery'>('slot');
  const [selectedSlotIds, setSelectedSlotIds] = useState<SlotScenarioId[]>([
    'slot-standard',
    'slot-low-return',
    'slot-high-volatility',
  ]);
  const [selectedLotteryIds, setSelectedLotteryIds] = useState<LotteryScenarioId[]>([
    'lottery-standard',
    'lottery-higher-payout',
  ]);
  const [compareLotteryBet, setCompareLotteryBet] = useState<LotteryBet>({
    type: 'twoDigit',
    pick: '37',
  });
  const [compareTrials, setCompareTrials] = useState<number>(100_000);
  const [compareResults, setCompareResults] = useState<{
    seed: string;
    trials: number;
    wager: number;
    results: ComparisonArmResult[];
  } | null>(null);

  // Mode 3: Bankroll depletion (stopWhenDepleted: true)
  const [bankrollGame, setBankrollGame] = useState<GameSelection>({
    modelId: 'slot',
    scenarioId: 'slot-standard',
  });
  const [initialBalanceCredits, setInitialBalanceCredits] = useState<number>(1_000);
  const [bankrollMaxTrials, setBankrollMaxTrials] = useState<number>(10_000);
  const [bankrollResult, setBankrollResult] = useState<{
    config: ExperimentConfig;
    summary: RunSummary;
  } | null>(null);

  usePageTitle(msg('titles:longTerm'));

  function validateCommonInputs(): { trimmedSeed: string; wagerMinor: number } | null {
    const trimmedSeed = seed.trim();
    if (trimmedSeed.length === 0 || trimmedSeed.length > 64) {
      setFormError(msg('longTerm:seedMustBeBetween1And64'));
      return null;
    }
    if (!Number.isInteger(wagerCredits) || wagerCredits < 1 || wagerCredits > 1_000) {
      setFormError(msg('longTerm:wagerPerTrialMustBeAWhole'));
      return null;
    }
    return { trimmedSeed, wagerMinor: creditsToMinor(wagerCredits) };
  }

  async function handleRunScale() {
    setFormError(null);
    const common = validateCommonInputs();
    if (!common) return;
    if (scaleGame.modelId === 'lottery') {
      const betErr = validateLotteryBet(scaleGame.bet, lang);
      if (betErr) {
        setFormError(betErr);
        return;
      }
    }

    const initialBalance = creditsToMinor(MEASUREMENT_INITIAL_BALANCE_CREDITS);
    const arms: ComparisonArm[] = SCALE_TRIAL_SIZES.map((trials) => ({
      label: msg('longTerm:trials', { trials: formatNumber(trials, lang, 0) }),
      config: {
        schemaVersion: 1,
        game: scaleGame,
        initialBalance,
        wager: common.wagerMinor,
        trials,
        seed: common.trimmedSeed,
        stop: { stopWhenDepleted: false },
      },
    }));

    const title = msg('longTerm:scaleConvergence10010k1m', {
      selection: getSelectionLabel(scaleGame, lang),
    });

    const res = await simulationService.runComparison(arms, { title });
    if (res) {
      setScaleResults({
        game: scaleGame,
        seed: common.trimmedSeed,
        wager: common.wagerMinor,
        results: res.results,
      });
    }
  }

  function toggleSlotScenario(id: SlotScenarioId) {
    setSelectedSlotIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev;
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  }

  function toggleLotteryScenario(id: LotteryScenarioId) {
    setSelectedLotteryIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  }

  async function handleRunCompare() {
    setFormError(null);
    const common = validateCommonInputs();
    if (!common) return;

    const initialBalance = creditsToMinor(MEASUREMENT_INITIAL_BALANCE_CREDITS);
    let arms: ComparisonArm[];

    if (compareModel === 'slot') {
      if (selectedSlotIds.length < 2 || selectedSlotIds.length > 4) {
        setFormError(msg('longTerm:selectBetween2And4SlotScenarios'));
        return;
      }
      arms = selectedSlotIds.map((scenarioId) => {
        const game: GameSelection = { modelId: 'slot', scenarioId };
        return {
          label:
            lang === 'th'
              ? SLOT_SCENARIO_LABELS[scenarioId].nameTh
              : SLOT_SCENARIO_LABELS[scenarioId].nameEn,
          config: {
            schemaVersion: 1,
            game,
            initialBalance,
            wager: common.wagerMinor,
            trials: compareTrials,
            seed: common.trimmedSeed,
            stop: { stopWhenDepleted: false },
          },
        };
      });
    } else {
      const betErr = validateLotteryBet(compareLotteryBet, lang);
      if (betErr) {
        setFormError(betErr);
        return;
      }
      if (selectedLotteryIds.length < 2) {
        setFormError(msg('longTerm:selectAtLeast2LotteryScenarios'));
        return;
      }
      arms = selectedLotteryIds.map((scenarioId) => {
        const game: GameSelection = {
          modelId: 'lottery',
          scenarioId,
          bet: compareLotteryBet,
        };
        return {
          label:
            lang === 'th'
              ? LOTTERY_SCENARIO_LABELS[scenarioId].nameTh
              : LOTTERY_SCENARIO_LABELS[scenarioId].nameEn,
          config: {
            schemaVersion: 1,
            game,
            initialBalance,
            wager: common.wagerMinor,
            trials: compareTrials,
            seed: common.trimmedSeed,
            stop: { stopWhenDepleted: false },
          },
        };
      });
    }

    const title = msg('longTerm:scenarioComparisonScenariosTrials', {
      armsTotal: arms.length,
      compareTrials: formatNumber(compareTrials, lang, 0),
    });

    const res = await simulationService.runComparison(arms, { title });
    if (res) {
      setCompareResults({
        seed: common.trimmedSeed,
        trials: compareTrials,
        wager: common.wagerMinor,
        results: res.results,
      });
    }
  }

  async function handleRunBankroll() {
    setFormError(null);
    const common = validateCommonInputs();
    if (!common) return;
    if (bankrollGame.modelId === 'lottery') {
      const betErr = validateLotteryBet(bankrollGame.bet, lang);
      if (betErr) {
        setFormError(betErr);
        return;
      }
    }
    if (
      !Number.isInteger(initialBalanceCredits) ||
      initialBalanceCredits < 1 ||
      initialBalanceCredits > 1_000_000
    ) {
      setFormError(msg('longTerm:initialBalanceMustBeAWholeNumber'));
      return;
    }

    const config: ExperimentConfig = {
      schemaVersion: 1,
      game: bankrollGame,
      initialBalance: creditsToMinor(initialBalanceCredits),
      wager: common.wagerMinor,
      trials: bankrollMaxTrials,
      seed: common.trimmedSeed,
      stop: { stopWhenDepleted: true },
    };

    const title = msg('longTerm:bankrollDepletion', {
      selection: getSelectionLabel(bankrollGame, lang),
    });

    const res = await simulationService.runBatch(config, { title });
    if (res) {
      setBankrollResult({ config, summary: res.summary });
    }
  }

  // Computed charts for Mode 1
  const scaleTheory = useMemo(() => {
    if (!scaleResults) return null;
    return computeTheoreticalMetrics(createModelForSelection(scaleResults.game).distribution());
  }, [scaleResults]);

  const scaleMillionArm = useMemo(() => {
    if (!scaleResults || scaleResults.results.length === 0) return null;
    return scaleResults.results[scaleResults.results.length - 1] ?? null;
  }, [scaleResults]);

  const scaleRtpChart = useMemo(() => {
    if (!scaleMillionArm || !scaleTheory) return null;
    return buildRtpConvergenceChart(scaleMillionArm.summary, scaleTheory.rtp, lang, theme);
  }, [scaleMillionArm, scaleTheory, lang, theme]);

  const scaleNetChart = useMemo(() => {
    if (!scaleMillionArm || !scaleTheory) return null;
    return buildCumulativeNetChart(
      scaleMillionArm.summary,
      scaleMillionArm.config.initialBalance,
      scaleMillionArm.config.wager,
      scaleTheory.houseEdge,
      lang,
      theme,
    );
  }, [scaleMillionArm, scaleTheory, lang, theme]);

  const scaleDistChart = useMemo(() => {
    if (!scaleMillionArm) return null;
    return buildOutcomeDistributionChart(scaleMillionArm.summary, lang, theme);
  }, [scaleMillionArm, lang, theme]);

  // Computed charts for Mode 2
  const compareRtpChart = useMemo(() => {
    if (!compareResults) return null;
    return buildComparisonRtpChart(compareResults.results, lang, theme);
  }, [compareResults, lang, theme]);

  const compareNetChart = useMemo(() => {
    if (!compareResults) return null;
    return buildComparisonNetChart(compareResults.results, lang, theme);
  }, [compareResults, lang, theme]);

  // Computed chart & theory for Mode 3
  const bankrollTheory = useMemo(() => {
    if (!bankrollResult) return null;
    return computeTheoreticalMetrics(
      createModelForSelection(bankrollResult.config.game).distribution(),
    );
  }, [bankrollResult]);

  const bankrollChart = useMemo(() => {
    if (!bankrollResult) return null;
    return buildBankrollTimelineChart(
      bankrollResult.summary,
      bankrollResult.config.initialBalance,
      lang,
      theme,
    );
  }, [bankrollResult, lang, theme]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-block rounded-full border border-ms-border bg-ms-surface px-3 py-1 text-xs font-medium text-ms-muted">
            {msg('longTerm:hypotheticalScenarioNotBasedOnAReal')}
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
          {msg('longTerm:longTermSimulation')}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ms-text">
          {msg('longTerm:aLongerRunBringsTheObservedRtp')}
        </p>
      </header>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label={msg('longTerm:longTermSimulationViews')}
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {(
          [
            {
              id: 'scale',
              th: inThai('longTerm:n1ScaleConvergence10010k1m'),
              en: inEnglish('longTerm:n1ScaleConvergence10010k1m'),
            },
            {
              id: 'compare',
              th: inThai('longTerm:n2CompareScenariosSameSeed'),
              en: inEnglish('longTerm:n2CompareScenariosSameSeed'),
            },
            {
              id: 'bankroll',
              th: inThai('longTerm:n3BankrollDepletionView'),
              en: inEnglish('longTerm:n3BankrollDepletionView'),
            },
          ] as const
        ).map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMode(tab.id);
                setFormError(null);
              }}
              className={`min-h-[44px] rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors ${
                active
                  ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-surface text-ms-text hover:border-ms-gold'
              }`}
            >
              {lang === 'th' ? tab.th : tab.en}
            </button>
          );
        })}
      </div>

      {/* Progress / Pause / Cancel Controls — always rendered */}
      <RunControls />

      {/* Shared error message */}
      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-ms-loss bg-ms-surface p-3 text-sm text-ms-loss"
        >
          {formError}
        </div>
      )}

      {/* MODE 1: SCALE CONVERGENCE */}
      {mode === 'scale' && (
        <section className="space-y-6" aria-label={msg('longTerm:scaleConvergence')}>
          <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-ms-gold">
                {msg('longTerm:configure100Vs10000Vs1')}
              </h2>
              <span className="rounded-md border border-ms-border bg-ms-bg px-2.5 py-1 text-xs text-ms-muted">
                {msg('longTerm:unlimitedCreditForMeasurement')}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ScenarioPicker
                value={scaleGame}
                onChange={setScaleGame}
                allowModelSwitch
                disabled={isBusy}
              />

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="scale-wager"
                    className="mb-1 block text-xs font-medium text-ms-muted"
                  >
                    {msg('longTerm:wagerPerTrialCredits')}
                  </label>
                  <input
                    id="scale-wager"
                    type="number"
                    min={1}
                    max={1000}
                    step={1}
                    disabled={isBusy}
                    value={wagerCredits}
                    onChange={(e) => setWagerCredits(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                  />
                </div>

                <div>
                  <label
                    htmlFor="scale-seed"
                    className="mb-1 block text-xs font-medium text-ms-muted"
                  >
                    {msg('longTerm:randomSeed')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="scale-seed"
                      type="text"
                      maxLength={64}
                      disabled={isBusy}
                      value={seed}
                      onChange={(e) => setSeed(e.target.value)}
                      className="min-h-[44px] flex-1 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setSeed(generateDefaultSeed())}
                      aria-label={msg('longTerm:randomizeSeed')}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                    >
                      <Dices className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-ms-border bg-ms-bg p-3 text-xs text-ms-muted">
                  {msg('longTerm:assumptionsUsesTheSameSeedAcross100')}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleRunScale()}
                className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-semibold disabled:opacity-50"
              >
                <Play className="size-4" />
                <span>{msg('longTerm:startSimulation100100001000')}</span>
              </button>
            </div>
          </div>

          {scaleResults && scaleTheory && scaleMillionArm && (
            <div className="space-y-6">
              {/* Side-by-side summary cards for 100, 10,000, 1,000,000 */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {scaleResults.results.map((arm) => {
                  const s = arm.summary;
                  const netIsLoss = s.net < 0;
                  const netIsGain = s.net > 0;
                  const rtpDiff =
                    s.observedRtp !== null ? (s.observedRtp - scaleTheory.rtp) * 100 : null;
                  const expectedNetMinor = Math.round(-s.totalWagered * scaleTheory.houseEdge);

                  return (
                    <article
                      key={arm.config.trials}
                      className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums"
                    >
                      <h3 className="font-heading text-base font-semibold text-ms-gold">
                        {arm.label}
                      </h3>
                      <p className="mt-0.5 text-xs text-ms-muted">
                        {msg('longTerm:unlimitedCreditForMeasurement')}
                      </p>

                      <dl className="mt-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">{msg('longTerm:observedRtp')}</dt>
                          <dd className="font-semibold text-ms-text">
                            {s.observedRtp === null ? '—' : formatPercent(s.observedRtp, lang, 2)}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">{msg('longTerm:diffVsTheory')}</dt>
                          <dd className="font-medium text-ms-muted">
                            {rtpDiff === null
                              ? '—'
                              : `${rtpDiff > 0 ? '+' : ''}${formatNumber(rtpDiff, lang, 2, 2)}%`}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">{msg('longTerm:totalWagered')}</dt>
                          <dd className="text-ms-text">{formatCredits(s.totalWagered, lang)}</dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">{msg('longTerm:totalPaid')}</dt>
                          <dd className="text-ms-text">{formatCredits(s.totalPaid, lang)}</dd>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-ms-border pt-2">
                          <dt className="text-ms-muted">
                            {netIsLoss
                              ? msg('longTerm:netLoss')
                              : netIsGain
                                ? msg('longTerm:netGain')
                                : msg('longTerm:breakEven')}
                          </dt>
                          <dd
                            className={`font-semibold ${
                              netIsLoss
                                ? 'text-ms-loss'
                                : netIsGain
                                  ? 'text-ms-gain'
                                  : 'text-ms-text'
                            }`}
                          >
                            {formatCredits(s.net, lang, { signed: true })}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">{msg('longTerm:expectedNet')}</dt>
                          <dd className="text-ms-muted">
                            {formatCredits(expectedNetMinor, lang, { signed: true })}
                          </dd>
                        </div>
                      </dl>
                    </article>
                  );
                })}
              </div>

              {/* Teaching callout */}
              <div className="surface-accent rounded-xl border border-ms-border p-4 text-sm">
                <p className="font-semibold text-ms-gold-highlight">
                  {msg('longTerm:whatToNotice')}
                </p>
                <p className="mt-1 leading-relaxed text-[#FFF4DC]">
                  {msg('longTerm:at100TrialsObservedRtpCanSwing', {
                    rtp: formatPercent(scaleTheory.rtp, lang, 2),
                    observedRtp:
                      scaleMillionArm.summary.observedRtp === null
                        ? '—'
                        : formatPercent(scaleMillionArm.summary.observedRtp, lang, 2),
                    net: formatCredits(scaleMillionArm.summary.net, lang, { signed: true }),
                  })}
                </p>
              </div>

              {/* Charts from 1,000,000-trial run */}
              {scaleRtpChart && (
                <Chart
                  title={msg('longTerm:observedRtpConvergence1000000Trials')}
                  summary={msg('longTerm:logarithmicTrialsOnXAxisVsObserved', {
                    rtp: formatPercent(scaleTheory.rtp, lang, 2),
                  })}
                  option={scaleRtpChart.option}
                  tableHeaders={scaleRtpChart.tableHeaders}
                  tableRows={scaleRtpChart.tableRows}
                  height={300}
                />
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {scaleNetChart && (
                  <Chart
                    title={msg('longTerm:cumulativeNetVsExpectedNet1000')}
                    summary={msg('longTerm:actualCumulativeNetAlongsideTheExpectedNet', {
                      houseEdge: formatPercent(scaleTheory.houseEdge, lang, 2),
                    })}
                    option={scaleNetChart.option}
                    tableHeaders={scaleNetChart.tableHeaders}
                    tableRows={scaleNetChart.tableRows}
                    height={300}
                  />
                )}

                {scaleDistChart && (
                  <Chart
                    title={msg('longTerm:trialOutcomeDistribution1000000Trials')}
                    summary={msg('longTerm:countsOfNetWinBreakEvenPartial')}
                    option={scaleDistChart.option}
                    tableHeaders={scaleDistChart.tableHeaders}
                    tableRows={scaleDistChart.tableRows}
                    height={300}
                  />
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* MODE 2: SCENARIO COMPARISON */}
      {mode === 'compare' && (
        <section className="space-y-6" aria-label={msg('longTerm:scenarioComparison')}>
          <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-ms-gold">
                {msg('longTerm:compareUpTo4ScenariosWithThe')}
              </h2>
              <span className="rounded-md border border-ms-border bg-ms-bg px-2.5 py-1 text-xs text-ms-muted">
                {msg('longTerm:unlimitedCreditForMeasurement')}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="flex gap-2">
                  {(['slot', 'lottery'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setCompareModel(m);
                        setFormError(null);
                      }}
                      className={`min-h-[44px] flex-1 rounded-lg border px-3 text-sm font-medium ${
                        compareModel === m
                          ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                          : 'border-ms-border-control bg-ms-bg text-ms-text'
                      }`}
                    >
                      {m === 'slot'
                        ? msg('longTerm:slotPick24')
                        : msg('longTerm:lotteryCompare2Tables')}
                    </button>
                  ))}
                </div>

                {compareModel === 'slot' ? (
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-medium text-ms-muted">
                      {msg('longTerm:select2To4SlotScenarios')}
                    </legend>
                    {SLOT_SCENARIO_LIST.map((id) => {
                      const checked = selectedSlotIds.includes(id);
                      const disableUncheck = checked && selectedSlotIds.length <= 2;
                      return (
                        <label
                          key={id}
                          className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-ms-border bg-ms-bg px-3 py-2 text-sm text-ms-text"
                        >
                          <input
                            type="checkbox"
                            disabled={isBusy || disableUncheck}
                            checked={checked}
                            onChange={() => toggleSlotScenario(id)}
                            className="size-4 accent-[#D4AF37]"
                          />
                          <span>
                            <span className="block font-medium">
                              {lang === 'th'
                                ? SLOT_SCENARIO_LABELS[id].nameTh
                                : SLOT_SCENARIO_LABELS[id].nameEn}
                            </span>
                            <span className="block text-xs text-ms-muted">
                              {lang === 'th'
                                ? SLOT_SCENARIO_LABELS[id].descriptionTh
                                : SLOT_SCENARIO_LABELS[id].descriptionEn}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>
                ) : (
                  <div className="space-y-3">
                    <fieldset className="space-y-2">
                      <legend className="text-xs font-medium text-ms-muted">
                        {msg('longTerm:lotteryPayoutScenarios2Selected')}
                      </legend>
                      {LOTTERY_SCENARIO_LIST.map((id) => {
                        const checked = selectedLotteryIds.includes(id);
                        return (
                          <label
                            key={id}
                            className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-ms-border bg-ms-bg px-3 py-2 text-sm text-ms-text"
                          >
                            <input
                              type="checkbox"
                              disabled={isBusy || (checked && selectedLotteryIds.length <= 2)}
                              checked={checked}
                              onChange={() => toggleLotteryScenario(id)}
                              className="size-4 accent-[#D4AF37]"
                            />
                            <span>
                              <span className="block font-medium">
                                {lang === 'th'
                                  ? LOTTERY_SCENARIO_LABELS[id].nameTh
                                  : LOTTERY_SCENARIO_LABELS[id].nameEn}
                              </span>
                              <span className="block text-xs text-ms-muted">
                                {lang === 'th'
                                  ? LOTTERY_SCENARIO_LABELS[id].descriptionTh
                                  : LOTTERY_SCENARIO_LABELS[id].descriptionEn}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="compare-lottery-bet-type"
                          className="mb-1 block text-xs font-medium text-ms-muted"
                        >
                          {msg('longTerm:betType')}
                        </label>
                        <select
                          id="compare-lottery-bet-type"
                          disabled={isBusy}
                          value={compareLotteryBet.type}
                          onChange={(e) => {
                            const nextType = e.target.value as LotteryBet['type'];
                            setCompareLotteryBet({
                              type: nextType,
                              pick: LOTTERY_BET_LABELS[nextType].defaultPick,
                            });
                          }}
                          className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                        >
                          {LOTTERY_BET_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {lang === 'th'
                                ? LOTTERY_BET_LABELS[type].nameTh
                                : LOTTERY_BET_LABELS[type].nameEn}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="compare-lottery-pick"
                          className="mb-1 block text-xs font-medium text-ms-muted"
                        >
                          {msg('longTerm:selectedNumber')}
                        </label>
                        <input
                          id="compare-lottery-pick"
                          type="text"
                          inputMode="numeric"
                          disabled={isBusy}
                          value={compareLotteryBet.pick}
                          onChange={(e) => {
                            const digitsOnly = e.target.value.replace(/\D/g, '');
                            const maxLen =
                              compareLotteryBet.type === 'runDigit'
                                ? 1
                                : compareLotteryBet.type === 'twoDigit'
                                  ? 2
                                  : 3;
                            setCompareLotteryBet({
                              ...compareLotteryBet,
                              pick: digitsOnly.slice(0, maxLen),
                            });
                          }}
                          className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <span className="mb-1 block text-xs font-medium text-ms-muted">
                    {msg('longTerm:trialsPerScenario')}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {COMPARE_TRIAL_OPTIONS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        disabled={isBusy}
                        onClick={() => setCompareTrials(count)}
                        className={`min-h-[44px] rounded-lg border px-2 text-sm font-medium tabular-nums ${
                          compareTrials === count
                            ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                            : 'border-ms-border-control bg-ms-bg text-ms-text'
                        }`}
                      >
                        {formatNumber(count, lang, 0)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="compare-wager"
                    className="mb-1 block text-xs font-medium text-ms-muted"
                  >
                    {msg('longTerm:wagerPerTrialCredits')}
                  </label>
                  <input
                    id="compare-wager"
                    type="number"
                    min={1}
                    max={1000}
                    step={1}
                    disabled={isBusy}
                    value={wagerCredits}
                    onChange={(e) => setWagerCredits(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                  />
                </div>

                <div>
                  <label
                    htmlFor="compare-seed"
                    className="mb-1 block text-xs font-medium text-ms-muted"
                  >
                    {msg('longTerm:sharedRandomSeed')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="compare-seed"
                      type="text"
                      maxLength={64}
                      disabled={isBusy}
                      value={seed}
                      onChange={(e) => setSeed(e.target.value)}
                      className="min-h-[44px] flex-1 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setSeed(generateDefaultSeed())}
                      aria-label={msg('longTerm:randomizeSeed')}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                    >
                      <Dices className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleRunCompare()}
                className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-semibold disabled:opacity-50"
              >
                <Play className="size-4" />
                <span>{msg('longTerm:startScenarioComparison')}</span>
              </button>
            </div>
          </div>

          {compareResults && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {compareRtpChart && (
                  <Chart
                    title={msg('longTerm:rtpConvergenceComparisonSameSeed')}
                    summary={msg('longTerm:observedRtpAcrossScenariosOverTrials', {
                      resultsTotal: compareResults.results.length,
                      trials: formatNumber(compareResults.trials, lang, 0),
                    })}
                    option={compareRtpChart.option}
                    tableHeaders={compareRtpChart.tableHeaders}
                    tableRows={compareRtpChart.tableRows}
                    height={310}
                  />
                )}

                {compareNetChart && (
                  <Chart
                    title={msg('longTerm:cumulativeNetComparisonCredits')}
                    summary={msg('longTerm:cumulativeNetAcrossSelectedScenariosUnder', {
                      seed: compareResults.seed,
                    })}
                    option={compareNetChart.option}
                    tableHeaders={compareNetChart.tableHeaders}
                    tableRows={compareNetChart.tableRows}
                    height={310}
                  />
                )}
              </div>

              {/* Comparison table */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <h3 className="mb-3 font-heading text-base font-semibold text-ms-gold">
                  {msg('longTerm:scenarioComparisonTable')}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs tabular-nums">
                    <thead className="bg-ms-bg text-ms-muted">
                      <tr>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {msg('longTerm:scenario')}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {msg('longTerm:theoreticalRtp')}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {msg('longTerm:observedRtp2')}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {msg('longTerm:houseEdge')}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {msg('longTerm:totalWagered')}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {msg('longTerm:netResult')}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {msg('longTerm:maxDrawdown')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {compareResults.results.map((arm) => {
                        const metrics = computeTheoreticalMetrics(
                          createModelForSelection(arm.config.game).distribution(),
                        );
                        const s = arm.summary;
                        const netIsLoss = s.net < 0;
                        const netIsGain = s.net > 0;
                        const netWord = netIsLoss
                          ? msg('longTerm:netLoss')
                          : netIsGain
                            ? msg('longTerm:netGain')
                            : msg('longTerm:breakEven');

                        return (
                          <tr
                            key={arm.label}
                            className="border-b border-ms-border/50 last:border-b-0"
                          >
                            <td className="px-3 py-2 font-medium text-ms-text">{arm.label}</td>
                            <td className="px-3 py-2 text-ms-gold">
                              {formatPercent(metrics.rtp, lang, 2)}
                            </td>
                            <td className="px-3 py-2 text-ms-text">
                              {s.observedRtp === null ? '—' : formatPercent(s.observedRtp, lang, 2)}
                            </td>
                            <td className="px-3 py-2 text-ms-loss">
                              {formatPercent(metrics.houseEdge, lang, 2)}
                            </td>
                            <td className="px-3 py-2 text-ms-text">
                              {formatCredits(s.totalWagered, lang)}
                            </td>
                            <td
                              className={`px-3 py-2 font-semibold ${
                                netIsLoss
                                  ? 'text-ms-loss'
                                  : netIsGain
                                    ? 'text-ms-gain'
                                    : 'text-ms-text'
                              }`}
                            >
                              {netWord} {formatCredits(s.net, lang, { signed: true })}
                            </td>
                            <td className="px-3 py-2 text-ms-loss">
                              {formatCredits(s.maxDrawdown, lang)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* MODE 3: BANKROLL DEPLETION VIEW */}
      {mode === 'bankroll' && (
        <section className="space-y-6" aria-label={msg('longTerm:bankrollDepletionView')}>
          <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-ms-gold">
                {msg('longTerm:finiteBankrollTestStopWhenDepleted')}
              </h2>
              <span className="rounded-md border border-ms-border bg-ms-bg px-2.5 py-1 text-xs text-ms-muted">
                {msg('longTerm:stopWhenDepleted')}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ScenarioPicker
                value={bankrollGame}
                onChange={setBankrollGame}
                allowModelSwitch
                disabled={isBusy}
              />

              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="bankroll-initial"
                      className="mb-1 block text-xs font-medium text-ms-muted"
                    >
                      {msg('longTerm:initialVirtualBalanceCredits')}
                    </label>
                    <input
                      id="bankroll-initial"
                      type="number"
                      min={1}
                      max={1000000}
                      step={10}
                      disabled={isBusy}
                      value={initialBalanceCredits}
                      onChange={(e) => setInitialBalanceCredits(Number(e.target.value))}
                      className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bankroll-wager"
                      className="mb-1 block text-xs font-medium text-ms-muted"
                    >
                      {msg('longTerm:wagerPerTrialCredits')}
                    </label>
                    <input
                      id="bankroll-wager"
                      type="number"
                      min={1}
                      max={1000}
                      step={1}
                      disabled={isBusy}
                      value={wagerCredits}
                      onChange={(e) => setWagerCredits(Number(e.target.value))}
                      className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                    />
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-xs font-medium text-ms-muted">
                    {msg('longTerm:maximumTrials')}
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {BANKROLL_TRIAL_OPTIONS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        disabled={isBusy}
                        onClick={() => setBankrollMaxTrials(count)}
                        className={`min-h-[44px] rounded-lg border px-2 text-sm font-medium tabular-nums ${
                          bankrollMaxTrials === count
                            ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                            : 'border-ms-border-control bg-ms-bg text-ms-text'
                        }`}
                      >
                        {formatNumber(count, lang, 0)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bankroll-seed"
                    className="mb-1 block text-xs font-medium text-ms-muted"
                  >
                    {msg('longTerm:randomSeed')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="bankroll-seed"
                      type="text"
                      maxLength={64}
                      disabled={isBusy}
                      value={seed}
                      onChange={(e) => setSeed(e.target.value)}
                      className="min-h-[44px] flex-1 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setSeed(generateDefaultSeed())}
                      aria-label={msg('longTerm:randomizeSeed')}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                    >
                      <Dices className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleRunBankroll()}
                className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-semibold disabled:opacity-50"
              >
                <Play className="size-4" />
                <span>{msg('longTerm:startBankrollSimulation')}</span>
              </button>
            </div>
          </div>

          {bankrollResult && bankrollTheory && (
            <div className="space-y-6">
              {/* Depletion status banner */}
              <div
                className={`rounded-xl border p-4 text-sm tabular-nums ${
                  bankrollResult.summary.stopReason === 'depleted'
                    ? 'border-ms-loss bg-ms-surface'
                    : 'border-ms-border bg-ms-surface'
                }`}
              >
                <p
                  className={`font-heading text-base font-semibold ${
                    bankrollResult.summary.stopReason === 'depleted'
                      ? 'text-ms-loss'
                      : 'text-ms-gold'
                  }`}
                >
                  {bankrollResult.summary.stopReason === 'depleted'
                    ? msg('longTerm:bankrollDepletedAfterTrials', {
                        trials: formatNumber(bankrollResult.summary.trials, lang, 0),
                      })
                    : msg('longTerm:completedAllTrialsWithoutDepletion', {
                        trials: formatNumber(bankrollResult.summary.trials, lang, 0),
                      })}
                </p>
                <p className="mt-1 text-ms-muted">
                  {bankrollResult.summary.stopReason === 'depleted'
                    ? msg('longTerm:startedWithAtPerTrialFinalBalance', {
                        initialBalance: formatCredits(bankrollResult.config.initialBalance, lang),
                        wager: formatCredits(bankrollResult.config.wager, lang),
                        finalBalance: formatCredits(bankrollResult.summary.finalBalance, lang),
                      })
                    : msg('longTerm:startedWithAtPerTrialFinalBalance2', {
                        initialBalance: formatCredits(bankrollResult.config.initialBalance, lang),
                        wager: formatCredits(bankrollResult.config.wager, lang),
                        finalBalance: formatCredits(bankrollResult.summary.finalBalance, lang),
                      })}
                </p>
              </div>

              {bankrollChart && (
                <Chart
                  title={msg('longTerm:virtualBalanceTimelineStopWhenDepleted')}
                  summary={msg('longTerm:remainingVirtualBalanceOverTrialsStarting', {
                    trials: formatNumber(bankrollResult.summary.trials, lang, 0),
                    initialBalance: formatCredits(bankrollResult.config.initialBalance, lang),
                  })}
                  option={bankrollChart.option}
                  tableHeaders={bankrollChart.tableHeaders}
                  tableRows={bankrollChart.tableRows}
                  height={300}
                />
              )}

              <ResultSummary
                summary={bankrollResult.summary}
                theoreticalRtp={bankrollTheory.rtp}
                title={msg('longTerm:bankrollRunSummary')}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
