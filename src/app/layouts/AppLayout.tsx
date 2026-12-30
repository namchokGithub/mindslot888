import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { LazyMotion, domAnimation, useAnimationControls } from 'motion/react';
import * as m from 'motion/react-m';
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  Home,
  FlaskConical,
  Gamepad2,
  Scale,
  History,
  Menu,
  X,
  Sun,
  Moon,
  Languages,
  TrendingUp,
  Users,
  Calculator,
  Brain,
  BookOpen,
  Settings,
  Eye,
} from 'lucide-react';
import { useSettingsStore } from '@/stores/settings';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { cn } from '@/shared/utils/cn';
import { PwaUpdateBanner } from '@/app/providers/PwaUpdateBanner';

interface NavItem {
  to: string;
  labelKey:
    | 'home'
    | 'lab'
    | 'labLobby'
    | 'play'
    | 'playSlot'
    | 'playLottery'
    | 'slotLab'
    | 'lotteryLab'
    | 'behindSlot'
    | 'behindLottery'
    | 'fairness'
    | 'longTerm'
    | 'population'
    | 'impact'
    | 'psychology'
    | 'knowledge'
    | 'history'
    | 'settings';
  icon: ReactNode;
  end?: boolean;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'home', icon: <Home className="size-4" />, end: true },
  { to: '/lab', labelKey: 'labLobby', icon: <FlaskConical className="size-4" />, end: true },
  { to: '/play/slot', labelKey: 'playSlot', icon: <Gamepad2 className="size-4" /> },
  { to: '/play/lottery', labelKey: 'playLottery', icon: <Gamepad2 className="size-4" /> },
  { to: '/lab/slot', labelKey: 'slotLab', icon: <FlaskConical className="size-4" /> },
  { to: '/lab/lottery', labelKey: 'lotteryLab', icon: <FlaskConical className="size-4" /> },
  { to: '/behind/slot', labelKey: 'behindSlot', icon: <Eye className="size-4" /> },
  { to: '/behind/lottery', labelKey: 'behindLottery', icon: <Eye className="size-4" /> },
  { to: '/fairness', labelKey: 'fairness', icon: <Scale className="size-4" /> },
  { to: '/long-term', labelKey: 'longTerm', icon: <TrendingUp className="size-4" /> },
  { to: '/population', labelKey: 'population', icon: <Users className="size-4" /> },
  { to: '/impact', labelKey: 'impact', icon: <Calculator className="size-4" /> },
  { to: '/psychology', labelKey: 'psychology', icon: <Brain className="size-4" /> },
  { to: '/knowledge', labelKey: 'knowledge', icon: <BookOpen className="size-4" /> },
  { to: '/history', labelKey: 'history', icon: <History className="size-4" /> },
  { to: '/settings', labelKey: 'settings', icon: <Settings className="size-4" /> },
];

const BOTTOM_NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'home', icon: <Home className="size-5" />, end: true },
  { to: '/play', labelKey: 'play', icon: <Gamepad2 className="size-5" /> },
  { to: '/lab', labelKey: 'lab', icon: <FlaskConical className="size-5" /> },
  { to: '/history', labelKey: 'history', icon: <History className="size-5" /> },
];

const PAGE_FADE_SECONDS = 0.18;

