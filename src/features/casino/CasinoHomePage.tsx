import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Flame, LayoutGrid, Pause, Play, Ticket, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { getMessages } from '@/app/i18n/messages';
import { Placeholder } from '@/shared/components/Placeholder';
import { COMING_LATER_GAMES } from '@/shared/constants/scenarios';
import {
  PLACEHOLDER_REGISTRY,
  artworkUrl,
  type PlaceholderAssetId,
} from '@/shared/constants/placeholders';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { isCheckInReady, useCasinoStore } from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';
import { CheckInCard } from './CheckInCard';
import { GameCard } from './GameCard';
import { WinnersPanel } from './WinnersPanel';
import { CASINO_GAMES } from './games';

const BANNERS = [
  {
    id: 'welcome',
    assetId: 'banner-welcome',
    title: 'casino:bannerWelcomeTitle',
    body: 'casino:bannerWelcomeBody',
    cta: 'casino:playNow',
    to: '/slot/golden-reels',
  },
  {
    id: 'check-in',
    assetId: 'banner-check-in',
    title: 'casino:bannerCheckInTitle',
    body: 'casino:bannerCheckInBody',
    cta: 'casino:claimNow',
    to: '/promotions',
  },
  {
    id: 'cashback',
    assetId: 'banner-cashback',
    title: 'casino:bannerCashbackTitle',
    body: 'casino:bannerCashbackBody',
    cta: 'casino:seeDetails',
    to: '/promotions',
  },
] as const satisfies readonly { assetId: PlaceholderAssetId; [key: string]: string }[];

const BANNER_MS = 5000;
const POPUP_SEEN_KEY = 'mindslot888-check-in-popup';

function Banner() {
  const msg = getMessages(useSettingsStore((s) => s.language));
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const moving = !paused && !reducedMotion;

  useEffect(() => {
    if (!moving) return;
    const timer = window.setInterval(
      () => setIndex((prev) => (prev + 1) % BANNERS.length),
      BANNER_MS,
    );
    return () => window.clearInterval(timer);
  }, [moving]);

  const banner = BANNERS[index]!;
  return (
    <section
      aria-roledescription="carousel"
      aria-label={msg('casino:promotions')}
      className="relative overflow-hidden rounded-xl border border-ms-border-control"
    >
      <div
        aria-hidden="true"
        className="relative aspect-[4/3] sm:aspect-[3/1]"
        style={{ backgroundColor: PLACEHOLDER_REGISTRY[banner.assetId].color }}
      >
        <img
          src={artworkUrl(banner.assetId)}
          alt=""
          className="absolute right-0 bottom-0 h-[68%] w-auto max-w-none mask-t-from-75% sm:inset-0 sm:size-full sm:object-cover sm:mask-none"
        />
      </div>
      <div
        key={banner.id}
        className="casino-slide-in absolute inset-0 flex flex-col items-start justify-start gap-2 px-6 pt-5 text-ms-text sm:justify-center sm:gap-3 sm:px-12 sm:pt-0 sm:pb-10"
      >
        <h2 className="max-w-xl font-heading text-2xl leading-tight font-bold text-ms-gold-highlight sm:text-5xl">
          {msg(banner.title)}
        </h2>
        <p className="max-w-[55%] text-sm sm:max-w-md sm:text-lg">{msg(banner.body)}</p>
        <Link
          to={banner.to}
          className="btn-primary-gold inline-flex min-h-[44px] items-center rounded-full px-6 font-semibold"
        >
          {msg(banner.cta)}
        </Link>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center">
        {BANNERS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            aria-label={msg(item.title)}
            aria-current={i === index}
            onClick={() => {
              setIndex(i);
              setPaused(true);
            }}
            className="flex min-h-[44px] min-w-[32px] items-center justify-center"
          >
            <span
              className={`h-2 rounded-full ${i === index ? 'w-6 bg-ms-gold-highlight' : 'w-2 bg-white/50'}`}
            />
          </button>
        ))}
        {!reducedMotion && (
          <button
            type="button"
            aria-label={msg(paused ? 'casino:playSlides' : 'casino:pauseSlides')}
            onClick={() => setPaused((prev) => !prev)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center text-white/80"
          >
            {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
          </button>
        )}
      </div>
    </section>
  );
}

