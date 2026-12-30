import { useEffect, useMemo, useState } from 'react';
import { Dices, Play } from 'lucide-react';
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
import {
  creditsToMinor,
  formatCredits,
  formatNumber,
  formatPercent,
} from '@/shared/utils/format';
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

type ViewMode = 'scale' | 'compare' | 'bankroll';

const SCALE_TRIAL_SIZES = [100, 10_000, 1_000_000] as const;
const COMPARE_TRIAL_OPTIONS = [10_000, 100_000, 1_000_000] as const;
const BANKROLL_TRIAL_OPTIONS = [1_000, 10_000, 100_000, 1_000_000] as const;

const MEASUREMENT_INITIAL_BALANCE_CREDITS = 1_000;

function validateLotteryBet(bet: LotteryBet, lang: 'th' | 'en'): string | null {
  if (bet.type === 'twoDigit' && !/^\d{2}$/.test(bet.pick)) {
    return lang === 'th' ? 'กรุณากรอกเลขท้าย 2 หลัก (00-99)' : 'Enter 2 digits (00-99).';
  }
  if (bet.type === 'threeStraight' && !/^\d{3}$/.test(bet.pick)) {
    return lang === 'th' ? 'กรุณากรอกเลข 3 หลัก (000-999)' : 'Enter 3 digits (000-999).';
  }
  if (bet.type === 'threeAnyOrder') {
    if (!/^\d{3}$/.test(bet.pick) || new Set(bet.pick.split('')).size !== 3) {
      return lang === 'th'
        ? 'เลข 3 ตัวโต๊ดต้องเป็นเลข 3 หลักที่ไม่ซ้ำกัน (เช่น 123)'
        : '3-digit any-order pick must have 3 distinct digits (e.g. 123).';
    }
  }
  if (bet.type === 'runDigit' && !/^\d$/.test(bet.pick)) {
    return lang === 'th' ? 'กรุณากรอกเลข 1 หลัก (0-9)' : 'Enter 1 digit (0-9).';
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

  useEffect(() => {
    document.title =
      lang === 'th' ? 'การจำลองระยะยาว — MindsLot888' : 'Long-Term Simulation — MindsLot888';
  }, [lang]);

  function validateCommonInputs(): { trimmedSeed: string; wagerMinor: number } | null {
    const trimmedSeed = seed.trim();
    if (trimmedSeed.length === 0 || trimmedSeed.length > 64) {
      setFormError(
        lang === 'th'
          ? 'กรุณากรอกค่า Seed ความยาว 1 ถึง 64 ตัวอักษร'
          : 'Seed must be between 1 and 64 characters.',
      );
      return null;
    }
    if (!Number.isInteger(wagerCredits) || wagerCredits < 1 || wagerCredits > 1_000) {
      setFormError(
        lang === 'th'
          ? 'เครดิตต่อรอบต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 1,000 เครดิตจำลอง'
          : 'Wager per trial must be a whole number between 1 and 1,000 credits.',
      );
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
      label:
        lang === 'th'
          ? `${formatNumber(trials, lang, 0)} รอบ`
          : `${formatNumber(trials, lang, 0)} trials`,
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

    const title =
      lang === 'th'
        ? `ระยะยาว (100 / 10,000 / 1,000,000): ${getSelectionLabel(scaleGame, 'th')}`
        : `Scale convergence (100 / 10k / 1M): ${getSelectionLabel(scaleGame, 'en')}`;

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
        setFormError(
          lang === 'th'
            ? 'กรุณาเลือกสถานการณ์สล็อต 2 ถึง 4 แบบ'
            : 'Select between 2 and 4 slot scenarios.',
        );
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
        setFormError(
          lang === 'th'
            ? 'กรุณาเลือกตารางหวยอย่างน้อย 2 แบบ'
            : 'Select at least 2 lottery scenarios.',
        );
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

    const title =
      lang === 'th'
        ? `เปรียบเทียบ ${arms.length} สถานการณ์ (${formatNumber(compareTrials, 'th', 0)} รอบ)`
        : `Scenario comparison (${arms.length} scenarios, ${formatNumber(compareTrials, 'en', 0)} trials)`;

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
      setFormError(
        lang === 'th'
          ? 'เครดิตเริ่มต้นต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 1,000,000 เครดิตจำลอง'
          : 'Initial balance must be a whole number between 1 and 1,000,000 credits.',
      );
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

    const title =
      lang === 'th'
        ? `ทดสอบงบหมด: ${getSelectionLabel(bankrollGame, 'th')}`
        : `Bankroll depletion: ${getSelectionLabel(bankrollGame, 'en')}`;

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
            {lang === 'th'
              ? 'สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง'
              : 'Hypothetical scenario. Not based on a real website.'}
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
          {lang === 'th' ? 'การจำลองระยะยาว' : 'Long-Term Simulation'}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ms-text">
          {lang === 'th'
            ? 'ยิ่งจำนวนรอบมากขึ้น อัตราผลตอบแทนที่เกิดขึ้นจริง (Observed RTP) จะเข้าใกล้อัตราผลตอบแทนตามทฤษฎี (Theoretical RTP) มากขึ้นเรื่อยๆ ในขณะที่ยอดขาดทุนสุทธิสะสมตามค่าคาดหมายจะเพิ่มขึ้นตามจำนวนรอบที่เล่น'
            : 'A longer run brings the observed RTP closer to the theoretical RTP, while the expected total net loss grows with every trial wagered.'}
        </p>
      </header>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label={lang === 'th' ? 'โหมดการจำลองระยะยาว' : 'Long-term simulation views'}
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {(
          [
            {
              id: 'scale',
              th: '1. เทียบขนาดรอบ (100 / 10,000 / 1,000,000)',
              en: '1. Scale convergence (100 / 10k / 1M)',
            },
            {
              id: 'compare',
              th: '2. เปรียบเทียบหลายสถานการณ์ (Seed เดียวกัน)',
              en: '2. Compare scenarios (same seed)',
            },
            {
              id: 'bankroll',
              th: '3. ทดสอบเครดิตจำกัดจนหมดงบ',
              en: '3. Bankroll depletion view',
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
        <section className="space-y-6" aria-label={lang === 'th' ? 'เทียบขนาดรอบ' : 'Scale convergence'}>
          <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-ms-gold">
                {lang === 'th'
                  ? 'ตั้งค่าการจำลอง 100 vs 10,000 vs 1,000,000 รอบ'
                  : 'Configure 100 vs 10,000 vs 1,000,000 trials'}
              </h2>
              <span className="rounded-md border border-ms-border bg-ms-bg px-2.5 py-1 text-xs text-ms-muted">
                {lang === 'th'
                  ? 'ไม่จำกัดเครดิต ใช้เพื่อวัดผล'
                  : 'Unlimited credit, for measurement'}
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
                    {lang === 'th'
                      ? 'เครดิตต่อรอบ (เครดิตจำลอง)'
                      : 'Wager per trial (credits)'}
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
                    {lang === 'th' ? 'ค่าตั้งต้นการสุ่ม (Seed)' : 'Random seed'}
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
                      aria-label={lang === 'th' ? 'สุ่ม Seed ใหม่' : 'Randomize seed'}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                    >
                      <Dices className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-ms-border bg-ms-bg p-3 text-xs text-ms-muted">
                  {lang === 'th'
                    ? 'ข้อสมมติฐาน: ใช้ค่า Seed เดียวกันสำหรับ 100, 10,000 และ 1,000,000 รอบ โดยไม่หยุดเมื่อเครดิตหมด เพื่อให้เห็นการลู่เข้าของ RTP ตามกฎของจำนวนมาก'
                    : 'Assumptions: Uses the same seed across 100, 10,000, and 1,000,000 trials with unlimited credit so RTP convergence is not cut short by depletion.'}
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
                <span>
                  {lang === 'th'
                    ? 'เริ่มการจำลอง (100 / 10,000 / 1,000,000 รอบ)'
                    : 'Start simulation (100 / 10,000 / 1,000,000 trials)'}
                </span>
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
                  const expectedNetMinor = Math.round(
                    -s.totalWagered * scaleTheory.houseEdge,
                  );

                  return (
                    <article
                      key={arm.config.trials}
                      className="rounded-xl border border-ms-border bg-ms-surface p-4 tabular-nums"
                    >
                      <h3 className="font-heading text-base font-semibold text-ms-gold">
                        {arm.label}
                      </h3>
                      <p className="mt-0.5 text-xs text-ms-muted">
                        {lang === 'th'
                          ? 'ไม่จำกัดเครดิต ใช้เพื่อวัดผล'
                          : 'Unlimited credit, for measurement'}
                      </p>

                      <dl className="mt-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">
                            {lang === 'th' ? 'RTP ที่เกิดขึ้นจริง' : 'Observed RTP'}
                          </dt>
                          <dd className="font-semibold text-ms-text">
                            {s.observedRtp === null
                              ? '—'
                              : formatPercent(s.observedRtp, lang, 2)}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">
                            {lang === 'th' ? 'ต่างจากทฤษฎี' : 'Diff vs theory'}
                          </dt>
                          <dd className="font-medium text-ms-muted">
                            {rtpDiff === null
                              ? '—'
                              : `${rtpDiff > 0 ? '+' : ''}${formatNumber(rtpDiff, lang, 2, 2)}%`}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">
                            {lang === 'th' ? 'เครดิตที่ลงรวม' : 'Total wagered'}
                          </dt>
                          <dd className="text-ms-text">{formatCredits(s.totalWagered, lang)}</dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-ms-muted">
                            {lang === 'th' ? 'เครดิตที่ได้คืนรวม' : 'Total paid'}
                          </dt>
                          <dd className="text-ms-text">{formatCredits(s.totalPaid, lang)}</dd>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-ms-border pt-2">
                          <dt className="text-ms-muted">
                            {netIsLoss
                              ? lang === 'th'
                                ? 'ขาดทุนสุทธิ'
                                : 'Net loss'
                              : netIsGain
                                ? lang === 'th'
                                  ? 'กำไรสุทธิ'
                                  : 'Net gain'
                                : lang === 'th'
                                  ? 'เท่าทุน'
                                  : 'Break even'}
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
                          <dt className="text-ms-muted">
                            {lang === 'th' ? 'ผลสุทธิคาดหมาย' : 'Expected net'}
                          </dt>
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
                  {lang === 'th' ? 'สิ่งที่ควรสังเกต' : 'What to notice'}
                </p>
                <p className="mt-1 leading-relaxed text-[#FFF4DC]">
                  {lang === 'th'
                    ? `ที่ 100 รอบ RTP ที่เกิดขึ้นจริงอาจแกว่งสูงหรือต่ำกว่าทฤษฎี (${formatPercent(
                        scaleTheory.rtp,
                        lang,
                        2,
                      )}) ได้มาก แต่เมื่อเพิ่มถึง 1,000,000 รอบ RTP จริงลู่เข้าใกล้ค่าทฤษฎี (${
                        scaleMillionArm.summary.observedRtp === null
                          ? '—'
                          : formatPercent(scaleMillionArm.summary.observedRtp, lang, 2)
                      }) ขณะที่ผลสุทธิรวมเปลี่ยนแปลงไปสู่การขาดทุนขนาดใหญ่ (${formatCredits(
                        scaleMillionArm.summary.net,
                        lang,
                        { signed: true },
                      )})`
                    : `At 100 trials, observed RTP can swing far above or below the theoretical ${formatPercent(
                        scaleTheory.rtp,
                        lang,
                        2,
                      )}. By 1,000,000 trials, observed RTP converges closely (${
                        scaleMillionArm.summary.observedRtp === null
                          ? '—'
                          : formatPercent(scaleMillionArm.summary.observedRtp, lang, 2)
                      }) while cumulative net grows into a large loss (${formatCredits(
                        scaleMillionArm.summary.net,
                        lang,
                        { signed: true },
                      )}).`}
                </p>
              </div>

              {/* Charts from 1,000,000-trial run */}
              {scaleRtpChart && (
                <Chart
                  title={
                    lang === 'th'
                      ? 'การลู่เข้าของ RTP ที่เกิดขึ้นจริง (1,000,000 รอบ)'
                      : 'Observed RTP convergence (1,000,000 trials)'
                  }
                  summary={
                    lang === 'th'
                      ? `แกน X เป็นจำนวนรอบแบบลอการิทึม แกน Y เป็น RTP ที่เกิดขึ้นจริง (%) เทียบเส้นประ RTP ตามทฤษฎีที่ ${formatPercent(
                          scaleTheory.rtp,
                          lang,
                          2,
                        )}`
                      : `Logarithmic trials on x-axis vs observed RTP (%) on y-axis, compared with the theoretical RTP line at ${formatPercent(
                          scaleTheory.rtp,
                          lang,
                          2,
                        )}.`
                  }
                  option={scaleRtpChart.option}
                  tableHeaders={scaleRtpChart.tableHeaders}
                  tableRows={scaleRtpChart.tableRows}
                  height={300}
                />
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {scaleNetChart && (
                  <Chart
                    title={
                      lang === 'th'
                        ? 'ผลสุทธิสะสมเทียบค่าคาดหมาย (1,000,000 รอบ)'
                        : 'Cumulative net vs expected net (1,000,000 trials)'
                    }
                    summary={
                      lang === 'th'
                        ? `เส้นผลสุทธิจริงเทียบกับเส้นค่าคาดหมาย (-จำนวนรอบ × เครดิตต่อรอบ × ความได้เปรียบเจ้ามือ ${formatPercent(
                            scaleTheory.houseEdge,
                            lang,
                            2,
                          )})`
                        : `Actual cumulative net alongside the expected net line (-trials × wager × house edge ${formatPercent(
                            scaleTheory.houseEdge,
                            lang,
                            2,
                          )}).`
                    }
                    option={scaleNetChart.option}
                    tableHeaders={scaleNetChart.tableHeaders}
                    tableRows={scaleNetChart.tableRows}
                    height={300}
                  />
                )}

                {scaleDistChart && (
                  <Chart
                    title={
                      lang === 'th'
                        ? 'การกระจายประเภทผลลัพธ์ต่อรอบ (1,000,000 รอบ)'
                        : 'Trial outcome distribution (1,000,000 trials)'
                    }
                    summary={
                      lang === 'th'
                        ? 'จำนวนรอบที่กำไรสุทธิ เท่าทุน ได้คืนบางส่วน (ยังขาดทุน) และเสียเต็ม จากทั้งหมด 1,000,000 รอบ'
                        : 'Counts of net win, break-even, partial return (still a loss), and total loss trials out of 1,000,000 trials.'
                    }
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
        <section
          className="space-y-6"
          aria-label={lang === 'th' ? 'เปรียบเทียบหลายสถานการณ์' : 'Scenario comparison'}
        >
          <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-ms-gold">
                {lang === 'th'
                  ? 'เปรียบเทียบหลายสถานการณ์ด้วย Seed เดียวกัน'
                  : 'Compare up to 4 scenarios with the same seed'}
              </h2>
              <span className="rounded-md border border-ms-border bg-ms-bg px-2.5 py-1 text-xs text-ms-muted">
                {lang === 'th'
                  ? 'ไม่จำกัดเครดิต ใช้เพื่อวัดผล'
                  : 'Unlimited credit, for measurement'}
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
                        ? lang === 'th'
                          ? 'สล็อต (เลือก 2–4 แบบ)'
                          : 'Slot (pick 2–4)'
                        : lang === 'th'
                          ? 'หวย (เทียบ 2 ตารางจ่าย)'
                          : 'Lottery (compare 2 tables)'}
                    </button>
                  ))}
                </div>

                {compareModel === 'slot' ? (
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-medium text-ms-muted">
                      {lang === 'th'
                        ? 'เลือกสถานการณ์สล็อตอย่างน้อย 2 แบบ (สูงสุด 4 แบบ)'
                        : 'Select 2 to 4 slot scenarios'}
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
                        {lang === 'th'
                          ? 'ตารางอัตราจ่ายหวยจำลอง (เลือก 2 แบบ)'
                          : 'Lottery payout scenarios (2 selected)'}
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
                          {lang === 'th' ? 'ประเภทการแทง' : 'Bet type'}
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
                          {lang === 'th' ? 'เลขที่เลือก' : 'Selected number'}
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
                    {lang === 'th' ? 'จำนวนรอบต่อสถานการณ์' : 'Trials per scenario'}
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
                    {lang === 'th'
                      ? 'เครดิตต่อรอบ (เครดิตจำลอง)'
                      : 'Wager per trial (credits)'}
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
                    {lang === 'th' ? 'ค่าตั้งต้นการสุ่ม (Seed เดียวกันทุกแบบ)' : 'Shared random seed'}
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
                      aria-label={lang === 'th' ? 'สุ่ม Seed ใหม่' : 'Randomize seed'}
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
                <span>
                  {lang === 'th' ? 'เริ่มเปรียบเทียบสถานการณ์' : 'Start scenario comparison'}
                </span>
              </button>
            </div>
          </div>

          {compareResults && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {compareRtpChart && (
                  <Chart
                    title={
                      lang === 'th'
                        ? 'เปรียบเทียบการลู่เข้าของ RTP (Seed เดียวกัน)'
                        : 'RTP convergence comparison (same seed)'
                    }
                    summary={
                      lang === 'th'
                        ? `เปรียบเทียบ RTP ที่เกิดขึ้นจริงของ ${compareResults.results.length} สถานการณ์ ตลอด ${formatNumber(
                            compareResults.trials,
                            lang,
                            0,
                          )} รอบ`
                        : `Observed RTP across ${compareResults.results.length} scenarios over ${formatNumber(
                            compareResults.trials,
                            lang,
                            0,
                          )} trials.`
                    }
                    option={compareRtpChart.option}
                    tableHeaders={compareRtpChart.tableHeaders}
                    tableRows={compareRtpChart.tableRows}
                    height={310}
                  />
                )}

                {compareNetChart && (
                  <Chart
                    title={
                      lang === 'th'
                        ? 'เปรียบเทียบผลสุทธิสะสม (เครดิตจำลอง)'
                        : 'Cumulative net comparison (credits)'
                    }
                    summary={
                      lang === 'th'
                        ? `เปรียบเทียบผลสุทธิสะสมของแต่ละสถานการณ์ภายใต้ Seed "${compareResults.seed}"`
                        : `Cumulative net across selected scenarios under seed "${compareResults.seed}".`
                    }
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
                  {lang === 'th' ? 'ตารางเปรียบเทียบผลลัพธ์' : 'Scenario comparison table'}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs tabular-nums">
                    <thead className="bg-ms-bg text-ms-muted">
                      <tr>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {lang === 'th' ? 'สถานการณ์' : 'Scenario'}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {lang === 'th' ? 'RTP ทฤษฎี' : 'Theoretical RTP'}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {lang === 'th' ? 'RTP จริง' : 'Observed RTP'}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {lang === 'th' ? 'ความได้เปรียบเจ้ามือ' : 'House edge'}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {lang === 'th' ? 'เครดิตที่ลงรวม' : 'Total wagered'}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {lang === 'th' ? 'ผลสุทธิ' : 'Net result'}
                        </th>
                        <th scope="col" className="border-b border-ms-border px-3 py-2">
                          {lang === 'th' ? 'การลดลงสูงสุด' : 'Max drawdown'}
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
                          ? lang === 'th'
                            ? 'ขาดทุนสุทธิ'
                            : 'Net loss'
                          : netIsGain
                            ? lang === 'th'
                              ? 'กำไรสุทธิ'
                              : 'Net gain'
                            : lang === 'th'
                              ? 'เท่าทุน'
                              : 'Break even';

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
                              {s.observedRtp === null
                                ? '—'
                                : formatPercent(s.observedRtp, lang, 2)}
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
        <section
          className="space-y-6"
          aria-label={lang === 'th' ? 'ทดสอบเครดิตจำกัดจนหมดงบ' : 'Bankroll depletion view'}
        >
          <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-ms-gold">
                {lang === 'th'
                  ? 'ทดสอบเครดิตจำกัด (หยุดเมื่อเครดิตไม่พอรอบถัดไป)'
                  : 'Finite bankroll test (stop when depleted)'}
              </h2>
              <span className="rounded-md border border-ms-border bg-ms-bg px-2.5 py-1 text-xs text-ms-muted">
                {lang === 'th' ? 'หยุดเมื่อเครดิตหมด' : 'Stop when depleted'}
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
                      {lang === 'th'
                        ? 'ยอดเครดิตจำลองเริ่มต้น'
                        : 'Initial virtual balance (credits)'}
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
                      {lang === 'th'
                        ? 'เครดิตต่อรอบ (เครดิตจำลอง)'
                        : 'Wager per trial (credits)'}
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
                    {lang === 'th' ? 'จำนวนรอบสูงสุดที่ทดสอบ' : 'Maximum trials'}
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
                    {lang === 'th' ? 'ค่าตั้งต้นการสุ่ม (Seed)' : 'Random seed'}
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
                      aria-label={lang === 'th' ? 'สุ่ม Seed ใหม่' : 'Randomize seed'}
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
                <span>{lang === 'th' ? 'เริ่มการจำลองงบจำกัด' : 'Start bankroll simulation'}</span>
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
                    ? lang === 'th'
                      ? `เครดิตหมดที่รอบที่ ${formatNumber(bankrollResult.summary.trials, lang, 0)}`
                      : `Bankroll depleted after ${formatNumber(
                          bankrollResult.summary.trials,
                          lang,
                          0,
                        )} trials`
                    : lang === 'th'
                      ? `ครบ ${formatNumber(
                          bankrollResult.summary.trials,
                          lang,
                          0,
                        )} รอบ โดยยังมีเครดิตคงเหลือ`
                      : `Completed all ${formatNumber(
                          bankrollResult.summary.trials,
                          lang,
                          0,
                        )} trials without depletion`}
                </p>
                <p className="mt-1 text-ms-muted">
                  {bankrollResult.summary.stopReason === 'depleted'
                    ? lang === 'th'
                      ? `เริ่มต้นด้วย ${formatCredits(
                          bankrollResult.config.initialBalance,
                          lang,
                        )} และลงรอบละ ${formatCredits(
                          bankrollResult.config.wager,
                          lang,
                        )} เหลือเครดิตสุดท้าย ${formatCredits(
                          bankrollResult.summary.finalBalance,
                          lang,
                        )} ซึ่งไม่พอสำหรับรอบถัดไป`
                      : `Started with ${formatCredits(
                          bankrollResult.config.initialBalance,
                          lang,
                        )} at ${formatCredits(
                          bankrollResult.config.wager,
                          lang,
                        )} per trial. Final balance was ${formatCredits(
                          bankrollResult.summary.finalBalance,
                          lang,
                        )}, below the next wager.`
                    : lang === 'th'
                      ? `เริ่มต้นด้วย ${formatCredits(
                          bankrollResult.config.initialBalance,
                          lang,
                        )} และลงรอบละ ${formatCredits(
                          bankrollResult.config.wager,
                          lang,
                        )} เหลือเครดิตสุดท้าย ${formatCredits(
                          bankrollResult.summary.finalBalance,
                          lang,
                        )}`
                      : `Started with ${formatCredits(
                          bankrollResult.config.initialBalance,
                          lang,
                        )} at ${formatCredits(
                          bankrollResult.config.wager,
                          lang,
                        )} per trial. Final balance: ${formatCredits(
                          bankrollResult.summary.finalBalance,
                          lang,
                        )}.`}
                </p>
              </div>

              {bankrollChart && (
                <Chart
                  title={
                    lang === 'th'
                      ? 'เส้นทางยอดเครดิตจำลอง (หยุดเมื่อเครดิตหมด)'
                      : 'Virtual balance timeline (stop when depleted)'
                  }
                  summary={
                    lang === 'th'
                      ? `ยอดเครดิตคงเหลือตลอด ${formatNumber(
                          bankrollResult.summary.trials,
                          lang,
                          0,
                        )} รอบ จากเครดิตเริ่มต้น ${formatCredits(
                          bankrollResult.config.initialBalance,
                          lang,
                        )}`
                      : `Remaining virtual balance over ${formatNumber(
                          bankrollResult.summary.trials,
                          lang,
                          0,
                        )} trials starting from ${formatCredits(
                          bankrollResult.config.initialBalance,
                          lang,
                        )}.`
                  }
                  option={bankrollChart.option}
                  tableHeaders={bankrollChart.tableHeaders}
                  tableRows={bankrollChart.tableRows}
                  height={300}
                />
              )}

              <ResultSummary
                summary={bankrollResult.summary}
                theoreticalRtp={bankrollTheory.rtp}
                title={lang === 'th' ? 'สรุปผลการจำลองงบจำกัด' : 'Bankroll run summary'}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