export function AppLayout() {
  const { t } = useTranslation(['common', 'nav']);
  const theme = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const toggleTheme = useSettingsStore((s) => s.toggleTheme);
  const toggleLanguage = useSettingsStore((s) => s.toggleLanguage);
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const pageAnimation = useAnimationControls();
  const shownPathRef = useRef(pathname);
  const [moreOpen, setMoreOpen] = useState(false);

  // Fades the page without a key on the wrapper, because a key would reset the state of the page
  // when only a route parameter changes.
  useLayoutEffect(() => {
    if (shownPathRef.current === pathname) return;
    shownPathRef.current = pathname;
    if (reducedMotion) {
      pageAnimation.set({ opacity: 1 });
      return;
    }
    pageAnimation.set({ opacity: 0 });
    void pageAnimation.start({ opacity: 1, transition: { duration: PAGE_FADE_SECONDS } });
  }, [pathname, reducedMotion, pageAnimation]);

  return (
    <div className="flex min-h-dvh w-full bg-ms-bg text-ms-text">
      {/* New pages open at the top. Back and Forward return to the earlier position. */}
      <ScrollRestoration />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-ms-surface focus:px-4 focus:py-2 focus:text-ms-gold"
      >
        {t('common:skipToContent')}
      </a>

      {/* Desktop sidebar (1024px+) */}
      <aside
        aria-label={t('nav:primaryNavigation')}
        className="sticky top-0 hidden h-dvh w-[240px] shrink-0 flex-col border-r border-ms-border bg-ms-surface lg:flex"
      >
        <div className="flex h-14 items-center justify-between border-b border-ms-border px-4">
          <NavLink to="/" className="font-heading text-lg font-semibold tracking-wide text-ms-gold">
            {t('common:brandName')}
          </NavLink>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {SIDEBAR_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-[44px] items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                        : 'border-transparent text-ms-text hover:border-ms-border hover:bg-ms-bg/40',
                    )
                  }
                >
                  {item.icon}
                  <span className="truncate">{t(`nav:${item.labelKey}`)}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 border-t border-ms-border p-3">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t('common:languageSwitch')}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm font-medium text-ms-text"
          >
            <Languages className="size-4" />
            <span>{t('common:languageOrder')}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={t('common:switchTheme')}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-bg text-ms-text"
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile & tablet header (<1024px) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ms-border bg-ms-surface px-4 lg:hidden">
          <NavLink to="/" className="font-heading text-lg font-semibold tracking-wide text-ms-gold">
            {t('common:brandName')}
          </NavLink>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t('common:languageSwitch')}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border border-ms-border-control bg-ms-bg px-2.5 text-xs font-semibold text-ms-text"
            >
              <Languages className="size-4" />
              <span>{language.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t('common:switchTheme')}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-bg text-ms-text"
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </div>
        </header>

        {/* Persistent Educational simulation notice */}
        <div
          role="note"
          data-testid="educational-notice"
          className="surface-accent border-b border-ms-border px-4 py-2 text-center text-xs font-medium sm:text-sm"
        >
          {t('common:educationalNotice')}
        </div>

        <PwaUpdateBanner />

        {/* Main page content */}
        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 lg:px-8 lg:pb-10"
        >
          <LazyMotion features={domAnimation} strict>
            <m.div animate={pageAnimation}>
              <Outlet />
            </m.div>
          </LazyMotion>
        </main>
      </div>

      {/* Fixed bottom navigation (<1024px) */}
      <nav
        aria-label={t('nav:primaryNavigation')}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-ms-border bg-ms-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {BOTTOM_NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors',
                    isActive
                      ? 'border-t-2 border-ms-gold-highlight text-ms-gold'
                      : 'border-t-2 border-transparent text-ms-muted',
                  )
                }
              >
                {item.icon}
                <span className="truncate">{t(`nav:${item.labelKey}`)}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              aria-controls="more-nav-sheet"
              className="flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 border-t-2 border-transparent px-1 py-1.5 text-[11px] font-medium text-ms-muted"
            >
              <Menu className="size-5" />
              <span className="truncate">{t('nav:more')}</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* More sheet for mobile/tablet */}
      {moreOpen && (
        <div
          id="more-nav-sheet"
          role="dialog"
          aria-modal="true"
          aria-label={t('nav:moreTitle')}
          className="fixed inset-0 z-50 flex items-end bg-black/60 lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="max-h-[80dvh] w-full overflow-y-auto rounded-t-2xl border-t border-ms-border bg-ms-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-base font-semibold text-ms-gold">
                {t('nav:moreTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t('common:close')}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-ms-border-control text-ms-text"
              >
                <X className="size-4" />
              </button>
            </div>
            <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {SIDEBAR_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-[44px] items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium',
                        isActive
                          ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                          : 'border-ms-border text-ms-text',
                      )
                    }
                  >
                    {item.icon}
                    <span>{t(`nav:${item.labelKey}`)}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
