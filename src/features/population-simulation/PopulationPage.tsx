import { useMemo, useState } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import { Dices, Play, Users } from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import {
  computeTheoreticalMetrics,
  createModelForSelection,
  type ExperimentConfig,
  type GameSelection,
  type PopulationSummary,
} from '@/engine';
import { generateDefaultSeed, simulationService } from '@/services/simulation';
import { Chart } from '@/shared/components/charts/Chart';
import { RunControls } from '@/shared/components/RunControls';
import { ScenarioPicker } from '@/shared/components/ScenarioPicker';
import {
  LOTTERY_BET_LABELS,
  LOTTERY_SCENARIO_LABELS,
  SLOT_SCENARIO_LABELS,
} from '@/shared/constants/scenarios';
import { experimentConfigSchema } from '@/shared/schemas/domain';
import {
  creditsToMinor,
  formatCredits,
  formatNumber,
  formatPercent,
  minorToCredits,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { useSimulationStore } from '@/stores/simulation';

const PLAYER_PRESETS = [100, 1_000, 10_000] as const;
type PlayerCountOption = (typeof PLAYER_PRESETS)[number];

interface CompletedPopulationRun {
  summary: PopulationSummary;
  config: ExperimentConfig;
  players: number;
}

function formatSignedCreditValue(minor: number, lang: 'th' | 'en', showUnit = true): string {
  return formatCredits(Math.round(minor), lang, { signed: true, showUnit });
}

function describeScenario(game: GameSelection, lang: 'th' | 'en'): string {
  if (game.modelId === 'slot') {
    const info = SLOT_SCENARIO_LABELS[game.scenarioId];
    return lang === 'th' ? info.nameTh : info.nameEn;
  }
  const info = LOTTERY_SCENARIO_LABELS[game.scenarioId];
  const betInfo = LOTTERY_BET_LABELS[game.bet.type];
  const scenarioName = lang === 'th' ? info.nameTh : info.nameEn;
  const betName = lang === 'th' ? betInfo.nameTh : betInfo.nameEn;
  return `${scenarioName} · ${betName} (${game.bet.pick})`;
}

export default function PopulationPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const theme = useSettingsStore((s) => s.theme);
  const run = useSimulationStore((s) => s.run);

  const [game, setGame] = useState<GameSelection>({
    modelId: 'slot',
    scenarioId: 'slot-standard',
  });
  const [players, setPlayers] = useState<PlayerCountOption>(1_000);
  const [trialsInput, setTrialsInput] = useState<string>('1000');
  const [initialBalanceInput, setInitialBalanceInput] = useState<string>('1000');
  const [wagerInput, setWagerInput] = useState<string>('10');
  const [seed, setSeed] = useState<string>('mindslot-demo');
  const [stopWhenDepleted, setStopWhenDepleted] = useState<boolean>(true);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [completedRun, setCompletedRun] = useState<CompletedPopulationRun | null>(null);

  const isBusy = run.status === 'running' || run.status === 'paused';

  usePageTitle(msg('titles:population'));

  async function handleStart(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const parsedTrials = Number(trialsInput);
    const parsedInitialBalance = Number(initialBalanceInput);
    const parsedWager = Number(wagerInput);
    const trimmedSeed = seed.trim();

    if (!Number.isInteger(parsedTrials) || parsedTrials < 1 || parsedTrials > 1_000) {
      setValidationError(msg('population:trialsPerPlayerMustBeAWhole'));
      return;
    }

    if (
      !Number.isFinite(parsedInitialBalance) ||
      parsedInitialBalance < 1 ||
      parsedInitialBalance > 1_000_000
    ) {
      setValidationError(msg('population:initialBalanceMustBeBetween1And'));
      return;
    }

    if (!Number.isInteger(parsedWager) || parsedWager < 1 || parsedWager > 1_000) {
      setValidationError(msg('population:wagerPerTrialMustBeAWhole'));
      return;
    }

    if (trimmedSeed.length === 0 || trimmedSeed.length > 64) {
      setValidationError(msg('population:pleaseEnterASeedBetween1And'));
      return;
    }

    const candidateConfig: ExperimentConfig = {
      schemaVersion: 1,
      game,
      initialBalance: creditsToMinor(parsedInitialBalance),
      wager: creditsToMinor(parsedWager),
      trials: parsedTrials,
      seed: trimmedSeed,
      stop: {
        stopWhenDepleted,
      },
    };

    const validated = experimentConfigSchema.safeParse(candidateConfig);
    if (!validated.success) {
      setValidationError(msg('population:invalidConfigurationPleaseCheckTheSelected'));
      return;
    }

    const title = msg('population:populationPlayersTrials', {
      players: formatNumber(players, lang, 0),
      parsedTrials: formatNumber(parsedTrials, lang, 0),
    });

    const res = await simulationService.runPopulation(validated.data, players, { title });
    if (res) {
      setCompletedRun({
        summary: res.summary,
        config: validated.data,
        players,
      });
    }
  }

  const completedMetrics = useMemo(() => {
    if (!completedRun) return null;
    return computeTheoreticalMetrics(
      createModelForSelection(completedRun.config.game).distribution(),
    );
  }, [completedRun]);

  const palette = useMemo(
    () =>
      theme === 'dark'
        ? {
            gain: '#7FC8A9',
            loss: '#F08A8A',
            info: '#8FB8DE',
            gold: '#D4AF37',
            muted: '#C9B896',
            grid: '#49351C',
          }
        : {
            gain: '#1F6B4A',
            loss: '#A3262F',
            info: '#2A5D8F',
            gold: '#7A5A12',
            muted: '#6B5636',
            grid: '#D4AF37',
          },
    [theme],
  );

  const histogramChart = useMemo(() => {
    if (!completedRun) return null;
    const { histogram } = completedRun.summary;

    const labels = histogram.map((bin) => {
      const fromC = minorToCredits(bin.from);
      const toC = minorToCredits(bin.to);
      if (Math.abs(toC - fromC) < 1e-6) {
        return formatNumber(fromC, lang, 1);
      }
      return `${formatNumber(fromC, lang, 0)}..${formatNumber(toC, lang, 0)}`;
    });

    const data = histogram.map((bin) => {
      const midpoint = (bin.from + bin.to) / 2;
      const color =
        bin.from >= 0
          ? palette.gain
          : bin.to <= 0
            ? palette.loss
            : midpoint >= 0
              ? palette.gain
              : palette.loss;
      return {
        value: bin.count,
        itemStyle: { color },
      };
    });

    const option: EChartsCoreOption = {
      grid: { left: 56, right: 20, top: 24, bottom: 68 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const first = Array.isArray(params) ? params[0] : params;
          const idx =
            typeof first === 'object' && first !== null && 'dataIndex' in first
              ? Number((first as { dataIndex: number }).dataIndex)
              : 0;
          const bin = histogram[idx];
          if (!bin) return '';
          const fromLabel = formatSignedCreditValue(bin.from, lang, false);
          const toLabel = formatSignedCreditValue(bin.to, lang, false);
          const countLabel = formatNumber(bin.count, lang, 0);
          return msg('population:netRangeToCreditsBrPlayers', { fromLabel, toLabel, countLabel });
        },
      },
      xAxis: {
        type: 'category',
        data: labels,
        name: msg('population:netOutcomeVirtualCredits'),
        nameLocation: 'middle',
        nameGap: 50,
        axisLabel: {
          color: palette.muted,
          rotate: 35,
          fontSize: 10,
        },
        axisLine: { lineStyle: { color: palette.grid } },
      },
      yAxis: {
        type: 'value',
        name: msg('population:playersCount'),
        nameTextStyle: { color: palette.muted },
        axisLabel: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.45 } },
      },
      series: [
        {
          type: 'bar',
          name: msg('population:players'),
          data,
          barCategoryGap: '8%',
        },
      ],
    };

    const tableHeaders = [
      msg('population:netOutcomeRangeCredits'),
      msg('population:players2'),
      msg('population:share'),
    ];

    const tableRows = histogram.map((bin) => [
      `${formatSignedCreditValue(bin.from, lang, false)} – ${formatSignedCreditValue(bin.to, lang, false)}`,
      formatNumber(bin.count, lang, 0),
      formatPercent(
        completedRun.summary.players > 0 ? bin.count / completedRun.summary.players : 0,
        lang,
        1,
      ),
    ]);

    return { option, tableHeaders, tableRows };
  }, [completedRun, lang, palette, msg]);

  const samplePathsChart = useMemo(() => {
    if (!completedRun) return null;
    const { samplePaths } = completedRun.summary;
    const initialCredits = minorToCredits(completedRun.config.initialBalance);

    const series = samplePaths.map((path, index) => {
      const points: [number, number][] = [];
      if (path.length === 0 || path[0]!.trial !== 0) {
        points.push([0, initialCredits]);
      }
      for (const pt of path) {
        if (points.length < 101) {
          points.push([pt.trial, minorToCredits(pt.balance)]);
        }
      }
      const lastBalance =
        path.length > 0 ? path[path.length - 1]!.balance : completedRun.config.initialBalance;
      const endedAhead = lastBalance > completedRun.config.initialBalance;
      const endedBehind = lastBalance < completedRun.config.initialBalance;
      const strokeColor = endedAhead ? palette.gain : endedBehind ? palette.loss : palette.info;

      return {
        name: msg('population:player', { index: index + 1 }),
        type: 'line',
        data: points,
        showSymbol: false,
        smooth: false,
        lineStyle: {
          width: 1.5,
          opacity: 0.75,
          color: strokeColor,
        },
        emphasis: {
          lineStyle: { width: 2.5, opacity: 1 },
        },
        ...(index === 0
          ? {
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { color: palette.gold, type: 'dashed', width: 1.5 },
                label: {
                  color: palette.gold,
                  position: 'insideEndTop',
                  formatter: msg('population:initial', {
                    initialCredits: formatNumber(initialCredits, lang, 0),
                  }),
                },
                data: [{ yAxis: initialCredits }],
              },
            }
          : {}),
      };
    });

    const option: EChartsCoreOption = {
      grid: { left: 60, right: 24, top: 28, bottom: 52 },
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          if (typeof params !== 'object' || params === null) return '';
          const p = params as { seriesName?: string; value?: [number, number] };
          if (!Array.isArray(p.value)) return '';
          const [trial, balance] = p.value;
          return msg('population:brTrialBrVirtualBalanceCredits', {
            seriesName: p.seriesName ?? '',
            trial: formatNumber(trial, lang, 0),
            balance: formatNumber(balance, lang, 2),
          });
        },
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: completedRun.config.trials,
        name: msg('population:trialNumberTrials'),
        nameLocation: 'middle',
        nameGap: 32,
        axisLabel: { color: palette.muted },
        axisLine: { lineStyle: { color: palette.grid } },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.3 } },
      },
      yAxis: {
        type: 'value',
        name: msg('population:virtualBalanceCredits'),
        nameTextStyle: { color: palette.muted },
        axisLabel: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.45 } },
      },
      series,
    };

    const tableHeaders = [
      msg('population:samplePlayer'),
      msg('population:trialsRun'),
      msg('population:finalBalanceCredits'),
      msg('population:netOutcomeCredits'),
    ];

    const tableRows = samplePaths.map((path, index) => {
      const last = path[path.length - 1];
      const finalBalance = last ? last.balance : completedRun.config.initialBalance;
      const trialsRun = last ? last.trial : 0;
      const net = finalBalance - completedRun.config.initialBalance;
      return [
        msg('population:player', { index: index + 1 }),
        formatNumber(trialsRun, lang, 0),
        formatCredits(finalBalance, lang, { showUnit: false }),
        formatSignedCreditValue(net, lang, false),
      ];
    });

    return { option, tableHeaders, tableRows };
  }, [completedRun, lang, palette, msg]);

  const summary = completedRun?.summary ?? null;
  const moreThanHalfAhead = summary ? summary.aheadPlayers > summary.players / 2 : false;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
            {msg('population:populationSimulation')}
          </h1>
          <span className="inline-flex items-center rounded-full border border-ms-border bg-ms-surface px-3 py-1 text-xs font-medium text-ms-muted">
            {msg('population:hypotheticalScenarioNotBasedOnAReal')}
          </span>
        </div>
        <p className="max-w-3xl text-sm text-ms-muted">
          {msg('population:simulate100To10000IndependentPlayers')}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
        {/* Setup panel */}
        <section
          aria-label={msg('population:populationSimulationSetup')}
          className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
        >
          <h2 className="mb-4 flex items-center gap-2 font-heading text-lg font-semibold text-ms-gold">
            <Users className="size-5" aria-hidden="true" />
            <span>{msg('population:simulationSetup')}</span>
          </h2>

          <form onSubmit={handleStart} className="space-y-4">
            <ScenarioPicker value={game} onChange={setGame} allowModelSwitch disabled={isBusy} />

            <fieldset className="space-y-1.5">
              <legend className="text-xs font-medium text-ms-muted">
                {msg('population:numberOfPlayers')}
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {PLAYER_PRESETS.map((preset) => {
                  const selected = players === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={isBusy}
                      aria-pressed={selected}
                      onClick={() => setPlayers(preset)}
                      className={`min-h-[44px] rounded-lg border px-2 text-sm font-medium tabular-nums ${
                        selected
                          ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                          : 'border-ms-border-control bg-ms-bg text-ms-text'
                      }`}
                    >
                      {formatNumber(preset, lang, 0)}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="pop-trials-input"
                className="mb-1 block text-xs font-medium text-ms-muted"
              >
                {msg('population:trialsPerPlayer11000')}
              </label>
              <input
                id="pop-trials-input"
                type="number"
                min={1}
                max={1000}
                step={1}
                disabled={isBusy}
                value={trialsInput}
                onChange={(e) => setTrialsInput(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pop-balance-input"
                  className="mb-1 block text-xs font-medium text-ms-muted"
                >
                  {msg('population:initialVirtualBalance')}
                </label>
                <input
                  id="pop-balance-input"
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  disabled={isBusy}
                  value={initialBalanceInput}
                  onChange={(e) => setInitialBalanceInput(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                />
              </div>

              <div>
                <label
                  htmlFor="pop-wager-input"
                  className="mb-1 block text-xs font-medium text-ms-muted"
                >
                  {msg('population:wagerPerTrial')}
                </label>
                <input
                  id="pop-wager-input"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  disabled={isBusy}
                  value={wagerInput}
                  onChange={(e) => setWagerInput(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="pop-seed-input"
                className="mb-1 block text-xs font-medium text-ms-muted"
              >
                {msg('population:seedForReproducibleRuns')}
              </label>
              <div className="flex gap-2">
                <input
                  id="pop-seed-input"
                  type="text"
                  maxLength={64}
                  disabled={isBusy}
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                  className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setSeed(generateDefaultSeed())}
                  aria-label={msg('population:randomizeSeed')}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text"
                >
                  <Dices className="size-4" aria-hidden="true" />
                  <span>{msg('population:random')}</span>
                </button>
              </div>
            </div>

            <label
              htmlFor="pop-stop-depleted"
              className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-ms-border bg-ms-bg px-3 py-2 text-sm text-ms-text"
            >
              <input
                id="pop-stop-depleted"
                type="checkbox"
                disabled={isBusy}
                checked={stopWhenDepleted}
                onChange={(e) => setStopWhenDepleted(e.target.checked)}
                className="size-4 accent-[#D4AF37]"
              />
              <span>{msg('population:stopWhenBalanceCannotCoverTheNext')}</span>
            </label>

            {validationError && (
              <div
                role="alert"
                className="rounded-lg border border-ms-loss bg-ms-bg p-3 text-xs text-ms-loss"
              >
                {validationError}
              </div>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="btn-primary-gold inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-60"
            >
              <Play className="size-4" aria-hidden="true" />
              <span>{msg('population:startSimulation')}</span>
            </button>
          </form>

          <div className="mt-4">
            <RunControls />
          </div>
        </section>

        {/* Results panel */}
        <section aria-label={msg('population:populationSimulationResults')} className="space-y-6">
          {!summary || !completedRun || !completedMetrics ? (
            <div className="rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
              <p className="font-heading text-base font-semibold text-ms-gold">
                {msg('population:chooseAScenarioAndPressStartSimulation')}
              </p>
              <p className="mt-2 text-sm text-ms-muted">
                {msg('population:eachSimulatedPlayerReceivesAnIndependent')}
              </p>
            </div>
          ) : (
            <>
              {/* Assumptions banner */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4 text-xs text-ms-muted">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-ms-text">
                    {msg('population:assumptionsForThisRun')}
                  </strong>
                  <span>{msg('population:hypotheticalScenarioNotBasedOnAReal')}</span>
                </div>
                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                  <div>
                    <dt className="inline">{msg('population:scenario')}</dt>
                    <dd className="inline text-ms-text">
                      {describeScenario(completedRun.config.game, lang)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{msg('population:players3')}</dt>
                    <dd className="inline text-ms-text">
                      {formatNumber(completedRun.players, lang, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{msg('population:trialsPlayer')}</dt>
                    <dd className="inline text-ms-text">
                      {formatNumber(completedRun.config.trials, lang, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{msg('population:initial2')}</dt>
                    <dd className="inline text-ms-text">
                      {formatCredits(completedRun.config.initialBalance, lang)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{msg('population:wager')}</dt>
                    <dd className="inline text-ms-text">
                      {formatCredits(completedRun.config.wager, lang)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">RTP: </dt>
                    <dd className="inline text-ms-gold">
                      {formatPercent(completedMetrics.rtp, lang, 2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{msg('population:houseEdge')}</dt>
                    <dd className="inline text-ms-loss">
                      {formatPercent(completedMetrics.houseEdge, lang, 2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">Seed: </dt>
                    <dd className="inline text-ms-text">{completedRun.config.seed}</dd>
                  </div>
                </dl>
              </div>

              {/* Player outcome counts */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">{msg('population:finishedAhead')}</p>
                  <p className="mt-1 font-heading text-xl font-semibold text-ms-gain">
                    {formatNumber(summary.aheadPlayers, lang, 0)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {formatPercent(summary.aheadPlayers / summary.players, lang, 1)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">{msg('population:finishedEven')}</p>
                  <p className="mt-1 font-heading text-xl font-semibold text-ms-info">
                    {formatNumber(summary.evenPlayers, lang, 0)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {formatPercent(summary.evenPlayers / summary.players, lang, 1)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">{msg('population:finishedBehind')}</p>
                  <p className="mt-1 font-heading text-xl font-semibold text-ms-loss">
                    {formatNumber(summary.behindPlayers, lang, 0)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {formatPercent(summary.behindPlayers / summary.players, lang, 1)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">{msg('population:depletedBalance')}</p>
                  <p className="mt-1 font-heading text-xl font-semibold text-ms-loss">
                    {formatNumber(summary.depletedPlayers, lang, 0)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {formatPercent(summary.depletedPlayers / summary.players, lang, 1)}
                  </p>
                </div>
              </div>

              {/* Net stats & house profit */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">{msg('population:meanNetPerPlayer')}</p>
                  <p
                    className={`mt-1 font-heading text-lg font-semibold ${
                      summary.meanNet > 0
                        ? 'text-ms-gain'
                        : summary.meanNet < 0
                          ? 'text-ms-loss'
                          : 'text-ms-text'
                    }`}
                  >
                    {formatSignedCreditValue(summary.meanNet, lang)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {summary.meanNet > 0
                      ? msg('population:averageNetGain')
                      : summary.meanNet < 0
                        ? msg('population:averageNetLoss')
                        : msg('population:breakEven')}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">{msg('population:medianNetP50')}</p>
                  <p
                    className={`mt-1 font-heading text-lg font-semibold ${
                      summary.medianNet > 0
                        ? 'text-ms-gain'
                        : summary.medianNet < 0
                          ? 'text-ms-loss'
                          : 'text-ms-text'
                    }`}
                  >
                    {formatSignedCreditValue(summary.medianNet, lang)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {summary.medianNet > 0
                      ? msg('population:halfOfPlayersFinishedAboveThis')
                      : msg('population:halfOfPlayersFinishedAtOrBelow')}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">
                    {msg('population:totalHouseProfitSimulated')}
                  </p>
                  <p
                    className={`mt-1 font-heading text-lg font-semibold ${
                      summary.houseProfit > 0
                        ? 'text-ms-gold'
                        : summary.houseProfit < 0
                          ? 'text-ms-info'
                          : 'text-ms-text'
                    }`}
                  >
                    {formatCredits(summary.houseProfit, lang, { signed: true })}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {summary.houseProfit >= 0
                      ? msg('population:netPositiveForTheHouseInThis')
                      : msg('population:temporaryHouseDeficitFromShortRunVariance')}
                  </p>
                </div>
              </div>

              {/* Percentiles */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <h2 className="font-heading text-base font-semibold text-ms-gold">
                  {msg('population:netOutcomePercentiles')}
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {(['p5', 'p25', 'p50', 'p75', 'p95'] as const).map((key) => {
                    const value = summary.percentiles[key];
                    return (
                      <div
                        key={key}
                        className="rounded-lg border border-ms-border bg-ms-bg p-3 text-center tabular-nums"
                      >
                        <p className="text-xs font-medium uppercase text-ms-muted">{key}</p>
                        <p
                          className={`mt-1 text-sm font-semibold ${
                            value > 0 ? 'text-ms-gain' : value < 0 ? 'text-ms-loss' : 'text-ms-text'
                          }`}
                        >
                          {formatSignedCreditValue(value, lang, false)}
                        </p>
                        <p className="text-[11px] text-ms-muted">{msg('population:credits')}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic explanation from actual result (Section 11.7) */}
              <article className="surface-accent rounded-xl border border-ms-border p-4 sm:p-5">
                <h2 className="font-heading text-base font-semibold text-ms-gold-highlight">
                  {msg('population:whatThisResultShows')}
                </h2>
                <div className="mt-2 space-y-2 text-sm leading-relaxed text-ms-text">
                  {moreThanHalfAhead ? (
                    <p>
                      {msg('population:inThisShortRunMoreThanHalf', {
                        aheadPlayers: formatNumber(summary.aheadPlayers, lang, 0),
                        players: formatNumber(summary.players, lang, 0),
                        aheadPlayers2: formatPercent(
                          summary.aheadPlayers / summary.players,
                          lang,
                          1,
                        ),
                        behindPlayers: formatNumber(summary.behindPlayers, lang, 0),
                        behindPlayers2: formatPercent(
                          summary.behindPlayers / summary.players,
                          lang,
                          1,
                        ),
                      })}
                    </p>
                  ) : (
                    <p>
                      {msg('population:inThisRunOfPlayersFinishedBehind', {
                        behindPlayers: formatNumber(summary.behindPlayers, lang, 0),
                        players: formatNumber(summary.players, lang, 0),
                        behindPlayers2: formatPercent(
                          summary.behindPlayers / summary.players,
                          lang,
                          1,
                        ),
                        depletedPlayers: formatNumber(summary.depletedPlayers, lang, 0),
                        depletedPlayers2: formatPercent(
                          summary.depletedPlayers / summary.players,
                          lang,
                          1,
                        ),
                        aheadPlayers: formatNumber(summary.aheadPlayers, lang, 0),
                        aheadPlayers2: formatPercent(
                          summary.aheadPlayers / summary.players,
                          lang,
                          1,
                        ),
                      })}
                    </p>
                  )}
                  <p>{msg('population:inEverydayLifeThePlayersWhoFinish')}</p>
                </div>
              </article>

              {/* Histogram Chart */}
              {histogramChart && (
                <Chart
                  title={msg('population:distributionOfPlayerNetOutcomes')}
                  summary={msg('population:histogramOfNetOutcomesAcrossPlayersBins', {
                    histogramTotal: summary.histogram.length,
                    players: formatNumber(summary.players, lang, 0),
                    meanNet: formatSignedCreditValue(summary.meanNet, lang),
                    medianNet: formatSignedCreditValue(summary.medianNet, lang),
                  })}
                  option={histogramChart.option}
                  height={300}
                  tableHeaders={histogramChart.tableHeaders}
                  tableRows={histogramChart.tableRows}
                />
              )}

              {/* Sample Balance Paths Chart */}
              {samplePathsChart && (
                <Chart
                  title={msg('population:sampleBalancePathsFirstPlayers', {
                    samplePathsTotal: summary.samplePaths.length,
                  })}
                  summary={msg('population:virtualBalanceTrajectoriesOverTrialsForThe', {
                    samplePathsTotal: summary.samplePaths.length,
                    initialBalance: formatCredits(completedRun.config.initialBalance, lang),
                  })}
                  option={samplePathsChart.option}
                  height={320}
                  tableHeaders={samplePathsChart.tableHeaders}
                  tableRows={samplePathsChart.tableRows}
                />
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
