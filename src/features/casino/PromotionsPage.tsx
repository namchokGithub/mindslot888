import { useState } from 'react';
import { Crown, Gift, Percent } from 'lucide-react';
import type { MinorUnits } from '@/engine';
import { getMessages } from '@/app/i18n/messages';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { formatCredits } from '@/shared/utils/format';
import { VIP_LEVELS, cashbackAmount, useCasinoStore } from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';
import { CheckInCard } from './CheckInCard';

const CARD = 'surface-accent space-y-4 rounded-xl border border-ms-border-control p-4 sm:p-5';
const HEADING = 'flex items-center gap-2 font-heading text-lg font-semibold text-ms-gold-highlight';

export default function PromotionsPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const cashback = useCasinoStore(cashbackAmount);
  const claimCashback = useCasinoStore((s) => s.claimCashback);
  const totalWagered = useCasinoStore((s) => s.totalWagered);
  const [received, setReceived] = useState<MinorUnits>(0);
  usePageTitle(msg('titles:promotions'));

  const levelIndex = VIP_LEVELS.findLastIndex((level) => totalWagered >= level.from);
  const level = VIP_LEVELS[levelIndex]!;
  const next = VIP_LEVELS[levelIndex + 1];
  const progress = next ? (totalWagered - level.from) / (next.from - level.from) : 1;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="font-heading text-2xl font-semibold text-ms-gold-highlight">
        {msg('titles:promotions')}
      </h1>
      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="check-in-heading" className={CARD}>
          <h2 id="check-in-heading" className={HEADING}>
            <Gift className="size-5" aria-hidden="true" />
            {msg('casino:dailyCheckIn')}
          </h2>
          <p className="text-sm text-ms-muted">{msg('casino:checkInRules')}</p>
          <CheckInCard />
        </section>

        <div className="space-y-4">
          <section aria-labelledby="cashback-heading" className={CARD}>
            <h2 id="cashback-heading" className={HEADING}>
              <Percent className="size-5" aria-hidden="true" />
              {msg('casino:cashback')}
            </h2>
            <p className="text-sm text-ms-muted">{msg('casino:cashbackRules')}</p>
            <p className="font-heading text-3xl font-bold tabular-nums text-ms-text">
              {formatCredits(cashback, lang)}
            </p>
            <button
              type="button"
              disabled={cashback === 0}
              onClick={() => setReceived(claimCashback())}
              className="btn-primary-gold min-h-[48px] w-full rounded-lg font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {msg('casino:claimNow')}
            </button>
            {received > 0 && (
              <p role="status" className="text-center text-sm font-semibold text-ms-gain">
                {msg('casino:received', { credits: formatCredits(received, lang) })}
              </p>
            )}
          </section>

          <section aria-labelledby="vip-heading" className={CARD}>
            <h2 id="vip-heading" className={HEADING}>
              <Crown className="size-5" aria-hidden="true" />
              {msg('casino:vipLevel')}: {msg(`casino:${level.id}`)}
            </h2>
            <div
              role="progressbar"
              aria-labelledby="vip-heading"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.floor(progress * 100)}
              className="h-3 overflow-hidden rounded-full bg-black/50"
            >
              <div
                className="h-full rounded-full bg-ms-gold"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <p className="text-sm tabular-nums text-ms-muted">
              {next
                ? msg('casino:toNextLevel', {
                    credits: formatCredits(next.from - totalWagered, lang),
                    level: msg(`casino:${next.id}`),
                  })
                : msg('casino:topLevel')}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
