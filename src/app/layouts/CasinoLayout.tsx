import { NavLink, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  Coins,
  FlaskConical,
  Gift,
  Home,
  Languages,
  LayoutGrid,
  ReceiptText,
  Ticket,
} from 'lucide-react';
import { getMessages } from '@/app/i18n/messages';
import { PwaUpdateBanner } from '@/app/providers/PwaUpdateBanner';
import { cn } from '@/shared/utils/cn';
import { formatCredits } from '@/shared/utils/format';
import { isCheckInReady, useCasinoStore } from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';
import { PageOutlet } from './PageOutlet';

const NAV_ITEMS = [
  { to: '/', label: 'casino:home', Icon: Home },
  { to: '/slot', label: 'casino:slots', Icon: LayoutGrid },
  { to: '/lottery', label: 'casino:lottery', Icon: Ticket },
  { to: '/promotions', label: 'casino:promotions', Icon: Gift },
  { to: '/bets', label: 'casino:myBets', Icon: ReceiptText },
] as const;

const ARTWORK_URL = `${import.meta.env.BASE_URL}images/artwork`;

/** Layout of the play site. It is always dark, whatever theme the lab uses. */
export function CasinoLayout() {
  const { t } = useTranslation('common');
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const toggleLanguage = useSettingsStore((s) => s.toggleLanguage);
  const shownBalance = useCasinoStore((s) => s.balance - s.hiddenPayout);
  const giftReady = useCasinoStore(isCheckInReady);

  return (
    <div className="dark flex min-h-dvh flex-col bg-ms-bg text-ms-text">
      {/* Decorative. It stays still below the header while the page scrolls. */}
      <picture aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-24 bottom-0">
        <source media="(orientation: landscape)" srcSet={`${ARTWORK_URL}/bg-casino-desktop.webp`} />
        <img
          src={`${ARTWORK_URL}/bg-casino-mobile.webp`}
          alt=""
          className="size-full object-cover object-top"
        />
      </picture>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-ms-surface focus:px-4 focus:py-2 focus:text-ms-gold"
      >
        {t('skipToContent')}
      </a>

      {/* Stays above every dialog and win screen */}
      <div
        role="note"
        data-testid="educational-notice"
        className="sticky top-0 z-50 flex h-8 items-center justify-center bg-ms-gold-highlight px-3 text-center text-xs font-bold text-ms-bg sm:text-sm"
      >
        {t('educationalNotice')}
      </div>

      <header className="sticky top-8 z-30 border-b border-ms-border-control bg-ms-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-4 lg:px-8">
          <Link
            to="/"
            className="font-heading text-lg font-bold text-ms-gold-highlight sm:text-2xl"
          >
            {t('brandName')}
          </Link>
          <nav
            aria-label={msg('casino:mainMenu')}
            className="hidden flex-1 justify-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[44px] items-center rounded-lg px-4 font-semibold',
                    isActive
                      ? 'bg-ms-accent text-ms-gold-highlight'
                      : 'text-ms-text hover:text-ms-gold-highlight',
                  )
                }
              >
                {msg(label)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 lg:ml-0">
            <div
              aria-label={msg('casino:balanceIs', { credits: formatCredits(shownBalance, lang) })}
              role="img"
              className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-ms-gold bg-black/40 px-3 font-semibold tabular-nums text-ms-gold-highlight"
            >
              <Coins className="size-4" aria-hidden="true" />
              {formatCredits(shownBalance, lang, { showUnit: false })}
            </div>
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t('languageSwitch')}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg text-xs font-semibold"
            >
              <Languages className="hidden size-4 sm:block" aria-hidden="true" />
              {lang.toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      <PwaUpdateBanner />

      <main
        id="main-content"
        className="relative mx-auto w-full max-w-7xl flex-1 px-3 pt-4 pb-6 lg:px-8"
      >
        <PageOutlet />
      </main>

      <footer className="relative mt-6 border-t border-ms-border bg-ms-surface px-4 pt-6 pb-28 text-center text-sm text-ms-muted lg:pb-6">
        <p>{msg('casino:footerNote')}</p>
        <Link
          to="/lab"
          className="mt-2 inline-flex min-h-[44px] items-center gap-2 font-semibold text-ms-gold underline-offset-4 hover:underline"
        >
          <FlaskConical className="size-4" aria-hidden="true" />
          {msg('casino:openLab')}
        </Link>
      </footer>

      <nav
        aria-label={msg('casino:mainMenu')}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-ms-border-control bg-ms-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative m-1 flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-semibold',
                    isActive
                      ? 'border-ms-gold bg-ms-accent text-ms-gold-highlight'
                      : 'border-transparent text-ms-muted',
                  )
                }
              >
                <Icon className="size-5" aria-hidden="true" />
                <span className="max-w-full truncate">{msg(label)}</span>
                {to === '/promotions' && giftReady && (
                  <span className="absolute top-1.5 right-[28%] size-2.5 rounded-full bg-casino-alert" />
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