function CheckInPopup() {
  const msg = getMessages(useSettingsStore((s) => s.language));
  const [open, setOpen] = useState(
    () =>
      isCheckInReady(useCasinoStore.getState()) && sessionStorage.getItem(POPUP_SEEN_KEY) === null,
  );

  function close() {
    sessionStorage.setItem(POPUP_SEEN_KEY, '1');
    setOpen(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="dark fixed inset-0 z-40 bg-black/70" />
        <Dialog.Content
          aria-describedby={undefined}
          className="dark surface-accent fixed top-1/2 left-1/2 z-40 max-h-[80dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border-2 border-ms-gold p-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <Dialog.Title className="font-heading text-xl font-bold text-ms-gold-highlight">
              {msg('casino:dailyCheckIn')}
            </Dialog.Title>
            <Dialog.Close
              aria-label={msg('casino:close')}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg"
            >
              <X className="size-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <CheckInCard onClaimed={() => window.setTimeout(close, 1200)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export type GameCategory = 'all' | 'slot' | 'lottery';

const CATEGORIES = [
  { id: 'all', to: '/', label: 'casino:popular', Icon: Flame },
  { id: 'slot', to: '/slot', label: 'casino:slots', Icon: LayoutGrid },
  { id: 'lottery', to: '/lottery', label: 'casino:lottery', Icon: Ticket },
] as const;

const PAGE_TITLE = {
  all: 'titles:home',
  slot: 'titles:slots',
  lottery: 'titles:lotteries',
} as const;

export default function CasinoHomePage({ category = 'all' }: { category?: GameCategory }) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  usePageTitle(msg(PAGE_TITLE[category]));

  const isHome = category === 'all';
  const heading = msg(
    isHome ? 'casino:popularGames' : category === 'slot' ? 'casino:slots' : 'casino:lottery',
  );

  return (
    <div className="space-y-6">
      {isHome && (
        <>
          <h1 className="sr-only">{msg('casino:siteHeading')}</h1>
          <Banner />
          <CheckInPopup />
        </>
      )}

      <nav aria-label={msg('casino:gameCategories')} className="grid grid-cols-3 gap-2 sm:gap-3">
        {CATEGORIES.map(({ id, to, label, Icon }) => (
          <Link
            key={id}
            to={to}
            aria-current={category === id ? 'page' : undefined}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl border text-sm font-semibold sm:flex-row sm:gap-2 sm:text-base ${
              category === id
                ? 'border-ms-gold-highlight bg-ms-accent text-ms-gold-highlight'
                : 'border-ms-border-control bg-ms-surface text-ms-text hover:border-ms-gold-highlight'
            }`}
          >
            <Icon className="size-5 text-ms-gold" aria-hidden="true" />
            {msg(label)}
          </Link>
        ))}
      </nav>

      <div className={isHome ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]' : ''}>
        <section aria-labelledby="games-heading" className="min-w-0 space-y-3">
          {isHome ? (
            <h2
              id="games-heading"
              className="font-heading text-xl font-semibold text-ms-gold-highlight"
            >
              {heading}
            </h2>
          ) : (
            <h1
              id="games-heading"
              className="font-heading text-2xl font-semibold text-ms-gold-highlight"
            >
              {heading}
            </h1>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CASINO_GAMES.filter((game) => isHome || game.kind === category).map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
        {isHome && <WinnersPanel />}
      </div>

      {isHome && (
        <section aria-labelledby="coming-heading" className="space-y-3">
          <h2
            id="coming-heading"
            className="font-heading text-xl font-semibold text-ms-gold-highlight"
          >
            {msg('casino:comingSoon')}
          </h2>
          <ul className="grid grid-cols-3 gap-3 opacity-60 sm:grid-cols-4 lg:grid-cols-7">
            {COMING_LATER_GAMES.map((game) => (
              <li key={game.id}>
                <Placeholder
                  assetId="cover-coming-later"
                  label={lang === 'th' ? game.nameTh : game.nameEn}
                  showLabel
                  className="pb-3"
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
