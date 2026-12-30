import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Calculator,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  History,
  Pause,
  Phone,
  Play,
  Scale,
  Info,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import type { ExperimentRecord, MinorUnits } from '@/engine';
import { experimentService } from '@/services/experiment';
import { Placeholder } from '@/shared/components/Placeholder';
import { THAILAND_MENTAL_HEALTH_HOTLINE } from '@/shared/constants/help';
import type { PlaceholderAssetId } from '@/shared/constants/placeholders';
import { COMING_LATER_GAMES } from '@/shared/constants/scenarios';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { formatCredits, formatDateTime, formatNumber, formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import {
  AVAILABLE_GAMES,
  SLOT_LOW_RETURN_METRICS,
  SLOT_LOW_VOL_METRICS,
  SLOT_STANDARD_METRICS,
  SLOT_STANDARD_PARTIAL_RETURN_RATE,
} from './gameCatalog';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

interface HeroSlide {
  id: string;
  assetId: PlaceholderAssetId;
  titleTh: string;
  titleEn: string;
  subtitleTh: string;
  subtitleEn: string;
  ctaTh: string;
  ctaEn: string;
  to: string;
  placeholderLabelTh: string;
  placeholderLabelEn: string;
}

const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: 'try',
    assetId: 'hero-try',
    titleTh: inThai('home:tryItWithoutRealMoney'),
    titleEn: inEnglish('home:tryItWithoutRealMoney'),
    subtitleTh: inThai('home:runSingleOrLargeBatchSlotAnd'),
    subtitleEn: inEnglish('home:runSingleOrLargeBatchSlotAnd'),
    ctaTh: inThai('home:openSlotLab'),
    ctaEn: inEnglish('home:openSlotLab'),
    to: '/lab/slot',
    placeholderLabelTh: inThai('home:tryWithoutRealMoney'),
    placeholderLabelEn: inEnglish('home:tryWithoutRealMoney'),
  },
  {
    id: 'odds',
    assetId: 'hero-odds',
    titleTh: inThai('home:seeTheOddsBehindTheGame'),
    titleEn: inEnglish('home:seeTheOddsBehindTheGame'),
    subtitleTh: inThai('home:inspectReelWeightsPayTablesTheoreticalRtp'),
    subtitleEn: inEnglish('home:inspectReelWeightsPayTablesTheoreticalRtp'),
    ctaTh: inThai('home:openBehindTheGame'),
    ctaEn: inEnglish('home:openBehindTheGame'),
    to: '/behind/slot',
    placeholderLabelTh: inThai('home:oddsBehindTheGame'),
    placeholderLabelEn: inEnglish('home:oddsBehindTheGame'),
  },
  {
    id: 'cost',
    assetId: 'hero-cost',
    titleTh: inThai('home:whatDoesItCostInAYear'),
    titleEn: inEnglish('home:whatDoesItCostInAYear'),
    subtitleTh: inThai('home:estimateAnnualTurnoverExpectedNetLossAnd'),
    subtitleEn: inEnglish('home:estimateAnnualTurnoverExpectedNetLossAnd'),
    ctaTh: inThai('home:openImpactCalculator'),
    ctaEn: inEnglish('home:openImpactCalculator'),
    to: '/impact',
    placeholderLabelTh: inThai('home:annualFinancialAndTimeImpact'),
    placeholderLabelEn: inEnglish('home:annualFinancialAndTimeImpact'),
  },
];

const CAROUSEL_INTERVAL_MS = 8000;

interface LatestSummaryView {
  id: string;
  title: string;
  createdAt: string;
  kindLabelTh: string;
  kindLabelEn: string;
  netMinor: MinorUnits;
  detailTh: string;
  detailEn: string;
  isPopulationMean: boolean;
}

