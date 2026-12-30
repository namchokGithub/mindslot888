import { Suspense, lazy } from 'react';
import { Play, RotateCcw, Save } from 'lucide-react';
import type { ExperimentConfig, MinorUnits, SlotSymbol, StopReason, TrialResult } from '@/engine';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { formatCredits, formatNetOutcome, formatNumber } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

const LazySlotScene = lazy(() =>
  import('@/rendering/pixi/SlotScene').then((m) => ({ default: m.SlotScene })),
);
const LazyLotteryScene = lazy(() =>
  import('@/rendering/pixi/LotteryScene').then((m) => ({ default: m.LotteryScene })),
);

const DEFAULT_REELS: [SlotSymbol, SlotSymbol, SlotSymbol] = ['SEVEN', 'CROWN', 'CHERRY'];

const STOP_REASON_TEXT: Record<StopReason, { th: string; en: string }> = {
  trialsCompleted: { th: 'ครบจำนวนรอบที่กำหนด', en: 'Completed all trials' },
  depleted: { th: 'เครดิตไม่พอสำหรับรอบถัดไป', en: 'Balance depleted' },
  profitTarget: { th: 'ถึงเป้ากำไรที่ตั้งไว้', en: 'Reached profit target' },
  lossLimit: { th: 'ถึงขีดจำกัดขาดทุนที่ตั้งไว้', en: 'Reached loss limit' },
};

export interface SingleTrialPanelProps {
  modelId: 'slot' | 'lottery';
  config: ExperimentConfig | null;
  balance: MinorUnits;
  trialsRun: number;
  net: MinorUnits;
  stopReason: StopReason | null;
  recentTrials: TrialResult[];
  sceneTrial: TrialResult | null;
  spinKey: number;
  skipAnimation: boolean;
  isAnimating: boolean;
  liveAnnouncement: string;
  saveFeedback: string | null;
  onRunOneTrial: () => void;
  onAnimationEnd: () => void;
  onToggleSkipAnimation: (skip: boolean) => void;
  onReset: () => void;
  onSaveSession: () => void;
  onSwitchToBatch: () => void;
}

