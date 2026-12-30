import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Trophy } from 'lucide-react';
import { getMessages } from '@/app/i18n/messages';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { formatCredits } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { createSimulatedWinner } from './winners';

const SHOWN = 8;
const NEW_WINNER_MS = 2500;

export function WinnersPanel() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const reducedMotion = useReducedMotion();
  const [winners, setWinners] = useState(() =>
    Array.from({ length: SHOWN }, () => createSimulatedWinner()),
  );

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const winner = createSimulatedWinner();
      setWinners((prev) => [winner, ...prev].slice(0, SHOWN));
    }, NEW_WINNER_MS);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  return (
    <section
      aria-labelledby="winners-heading"
      className="surface-accent overflow-hidden rounded-xl border border-[#8A6D3B]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#8A6D3B]/60 px-4 py-2.5">
        <h2
          id="winners-heading"
          className="flex items-center gap-2 font-heading text-base font-semibold text-[#F5D98A]"
        >
          <Trophy className="size-4" aria-hidden="true" />
          {msg('casino:recentWinners')}
        </h2>
        <span className="rounded-full border border-[#8A6D3B] px-2 py-0.5 text-[11px] text-[#C9B896]">
          {msg('casino:simulatedPlayers')}
        </span>
      </div>
      <ul className="divide-y divide-[#8A6D3B]/30 text-sm">
        {winners.map((winner) => (
          <li key={winner.id} className="casino-slide-in">
            <Link
              to={winner.game.path}
              className="flex min-h-[44px] items-center justify-between gap-3 px-4 hover:bg-black/20"
            >
              <span className="tabular-nums text-[#C9B896]">{winner.player}</span>
              <span className="min-w-0 flex-1 truncate text-[#FFF4DC]">
                {winner.game.name[lang]}
              </span>
              <strong className="tabular-nums text-[#F5D98A]">
                +{formatCredits(winner.amount, lang, { showUnit: false })}
              </strong>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
