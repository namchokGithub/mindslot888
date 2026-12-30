import { Suspense, lazy } from 'react';
import { Play, RotateCcw, Save } from 'lucide-react';
import type { ExperimentConfig, MinorUnits, SlotSymbol, StopReason, TrialResult } from '@/engine';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { formatCredits, formatNetOutcome, formatNumber } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { getMessages } from '@/app/i18n/messages';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

const LazySlotScene = lazy(() =>
  import('@/rendering/pixi/SlotScene').then((m) => ({ default: m.SlotScene })),
);
const LazyLotteryScene = lazy(() =>
  import('@/rendering/pixi/LotteryScene').then((m) => ({ default: m.LotteryScene })),
);

const DEFAULT_REELS: [SlotSymbol, SlotSymbol, SlotSymbol] = ['SEVEN', 'CROWN', 'CHERRY'];

const STOP_REASON_TEXT: Record<StopReason, { th: string; en: string }> = {
  trialsCompleted: {
    th: inThai('simulationLab:completedAllTrials'),
    en: inEnglish('simulationLab:completedAllTrials'),
  },
  depleted: {
    th: inThai('simulationLab:balanceDepleted'),
    en: inEnglish('simulationLab:balanceDepleted'),
  },
  profitTarget: {
    th: inThai('simulationLab:reachedProfitTarget'),
    en: inEnglish('simulationLab:reachedProfitTarget'),
  },
  lossLimit: {
    th: inThai('simulationLab:reachedLossLimit'),
    en: inEnglish('simulationLab:reachedLossLimit'),
  },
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
  const msg = getMessages(lang);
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
          {msg('simulationLab:singleTrial2')}
        </h2>
        <div className="text-right tabular-nums">
          <div className="text-[11px] text-ms-muted">{msg('simulationLab:virtualBalance')}</div>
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
              {msg('simulationLab:loadingSimulationView')}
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
            {msg('simulationLab:latestTrialReadout')}
          </div>

          {isAnimating ? (
            <p className="text-xs text-ms-muted">{msg('simulationLab:showingThisTrial')}</p>
          ) : latestTrial ? (
            <>
              <div className="font-heading text-base font-semibold tabular-nums text-ms-text">
                {latestTrial.detail.modelId === 'slot'
                  ? latestTrial.detail.reels.join(' · ')
                  : `${msg('simulationLab:draw')}: ${latestTrial.detail.draw}`}
              </div>

              {config?.game.modelId === 'lottery' && (
                <div className="text-xs text-ms-muted tabular-nums">
                  {msg('simulationLab:yourPick')}: {config.game.bet.pick}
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
                    {msg('simulationLab:wagerPayout', {
                      wager: formatCredits(latestTrial.wager, lang, { showUnit: false }),
                      payout: formatCredits(latestTrial.payout, lang, { showUnit: false }),
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-ms-muted">{msg('simulationLab:pressRun1TrialToRunOne')}</p>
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
          <span>{msg('simulationLab:run1Trial')}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm font-medium text-ms-text hover:border-ms-gold"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          <span>{msg('simulationLab:reset')}</span>
        </button>

        <button
          type="button"
          disabled={trialsRun === 0 || !config || isAnimating}
          onClick={onSaveSession}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm font-medium text-ms-text hover:border-ms-gold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="size-4" aria-hidden="true" />
          <span>{msg('simulationLab:save')}</span>
        </button>

        <label className="ml-auto flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-ms-muted">
          <input
            type="checkbox"
            checked={skipAnimation}
            onChange={(e) => onToggleSkipAnimation(e.target.checked)}
            className="size-4 accent-[#D4AF37]"
          />
          <span>{msg('simulationLab:skipAnimation')}</span>
        </label>
      </div>

      {stopReason && (
        <div className="rounded-lg border border-ms-border bg-ms-bg px-3 py-2 text-xs text-ms-muted">
          {msg('simulationLab:sessionStopped')}
          <strong className="text-ms-text">{STOP_REASON_TEXT[stopReason][lang]}</strong>
        </div>
      )}

      {saveFeedback && <p className="text-xs text-ms-info">{saveFeedback}</p>}

      {/* Non-blocking inline note after every 20 single trials */}
      {showTwentyTrialNote && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ms-info/60 bg-ms-bg p-3 text-xs">
          <div className="space-y-0.5 tabular-nums">
            <p className="font-semibold text-ms-text">
              {msg('simulationLab:youHaveCompletedSingleTrialsInThis', {
                trialsRun: formatNumber(trialsRun, lang, 0),
              })}
            </p>
            <p className="text-ms-muted">
              {msg('simulationLab:currentNetResult')}
              <strong
                className={net < 0 ? 'text-ms-loss' : net > 0 ? 'text-ms-gain' : 'text-ms-text'}
              >
                {formatCredits(net, lang, { signed: true })}
              </strong>
              {msg('simulationLab:tryBatchSimulationToSeeWhatHappens')}
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToBatch}
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-ms-gold bg-ms-surface px-3 text-xs font-semibold text-ms-gold hover:bg-ms-accent hover:text-[#FFF4DC]"
          >
            {msg('simulationLab:switchToBatch')}
          </button>
        </div>
      )}

      {/* Last 50 results list */}
      <div className="space-y-2 border-t border-ms-border pt-3">
        <div className="flex items-center justify-between text-xs text-ms-muted tabular-nums">
          <span>{msg('simulationLab:recentResultsLast50Trials')}</span>
          <span>
            {msg('simulationLab:trials3', { trialsRun: formatNumber(trialsRun, lang, 0) })}
          </span>
        </div>

        {recentTrials.length === 0 ? (
          <p className="rounded-lg border border-ms-border bg-ms-bg px-3 py-4 text-center text-xs text-ms-muted">
            {msg('simulationLab:noTrialsRecordedYet')}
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
                        {msg('simulationLab:bal')}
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
