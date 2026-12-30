import { Suspense, lazy, useEffect, useEffectEvent, useState } from 'react';
import { ChevronDown, Minus, Plus, RefreshCw, Square, Zap } from 'lucide-react';
import {
  SLOT_OUTCOMES,
  SLOT_PAY_TABLES,
  SLOT_SCENARIOS,
  type SlotOutcome,
  type SlotSymbol,
} from '@/engine';
import { getMessages } from '@/app/i18n/messages';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { formatCredits, formatNumber, formatPercent } from '@/shared/utils/format';
import { useCasinoStore } from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';
import { BigWin } from './BigWin';
import { OutOfCredits } from './OutOfCredits';
import { RoundResult } from './RoundResult';
import { WAGER_STEPS, type SlotGame } from './games';
import { useRound } from './useRound';

const SlotScene = lazy(() =>
  import('@/rendering/pixi/SlotScene').then((m) => ({ default: m.SlotScene })),
);

const START_REELS: [SlotSymbol, SlotSymbol, SlotSymbol] = ['SEVEN', 'SEVEN', 'SEVEN'];
const AUTO_COUNTS = [10, 25, 50, 100] as const;
const AUTO_DELAY_MS = 700;
const TURBO_DELAY_MS = 300;

/** Symbols to show for each paying outcome. A question mark is any other symbol. */
const PAY_LINE: Record<Exclude<SlotOutcome, 'LOSS'>, string> = {
  SEVEN3: 'SEVEN ×3',
  CROWN3: 'CROWN ×3',
  BELL3: 'BELL ×3',
  GEM3: 'GEM ×3',
  CLOVER3: 'CLOVER ×3',
  CHERRY3: 'CHERRY ×3',
  CHERRY2: 'CHERRY ×2',
  CHERRY1: 'CHERRY ×1',
};

