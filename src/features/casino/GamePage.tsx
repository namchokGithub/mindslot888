import { Link, useParams } from 'react-router';
import { getMessages } from '@/app/i18n/messages';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { useSettingsStore } from '@/stores/settings';
import { LotteryGamePage } from './LotteryGamePage';
import { SlotGamePage } from './SlotGamePage';
import { getCasinoGame, type CasinoGame } from './games';

function GameNotFound() {
  const msg = getMessages(useSettingsStore((s) => s.language));
  usePageTitle(msg('titles:gameNotFound'));

  return (
    <section className="mx-auto max-w-xl space-y-4 py-10 text-center">
      <h1 className="font-heading text-2xl font-semibold text-ms-gold-highlight">
        {msg('titles:gameNotFound')}
      </h1>
      <Link
        to="/"
        className="btn-primary-gold inline-flex min-h-[44px] items-center rounded-full px-6 font-semibold"
      >
        {msg('casino:allGames')}
      </Link>
    </section>
  );
}

export default function GamePage({ kind }: { kind: CasinoGame['kind'] }) {
  const { gameId } = useParams();
  const game = getCasinoGame(gameId);
  if (!game || game.kind !== kind) return <GameNotFound />;
  return game.kind === 'slot' ? (
    <SlotGamePage key={game.id} game={game} />
  ) : (
    <LotteryGamePage key={game.id} game={game} />
  );
}