export function SingleTrialPanel({
  modelId,
  config,
  balance,
  trialsRun,
  net,
  stopReason,
  recentTrials,
  sceneTrial,
  spinKey,
  skipAnimation,
  isAnimating,
  liveAnnouncement,
  saveFeedback,
  onRunOneTrial,
  onAnimationEnd,
  onToggleSkipAnimation,
  onReset,
  onSaveSession,
  onSwitchToBatch,
}: SingleTrialPanelProps) {
  const lang = useSettingsStore((s) => s.language);
  const reducedMotion = useReducedMotion();

  const latestTrial = recentTrials[0] ?? null;
  const currentReels: [SlotSymbol, SlotSymbol, SlotSymbol] =
    sceneTrial && sceneTrial.detail.modelId === 'slot' ? sceneTrial.detail.reels : DEFAULT_REELS;
  const currentDraw =
    sceneTrial && sceneTrial.detail.modelId === 'lottery' ? sceneTrial.detail.draw : '000';

  const latestFormatted = latestTrial
    ? formatNetOutcome(latestTrial.payout, latestTrial.wager, lang)
    : null;

  const canRun = Boolean(config) && !isAnimating && stopReason === null;
  const showTwentyTrialNote = trialsRun > 0 && trialsRun % 20 === 0;

  return (
    <section
      aria-labelledby="single-trial-heading"
      className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="single-trial-heading" className="font-heading text-base font-semibold text-ms-gold">
          {lang === 'th' ? 'ทดลองทีละ 1 รอบ' : 'Single trial'}
        </h2>
        <div className="text-right tabular-nums">
          <div className="text-[11px] text-ms-muted">
            {lang === 'th' ? 'ยอดเครดิตจำลอง' : 'Virtual balance'}
          </div>
          <div className="text-base font-semibold text-ms-text">{formatCredits(balance, lang)}</div>
        </div>
      </div>

      {/* Polite live region for trial announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* PixiJS scene + visible text readout side by side */}
      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
        <Suspense
          fallback={
            <div className="mx-auto flex min-h-[150px] w-full max-w-[340px] items-center justify-center rounded-xl border border-ms-border bg-ms-bg text-xs text-ms-muted">
              {lang === 'th' ? 'กำลังโหลดหน้าจอจำลอง...' : 'Loading simulation view...'}
            </div>
          }
        >
          {modelId === 'slot' ? (
            <LazySlotScene
              reels={currentReels}
              spinKey={spinKey}
              skipAnimation={skipAnimation}
              reducedMotion={reducedMotion}
              onAnimationEnd={onAnimationEnd}
            />
          ) : (
            <LazyLotteryScene
              draw={currentDraw}
              spinKey={spinKey}
              skipAnimation={skipAnimation}
              reducedMotion={reducedMotion}
              onAnimationEnd={onAnimationEnd}
            />
          )}
        </Suspense>

        <div className="space-y-2 rounded-xl border border-ms-border bg-ms-bg p-3 text-sm">
          <div className="text-xs font-medium text-ms-muted">
            {lang === 'th' ? 'ผลลัพธ์รอบล่าสุด (ข้อความ)' : 'Latest trial readout'}
          </div>

          {isAnimating ? (
            <p className="text-xs text-ms-muted">
              {lang === 'th' ? 'กำลังแสดงผลรอบนี้...' : 'Showing this trial...'}
            </p>
          ) : latestTrial ? (
            <>
              <div className="font-heading text-base font-semibold tabular-nums text-ms-text">
                {latestTrial.detail.modelId === 'slot'
                  ? latestTrial.detail.reels.join(' · ')
                  : `${lang === 'th' ? 'เลขที่ออก' : 'Draw'}: ${latestTrial.detail.draw}`}
              </div>

              {config?.game.modelId === 'lottery' && (
                <div className="text-xs text-ms-muted tabular-nums">
                  {lang === 'th' ? 'เลขที่เลือก' : 'Your pick'}: {config.game.bet.pick}
                </div>
              )}

              {latestFormatted && (
                <div className="space-y-0.5 tabular-nums">
                  <div
                    className={`text-sm font-semibold ${
                      latestFormatted.kind === 'gain'
                        ? 'text-ms-gain'
                        : latestFormatted.kind === 'breakEven'
                          ? 'text-ms-text'
                          : 'text-ms-loss'
                    }`}
                  >
                    {latestFormatted.primaryLabel}
                  </div>
                  {latestFormatted.secondaryLabel && (
                    <div className="text-xs text-ms-loss">{latestFormatted.secondaryLabel}</div>
                  )}
                  <div className="text-xs text-ms-muted">
                    {lang === 'th'
                      ? `ลง ${formatCredits(latestTrial.wager, lang, { showUnit: false })} · ได้คืน ${formatCredits(latestTrial.payout, lang, { showUnit: false })}`
                      : `Wager ${formatCredits(latestTrial.wager, lang, { showUnit: false })} · Payout ${formatCredits(latestTrial.payout, lang, { showUnit: false })}`}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-ms-muted">
              {lang === 'th'
                ? 'กดปุ่ม "ทดลอง 1 ครั้ง" เพื่อสุ่มผล 1 รอบ (ไม่มีระบบเล่นอัตโนมัติ)'
                : 'Press "Run 1 trial" to run one trial at a time (no autoplay).'}
            </p>
          )}
        </div>
      </div>

      {/* Controls: Run 1 trial (no pulse/shake/glow), Skip animation, Reset, Save */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!canRun}
          onClick={onRunOneTrial}
          className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="size-4" aria-hidden="true" />
          <span>{lang === 'th' ? 'ทดลอง 1 ครั้ง' : 'Run 1 trial'}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm font-medium text-ms-text hover:border-ms-gold"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          <span>{lang === 'th' ? 'เริ่มใหม่' : 'Reset'}</span>
        </button>

        <button
          type="button"
          disabled={trialsRun === 0 || !config || isAnimating}
          onClick={onSaveSession}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm font-medium text-ms-text hover:border-ms-gold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="size-4" aria-hidden="true" />
          <span>{lang === 'th' ? 'บันทึกผล' : 'Save'}</span>
        </button>

        <label className="ml-auto flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-ms-muted">
          <input
            type="checkbox"
            checked={skipAnimation}
            onChange={(e) => onToggleSkipAnimation(e.target.checked)}
            className="size-4 accent-[#D4AF37]"
          />
          <span>{lang === 'th' ? 'ข้ามแอนิเมชัน' : 'Skip animation'}</span>
        </label>
      </div>

      {stopReason && (
        <div className="rounded-lg border border-ms-border bg-ms-bg px-3 py-2 text-xs text-ms-muted">
          {lang === 'th' ? 'หยุดการทดลอง: ' : 'Session stopped: '}
          <strong className="text-ms-text">{STOP_REASON_TEXT[stopReason][lang]}</strong>
        </div>
      )}

      {saveFeedback && <p className="text-xs text-ms-info">{saveFeedback}</p>}

      {/* Non-blocking inline note after every 20 single trials */}
      {showTwentyTrialNote && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ms-info/60 bg-ms-bg p-3 text-xs">
          <div className="space-y-0.5 tabular-nums">
            <p className="font-semibold text-ms-text">
              {lang === 'th'
                ? `คุณทดลองครบ ${formatNumber(trialsRun, lang, 0)} รอบในชุดนี้แล้ว`
                : `You have completed ${formatNumber(trialsRun, lang, 0)} single trials in this session.`}
            </p>
            <p className="text-ms-muted">
              {lang === 'th' ? 'ผลสุทธิปัจจุบัน: ' : 'Current net result: '}
              <strong
                className={
                  net < 0 ? 'text-ms-loss' : net > 0 ? 'text-ms-gain' : 'text-ms-text'
                }
              >
                {formatCredits(net, lang, { signed: true })}
              </strong>
              {lang === 'th'
                ? ' — ลองจำลองแบบชุดเพื่อดูแนวโน้มในจำนวนรอบที่มากขึ้น'
                : ' — Try Batch simulation to see what happens over many more trials.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToBatch}
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-ms-gold bg-ms-surface px-3 text-xs font-semibold text-ms-gold hover:bg-ms-accent hover:text-[#FFF4DC]"
          >
            {lang === 'th' ? 'ไปยังการจำลองแบบชุด' : 'Switch to Batch'}
          </button>
        </div>
      )}

      {/* Last 50 results list */}
      <div className="space-y-2 border-t border-ms-border pt-3">
        <div className="flex items-center justify-between text-xs text-ms-muted tabular-nums">
          <span>
            {lang === 'th' ? 'ผลลัพธ์ล่าสุด (สูงสุด 50 รอบ)' : 'Recent results (last 50 trials)'}
          </span>
          <span>
            {lang === 'th'
              ? `ทั้งหมด ${formatNumber(trialsRun, lang, 0)} รอบ`
              : `${formatNumber(trialsRun, lang, 0)} trials`}
          </span>
        </div>

        {recentTrials.length === 0 ? (
          <p className="rounded-lg border border-ms-border bg-ms-bg px-3 py-4 text-center text-xs text-ms-muted">
            {lang === 'th' ? 'ยังไม่มีรายการผลลัพธ์' : 'No trials recorded yet.'}
          </p>
        ) : (
          <div className="max-h-[260px] overflow-auto rounded-lg border border-ms-border bg-ms-bg">
            <ul className="divide-y divide-ms-border/60 text-xs tabular-nums">
              {recentTrials.map((trial) => {
                const outcome = formatNetOutcome(trial.payout, trial.wager, lang);
                const toneClass =
                  outcome.kind === 'gain'
                    ? 'text-ms-gain'
                    : outcome.kind === 'breakEven'
                      ? 'text-ms-text'
                      : 'text-ms-loss';
                return (
                  <li
                    key={trial.index}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <span className="mr-2 text-ms-muted">#{trial.index}</span>
                      <span className="font-medium text-ms-text">
                        {trial.detail.modelId === 'slot'
                          ? trial.detail.reels.join(' · ')
                          : trial.detail.draw}
                      </span>
                      {outcome.secondaryLabel && (
                        <div className="text-[11px] text-ms-loss">{outcome.secondaryLabel}</div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className={`font-semibold ${toneClass}`}>{outcome.primaryLabel}</div>
                      <div className="text-[11px] text-ms-muted">
                        {lang === 'th' ? 'คงเหลือ ' : 'Bal '}
                        {formatCredits(trial.balanceAfter, lang, { showUnit: false })}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