export function SlotGamePage({ game }: { game: SlotGame }) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const reducedMotion = useReducedMotion();
  const balance = useCasinoStore((s) => s.balance);
  const shownBalance = useCasinoStore((s) => s.balance - s.hiddenPayout);
  const [wagerIndex, setWagerIndex] = useState(2);
  const [turbo, setTurbo] = useState(false);
  const [autoLeft, setAutoLeft] = useState(0);

  const wager = WAGER_STEPS[wagerIndex]!;
  const { trial, roundKey, isPlaying, bigWin, play, finish, closeBigWin } = useRound(
    game.id,
    { modelId: 'slot', scenarioId: game.scenarioId },
    wager,
  );
  usePageTitle(game.name[lang]);

  const reels = trial?.detail.modelId === 'slot' ? trial.detail.reels : START_REELS;
  const isAuto = autoLeft > 0;
  const canSpin = !isPlaying && !isAuto && wager <= balance;

  const spinAgain = useEffectEvent(() => {
    setAutoLeft((left) => (play() ? left - 1 : 0));
  });
  useEffect(() => {
    if (!isAuto || isPlaying || bigWin) return;
    const timer = window.setTimeout(() => spinAgain(), turbo ? TURBO_DELAY_MS : AUTO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isAuto, isPlaying, bigWin, turbo, roundKey]);

  const payTable = SLOT_PAY_TABLES[SLOT_SCENARIOS[game.scenarioId].payTable];
  const payRows = SLOT_OUTCOMES.flatMap((outcome) =>
    outcome !== 'LOSS' && payTable[outcome] > 0
      ? [{ outcome, label: PAY_LINE[outcome], multiplier: payTable[outcome] / 100 }]
      : [],
  );
  const lastAffordable = WAGER_STEPS.findLastIndex((step) => step <= balance);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <OutOfCredits kind="slot" />
      <section
        aria-label={game.name[lang]}
        className="overflow-hidden rounded-2xl border-2 border-ms-gold bg-ms-accent"
      >
        <div className="flex items-center justify-between gap-3 border-b border-ms-gold/60 px-4 py-3">
          <h1 className="font-heading text-xl font-bold text-ms-gold-highlight sm:text-2xl">
            {game.name[lang]}
          </h1>
          <span className="rounded-full bg-black/40 px-3 py-1 text-xs font-semibold tabular-nums text-ms-gold-highlight">
            {msg('casino:upToMultiplier', { multiplier: formatNumber(game.maxMultiplier, lang) })}
          </span>
        </div>

        <div className="p-3 sm:p-5">
          <Suspense fallback={<div className="mx-auto aspect-[320/132] w-full max-w-[640px]" />}>
            <SlotScene
              reels={reels}
              spinKey={roundKey}
              skipAnimation={turbo}
              reducedMotion={reducedMotion}
              slowLastReel={reels[0] === reels[1] && reels[0] !== 'BLANK'}
              onAnimationEnd={finish}
            />
          </Suspense>
          <RoundResult trial={trial} isPlaying={isPlaying} idleText={msg('casino:pressSpin')} />
        </div>

        <div className="space-y-3 border-t border-ms-gold/60 bg-black/40 p-3 sm:p-4">
          <div className="grid grid-cols-2 gap-2 text-center text-xs text-ms-muted">
            <div>
              {msg('casino:balance')}
              <strong className="block text-lg tabular-nums text-ms-text">
                {formatCredits(shownBalance, lang, { showUnit: false })}
              </strong>
            </div>
            <div>
              {msg('casino:wager')}
              <strong className="block text-lg tabular-nums text-ms-text">
                {formatCredits(wager, lang, { showUnit: false })}
              </strong>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              aria-label={msg('casino:lowerWager')}
              disabled={isPlaying || isAuto || wagerIndex === 0}
              onClick={() => setWagerIndex((i) => i - 1)}
              className="casino-round-button"
            >
              <Minus className="size-5" aria-hidden="true" />
            </button>
            {isAuto ? (
              <button
                type="button"
                onClick={() => setAutoLeft(0)}
                className="btn-primary-gold flex size-24 flex-col items-center justify-center rounded-full font-heading font-bold"
              >
                <Square className="size-6" aria-hidden="true" />
                {msg('casino:stopAuto', { left: autoLeft })}
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSpin}
                onClick={play}
                className="btn-primary-gold casino-spin-button flex size-24 flex-col items-center justify-center rounded-full font-heading text-lg font-bold disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className="size-7" aria-hidden="true" />
                {msg('casino:spin')}
              </button>
            )}
            <button
              type="button"
              aria-label={msg('casino:raiseWager')}
              disabled={isPlaying || isAuto || wagerIndex === WAGER_STEPS.length - 1}
              onClick={() => setWagerIndex((i) => i + 1)}
              className="casino-round-button"
            >
              <Plus className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              aria-pressed={turbo}
              onClick={() => setTurbo((prev) => !prev)}
              className="casino-chip"
            >
              <Zap className="size-4" aria-hidden="true" />
              {msg('casino:turbo')}
            </button>
            <button
              type="button"
              disabled={isPlaying || isAuto || lastAffordable < 0}
              onClick={() => setWagerIndex(lastAffordable)}
              className="casino-chip"
            >
              {msg('casino:maxWager')}
            </button>
            {AUTO_COUNTS.map((count) => (
              <button
                key={count}
                type="button"
                disabled={!canSpin}
                onClick={() => setAutoLeft(count)}
                className="casino-chip"
              >
                {msg('casino:autoCount', { count })}
              </button>
            ))}
          </div>
        </div>
      </section>

      <details className="group rounded-xl border border-ms-border bg-ms-surface px-4 py-2">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 font-semibold text-ms-gold-highlight [&::-webkit-details-marker]:hidden">
          <span>
            {msg('casino:payTable')} · RTP {formatPercent(game.rtp, lang)}
          </span>
          <ChevronDown
            className="size-5 shrink-0 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <ul className="mt-2 mb-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          {payRows.map((row) => (
            <li
              key={row.outcome}
              className="flex items-center justify-between rounded-lg border border-ms-border px-3 py-2"
            >
              <span className="text-xs text-ms-muted">{row.label}</span>
              <strong className="tabular-nums text-ms-gold-highlight">
                {formatNumber(row.multiplier, lang)}x
              </strong>
            </li>
          ))}
        </ul>
      </details>

      {bigWin && <BigWin trial={bigWin} onClose={closeBigWin} />}
    </div>
  );
}
