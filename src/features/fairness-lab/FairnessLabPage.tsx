import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router';
import { Dices, FlaskConical, Info, Play, Scale } from 'lucide-react';
import {
  FAIRNESS_SCENARIOS,
  computeTheoreticalMetrics,
  type FairnessConfig,
  type FairnessId,
  type FairnessResult,
} from '@/engine';
import { decodeFairnessShareFragment } from '@/services/share-link';
import { generateDefaultSeed, simulationService } from '@/services/simulation';
import { ResultSummary } from '@/shared/components/ResultSummary';
import { RunControls } from '@/shared/components/RunControls';
import {
  FAIRNESS_SCENARIO_LABELS,
  FAIRNESS_SCENARIO_LIST,
} from '@/shared/constants/scenarios';
import { fairnessConfigSchema } from '@/shared/schemas/domain';
import {
  creditsToMinor,
  formatCredits,
  formatNumber,
  formatPercent,
  minorToCredits,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { useSimulationStore } from '@/stores/simulation';
import {
  FairnessRevealSection,
  type PreRevealGuess,
} from './FairnessRevealSection';

const SAMPLE_SIZE_PRESETS = [1_000, 10_000, 100_000, 1_000_000] as const;

interface CompletedFairnessRun {
  config: FairnessConfig;
  result: FairnessResult;
}

interface InitialShareState {
  fairnessId: FairnessId;
  trials: number;
  seed: string;
  wagerCredits: number;
  initialBalanceCredits: number;
  sharedReviewBanner: boolean;
  sharedError: string | null;
}

function parseShareHash(hash: string): InitialShareState {
  const defaults: InitialShareState = {
    fairnessId: 'fair-control',
    trials: 100_000,
    seed: 'mindslot-demo',
    wagerCredits: 10,
    initialBalanceCredits: 1_000,
    sharedReviewBanner: false,
    sharedError: null,
  };
  if (!hash || !hash.startsWith('#c=')) {
    return defaults;
  }
  const decoded = decodeFairnessShareFragment(hash);
  if (decoded.ok) {
    return {
      fairnessId: decoded.config.fairnessId,
      trials: decoded.config.trials,
      seed: decoded.config.seed,
      wagerCredits: minorToCredits(decoded.config.wager),
      initialBalanceCredits: minorToCredits(decoded.config.initialBalance),
      sharedReviewBanner: true,
      sharedError: null,
    };
  }
  return {
    ...defaults,
    sharedError: decoded.error,
  };
}

export default function FairnessLabPage() {
  const lang = useSettingsStore((s) => s.language);
  const run = useSimulationStore((s) => s.run);
  const location = useLocation();

  const [appliedHash, setAppliedHash] = useState<string>(location.hash);
  const initialShare = useMemo(() => parseShareHash(location.hash), [location.hash]);

  const [fairnessId, setFairnessId] = useState<FairnessId>(initialShare.fairnessId);
  const [trials, setTrials] = useState<number>(initialShare.trials);
  const [seed, setSeed] = useState<string>(initialShare.seed);
  const [wagerCredits, setWagerCredits] = useState<number>(initialShare.wagerCredits);
  const [initialBalanceCredits, setInitialBalanceCredits] = useState<number>(
    initialShare.initialBalanceCredits,
  );

  const [sharedReviewBanner, setSharedReviewBanner] = useState(initialShare.sharedReviewBanner);
  const [sharedError, setSharedError] = useState<string | null>(initialShare.sharedError);
  const [formError, setFormError] = useState<string | null>(null);

  const [completedRun, setCompletedRun] = useState<CompletedFairnessRun | null>(null);
  const [userGuess, setUserGuess] = useState<PreRevealGuess | null>(null);

  if (location.hash !== appliedHash) {
    setAppliedHash(location.hash);
    if (location.hash.startsWith('#c=')) {
      setFairnessId(initialShare.fairnessId);
      setTrials(initialShare.trials);
      setSeed(initialShare.seed);
      setWagerCredits(initialShare.wagerCredits);
      setInitialBalanceCredits(initialShare.initialBalanceCredits);
      setSharedReviewBanner(initialShare.sharedReviewBanner);
      setSharedError(initialShare.sharedError);
      setFormError(null);
      setCompletedRun(null);
      setUserGuess(null);
    }
  }

  useEffect(() => {
    document.title =
      lang === 'th'
        ? 'ห้องทดลองความยุติธรรม | MindsLot888'
        : 'Fairness Lab | MindsLot888';
  }, [lang]);

  const isBusy = run.status === 'running' || run.status === 'paused';

  const activeScenarioId = completedRun ? completedRun.config.fairnessId : fairnessId;
  const declaredMetricsForCompleted = useMemo(() => {
    if (!completedRun) {
      return null;
    }
    const scenario = FAIRNESS_SCENARIOS[completedRun.config.fairnessId];
    return computeTheoreticalMetrics(scenario.createDeclaredModel().distribution());
  }, [completedRun]);

  const selectedDeclaredMetrics = useMemo(() => {
    const scenario = FAIRNESS_SCENARIOS[fairnessId];
    return computeTheoreticalMetrics(scenario.createDeclaredModel().distribution());
  }, [fairnessId]);

  async function handleRunSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedSeed = seed.trim();
    const candidate: FairnessConfig = {
      schemaVersion: 1,
      fairnessId,
      initialBalance: creditsToMinor(initialBalanceCredits),
      wager: creditsToMinor(wagerCredits),
      trials,
      seed: trimmedSeed,
    };

    const parsed = fairnessConfigSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormError(
        lang === 'th'
          ? 'กรุณาตรวจสอบค่าที่กรอก (ยอดเริ่มต้น 1–1,000,000 เครดิต, เครดิตต่อรอบเป็นจำนวนเต็ม 1–1,000, และ seed ยาว 1–64 ตัวอักษร)'
          : 'Please check your inputs (initial balance 1–1,000,000 credits, integer wager 1–1,000 credits, seed 1–64 characters).',
      );
      return;
    }

    setCompletedRun(null);
    setUserGuess(null);
    setSharedReviewBanner(false);

    const scenarioName =
      lang === 'th'
        ? FAIRNESS_SCENARIO_LABELS[parsed.data.fairnessId].nameTh
        : FAIRNESS_SCENARIO_LABELS[parsed.data.fairnessId].nameEn;

    const response = await simulationService.runFairness(parsed.data, {
      title: `${scenarioName} (${parsed.data.trials})`,
    });

    if (response) {
      setCompletedRun({
        config: parsed.data,
        result: response.result,
      });
    }
  }

  function handleRandomizeSeed() {
    setSeed(generateDefaultSeed());
  }

  const completedScenarioLabel = completedRun
    ? FAIRNESS_SCENARIO_LABELS[completedRun.config.fairnessId]
    : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header & hypothetical notice */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Scale className="size-6 text-ms-gold" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-semibold text-ms-gold">
            {lang === 'th' ? 'ห้องทดลองความยุติธรรม' : 'Fairness Lab'}
          </h1>
        </div>

        <p className="text-sm text-ms-muted">
          {lang === 'th'
            ? 'เปรียบเทียบกติกาที่เกมประกาศกับผลลัพธ์ที่เกิดขึ้นจริงจากการจำลองขนาดใหญ่ เพื่อทำความเข้าใจว่าการตรวจสอบความยุติธรรมทางสถิติทำได้อย่างไรและมีข้อจำกัดอะไรบ้าง'
            : 'Compare what a game declares with large-sample observed outcomes to understand how statistical fairness checks work and where their limits lie.'}
        </p>

        <div
          role="note"
          className="surface-accent flex items-start gap-2.5 rounded-xl border border-ms-border px-4 py-3 text-sm"
        >
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-ms-gold-highlight" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ms-gold-highlight">
              {lang === 'th'
                ? 'สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง'
                : 'Hypothetical scenario. Not based on a real website.'}
            </p>
            <p className="mt-0.5 text-xs text-ms-muted">
              {lang === 'th'
                ? 'กติกาในแต่ละสถานการณ์ถูกกำหนดไว้ล่วงหน้าเพื่อการศึกษาเท่านั้น และไม่มีการปรับเปลี่ยนผลตามพฤติกรรมผู้ใช้'
                : 'Every scenario uses fixed teaching rules defined before the run and never adapts to user behavior.'}
            </p>
          </div>
        </div>
      </header>

      {/* Shared configuration review banner */}
      {sharedReviewBanner && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-ms-info bg-ms-surface px-4 py-3 text-sm"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-ms-info" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ms-info">
              {lang === 'th'
                ? 'โหลดการตั้งค่าจากลิงก์ที่แชร์แล้ว กรุณาตรวจสอบก่อนกดเริ่มการจำลอง'
                : 'Loaded configuration from shared link. Please review the settings before starting.'}
            </p>
            <p className="mt-0.5 text-xs text-ms-muted">
              {lang === 'th'
                ? 'ระบบจะไม่เริ่มการจำลองโดยอัตโนมัติ คุณสามารถปรับค่าหรือกดเริ่มได้ทันที'
                : 'The simulation does not start automatically. You can review or adjust the setup and run when ready.'}
            </p>
          </div>
        </div>
      )}

      {sharedError && (
        <div
          role="alert"
          className="rounded-xl border border-ms-loss bg-ms-surface px-4 py-3 text-sm text-ms-loss"
        >
          {lang === 'th'
            ? 'ไม่สามารถอ่านการตั้งค่าจากลิงก์ที่แชร์ได้ ระบบจึงใช้ค่าเริ่มต้นแทน'
            : 'Could not read the shared link configuration. Default settings are loaded instead.'}
        </div>
      )}

      {/* Setup panel */}
      <section className="rounded-xl border border-ms-border bg-ms-surface p-5">
        <h2 className="mb-4 font-heading text-lg font-semibold text-ms-gold">
          {lang === 'th' ? 'ตั้งค่าการทดลองความยุติธรรม' : 'Fairness experiment setup'}
        </h2>

        <form onSubmit={handleRunSubmit} className="space-y-5">
          {/* Scenario selector */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ms-text">
              {lang === 'th' ? 'เลือกสถานการณ์สมมติ' : 'Choose a hypothetical scenario'}
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {FAIRNESS_SCENARIO_LIST.map((id) => {
                const info = FAIRNESS_SCENARIO_LABELS[id];
                const isSelected = fairnessId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={isBusy}
                    onClick={() => setFairnessId(id)}
                    className={`min-h-[44px] rounded-lg border p-3 text-left transition-colors disabled:opacity-60 ${
                      isSelected
                        ? 'border-ms-gold bg-ms-bg ring-1 ring-ms-gold'
                        : 'border-ms-border-control bg-ms-bg/60 hover:border-ms-gold/70'
                    }`}
                  >
                    <div className="text-sm font-semibold text-ms-text">
                      {lang === 'th' ? info.nameTh : info.nameEn}
                    </div>
                    <div className="mt-1 text-xs text-ms-muted">
                      {lang === 'th' ? `ที่ประกาศ: ${info.declaredTh}` : `Declared: ${info.declaredEn}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Sample size presets */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ms-text">
              {lang === 'th' ? 'จำนวนรอบการทดลอง (ขนาดตัวอย่าง)' : 'Sample size (trials)'}
            </legend>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_SIZE_PRESETS.map((preset) => {
                const active = trials === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    disabled={isBusy}
                    onClick={() => setTrials(preset)}
                    className={`min-h-[44px] rounded-lg border px-4 text-sm font-semibold tabular-nums transition-colors disabled:opacity-60 ${
                      active
                        ? 'surface-accent border-ms-gold text-ms-gold-highlight'
                        : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold/70'
                    }`}
                  >
                    {formatNumber(preset, lang, 0)}
                  </button>
                );
              })}
              {!SAMPLE_SIZE_PRESETS.includes(trials as (typeof SAMPLE_SIZE_PRESETS)[number]) && (
                <span className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-gold bg-ms-bg px-3 text-sm font-semibold tabular-nums text-ms-gold">
                  {formatNumber(trials, lang, 0)}
                </span>
              )}
            </div>
            <p className="text-xs text-ms-muted">
              {lang === 'th'
                ? 'ค่าเริ่มต้น 100,000 รอบ (ต่ำกว่า 10,000 รอบจะถือว่าข้อมูลยังไม่เพียงพอสำหรับการประเมินทางสถิติ)'
                : 'Default is 100,000 trials. Fewer than 10,000 trials is classified as insufficient for statistical assessment.'}
            </p>
          </fieldset>

          {/* Numeric inputs & Seed */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="fairness-wager" className="block text-sm font-medium text-ms-text">
                {lang === 'th' ? 'เครดิตต่อรอบ' : 'Wager per trial'}
              </label>
              <input
                id="fairness-wager"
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

            <div className="space-y-1.5">
              <label htmlFor="fairness-balance" className="block text-sm font-medium text-ms-text">
                {lang === 'th' ? 'ยอดเครดิตจำลองเริ่มต้น' : 'Initial virtual balance'}
              </label>
              <input
                id="fairness-balance"
                type="number"
                min={1}
                max={1_000_000}
                step={1}
                disabled={isBusy}
                value={initialBalanceCredits}
                onChange={(e) => setInitialBalanceCredits(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fairness-seed" className="block text-sm font-medium text-ms-text">
                {lang === 'th' ? 'Seed (สำหรับการทำซ้ำ)' : 'Seed (for reproducibility)'}
              </label>
              <div className="flex gap-2">
                <input
                  id="fairness-seed"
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
                  onClick={handleRandomizeSeed}
                  aria-label={lang === 'th' ? 'สุ่ม seed ใหม่' : 'Generate random seed'}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text hover:border-ms-gold disabled:opacity-60"
                >
                  <Dices className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{lang === 'th' ? 'สุ่ม' : 'Random'}</span>
                </button>
              </div>
              <p className="text-[11px] text-ms-muted">
                {lang === 'th'
                  ? 'ตัวสุ่มแบบกำหนด seed ใช้เพื่อการทดลองที่ทำซ้ำได้ ไม่ใช่ตัวสุ่มระดับความปลอดภัยทางวิทยาการเข้ารหัส'
                  : 'Seeded PRNG is for reproducible experiments and is not cryptographically secure.'}
              </p>
            </div>
          </div>

          {/* Measurement mode notice + declared RTP */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ms-border bg-ms-bg px-4 py-3 text-xs">
            <div className="space-y-0.5">
              <span className="font-semibold text-ms-gold">
                {lang === 'th'
                  ? 'โหมดเครดิต: ไม่จำกัดเครดิต ใช้เพื่อวัดผล'
                  : 'Credit mode: Unlimited credit, for measurement'}
              </span>
              <p className="text-ms-muted">
                {lang === 'th'
                  ? 'การทดลองความยุติธรรมจะรันจนครบจำนวนรอบที่กำหนด แม้ยอดเครดิตจำลองจะติดลบ เพื่อให้ได้ขนาดตัวอย่างที่ครบถ้วน'
                  : 'Fairness runs always complete all selected trials even if the virtual balance goes negative, preserving the full sample size.'}
              </p>
            </div>
            <div className="tabular-nums text-ms-muted">
              {lang === 'th' ? 'RTP ที่ประกาศ: ' : 'Declared RTP: '}
              <span className="font-semibold text-ms-text">
                {formatPercent(selectedDeclaredMetrics.rtp, lang, 2)}
              </span>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-ms-loss bg-ms-bg px-4 py-2.5 text-sm text-ms-loss"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isBusy}
              className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-semibold disabled:opacity-60"
            >
              <Play className="size-4" aria-hidden="true" />
              <span>{lang === 'th' ? 'เริ่มการจำลอง' : 'Start simulation'}</span>
            </button>
          </div>
        </form>

        <div className="mt-4">
          <RunControls />
        </div>
      </section>

      {/* Results section: Declared game beside Actual observed results */}
      {completedRun && declaredMetricsForCompleted && completedScenarioLabel && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Declared game info */}
            <section className="rounded-xl border border-ms-border bg-ms-surface p-4 lg:col-span-4">
              <h2 className="font-heading text-base font-semibold text-ms-gold">
                {lang === 'th' ? 'ข้อมูลเกมที่ประกาศ' : 'Declared game'}
              </h2>
              <p className="mt-1 text-sm font-medium text-ms-text">
                {lang === 'th'
                  ? completedScenarioLabel.declaredTh
                  : completedScenarioLabel.declaredEn}
              </p>

              <dl className="mt-4 space-y-2.5 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-2 border-b border-ms-border/50 pb-2">
                  <dt className="text-ms-muted">
                    {lang === 'th' ? 'อัตราผลตอบแทนตามทฤษฎี (RTP)' : 'Declared RTP'}
                  </dt>
                  <dd className="font-semibold text-ms-gold">
                    {formatPercent(declaredMetricsForCompleted.rtp, lang, 2)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-ms-border/50 pb-2">
                  <dt className="text-ms-muted">
                    {lang === 'th' ? 'ความได้เปรียบของเจ้ามือ' : 'House edge'}
                  </dt>
                  <dd className="font-semibold text-ms-text">
                    {formatPercent(declaredMetricsForCompleted.houseEdge, lang, 2)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-ms-border/50 pb-2">
                  <dt className="text-ms-muted">
                    {lang === 'th' ? 'ส่วนเบี่ยงเบนมาตรฐาน' : 'Std. deviation'}
                  </dt>
                  <dd className="font-semibold text-ms-text">
                    {formatNumber(declaredMetricsForCompleted.standardDeviation, lang, 4)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-ms-border/50 pb-2">
                  <dt className="text-ms-muted">
                    {lang === 'th' ? 'เครดิตต่อรอบ' : 'Wager per trial'}
                  </dt>
                  <dd className="font-semibold text-ms-text">
                    {formatCredits(completedRun.config.wager, lang)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-ms-border/50 pb-2">
                  <dt className="text-ms-muted">Seed</dt>
                  <dd className="font-mono font-semibold text-ms-text">
                    {completedRun.config.seed}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ms-muted">{lang === 'th' ? 'โหมด' : 'Mode'}</dt>
                  <dd className="font-semibold text-ms-text">
                    {lang === 'th'
                      ? 'ไม่จำกัดเครดิต ใช้เพื่อวัดผล'
                      : 'Unlimited credit, for measurement'}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Actual observed results */}
            <div className="lg:col-span-8">
              <ResultSummary
                summary={completedRun.result.actual}
                theoreticalRtp={declaredMetricsForCompleted.rtp}
                title={
                  lang === 'th'
                    ? 'ผลลัพธ์ที่สังเกตได้จากการทดลอง'
                    : 'Actual observed results'
                }
              />
            </div>
          </div>

          {/* Before reveal: non-scored reflection prompt */}
          {userGuess === null ? (
            <section
              aria-labelledby="fairness-prereveal-heading"
              className="surface-accent space-y-4 rounded-xl border border-ms-border p-5"
            >
              <div>
                <h2
                  id="fairness-prereveal-heading"
                  className="font-heading text-lg font-semibold text-ms-gold-highlight"
                >
                  {lang === 'th'
                    ? 'คุณคิดว่าเกมนี้ตรงตามอัตราต่อรองที่ประกาศหรือไม่?'
                    : 'Do you think this game matches its declared odds?'}
                </h2>
                <p className="mt-1 text-xs text-ms-muted">
                  {lang === 'th'
                    ? 'เลือกความเห็นของคุณเพื่อเปิดเผยเบื้องหลังและผลการทดสอบทางสถิติ (ไม่มีการให้คะแนนหรือตัดสินถูกผิด)'
                    : 'Choose your impression to open the reveal and statistical breakdown. Your answer is not scored.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setUserGuess('yes')}
                  className="min-h-[44px] rounded-lg border border-ms-gold-highlight bg-black/25 px-5 text-sm font-semibold text-ms-text hover:bg-black/40"
                >
                  {lang === 'th' ? 'ใช่' : 'Yes'}
                </button>
                <button
                  type="button"
                  onClick={() => setUserGuess('no')}
                  className="min-h-[44px] rounded-lg border border-ms-gold-highlight bg-black/25 px-5 text-sm font-semibold text-ms-text hover:bg-black/40"
                >
                  {lang === 'th' ? 'ไม่ใช่' : 'No'}
                </button>
                <button
                  type="button"
                  onClick={() => setUserGuess('unsure')}
                  className="min-h-[44px] rounded-lg border border-ms-gold-highlight bg-black/25 px-5 text-sm font-semibold text-ms-text hover:bg-black/40"
                >
                  {lang === 'th' ? 'บอกไม่ได้' : 'Cannot tell'}
                </button>
              </div>
            </section>
          ) : (
            <FairnessRevealSection
              key={`${activeScenarioId}-${completedRun.config.seed}-${completedRun.config.trials}`}
              config={completedRun.config}
              result={completedRun.result}
              userGuess={userGuess}
            />
          )}
        </div>
      )}
    </div>
  );
}
