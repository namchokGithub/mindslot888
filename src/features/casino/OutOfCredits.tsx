import { Gift } from 'lucide-react';
import { getMessages } from '@/app/i18n/messages';
import { formatCredits } from '@/shared/utils/format';
import { RELIEF_CREDITS, RELIEF_THRESHOLD, useCasinoStore } from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';

/** Offers free credits when the balance is almost empty. */
export function OutOfCredits() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const shownBalance = useCasinoStore((s) => s.balance - s.hiddenPayout);
  const isWaiting = useCasinoStore((s) => s.hiddenPayout > 0);
  const claimRelief = useCasinoStore((s) => s.claimRelief);

  if (isWaiting || shownBalance >= RELIEF_THRESHOLD) return null;
  return (
    <div
      role="status"
      className="surface-accent flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37] p-4"
    >
      <p className="font-semibold text-[#FFF4DC]">{msg('casino:outOfCredits')}</p>
      <button
        type="button"
        onClick={claimRelief}
        className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 font-semibold"
      >
        <Gift className="size-4" aria-hidden="true" />
        {msg('casino:getFreeCredits', { credits: formatCredits(RELIEF_CREDITS, lang) })}
      </button>
    </div>
  );
}
