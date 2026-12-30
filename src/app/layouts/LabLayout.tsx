import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router';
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
import { cn } from '@/shared/utils/cn';
import { PageBackground } from './PageBackground';
import { PageOutlet } from './PageOutlet';
import { PwaUpdateBanner } from '@/app/providers/PwaUpdateBanner';

interface NavItem {
  to: string;
  labelKey:
    | 'home'
    | 'lab'
    | 'labHome'
    | 'playSite'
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
  { to: '/lab', labelKey: 'labHome', icon: <Home className="size-4" />, end: true },
  { to: '/lab/slot', labelKey: 'slotLab', icon: <FlaskConical className="size-4" /> },
  { to: '/lab/lottery', labelKey: 'lotteryLab', icon: <FlaskConical className="size-4" /> },
  { to: '/lab/behind/slot', labelKey: 'behindSlot', icon: <Eye className="size-4" /> },
  { to: '/lab/behind/lottery', labelKey: 'behindLottery', icon: <Eye className="size-4" /> },
  { to: '/lab/fairness', labelKey: 'fairness', icon: <Scale className="size-4" /> },
  { to: '/lab/long-term', labelKey: 'longTerm', icon: <TrendingUp className="size-4" /> },
  { to: '/lab/population', labelKey: 'population', icon: <Users className="size-4" /> },
  { to: '/lab/impact', labelKey: 'impact', icon: <Calculator className="size-4" /> },
  { to: '/lab/psychology', labelKey: 'psychology', icon: <Brain className="size-4" /> },
  { to: '/lab/knowledge', labelKey: 'knowledge', icon: <BookOpen className="size-4" /> },
  { to: '/lab/history', labelKey: 'history', icon: <History className="size-4" /> },
  { to: '/lab/settings', labelKey: 'settings', icon: <Settings className="size-4" /> },
  { to: '/', labelKey: 'playSite', icon: <Gamepad2 className="size-4" />, end: true },
];

const BOTTOM_NAV_ITEMS: NavItem[] = [
  { to: '/lab', labelKey: 'labHome', icon: <Home className="size-5" />, end: true },
  { to: '/lab/slot', labelKey: 'lab', icon: <FlaskConical className="size-5" /> },
  { to: '/lab/fairness', labelKey: 'fairness', icon: <Scale className="size-5" /> },
  { to: '/lab/history', labelKey: 'history', icon: <History className="size-5" /> },
];

export function LabLayout() {
  const { t } = useTranslation(['common', 'nav']);
  const theme = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const toggleTheme = useSettingsStore((s) => s.toggleTheme);
  const toggleLanguage = useSettingsStore((s) => s.toggleLanguage);
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div className="flex min-h-dvh w-full bg-ms-bg text-ms-text">
      {/* The picture is dark, so the light theme keeps a plain background. It is dimmed, because
          headings and long text sit directly on it. */}
      {theme === 'dark' && <PageBackground className="top-22 opacity-45 lg:top-9 lg:left-60" />}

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
          <NavLink
            to="/lab"
            className="font-heading text-lg font-semibold tracking-wide text-ms-gold"
          >
            {t('common:labBrandName')}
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
          <NavLink
            to="/lab"
            className="font-heading text-lg font-semibold tracking-wide text-ms-gold"
          >
            {t('common:labBrandName')}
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
          className="surface-accent sticky top-14 z-30 border-b border-ms-border px-4 py-2 text-center text-xs font-medium sm:text-sm lg:top-0"
        >
          {t('common:educationalNotice')}
        </div>

        <PwaUpdateBanner />

        {/* Main page content */}
        <main
          id="main-content"
          className="relative mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 lg:px-8 lg:pb-10"
        >
          <PageOutlet />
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
