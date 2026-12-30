import { useState } from 'react';
import { Check, Gift } from 'lucide-react';
import type { MinorUnits } from '@/engine';
import { getMessages } from '@/app/i18n/messages';
import { formatCredits } from '@/shared/utils/format';
import {
  CHECK_IN_REWARDS,
  isCheckInReady,
  nextCheckInIndex,
  useCasinoStore,
} from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';

export function CheckInCard({ onClaimed }: { onClaimed?: () => void }) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const lastCheckIn = useCasinoStore((s) => s.lastCheckIn);
  const checkInStreak = useCasinoStore((s) => s.checkInStreak);
  const claimCheckIn = useCasinoStore((s) => s.claimCheckIn);
  const [claimed, setClaimed] = useState<MinorUnits | null>(null);

  const ready = isCheckInReady({ lastCheckIn });
  const nextIndex = nextCheckInIndex({ lastCheckIn, checkInStreak });
  const doneCount = ready ? nextIndex : checkInStreak;

  return (
    <div className="space-y-4">
      <ol className="grid grid-cols-4 gap-2">
        {CHECK_IN_REWARDS.map((reward, index) => {
          const done = index < doneCount;
          const isNext = ready && index === nextIndex;
          return (
            <li
              key={reward}
              aria-current={isNext ? 'step' : undefined}
              className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center last:col-span-2 ${
                isNext
                  ? 'border-ms-gold-highlight bg-ms-gold-highlight/15'
                  : 'border-ms-border-control/60 bg-black/20'
              } ${done ? 'opacity-60' : ''}`}
            >
              <span className="text-[11px] text-ms-muted">
                {msg('casino:dayNumber', { day: index + 1 })}
              </span>
              {done ? (
                <Check className="size-5 text-ms-gain" aria-label={msg('casino:claimed')} />
              ) : (
                <Gift className="size-5 text-ms-gold-highlight" aria-hidden="true" />
              )}
              <strong className="text-sm tabular-nums text-ms-text">
                {formatCredits(reward, lang, { showUnit: false })}
              </strong>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          setClaimed(claimCheckIn());
          onClaimed?.();
        }}
        className="btn-primary-gold flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg px-5 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Gift className="size-5" aria-hidden="true" />
        {msg(ready ? 'casino:claimToday' : 'casino:comeBackTomorrow')}
      </button>
      {claimed !== null && claimed > 0 && (
        <p role="status" className="text-center text-sm font-semibold text-ms-gain">
          {msg('casino:received', { credits: formatCredits(claimed, lang) })}
        </p>
      )}
    </div>
  );
}
