import { Suspense, lazy, useState } from 'react';
import { Shuffle, Ticket } from 'lucide-react';
import {
  LOTTERY_PAY_TABLES,
  computeTheoreticalMetrics,
  createLotteryModel,
  type LotteryBet,
} from '@/engine';
import { getMessages } from '@/app/i18n/messages';
import { LOTTERY_BET_LABELS, LOTTERY_BET_TYPES } from '@/shared/constants/scenarios';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { lotteryBetSchema } from '@/shared/schemas/domain';
import { formatCredits, formatNumber, formatPercent } from '@/shared/utils/format';
import { useCasinoStore } from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';
import { BigWin } from './BigWin';
import { OutOfCredits } from './OutOfCredits';
import { RoundResult } from './RoundResult';
import { WAGER_STEPS, type LotteryGame } from './games';
import { useRound } from './useRound';

const LotteryScene = lazy(() =>
  import('@/rendering/pixi/LotteryScene').then((m) => ({ default: m.LotteryScene })),
);

const DIGITS: Record<LotteryBet['type'], number> = {
  twoDigit: 2,
  threeStraight: 3,
  threeAnyOrder: 3,
  runDigit: 1,
};

function luckyPick(type: LotteryBet['type']): string {
  const pool = [...'0123456789'];
  return Array.from({ length: DIGITS[type] }, () => {
    const index = Math.floor(Math.random() * pool.length);
    // An any-order pick needs three different digits
    return type === 'threeAnyOrder' ? pool.splice(index, 1)[0]! : pool[index]!;
  }).join('');
}

export function LotteryGamePage({ game }: { game: LotteryGame }) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const reducedMotion = useReducedMotion();
  const balance = useCasinoStore((s) => s.balance);
  const [bet, setBet] = useState<LotteryBet>({ type: 'twoDigit', pick: '' });
  const [wager, setWager] = useState(WAGER_STEPS[2]!);

  const { trial, roundKey, isPlaying, bigWin, play, finish, closeBigWin } = useRound(
    game.id,
    { modelId: 'lottery', scenarioId: game.scenarioId, bet },
    wager,
  );
  usePageTitle(game.name[lang]);

  const payTable = LOTTERY_PAY_TABLES[game.scenarioId];
  const isValid = lotteryBetSchema.safeParse(bet).success;
  const defaultBet: LotteryBet = { type: bet.type, pick: LOTTERY_BET_LABELS[bet.type].defaultPick };
  const { rtp } = computeTheoreticalMetrics(
    createLotteryModel(game.scenarioId, isValid ? bet : defaultBet).distribution(),
  );
  const draw = trial?.detail.modelId === 'lottery' ? trial.detail.draw : '000';
  const prize = Math.round((wager * payTable[bet.type]) / 100);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <OutOfCredits kind="lottery" />
      <section
        aria-label={game.name[lang]}
        className="overflow-hidden rounded-2xl border-2 border-[#D4AF37] bg-[#380E20]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#D4AF37]/60 px-4 py-3">
          <h1 className="font-heading text-xl font-bold text-[#F5D98A] sm:text-2xl">
            {game.name[lang]}
          </h1>
          <span className="text-xs tabular-nums text-[#C9B896]">
            RTP {formatPercent(rtp, lang)}
          </span>
        </div>
        <div className="p-3 sm:p-5">
          <Suspense fallback={<div className="mx-auto aspect-[320/132] w-full max-w-[640px]" />}>
            <LotteryScene
              draw={draw}
              spinKey={roundKey}
              skipAnimation={false}
              reducedMotion={reducedMotion}
              onAnimationEnd={finish}
            />
          </Suspense>
          <RoundResult trial={trial} isPlaying={isPlaying} idleText={msg('casino:chooseNumber')} />
        </div>

        <form
          className="space-y-4 border-t border-[#D4AF37]/60 bg-black/40 p-3 sm:p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (isValid) play();
          }}
        >
          <fieldset disabled={isPlaying} className="min-w-0 space-y-4">
            <div
              role="group"
              aria-label={msg('casino:betType')}
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {LOTTERY_BET_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={bet.type === type}
                  onClick={() => setBet({ type, pick: '' })}
                  className="casino-chip flex-col !gap-0 !rounded-lg py-2"
                >
                  <span>
                    {lang === 'th'
                      ? LOTTERY_BET_LABELS[type].nameTh
                      : LOTTERY_BET_LABELS[type].nameEn}
                  </span>
                  <span className="text-xs tabular-nums text-[#F5D98A]">
                    {msg('casino:paysMultiplier', {
                      multiplier: formatNumber(payTable[type] / 100, lang),
                    })}
                  </span>
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="lottery-number" className="mb-1 block text-sm text-[#C9B896]">
                {msg('casino:yourNumber')} ·{' '}
                {lang === 'th'
                  ? LOTTERY_BET_LABELS[bet.type].hintTh
                  : LOTTERY_BET_LABELS[bet.type].hintEn}
              </label>
              <div className="flex gap-2">
                <input
                  id="lottery-number"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={DIGITS[bet.type]}
                  value={bet.pick}
                  onChange={(event) =>
                    setBet({ ...bet, pick: event.target.value.replace(/\D/g, '') })
                  }
                  className="min-h-[52px] min-w-0 flex-1 rounded-lg border border-[#8A6D3B] bg-[#0C0A08] px-4 text-center font-heading text-2xl tracking-[0.4em] tabular-nums text-[#F5D98A]"
                />
                <button
                  type="button"
                  onClick={() => setBet({ ...bet, pick: luckyPick(bet.type) })}
                  className="casino-chip !rounded-lg"
                >
                  <Shuffle className="size-4" aria-hidden="true" />
                  {msg('casino:luckyNumber')}
                </button>
              </div>
            </div>

            <div role="group" aria-label={msg('casino:wager')} className="flex flex-wrap gap-2">
              {WAGER_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  aria-pressed={wager === step}
                  disabled={step > balance}
                  onClick={() => setWager(step)}
                  className="casino-chip tabular-nums"
                >
                  {formatCredits(step, lang, { showUnit: false })}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!isValid || wager > balance}
              className="btn-primary-gold flex min-h-[56px] w-full flex-wrap items-center justify-center gap-x-3 rounded-xl px-4 font-heading text-lg font-bold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Ticket className="size-5" aria-hidden="true" />
              {msg('casino:placeBet', {
                credits: formatCredits(wager, lang, { showUnit: false }),
              })}
              <span className="text-sm font-semibold tabular-nums">
                {msg('casino:prizeIfWon', {
                  credits: formatCredits(prize, lang, { showUnit: false }),
                })}
              </span>
            </button>
          </fieldset>
        </form>
      </section>

      {bigWin && <BigWin trial={bigWin} onClose={closeBigWin} />}
    </div>
  );
}
