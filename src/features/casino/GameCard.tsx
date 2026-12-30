import { Link } from 'react-router';
import { Flame } from 'lucide-react';
import { getMessages } from '@/app/i18n/messages';
import { Placeholder } from '@/shared/components/Placeholder';
import { formatNumber, formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import type { CasinoGame } from './games';

export function GameCard({ game }: { game: CasinoGame }) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);

  return (
    <Link to={game.path} className="group block space-y-1.5">
      <div className="relative overflow-hidden rounded-xl border border-ms-border-control transition-transform group-hover:-translate-y-1 group-hover:border-ms-gold-highlight">
        <Placeholder
          assetId={game.cover}
          label={game.name[lang]}
          showLabel
          className="rounded-none pb-10 text-xl font-bold sm:text-2xl"
        />
        {game.hot && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-casino-badge px-2 py-0.5 text-[11px] font-bold text-white">
            <Flame className="size-3" aria-hidden="true" />
            {msg('casino:hot')}
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-black/70 px-2 py-1.5 text-center text-xs font-semibold tabular-nums text-ms-gold-highlight">
          {msg('casino:upToMultiplier', { multiplier: formatNumber(game.maxMultiplier, lang) })}
        </span>
      </div>
      <p className="text-center text-[11px] tabular-nums text-ms-muted">
        RTP {formatPercent(game.rtp, lang)}
      </p>
    </Link>
  );
}
