import { useEffect, useMemo, useState } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import { Dices, Play, Users } from 'lucide-react';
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

function formatSignedCreditValue(
  minor: number,
  lang: 'th' | 'en',
  showUnit = true,
): string {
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

  useEffect(() => {
    document.title =
      lang === 'th'
        ? 'จำลองผู้เล่นจำนวนมาก — MindsLot888'
        : 'Population Simulation — MindsLot888';
  }, [lang]);

  async function handleStart(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const parsedTrials = Number(trialsInput);
    const parsedInitialBalance = Number(initialBalanceInput);
    const parsedWager = Number(wagerInput);
    const trimmedSeed = seed.trim();

    if (!Number.isInteger(parsedTrials) || parsedTrials < 1 || parsedTrials > 1_000) {
      setValidationError(
        lang === 'th'
          ? 'จำนวนรอบต่อผู้เล่นต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 1,000'
          : 'Trials per player must be a whole number between 1 and 1,000.',
      );
      return;
    }

    if (
      !Number.isFinite(parsedInitialBalance) ||
      parsedInitialBalance < 1 ||
      parsedInitialBalance > 1_000_000
    ) {
      setValidationError(
        lang === 'th'
          ? 'ยอดเครดิตเริ่มต้นต้องอยู่ระหว่าง 1 ถึง 1,000,000 เครดิตจำลอง'
          : 'Initial balance must be between 1 and 1,000,000 virtual credits.',
      );
      return;
    }

    if (!Number.isInteger(parsedWager) || parsedWager < 1 || parsedWager > 1_000) {
      setValidationError(
        lang === 'th'
          ? 'เครดิตต่อรอบต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 1,000 เครดิตจำลอง'
          : 'Wager per trial must be a whole number between 1 and 1,000 virtual credits.',
      );
      return;
    }

    if (trimmedSeed.length === 0 || trimmedSeed.length > 64) {
      setValidationError(
        lang === 'th'
          ? 'กรุณาระบุ Seed ความยาว 1 ถึง 64 ตัวอักษร'
          : 'Please enter a seed between 1 and 64 characters.',
      );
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
      setValidationError(
        lang === 'th'
          ? 'การตั้งค่าไม่ถูกต้อง กรุณาตรวจสอบเลขที่เลือกหรือค่าพารามิเตอร์อีกครั้ง'
          : 'Invalid configuration. Please check the selected lottery number or inputs.',
      );
      return;
    }

    const title =
      lang === 'th'
        ? `จำลองผู้เล่น ${formatNumber(players, lang, 0)} คน × ${formatNumber(parsedTrials, lang, 0)} รอบ`
        : `Population ${formatNumber(players, lang, 0)} players × ${formatNumber(parsedTrials, lang, 0)} trials`;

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
          return lang === 'th'
            ? `ช่วงผลสุทธิ: ${fromLabel} ถึง ${toLabel} เครดิตจำลอง<br/>จำนวนผู้เล่น: ${countLabel} คน`
            : `Net range: ${fromLabel} to ${toLabel} credits<br/>Players: ${countLabel}`;
        },
      },
      xAxis: {
        type: 'category',
        data: labels,
        name: lang === 'th' ? 'ผลสุทธิ (เครดิตจำลอง)' : 'Net outcome (virtual credits)',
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
        name: lang === 'th' ? 'จำนวนผู้เล่น (คน)' : 'Players (count)',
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
        ? ['ช่วงผลสุทธิ (เครดิตจำลอง)', 'จำนวนผู้เล่น (คน)', 'สัดส่วน']
        : ['Net outcome range (credits)', 'Players', 'Share'];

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
  }, [completedRun, lang, palette]);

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
      const strokeColor = endedAhead
        ? palette.gain
        : endedBehind
          ? palette.loss
          : palette.info;

      return {
        name: lang === 'th' ? `ผู้เล่น #${index + 1}` : `Player #${index + 1}`,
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
                  formatter:
                    lang === 'th'
                      ? `ยอดเริ่มต้น (${formatNumber(initialCredits, lang, 0)})`
                      : `Initial (${formatNumber(initialCredits, lang, 0)})`,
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
          return lang === 'th'
            ? `${p.seriesName ?? ''}<br/>รอบที่: ${formatNumber(trial, lang, 0)}<br/>ยอดเครดิตจำลอง: ${formatNumber(balance, lang, 2)}`
            : `${p.seriesName ?? ''}<br/>Trial: ${formatNumber(trial, lang, 0)}<br/>Virtual balance: ${formatNumber(balance, lang, 2)} credits`;
        },
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: completedRun.config.trials,
        name: lang === 'th' ? 'จำนวนรอบที่เล่น (รอบ)' : 'Trial number (trials)',
        nameLocation: 'middle',
        nameGap: 32,
        axisLabel: { color: palette.muted },
        axisLine: { lineStyle: { color: palette.grid } },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.3 } },
      },
      yAxis: {
        type: 'value',
        name: lang === 'th' ? 'ยอดเครดิตจำลอง (เครดิต)' : 'Virtual balance (credits)',
        nameTextStyle: { color: palette.muted },
        axisLabel: { color: palette.muted },
        splitLine: { lineStyle: { color: palette.grid, opacity: 0.45 } },
      },
      series,
    };

    const tableHeaders =
      lang === 'th'
        ? ['ผู้เล่นตัวอย่าง', 'จำนวนรอบที่เล่น', 'ยอดคงเหลือสุดท้าย (เครดิต)', 'ผลสุทธิ (เครดิต)']
        : ['Sample player', 'Trials run', 'Final balance (credits)', 'Net outcome (credits)'];

    const tableRows = samplePaths.map((path, index) => {
      const last = path[path.length - 1];
      const finalBalance = last ? last.balance : completedRun.config.initialBalance;
      const trialsRun = last ? last.trial : 0;
      const net = finalBalance - completedRun.config.initialBalance;
      return [
        lang === 'th' ? `ผู้เล่น #${index + 1}` : `Player #${index + 1}`,
        formatNumber(trialsRun, lang, 0),
        formatCredits(finalBalance, lang, { showUnit: false }),
        formatSignedCreditValue(net, lang, false),
      ];
    });

    return { option, tableHeaders, tableRows };
  }, [completedRun, lang, palette]);

  const summary = completedRun?.summary ?? null;
  const moreThanHalfAhead = summary ? summary.aheadPlayers > summary.players / 2 : false;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
            {lang === 'th' ? 'จำลองผู้เล่นจำนวนมาก' : 'Population Simulation'}
          </h1>
          <span className="inline-flex items-center rounded-full border border-ms-border bg-ms-surface px-3 py-1 text-xs font-medium text-ms-muted">
            {lang === 'th'
              ? 'สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง'
              : 'Hypothetical scenario. Not based on a real website.'}
          </span>
        </div>
        <p className="max-w-3xl text-sm text-ms-muted">
          {lang === 'th'
            ? 'จำลองผู้เล่นอิสระ 100 ถึง 10,000 คนภายใต้กติกาเดียวกัน เพื่อดูว่ามีกี่คนที่จบด้วยกำไรสุทธิ กี่คนที่ขาดทุนหรือเครดิตหมด และยอดกำไรรวมของเจ้ามือเป็นอย่างไร'
            : 'Simulate 100 to 10,000 independent players under the same rules to see how many finish ahead, finish behind, or run out of credits, alongside total house profit.'}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
        {/* Setup panel */}
        <section
          aria-label={lang === 'th' ? 'ตั้งค่าการจำลองผู้เล่นจำนวนมาก' : 'Population simulation setup'}
          className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
        >
          <h2 className="mb-4 flex items-center gap-2 font-heading text-lg font-semibold text-ms-gold">
            <Users className="size-5" aria-hidden="true" />
            <span>{lang === 'th' ? 'ตั้งค่าการจำลอง' : 'Simulation setup'}</span>
          </h2>

          <form onSubmit={handleStart} className="space-y-4">
            <ScenarioPicker
              value={game}
              onChange={setGame}
              allowModelSwitch
              disabled={isBusy}
            />

            <fieldset className="space-y-1.5">
              <legend className="text-xs font-medium text-ms-muted">
                {lang === 'th' ? 'จำนวนผู้เล่น (คน)' : 'Number of players'}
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
                {lang === 'th' ? 'จำนวนรอบต่อผู้เล่น (1 – 1,000)' : 'Trials per player (1 – 1,000)'}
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
                  {lang === 'th' ? 'ยอดเครดิตจำลองเริ่มต้น' : 'Initial virtual balance'}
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
                  {lang === 'th' ? 'เครดิตต่อรอบ' : 'Wager per trial'}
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
                {lang === 'th' ? 'Seed (ใช้ทำซ้ำผลเดิมได้)' : 'Seed (for reproducible runs)'}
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
                  aria-label={lang === 'th' ? 'สุ่ม Seed ใหม่' : 'Randomize seed'}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text"
                >
                  <Dices className="size-4" aria-hidden="true" />
                  <span>{lang === 'th' ? 'สุ่ม' : 'Random'}</span>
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
              <span>
                {lang === 'th'
                  ? 'หยุดเมื่อยอดเครดิตจำลองไม่พอลงรอบถัดไป'
                  : 'Stop when balance cannot cover the next wager'}
              </span>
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
              <span>{lang === 'th' ? 'เริ่มการจำลอง' : 'Start simulation'}</span>
            </button>
          </form>

          <div className="mt-4">
            <RunControls />
          </div>
        </section>

        {/* Results panel */}
        <section
          aria-label={lang === 'th' ? 'ผลลัพธ์การจำลองผู้เล่นจำนวนมาก' : 'Population simulation results'}
          className="space-y-6"
        >
          {!summary || !completedRun || !completedMetrics ? (
            <div className="rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
              <p className="font-heading text-base font-semibold text-ms-gold">
                {lang === 'th'
                  ? 'เลือกสถานการณ์และกด "เริ่มการจำลอง"'
                  : 'Choose a scenario and press "Start simulation"'}
              </p>
              <p className="mt-2 text-sm text-ms-muted">
                {lang === 'th'
                  ? 'ผู้เล่นแต่ละคนจะใช้สายการสุ่มอิสระจาก Seed เดียวกัน เพื่อให้ตรวจสอบและทำซ้ำได้ทุกครั้ง'
                  : 'Each simulated player receives an independent random stream derived from the same seed so every run is reproducible.'}
              </p>
            </div>
          ) : (
            <>
              {/* Assumptions banner */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4 text-xs text-ms-muted">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-ms-text">
                    {lang === 'th' ? 'สมมติฐานของรอบจำลองนี้' : 'Assumptions for this run'}
                  </strong>
                  <span>
                    {lang === 'th'
                      ? 'สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง'
                      : 'Hypothetical scenario. Not based on a real website.'}
                  </span>
                </div>
                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                  <div>
                    <dt className="inline">{lang === 'th' ? 'เกม: ' : 'Scenario: '}</dt>
                    <dd className="inline text-ms-text">
                      {describeScenario(completedRun.config.game, lang)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{lang === 'th' ? 'ผู้เล่น: ' : 'Players: '}</dt>
                    <dd className="inline text-ms-text">
                      {formatNumber(completedRun.players, lang, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{lang === 'th' ? 'รอบ/คน: ' : 'Trials/player: '}</dt>
                    <dd className="inline text-ms-text">
                      {formatNumber(completedRun.config.trials, lang, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{lang === 'th' ? 'เริ่มต้น: ' : 'Initial: '}</dt>
                    <dd className="inline text-ms-text">
                      {formatCredits(completedRun.config.initialBalance, lang)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">{lang === 'th' ? 'ต่อรอบ: ' : 'Wager: '}</dt>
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
                    <dt className="inline">
                      {lang === 'th' ? 'ความได้เปรียบของเจ้ามือ: ' : 'House edge: '}
                    </dt>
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
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'จบด้วยกำไรสุทธิ' : 'Finished ahead'}
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold text-ms-gain">
                    {formatNumber(summary.aheadPlayers, lang, 0)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {formatPercent(summary.aheadPlayers / summary.players, lang, 1)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'จบเท่าทุน' : 'Finished even'}
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold text-ms-info">
                    {formatNumber(summary.evenPlayers, lang, 0)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {formatPercent(summary.evenPlayers / summary.players, lang, 1)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'จบด้วยขาดทุนสุทธิ' : 'Finished behind'}
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold text-ms-loss">
                    {formatNumber(summary.behindPlayers, lang, 0)}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {formatPercent(summary.behindPlayers / summary.players, lang, 1)}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'เครดิตจำลองหมด' : 'Depleted balance'}
                  </p>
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
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ผลสุทธิเฉลี่ยต่อคน' : 'Mean net per player'}
                  </p>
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
                      ? lang === 'th'
                        ? 'กำไรสุทธิเฉลี่ย'
                        : 'Average net gain'
                      : summary.meanNet < 0
                        ? lang === 'th'
                          ? 'ขาดทุนสุทธิเฉลี่ย'
                          : 'Average net loss'
                        : lang === 'th'
                          ? 'เท่าทุน'
                          : 'Break even'}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'ค่ามัธยฐานผลสุทธิ (p50)' : 'Median net (p50)'}
                  </p>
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
                      ? lang === 'th'
                        ? 'ผู้เล่นกึ่งหนึ่งได้มากกว่านี้'
                        : 'Half of players finished above this'
                      : lang === 'th'
                        ? 'ผู้เล่นกึ่งหนึ่งขาดทุนเท่านี้หรือมากกว่า'
                        : 'Half of players finished at or below this'}
                  </p>
                </div>

                <div className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums">
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? 'กำไรรวมของเจ้ามือ (จำลอง)' : 'Total house profit (simulated)'}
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
                      ? lang === 'th'
                        ? 'เจ้ามือได้เปรียบสุทธิในรอบนี้'
                        : 'Net positive for the house in this run'
                      : lang === 'th'
                        ? 'เจ้ามือติดลบชั่วคราวจากความผันผวนระยะสั้น'
                        : 'Temporary house deficit from short-run variance'}
                  </p>
                </div>
              </div>

              {/* Percentiles */}
              <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
                <h2 className="font-heading text-base font-semibold text-ms-gold">
                  {lang === 'th' ? 'เปอร์เซ็นไทล์ของผลสุทธิผู้เล่น' : 'Net outcome percentiles'}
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
                            value > 0
                              ? 'text-ms-gain'
                              : value < 0
                                ? 'text-ms-loss'
                                : 'text-ms-text'
                          }`}
                        >
                          {formatSignedCreditValue(value, lang, false)}
                        </p>
                        <p className="text-[11px] text-ms-muted">
                          {lang === 'th' ? 'เครดิต' : 'credits'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic explanation from actual result (Section 11.7) */}
              <article className="surface-accent rounded-xl border border-ms-border p-4 sm:p-5">
                <h2 className="font-heading text-base font-semibold text-ms-gold-highlight">
                  {lang === 'th' ? 'สิ่งที่ผลลัพธ์นี้บอกเรา' : 'What this result shows'}
                </h2>
                <div className="mt-2 space-y-2 text-sm leading-relaxed text-ms-text">
                  {moreThanHalfAhead ? (
                    <p>
                      {lang === 'th'
                        ? `ในการจำลองระยะสั้นครั้งนี้ มีผู้เล่นมากกว่าครึ่ง (${formatNumber(summary.aheadPlayers, lang, 0)} จาก ${formatNumber(summary.players, lang, 0)} คน หรือ ${formatPercent(summary.aheadPlayers / summary.players, lang, 1)}) จบด้วยกำไรสุทธิจากความบังเอิญ ขณะที่ ${formatNumber(summary.behindPlayers, lang, 0)} คน (${formatPercent(summary.behindPlayers / summary.players, lang, 1)}) จบด้วยขาดทุนสุทธิ การที่ผู้เล่นจำนวนมากมีกำไรในจำนวนรอบน้อย ๆ เกิดขึ้นได้ตามความน่าจะเป็น โดยเฉพาะในเกมที่รางวัลใหญ่เกิดน้อยแต่จ่ายสูงเมื่อถูก`
                        : `In this short run, more than half of the players (${formatNumber(summary.aheadPlayers, lang, 0)} of ${formatNumber(summary.players, lang, 0)}, or ${formatPercent(summary.aheadPlayers / summary.players, lang, 1)}) finished ahead by chance, while ${formatNumber(summary.behindPlayers, lang, 0)} (${formatPercent(summary.behindPlayers / summary.players, lang, 1)}) finished behind. Seeing many players ahead in a small number of trials can happen by chance, especially in high-payout settings.`}
                    </p>
                  ) : (
                    <p>
                      {lang === 'th'
                        ? `ในการจำลองครั้งนี้ ผู้เล่น ${formatNumber(summary.behindPlayers, lang, 0)} จาก ${formatNumber(summary.players, lang, 0)} คน (${formatPercent(summary.behindPlayers / summary.players, lang, 1)}) จบด้วยขาดทุนสุทธิ และ ${formatNumber(summary.depletedPlayers, lang, 0)} คน (${formatPercent(summary.depletedPlayers / summary.players, lang, 1)}) เครดิตจำลองหมด อย่างไรก็ตาม ยังมีผู้เล่น ${formatNumber(summary.aheadPlayers, lang, 0)} คน (${formatPercent(summary.aheadPlayers / summary.players, lang, 1)}) ที่จบด้วยกำไรสุทธิจากความบังเอิญ`
                        : `In this run, ${formatNumber(summary.behindPlayers, lang, 0)} of ${formatNumber(summary.players, lang, 0)} players (${formatPercent(summary.behindPlayers / summary.players, lang, 1)}) finished behind and ${formatNumber(summary.depletedPlayers, lang, 0)} (${formatPercent(summary.depletedPlayers / summary.players, lang, 1)}) ran out of virtual credits. Even so, ${formatNumber(summary.aheadPlayers, lang, 0)} players (${formatPercent(summary.aheadPlayers / summary.players, lang, 1)}) still finished ahead by chance.`}
                    </p>
                  )}
                  <p>
                    {lang === 'th'
                      ? 'ในชีวิตจริง คนที่จบด้วยกำไรมักเป็นกลุ่มที่ถูกพูดถึงหรือแชร์เรื่องราวมากที่สุด ทำให้เรามองเห็นผู้ชนะได้ชัดกว่าผู้ที่ขาดทุน (อคติจากการมองเห็นเฉพาะผู้รอด) ทั้งที่ความได้เปรียบของเจ้ามือตามทฤษฎีเป็นบวกในทุกสถานการณ์ และกำไรคาดหมายของเจ้ามือจะเพิ่มขึ้นตามยอดเครดิตที่ถูกวางเดิมพันรวมทั้งหมด'
                      : 'In everyday life, the players who finish ahead by chance are the people others hear about most often (survivorship visibility), while losses stay quiet. Across every scenario here, the expected house profit is positive and grows directly with the total amount wagered.'}
                  </p>
                </div>
              </article>

              {/* Histogram Chart */}
              {histogramChart && (
                <Chart
                  title={
                    lang === 'th'
                      ? 'การกระจายผลสุทธิของผู้เล่นทั้งหมด'
                      : 'Distribution of player net outcomes'
                  }
                  summary={
                    lang === 'th'
                      ? `ฮิสโตแกรมแสดงจำนวนผู้เล่นในแต่ละช่วงผลสุทธิ (${summary.histogram.length} ช่วง) จากผู้เล่นทั้งหมด ${formatNumber(summary.players, lang, 0)} คน ค่าเฉลี่ย ${formatSignedCreditValue(summary.meanNet, lang)} ค่ามัธยฐาน ${formatSignedCreditValue(summary.medianNet, lang)}`
                      : `Histogram of net outcomes across ${formatNumber(summary.players, lang, 0)} players (${summary.histogram.length} bins). Mean net ${formatSignedCreditValue(summary.meanNet, lang)}, median net ${formatSignedCreditValue(summary.medianNet, lang)}.`
                  }
                  option={histogramChart.option}
                  height={300}
                  tableHeaders={histogramChart.tableHeaders}
                  tableRows={histogramChart.tableRows}
                />
              )}

              {/* Sample Balance Paths Chart */}
              {samplePathsChart && (
                <Chart
                  title={
                    lang === 'th'
                      ? `เส้นทางยอดเครดิตจำลองของผู้เล่นตัวอย่าง ${summary.samplePaths.length} คนแรก`
                      : `Sample balance paths (first ${summary.samplePaths.length} players)`
                  }
                  summary={
                    lang === 'th'
                      ? `เส้นกราฟแสดงยอดเครดิตจำลองตามจำนวนรอบของผู้เล่น ${summary.samplePaths.length} คนแรก เทียบกับเส้นประยอดเริ่มต้น ${formatCredits(completedRun.config.initialBalance, lang)}`
                      : `Virtual balance trajectories over trials for the first ${summary.samplePaths.length} players, compared against the dashed initial balance line at ${formatCredits(completedRun.config.initialBalance, lang)}.`
                  }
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