function summarizeRecord(record: ExperimentRecord, lang: 'th' | 'en'): LatestSummaryView {
  switch (record.kind) {
    case 'single':
    case 'batch':
    case 'comparison': {
      const firstRun = record.runs[0];
      const netMinor = firstRun ? firstRun.summary.net : 0;
      const trials = firstRun ? firstRun.summary.trials : 0;
      const kindMap = {
        single: { th: inThai('home:singleTrials'), en: inEnglish('home:singleTrials') },
        batch: { th: inThai('home:batchSimulation'), en: inEnglish('home:batchSimulation') },
        comparison: {
          th: inThai('home:longTermComparison'),
          en: inEnglish('home:longTermComparison'),
        },
      }[record.kind];
      return {
        id: record.id,
        title: record.title,
        createdAt: record.createdAt,
        kindLabelTh: kindMap.th,
        kindLabelEn: kindMap.en,
        netMinor,
        detailTh: inThai('home:trials', { trials: formatNumber(trials, lang, 0) }),
        detailEn: inEnglish('home:trials', { trials: formatNumber(trials, lang, 0) }),
        isPopulationMean: false,
      };
    }
    case 'fairness': {
      const summary = record.result.actual;
      return {
        id: record.id,
        title: record.title,
        createdAt: record.createdAt,
        kindLabelTh: inThai('home:fairnessLab'),
        kindLabelEn: inEnglish('home:fairnessLab'),
        netMinor: summary.net,
        detailTh: inThai('home:trials', { trials: formatNumber(summary.trials, lang, 0) }),
        detailEn: inEnglish('home:trials', { trials: formatNumber(summary.trials, lang, 0) }),
        isPopulationMean: false,
      };
    }
    case 'population': {
      const meanNetMinor = Math.round(record.summary.meanNet);
      return {
        id: record.id,
        title: record.title,
        createdAt: record.createdAt,
        kindLabelTh: inThai('home:populationSimulation'),
        kindLabelEn: inEnglish('home:populationSimulation'),
        netMinor: meanNetMinor,
        detailTh: inThai('home:simulatedPlayers', {
          players: formatNumber(record.players, lang, 0),
        }),
        detailEn: inEnglish('home:simulatedPlayers', {
          players: formatNumber(record.players, lang, 0),
        }),
        isPopulationMean: true,
      };
    }
  }
}

