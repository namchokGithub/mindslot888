import type { TrialResult } from '@/engine';
import { getMessages } from '@/app/i18n/messages';
import { formatCredits, formatNetOutcome } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { CountUp } from './CountUp';

interface RoundResultProps {
  trial: TrialResult | null;
  isPlaying: boolean;
  idleText: string;
}

/** Shows the payout the way a casino does, with the net result under it. */
export function RoundResult({ trial, isPlaying, idleText }: RoundResultProps) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const shown = isPlaying ? null : trial;
  const net = shown && formatNetOutcome(shown.payout, shown.wager, lang);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="flex min-h-[84px] flex-col items-center justify-center text-center"
    >
      {!shown || !net ? (
        <p className="font-heading text-lg text-ms-muted">
          {isPlaying ? msg('casino:goodLuck') : idleText}
        </p>
      ) : shown.payout > 0 ? (
        <>
          <p className="casino-pop font-heading text-3xl font-bold tabular-nums text-ms-gold-highlight">
            <span className="sr-only">
              {msg('casino:won', { credits: formatCredits(shown.payout, lang) })}
            </span>
            <span aria-hidden="true">
              {msg('casino:win')} +<CountUp key={shown.index} amount={shown.payout} seconds={0.6} />
            </span>
          </p>
          <p className="text-xs tabular-nums text-ms-muted">
            {net.primaryLabel}
            {net.secondaryLabel ? ` · ${net.secondaryLabel}` : ''}
          </p>
        </>
      ) : (
        <>
          <p className="font-heading text-lg text-ms-text">{msg('casino:tryAgain')}</p>
          <p className="text-xs tabular-nums text-ms-muted">{net.primaryLabel}</p>
        </>
      )}
    </div>
  );
}
