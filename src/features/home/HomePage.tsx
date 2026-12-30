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
    titleTh: 'ลองทดลองโดยไม่ใช้เงินจริง',
    titleEn: 'Try it without real money',
    subtitleTh:
      'ทดลองเล่นสล็อตและหวยด้วยเครดิตจำลองทีละครั้งหรือนับแสนรอบ เพื่อสังเกตผลลัพธ์จริงด้วยตัวคุณเอง',
    subtitleEn:
      'Run single or large-batch slot and lottery experiments with virtual credits to observe outcomes firsthand.',
    ctaTh: 'เปิดห้องทดลองสล็อต',
    ctaEn: 'Open Slot Lab',
    to: '/lab/slot',
    placeholderLabelTh: 'ทดลองโดยไม่ใช้เงินจริง',
    placeholderLabelEn: 'Try without real money',
  },
  {
    id: 'odds',
    assetId: 'hero-odds',
    titleTh: 'ดูอัตราต่อรองเบื้องหลังเกม',
    titleEn: 'See the odds behind the game',
    subtitleTh:
      'เปิดดูโครงสร้างวงล้อ ตารางจ่ายรางวัล RTP และความได้เปรียบของเจ้ามือที่คำนวณจากแบบจำลองโดยตรง',
    subtitleEn:
      'Inspect reel weights, pay tables, theoretical RTP, and house edge calculated directly from the model.',
    ctaTh: 'ดูเบื้องหลังเกม',
    ctaEn: 'Open Behind the Game',
    to: '/behind/slot',
    placeholderLabelTh: 'อัตราต่อรองเบื้องหลังเกม',
    placeholderLabelEn: 'Odds behind the game',
  },
  {
    id: 'cost',
    assetId: 'hero-cost',
    titleTh: 'ในหนึ่งปีอาจเสียไปเท่าไร?',
    titleEn: 'What does it cost in a year?',
    subtitleTh:
      'ประเมินยอดหมุนเวียน ค่าคาดหมายการขาดทุน และเวลาที่ใช้ในหนึ่งปีจากตัวเลขที่คุณกำหนดเอง',
    subtitleEn:
      'Estimate annual turnover, expected net loss, and time spent using your own assumptions.',
    ctaTh: 'คำนวณผลกระทบทางการเงินและเวลา',
    ctaEn: 'Open Impact Calculator',
    to: '/impact',
    placeholderLabelTh: 'ผลกระทบต่อเงินและเวลาในหนึ่งปี',
    placeholderLabelEn: 'Annual financial and time impact',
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
        single: { th: 'ทดลองทีละครั้ง', en: 'Single trials' },
        batch: { th: 'จำลองแบบชุด', en: 'Batch simulation' },
        comparison: { th: 'เปรียบเทียบระยะยาว', en: 'Long-term comparison' },
      }[record.kind];
      return {
        id: record.id,
        title: record.title,
        createdAt: record.createdAt,
        kindLabelTh: kindMap.th,
        kindLabelEn: kindMap.en,
        netMinor,
        detailTh: `${formatNumber(trials, lang, 0)} รอบ`,
        detailEn: `${formatNumber(trials, lang, 0)} trials`,
        isPopulationMean: false,
      };
    }
    case 'fairness': {
      const summary = record.result.actual;
      return {
        id: record.id,
        title: record.title,
        createdAt: record.createdAt,
        kindLabelTh: 'ห้องทดลองความยุติธรรม',
        kindLabelEn: 'Fairness Lab',
        netMinor: summary.net,
        detailTh: `${formatNumber(summary.trials, lang, 0)} รอบ`,
        detailEn: `${formatNumber(summary.trials, lang, 0)} trials`,
        isPopulationMean: false,
      };
    }
    case 'population': {
      const meanNetMinor = Math.round(record.summary.meanNet);
      return {
        id: record.id,
        title: record.title,
        createdAt: record.createdAt,
        kindLabelTh: 'จำลองกลุ่มผู้เล่น',
        kindLabelEn: 'Population simulation',
        netMinor: meanNetMinor,
        detailTh: `${formatNumber(record.players, lang, 0)} ผู้เล่นจำลอง`,
        detailEn: `${formatNumber(record.players, lang, 0)} simulated players`,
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
  const reducedMotion = useReducedMotion();
  const isDesktopBanner = useIsDesktopBanner();

  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [userStopped, setUserStopped] = useState(false);

  const [latestRecord, setLatestRecord] = useState<ExperimentRecord | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [storageUnavailable, setStorageUnavailable] = useState(false);

  useEffect(() => {
    document.title = lang === 'th' ? 'หน้าแรก — MindsLot888' : 'Home — MindsLot888';
  }, [lang]);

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
      labelTh: 'สล็อต',
      labelEn: 'Slot',
      icon: <FlaskConical className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/lab/lottery',
      labelTh: 'หวย',
      labelEn: 'Lottery',
      icon: <Ticket className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/fairness',
      labelTh: 'ความยุติธรรม',
      labelEn: 'Fairness',
      icon: <Scale className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/psychology',
      labelTh: 'จิตวิทยา',
      labelEn: 'Psychology',
      icon: <Brain className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/impact',
      labelTh: 'ผลกระทบ',
      labelEn: 'Impact',
      icon: <Calculator className="size-5 text-ms-gold" aria-hidden="true" />,
    },
    {
      to: '/knowledge',
      labelTh: 'คลังความรู้',
      labelEn: 'Knowledge',
      icon: <BookOpen className="size-5 text-ms-gold" aria-hidden="true" />,
    },
  ];

  const highlights = [
    {
      id: 'partial-return',
      stat: `${formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1)} / ${formatPercent(SLOT_STANDARD_PARTIAL_RETURN_RATE, lang, 1)}`,
      titleTh: 'ออกรางวัลบ่อย แต่ส่วนใหญ่ยังขาดทุน',
      titleEn: 'Frequent hits, mostly net losses',
      bodyTh: `ในสล็อตมาตรฐาน (สมมติ) มีการจ่ายคืน ${formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1)} ของรอบ แต่ ${formatPercent(SLOT_STANDARD_PARTIAL_RETURN_RATE, lang, 1)} เป็นการคืนเพียงครึ่งเดียวของเครดิตที่ลง ซึ่งยังคงเป็นการขาดทุนสุทธิ`,
      bodyEn: `In the hypothetical Standard Slot, ${formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1)} of spins return something, yet ${formatPercent(SLOT_STANDARD_PARTIAL_RETURN_RATE, lang, 1)} return only half the wager — still a net loss.`,
      to: '/psychology/losses-disguised-as-wins',
      linkLabelTh: 'ดูบทเรียนขาดทุนที่ดูเหมือนได้',
      linkLabelEn: 'Explore losses disguised as wins',
    },
    {
      id: 'same-hit-different-rtp',
      stat: `${formatPercent(SLOT_STANDARD_METRICS.rtp, lang, 2)} vs ${formatPercent(SLOT_LOW_RETURN_METRICS.rtp, lang, 2)}`,
      titleTh: 'ความถี่ออกรางวัลเท่ากัน แต่ผลตอบแทนต่างกันมาก',
      titleEn: 'Same hit rate, very different RTP',
      bodyTh: `สล็อตมาตรฐาน (RTP ${formatPercent(SLOT_STANDARD_METRICS.rtp, lang, 2)}) และสล็อตผลตอบแทนต่ำ (RTP ${formatPercent(SLOT_LOW_RETURN_METRICS.rtp, lang, 2)}) ออกรางวัลถี่เท่ากันทุกประการที่ ${formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1)} แตกต่างเพียงอัตราจ่ายรางวัลใหญ่`,
      bodyEn: `Standard Slot (${formatPercent(SLOT_STANDARD_METRICS.rtp, lang, 2)} RTP) and Low-Return Slot (${formatPercent(SLOT_LOW_RETURN_METRICS.rtp, lang, 2)} RTP) hit at the exact same ${formatPercent(SLOT_STANDARD_METRICS.hitFrequency, lang, 1)} rate — only top payouts differ.`,
      to: '/behind/slot',
      linkLabelTh: 'เปรียบเทียบในเบื้องหลังเกม',
      linkLabelEn: 'Compare in Behind the Game',
    },
    {
      id: 'low-volatility-edge',
      stat: `${formatPercent(SLOT_LOW_VOL_METRICS.houseEdge, lang, 2)}`,
      titleTh: 'ผันผวนต่ำกว่า ไม่ได้ลบความได้เปรียบเจ้ามือ',
      titleEn: 'Lower volatility still keeps the house edge',
      bodyTh: `สล็อตผันผวนต่ำ (RTP ${formatPercent(SLOT_LOW_VOL_METRICS.rtp, lang, 2)}) ทำให้ยอดแกว่งแคบลงและคืนเครดิตบ่อยขึ้น แต่ความได้เปรียบของเจ้ามือ ${formatPercent(SLOT_LOW_VOL_METRICS.houseEdge, lang, 2)} ยังคงทำงานในทุกจำนวนรอบที่เพิ่มขึ้น`,
      bodyEn: `Low-Volatility Slot (${formatPercent(SLOT_LOW_VOL_METRICS.rtp, lang, 2)} RTP) creates smaller swings and more frequent returns, yet its ${formatPercent(SLOT_LOW_VOL_METRICS.houseEdge, lang, 2)} house edge still compounds over time.`,
      to: '/long-term',
      linkLabelTh: 'ดูผลลัพธ์ระยะยาว',
      linkLabelEn: 'See long-term simulation',
    },
  ];

  const latestView = latestRecord ? summarizeRecord(latestRecord, lang) : null;

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
          {lang === 'th'
            ? 'ห้องทดลองทำความเข้าใจกลไกการพนัน'
            : 'Interactive Gambling Mechanics Lab'}
        </h1>
        <p className="max-w-2xl text-sm text-ms-muted sm:text-base">
          {lang === 'th'
            ? 'ทดลองด้วยเครดิตจำลอง เปิดดูตัวเลขเบื้องหลัง และทำความเข้าใจผลลัพธ์ในระยะยาวโดยไม่ใช้เงินจริง'
            : 'Experiment with virtual credits, reveal the math behind each game, and understand long-term outcomes with no real money.'}
        </p>
      </header>

      {/* Hero carousel */}
      <section
        aria-roledescription="carousel"
        aria-label={lang === 'th' ? 'หัวข้อแนะนำ' : 'Featured highlights'}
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
            <div className="flex items-center gap-1" role="tablist" aria-label={lang === 'th' ? 'เลือกสไลด์' : 'Choose slide'}>
              {HERO_SLIDES.map((slide, idx) => {
                const active = idx === slideIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={
                      lang === 'th'
                        ? `สไลด์ ${idx + 1}: ${slide.titleTh}`
                        : `Slide ${idx + 1}: ${slide.titleEn}`
                    }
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
                  {lang === 'th' ? 'ปิดการเลื่อนอัตโนมัติ (ลดการเคลื่อนไหว)' : 'Auto-advance off (reduced motion)'}
                </span>
              )}
              <button
                type="button"
                onClick={handlePrevSlide}
                aria-label={lang === 'th' ? 'สไลด์ก่อนหน้า' : 'Previous slide'}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#8A6D3B] bg-[#1A1510]/60 text-[#FFF4DC] hover:border-[#F5D98A]"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNextSlide}
                aria-label={lang === 'th' ? 'สไลด์ถัดไป' : 'Next slide'}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#8A6D3B] bg-[#1A1510]/60 text-[#FFF4DC] hover:border-[#F5D98A]"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleTogglePause}
                disabled={reducedMotion}
                aria-label={
                  shouldAutoAdvance
                    ? lang === 'th'
                      ? 'หยุดเลื่อนอัตโนมัติ'
                      : 'Pause auto-advance'
                    : lang === 'th'
                      ? 'เล่นสไลด์อัตโนมัติ'
                      : 'Resume auto-advance'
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
          {lang === 'th' ? 'หมวดหมู่การเรียนรู้' : 'Explore by category'}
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
              {lang === 'th' ? 'แบบจำลองเกมทั้งหมด' : 'Simulations & Game Covers'}
            </h2>
            <p className="text-xs text-ms-muted">
              {lang === 'th'
                ? 'สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง'
                : 'Hypothetical scenario. Not based on a real website.'}
            </p>
          </div>
          <Link
            to="/lab"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-surface px-3.5 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            <span>{lang === 'th' ? 'ไปที่รวมเกมจำลอง' : 'Open Game Lobby'}</span>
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
                    RTP: <span className="font-semibold text-ms-text">{formatPercent(game.metrics.rtp, lang, 2)}</span>
                  </div>
                  <div>
                    {lang === 'th' ? 'เจ้ามือได้เปรียบ' : 'House edge'}:{' '}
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
                <span className="text-xs text-ms-muted">
                  {lang === 'th' ? 'จะเพิ่มในภายหลัง' : 'Coming later'}
                </span>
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
            {lang === 'th' ? 'ข้อเท็จจริงสำคัญจากแบบจำลอง' : 'Key Findings from the Models'}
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
              {lang === 'th' ? 'การทดลองล่าสุดของคุณ' : 'Your Latest Experiment'}
            </h2>
          </div>
          {latestView && (
            <Link
              to="/history"
              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-ms-muted hover:text-ms-gold"
            >
              <span>{lang === 'th' ? 'ดูประวัติทั้งหมด' : 'All history'}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        {historyLoading ? (
          <p className="text-sm text-ms-muted">
            {lang === 'th' ? 'กำลังโหลดข้อมูลจากเบราว์เซอร์...' : 'Loading local history...'}
          </p>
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
                    ? lang === 'th'
                      ? 'ผลสุทธิเฉลี่ย '
                      : 'Mean net '
                    : latestView.netMinor < 0
                      ? lang === 'th'
                        ? 'ขาดทุนสุทธิ '
                        : 'Net loss '
                      : latestView.netMinor > 0
                        ? lang === 'th'
                          ? 'กำไรสุทธิ '
                          : 'Net gain '
                        : lang === 'th'
                          ? 'เท่าทุน '
                          : 'Break even '}
                  {formatCredits(latestView.netMinor, lang, { signed: true })}
                </span>
              </p>
            </div>

            <Link
              to={`/history/${latestView.id}`}
              className="btn-primary-gold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold"
            >
              <span>{lang === 'th' ? 'ดูรายงานการทดลอง' : 'View experiment report'}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-ms-text">
                {lang === 'th'
                  ? 'ยังไม่มีประวัติการทดลองที่บันทึกไว้ในอุปกรณ์นี้'
                  : 'No saved experiments on this device yet'}
              </p>
              <p className="text-xs text-ms-muted">
                {storageUnavailable
                  ? lang === 'th'
                    ? 'เบราว์เซอร์นี้ไม่รองรับการจัดเก็บข้อมูลถาวร แต่คุณยังสามารถทดลองใช้งานได้ตามปกติ'
                    : 'Local storage is unavailable in this browser, but you can still run simulations.'
                  : lang === 'th'
                    ? 'เริ่มทดลองสล็อตมาตรฐานด้วยเครดิตจำลอง เพื่อดูผลลัพธ์และบันทึกไว้เปรียบเทียบภายหลัง'
                    : 'Start with the default Standard Slot experiment using virtual credits to observe and save results.'}
              </p>
            </div>

            <Link
              to="/lab/slot"
              className="btn-primary-gold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold"
            >
              <span>
                {lang === 'th' ? 'เริ่มทดลองสล็อต (ค่าเริ่มต้น)' : 'Start default Slot experiment'}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      {/* Help resources and project info */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-label={lang === 'th' ? 'ความช่วยเหลือและข้อมูลโครงการ' : 'Help resources and project information'}>
        <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Phone className="size-5 text-ms-gold" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-ms-gold">
              {lang === 'th' ? 'ขอความช่วยเหลือ' : 'Get help'}
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ms-muted">
            {lang === 'th'
              ? 'หากการพนันเริ่มส่งผลกระทบต่อการเงิน ความสัมพันธ์ หรือความสบายใจของคุณหรือคนใกล้ตัว สามารถพูดคุยกับผู้เชี่ยวชาญได้โดยไม่เสียค่าใช้จ่าย'
              : 'If gambling is affecting finances, relationships, or peace of mind for you or someone close to you, free and confidential support is available.'}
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
            {lang === 'th'
              ? `ตรวจสอบข้อมูลล่าสุดเมื่อ ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked} กรุณาตรวจสอบเวลาให้บริการล่าสุดอีกครั้ง`
              : `Last checked ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked}. Please confirm current operating hours.`}
          </p>
        </div>

        <div className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Info className="size-5 text-ms-gold" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-ms-gold">
              {lang === 'th' ? 'เกี่ยวกับ MindsLot888' : 'About MindsLot888'}
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ms-muted">
            {lang === 'th'
              ? 'MindsLot888 เป็นเว็บแอปเพื่อการศึกษาที่ทำงานบนอุปกรณ์ของคุณทั้งหมด (Local-first) ไม่มีการใช้เงินจริง ไม่ต้องสมัครสมาชิก ไม่ส่งข้อมูลไปเซิร์ฟเวอร์ภายนอก และทุกแบบจำลองเป็นสถานการณ์สมมติเพื่ออธิบายกลไกทางคณิตศาสตร์เท่านั้น'
              : 'MindsLot888 is a free, local-first educational web app. It never uses real money, requires no account, sends no data to external servers, and uses hypothetical mathematical models to explain how gambling works.'}
          </p>
          <div className="mt-3">
            <Link
              to="/knowledge"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ms-gold hover:underline"
            >
              <span>{lang === 'th' ? 'อ่านคลังความรู้และแหล่งอ้างอิง' : 'Read Knowledge Center & references'}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