function useIsDesktopBanner(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(min-width: 768px)');
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

export default function HomePage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const reducedMotion = useReducedMotion();
  const isDesktopBanner = useIsDesktopBanner();

  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [userStopped, setUserStopped] = useState(false);

  const [latestRecord, setLatestRecord] = useState<ExperimentRecord | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [storageUnavailable, setStorageUnavailable] = useState(false);

  usePageTitle(msg('titles:home'));

  // Auto-advance carousel every 8 seconds unless reduced motion, paused, or user interacted
  const shouldAutoAdvance = !reducedMotion && !isPaused && !userStopped;

  useEffect(() => {
    if (!shouldAutoAdvance) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, CAROUSEL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [shouldAutoAdvance]);

  useEffect(() => {
    let cancelled = false;
    experimentService
      .listExperiments()
      .then((result) => {
        if (cancelled) return;
        setLatestRecord(result.records[0] ?? null);
        setStorageUnavailable(result.storageUnavailable);
        setHistoryLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLatestRecord(null);
        setHistoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentSlide = HERO_SLIDES[slideIndex]!;

  const handlePrevSlide = () => {
    setUserStopped(true);
    setIsPaused(true);
    setSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNextSlide = () => {
    setUserStopped(true);
    setIsPaused(true);
    setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handleSelectSlide = (index: number) => {
    setUserStopped(true);
    setIsPaused(true);
    setSlideIndex(index);
  };

  const handleTogglePause = () => {
    if (reducedMotion) return;
    if (isPaused || userStopped) {
      setUserStopped(false);
      setIsPaused(false);
    } else {
      setIsPaused(true);
    }
  };

  const categories = [
    {
      to: '/lab/slot',
      labelTh: inThai('home:slot'),
      labelEn: inEnglish('home:slot'),
      icon: <FlaskConical className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/lab/lottery',
      labelTh: inThai('home:lottery'),
      labelEn: inEnglish('home:lottery'),
      icon: <Ticket className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/fairness',
      labelTh: inThai('home:fairness'),
      labelEn: inEnglish('home:fairness'),
      icon: <Scale className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/psychology',
      labelTh: inThai('home:psychology'),
      labelEn: inEnglish('home:psychology'),
      icon: <Brain className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/impact',
      labelTh: inThai('home:impact'),
      labelEn: inEnglish('home:impact'),
      icon: <Calculator className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/knowledge',
      labelTh: inThai('home:knowledge'),
      labelEn: inEnglish('home:knowledge'),
      icon: <BookOpen className="size-5 text-ms-gold" aria-hidden="true" />,
    },
  ];

  const highlights = [
    {
      id: 'partial-return',
      stat: `${formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1)} / ${formatPercent(SLOT_STANDARD_PARTIAL_RETURN_RATE, lang, 1)}`,
      titleTh: inThai('home:frequentHitsMostlyNetLosses'),
      titleEn: inEnglish('home:frequentHitsMostlyNetLosses'),
      bodyTh: inThai('home:inTheHypotheticalStandardSlotOfSpins', {
        hitFrequency: formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1),
        partialReturnRate: formatPercent(SLOT_STANDARD_PARTIAL_RETURN_RATE, lang, 1),
      }),
      bodyEn: inEnglish('home:inTheHypotheticalStandardSlotOfSpins', {
        hitFrequency: formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1),
        partialReturnRate: formatPercent(SLOT_STANDARD_PARTIAL_RETURN_RATE, lang, 1),
      }),
      to: '/psychology/losses-disguised-as-wins',
      linkLabelTh: inThai('home:exploreLossesDisguisedAsWins'),
      linkLabelEn: inEnglish('home:exploreLossesDisguisedAsWins'),
    },
    {
      id: 'same-hit-different-rtp',
      stat: `${formatPercent(SLOT_STANDARD_METRICS.rtp, lang, 2)} vs ${formatPercent(SLOT_LOW_RETURN_METRICS.rtp, lang, 2)}`,
      titleTh: inThai('home:sameHitRateVeryDifferentRtp'),
      titleEn: inEnglish('home:sameHitRateVeryDifferentRtp'),
      bodyTh: inThai('home:standardSlotRtpAndLowReturnSlot', {
        rtp: formatPercent(SLOT_STANDARD_METRICS.rtp, lang, 2),
        rtp2: formatPercent(SLOT_LOW_RETURN_METRICS.rtp, lang, 2),
        hitFrequency: formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1),
      }),
      bodyEn: inEnglish('home:standardSlotRtpAndLowReturnSlot', {
        rtp: formatPercent(SLOT_STANDARD_METRICS.rtp, lang, 2),
        rtp2: formatPercent(SLOT_LOW_RETURN_METRICS.rtp, lang, 2),
        hitFrequency: formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1),
      }),
      to: '/behind/slot',
      linkLabelTh: inThai('home:compareInBehindTheGame'),
      linkLabelEn: inEnglish('home:compareInBehindTheGame'),
    },
    {
      id: 'low-volatility-edge',
      stat: `${formatPercent(SLOT_LOW_VOL_METRICS.houseEdge, lang, 2)}`,
      titleTh: inThai('home:lowerVolatilityStillKeepsTheHouseEdge'),
      titleEn: inEnglish('home:lowerVolatilityStillKeepsTheHouseEdge'),
      bodyTh: inThai('home:lowVolatilitySlotRtpCreatesSmallerSwings', {
        rtp: formatPercent(SLOT_LOW_VOL_METRICS.rtp, lang, 2),
        houseEdge: formatPercent(SLOT_LOW_VOL_METRICS.houseEdge, lang, 2),
      }),
      bodyEn: inEnglish('home:lowVolatilitySlotRtpCreatesSmallerSwings', {
        rtp: formatPercent(SLOT_LOW_VOL_METRICS.rtp, lang, 2),
        houseEdge: formatPercent(SLOT_LOW_VOL_METRICS.houseEdge, lang, 2),
      }),
      to: '/long-term',
      linkLabelTh: inThai('home:seeLongTermSimulation'),
      linkLabelEn: inEnglish('home:seeLongTermSimulation'),
    },
  ];

  const latestView = latestRecord ? summarizeRecord(latestRecord, lang) : null;

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
          {msg('home:interactiveGamblingMechanicsLab')}
        </h1>
        <p className="max-w-2xl text-sm text-ms-muted sm:text-base">
          {msg('home:experimentWithVirtualCreditsRevealTheMath')}
        </p>
      </header>

      {/* Hero carousel */}
      <section
        aria-roledescription="carousel"
        aria-label={msg('home:featuredHighlights')}
        className="overflow-hidden rounded-xl border border-ms-border bg-ms-surface"
      >
        <div className="p-3 sm:p-4">
          <Placeholder
            assetId={currentSlide.assetId}
            ratio={isDesktopBanner ? '3 / 1' : '16 / 9'}
            label={
              lang === 'th' ? currentSlide.placeholderLabelTh : currentSlide.placeholderLabelEn
            }
            className="text-base sm:text-xl"
          />
        </div>

        <div className="surface-accent border-t border-ms-border p-4 sm:p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <h2 className="font-heading text-xl font-semibold text-[#FFF4DC] sm:text-2xl">
                {lang === 'th' ? currentSlide.titleTh : currentSlide.titleEn}
              </h2>
              <p className="max-w-2xl text-sm text-[#C9B896]">
                {lang === 'th' ? currentSlide.subtitleTh : currentSlide.subtitleEn}
              </p>
            </div>

            <div className="shrink-0">
              <Link
                to={currentSlide.to}
                className="btn-primary-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-95"
              >
                <span>{lang === 'th' ? currentSlide.ctaTh : currentSlide.ctaEn}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Carousel controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#49351C] pt-3">
            <div
              className="flex items-center gap-1"
              role="tablist"
              aria-label={msg('home:chooseSlide')}
            >
              {HERO_SLIDES.map((slide, idx) => {
                const active = idx === slideIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={msg('home:slide', {
                      idx: idx + 1,
                      title: lang === 'th' ? slide.titleTh : slide.titleEn,
                    })}
                    onClick={() => handleSelectSlide(idx)}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg"
                  >
                    <span
                      className={`h-2.5 rounded-full transition-all ${
                        active ? 'w-6 bg-[#F5D98A]' : 'w-2.5 bg-[#C9B896]/50'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {reducedMotion && (
                <span className="text-xs text-[#C9B896]">
                  {msg('home:autoAdvanceOffReducedMotion')}
                </span>
              )}
              <button
                type="button"
                onClick={handlePrevSlide}
                aria-label={msg('home:previousSlide')}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#8A6D3B] bg-[#1A1510]/60 text-[#FFF4DC] hover:border-[#F5D98A]"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNextSlide}
                aria-label={msg('home:nextSlide')}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#8A6D3B] bg-[#1A1510]/60 text-[#FFF4DC] hover:border-[#F5D98A]"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleTogglePause}
                disabled={reducedMotion}
                aria-label={
                  shouldAutoAdvance ? msg('home:pauseAutoAdvance') : msg('home:resumeAutoAdvance')
                }
                aria-pressed={!shouldAutoAdvance}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#8A6D3B] bg-[#1A1510]/60 text-[#FFF4DC] hover:border-[#F5D98A] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {shouldAutoAdvance ? (
                  <Pause className="size-4" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category row (horizontally scrollable on mobile) */}
      <section aria-labelledby="home-categories-heading" className="space-y-3">
        <h2
          id="home-categories-heading"
          className="font-heading text-lg font-semibold text-ms-gold"
        >
          {msg('home:exploreByCategory')}
        </h2>
        <div className="flex gap-2.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.to}
              to={cat.to}
              className="flex min-h-[44px] min-w-[112px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-ms-border bg-ms-surface px-3 py-3 text-center text-sm font-medium text-ms-text transition-colors hover:border-ms-gold-highlight sm:min-w-0"
            >
              {cat.icon}
              <span>{lang === 'th' ? cat.labelTh : cat.labelEn}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured simulations and game cover grid */}
      <section aria-labelledby="home-games-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="home-games-heading" className="font-heading text-lg font-semibold text-ms-gold">
              {msg('home:simulationsGameCovers')}
            </h2>
            <p className="text-xs text-ms-muted">
              {msg('home:hypotheticalScenarioNotBasedOnAReal')}
            </p>
          </div>
          <Link
            to="/lab"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-surface px-3.5 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            <span>{msg('home:openGameLobby')}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {AVAILABLE_GAMES.map((game) => (
            <Link
              key={game.id}
              to={game.labPath}
              className="group flex flex-col overflow-hidden rounded-xl border border-ms-border bg-ms-surface p-2.5 transition-colors hover:border-ms-gold-highlight"
            >
              <Placeholder
                assetId={game.coverAssetId}
                label={lang === 'th' ? game.coverLabelTh : game.coverLabelEn}
              />
              <div className="mt-2.5 flex flex-1 flex-col justify-between gap-1.5">
                <h3 className="font-heading text-sm font-semibold text-ms-text group-hover:text-ms-gold">
                  {lang === 'th' ? game.nameTh : game.nameEn}
                </h3>
                <div className="space-y-0.5 text-xs tabular-nums text-ms-muted">
                  <div>
                    RTP:{' '}
                    <span className="font-semibold text-ms-text">
                      {formatPercent(game.metrics.rtp, lang, 2)}
                    </span>
                  </div>
                  <div>
                    {msg('home:houseEdge')}:{' '}
                    <span className="font-semibold text-ms-loss">
                      {formatPercent(game.metrics.houseEdge, lang, 2)}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}

          {COMING_LATER_GAMES.map((game) => (
            <article
              key={game.id}
              aria-disabled="true"
              className="flex flex-col overflow-hidden rounded-xl border border-ms-border/70 bg-ms-surface/70 p-2.5 opacity-80"
            >
              <Placeholder
                assetId="cover-coming-later"
                label={lang === 'th' ? game.nameTh : game.nameEn}
              />
              <div className="mt-2.5 flex flex-1 flex-col justify-between gap-1">
                <h3 className="font-heading text-sm font-semibold text-ms-text">
                  {lang === 'th' ? game.nameTh : game.nameEn}
                </h3>
                <span className="text-xs text-ms-muted">{msg('home:comingLater')}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Three educational highlights from section 8 */}
      <section aria-labelledby="home-highlights-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-ms-gold" aria-hidden="true" />
          <h2
            id="home-highlights-heading"
            className="font-heading text-lg font-semibold text-ms-gold"
          >
            {msg('home:keyFindingsFromTheModels')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {highlights.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-ms-border bg-ms-surface p-4"
            >
              <div className="space-y-2">
                <p className="font-heading text-xl font-semibold tabular-nums text-ms-gold">
                  {item.stat}
                </p>
                <h3 className="font-heading text-base font-semibold text-ms-text">
                  {lang === 'th' ? item.titleTh : item.titleEn}
                </h3>
                <p className="text-sm leading-relaxed text-ms-muted">
                  {lang === 'th' ? item.bodyTh : item.bodyEn}
                </p>
              </div>
              <div className="mt-4 pt-2">
                <Link
                  to={item.to}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ms-gold hover:underline"
                >
                  <span>{lang === 'th' ? item.linkLabelTh : item.linkLabelEn}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Latest experiment summary */}
      <section
        aria-labelledby="home-latest-heading"
        className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="size-5 text-ms-gold" aria-hidden="true" />
            <h2
              id="home-latest-heading"
              className="font-heading text-lg font-semibold text-ms-gold"
            >
              {msg('home:yourLatestExperiment')}
            </h2>
          </div>
          {latestView && (
            <Link
              to="/history"
              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-ms-muted hover:text-ms-gold"
            >
              <span>{msg('home:allHistory')}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        {historyLoading ? (
          <p className="text-sm text-ms-muted">{msg('home:loadingLocalHistory')}</p>
        ) : latestView ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-ms-border bg-ms-bg px-2 py-0.5 text-xs font-medium text-ms-muted">
                  {lang === 'th' ? latestView.kindLabelTh : latestView.kindLabelEn}
                </span>
                <span className="text-xs text-ms-muted">
                  {formatDateTime(latestView.createdAt, lang)}
                </span>
              </div>
              <h3 className="font-heading text-base font-semibold text-ms-text">
                {latestView.title}
              </h3>
              <p className="text-sm tabular-nums text-ms-muted">
                {lang === 'th' ? latestView.detailTh : latestView.detailEn} ·{' '}
                <span
                  className={
                    latestView.netMinor < 0
                      ? 'font-semibold text-ms-loss'
                      : latestView.netMinor > 0
                        ? 'font-semibold text-ms-gain'
                        : 'font-semibold text-ms-text'
                  }
                >
                  {latestView.isPopulationMean
                    ? msg('home:meanNet')
                    : latestView.netMinor < 0
                      ? msg('home:netLoss')
                      : latestView.netMinor > 0
                        ? msg('home:netGain')
                        : msg('home:breakEven')}
                  {formatCredits(latestView.netMinor, lang, { signed: true })}
                </span>
              </p>
            </div>

            <Link
              to={`/history/${latestView.id}`}
              className="btn-primary-gold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold"
            >
              <span>{msg('home:viewExperimentReport')}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-ms-text">
                {msg('home:noSavedExperimentsOnThisDeviceYet')}
              </p>
              <p className="text-xs text-ms-muted">
                {storageUnavailable
                  ? msg('home:localStorageIsUnavailableInThisBrowser')
                  : msg('home:startWithTheDefaultStandardSlotExperiment')}
              </p>
            </div>

            <Link
              to="/lab/slot"
              className="btn-primary-gold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold"
            >
              <span>{msg('home:startDefaultSlotExperiment')}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      {/* Help resources and project info */}
      <section
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
        aria-label={msg('home:helpResourcesAndProjectInformation')}
      >
        <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Phone className="size-5 text-ms-gold" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-ms-gold">
              {msg('home:getHelp')}
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ms-muted">
            {msg('home:ifGamblingIsAffectingFinancesRelationships')}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <a
              href={THAILAND_MENTAL_HEALTH_HOTLINE.href}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-bg px-4 py-2 text-sm font-semibold text-ms-text hover:border-ms-gold-highlight"
            >
              <Phone className="size-4 text-ms-gold" aria-hidden="true" />
              <span>
                {lang === 'th'
                  ? THAILAND_MENTAL_HEALTH_HOTLINE.nameTh
                  : THAILAND_MENTAL_HEALTH_HOTLINE.nameEn}
              </span>
            </a>
          </div>
          <p className="mt-2.5 text-xs text-ms-muted">
            {msg('home:lastCheckedPleaseConfirmCurrentOperating', {
              lastChecked: THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked,
            })}
          </p>
        </div>

        <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Info className="size-5 text-ms-gold" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-ms-gold">
              {msg('home:aboutMindslot888')}
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ms-muted">
            {msg('home:mindslot888IsAFreeLocalFirstEducational')}
          </p>
          <div className="mt-3">
            <Link
              to="/knowledge"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ms-gold hover:underline"
            >
              <span>{msg('home:readKnowledgeCenterReferences')}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
