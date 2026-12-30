import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  HeartHandshake,
  HelpCircle,
  Phone,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import { Placeholder } from '@/shared/components/Placeholder';
import { THAILAND_MENTAL_HEALTH_HOTLINE } from '@/shared/constants/help';
import { useSettingsStore } from '@/stores/settings';
import {
  GLOSSARY_TERMS,
  KNOWLEDGE_ARTICLES,
  MYTHS_AND_FACTS,
  VERIFIED_REFERENCES,
} from './content';

export default function KnowledgeIndexPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const [glossaryQuery, setGlossaryQuery] = useState('');

  usePageTitle(msg('titles:knowledge'));

  const filteredGlossary = useMemo(() => {
    const query = glossaryQuery.trim().toLowerCase();
    if (!query) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (item) =>
        item.termTh.toLowerCase().includes(query) ||
        item.termEn.toLowerCase().includes(query) ||
        (item.code?.toLowerCase().includes(query) ?? false) ||
        item.definitionTh.toLowerCase().includes(query) ||
        item.definitionEn.toLowerCase().includes(query),
    );
  }, [glossaryQuery]);

  const conceptArticles = KNOWLEDGE_ARTICLES.filter((a) => a.category === 'concept');
  const supportArticle = KNOWLEDGE_ARTICLES.find((a) => a.slug === 'harm-awareness-and-support');

  return (
    <div className="space-y-8">
      {/* Page header */}
      <header className="space-y-3">
        <div className="space-y-1.5">
          <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
            {msg('knowledgeCenter:knowledgeCenter')}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-ms-muted">
            {msg('knowledgeCenter:plainLanguageGuidesToTheMathBehind')}
          </p>
        </div>

        {/* Section quick navigation */}
        <nav aria-label={msg('knowledgeCenter:jumpToSection')} className="flex flex-wrap gap-2">
          <a
            href="#articles"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {msg('knowledgeCenter:articles')}
          </a>
          <a
            href="#glossary"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {msg('knowledgeCenter:glossary12')}
          </a>
          <a
            href="#myths-and-facts"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {msg('knowledgeCenter:mythsFacts')}
          </a>
          <a
            href="#references"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {msg('knowledgeCenter:references')}
          </a>
          <a
            href="#support"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {msg('knowledgeCenter:getHelp')}
          </a>
        </nav>
      </header>

      {/* 1. Concept Articles */}
      <section id="articles" aria-labelledby="knowledge-articles-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="size-5 shrink-0 text-ms-gold" aria-hidden="true" />
          <h2
            id="knowledge-articles-heading"
            className="font-heading text-xl font-semibold text-ms-gold"
          >
            {msg('knowledgeCenter:conceptArticles')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {conceptArticles.map((article) => (
            <article
              key={article.slug}
              className="flex flex-col overflow-hidden rounded-xl border border-ms-border bg-ms-surface"
            >
              <div className="p-3 pb-0">
                <Placeholder
                  assetId={article.assetId}
                  label={lang === 'th' ? article.placeholderLabel.th : article.placeholderLabel.en}
                />
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                <div className="space-y-2">
                  <h3 className="font-heading text-lg font-semibold text-ms-text">
                    {lang === 'th' ? article.title.th : article.title.en}
                  </h3>
                  <p className="text-sm leading-relaxed text-ms-muted">
                    {lang === 'th' ? article.summary.th : article.summary.en}
                  </p>
                </div>

                <div>
                  <Link
                    to={`/lab/knowledge/${article.slug}`}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-ms-border-control bg-ms-bg px-4 py-2 text-sm font-semibold text-ms-text hover:border-ms-gold-highlight"
                  >
                    <span>{msg('knowledgeCenter:readArticle')}</span>
                    <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2. Glossary */}
      <section id="glossary" aria-labelledby="knowledge-glossary-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <HelpCircle className="size-5 shrink-0 text-ms-gold" aria-hidden="true" />
              <h2
                id="knowledge-glossary-heading"
                className="font-heading text-xl font-semibold text-ms-gold"
              >
                {msg('knowledgeCenter:glossary')}
              </h2>
            </div>
            <p className="text-sm text-ms-muted">
              {msg('knowledgeCenter:searchInThaiOrEnglishSuchAs')}
            </p>
          </div>

          <div className="w-full sm:max-w-xs">
            <label htmlFor="glossary-search" className="sr-only">
              {msg('knowledgeCenter:searchGlossaryTerms')}
            </label>
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 size-4 text-ms-muted"
                aria-hidden="true"
              />
              <input
                id="glossary-search"
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder={msg('knowledgeCenter:filterGlossary')}
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-surface py-2 pr-11 pl-9 text-sm text-ms-text placeholder:text-ms-muted"
              />
              {glossaryQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGlossaryQuery('')}
                  aria-label={msg('knowledgeCenter:clearSearch')}
                  className="absolute right-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ms-muted hover:text-ms-text"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-ms-muted tabular-nums" aria-live="polite">
          {msg('knowledgeCenter:showingOfTerms', {
            filteredGlossaryTotal: filteredGlossary.length,
            termsTotal: GLOSSARY_TERMS.length,
          })}
        </p>

        {filteredGlossary.length === 0 ? (
          <div className="rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
            <p className="text-sm text-ms-muted">
              {msg('knowledgeCenter:noGlossaryTermsMatchThatSearchTry')}
            </p>
          </div>
        ) : (
          <dl className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredGlossary.map((item) => (
              <div
                key={item.id}
                className="space-y-2 rounded-xl border border-ms-border bg-ms-surface p-4"
              >
                <dt className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-heading text-base font-semibold text-ms-text">
                    {lang === 'th' ? item.termTh : item.termEn}
                  </span>
                  <span className="text-xs text-ms-muted">
                    {lang === 'th' ? item.termEn : item.termTh}
                  </span>
                </dt>
                <dd className="space-y-1.5 text-sm leading-relaxed text-ms-text">
                  <p>{lang === 'th' ? item.definitionTh : item.definitionEn}</p>
                  <p className="rounded-lg bg-ms-bg px-3 py-2 text-xs leading-relaxed text-ms-muted">
                    <span className="font-semibold text-ms-gold">
                      {msg('knowledgeCenter:example')}
                    </span>
                    {lang === 'th' ? item.exampleTh : item.exampleEn}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {/* 3. Myths & Facts */}
      <section id="myths-and-facts" aria-labelledby="knowledge-myths-heading" className="space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-5 shrink-0 text-ms-gold" aria-hidden="true" />
            <h2
              id="knowledge-myths-heading"
              className="font-heading text-xl font-semibold text-ms-gold"
            >
              {msg('knowledgeCenter:mythsFacts')}
            </h2>
          </div>
          <p className="text-sm text-ms-muted">
            {msg('knowledgeCenter:sixCommonMisconceptionsAboutRandomGamesAnd')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {MYTHS_AND_FACTS.map((pair, index) => (
            <article
              key={pair.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-ms-border bg-ms-surface p-4"
            >
              <div className="space-y-3">
                <div className="space-y-1">
                  <span className="inline-block rounded-md border border-ms-loss/40 bg-ms-bg px-2 py-0.5 text-xs font-semibold text-ms-loss">
                    {msg('knowledgeCenter:misconception', { index: index + 1 })}
                  </span>
                  <h3 className="font-heading text-base font-semibold text-ms-text">
                    {lang === 'th' ? pair.mythTh : pair.mythEn}
                  </h3>
                </div>

                <div className="space-y-1 rounded-lg border border-ms-gain/30 bg-ms-bg p-3">
                  <span className="block text-xs font-semibold text-ms-gain">
                    {msg('knowledgeCenter:fact')}
                  </span>
                  <p className="text-sm leading-relaxed text-ms-text">
                    {lang === 'th' ? pair.factTh : pair.factEn}
                  </p>
                </div>
              </div>

              <div>
                <Link
                  to={pair.relatedPath}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ms-gold hover:underline"
                >
                  <span>{lang === 'th' ? pair.relatedLabelTh : pair.relatedLabelEn}</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. Verified References */}
      <section id="references" aria-labelledby="knowledge-references-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="knowledge-references-heading"
            className="font-heading text-xl font-semibold text-ms-gold"
          >
            {msg('knowledgeCenter:verifiedReferences')}
          </h2>
          <p className="text-sm text-ms-muted">
            {msg('knowledgeCenter:theSourcesBelowAreVerifiedTechnical')}
          </p>
        </div>

        <ul className="space-y-2.5">
          {VERIFIED_REFERENCES.map((ref) => (
            <li key={ref.id} className="rounded-xl border border-ms-border bg-ms-surface p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-ms-text">
                    {lang === 'th' ? ref.citationTh : ref.citationEn}
                  </p>
                  <p className="text-xs text-ms-muted">
                    {lang === 'th' ? ref.topicTh : ref.topicEn}
                  </p>
                </div>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3.5 py-2 text-xs font-semibold text-ms-gold hover:border-ms-gold-highlight"
                >
                  <span>{msg('knowledgeCenter:openSource')}</span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 5. Harm Awareness & Support Card */}
      <section
        id="support"
        aria-labelledby="knowledge-support-heading"
        className="surface-accent space-y-4 rounded-xl border border-ms-border p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <HeartHandshake
            className="mt-0.5 size-6 shrink-0 text-ms-gold-highlight"
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-1.5">
            <h2
              id="knowledge-support-heading"
              className="font-heading text-xl font-semibold text-ms-gold-highlight"
            >
              {msg('knowledgeCenter:harmAwarenessSupport')}
            </h2>
            <p className="text-sm leading-relaxed text-ms-text">
              {msg('knowledgeCenter:ifYouOrSomeoneInYourFamily')}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-ms-border bg-[#1A1510] p-4 text-[#FFF4DC]">
          <p className="text-sm font-semibold text-[#F5D98A]">
            {lang === 'th'
              ? THAILAND_MENTAL_HEALTH_HOTLINE.nameTh
              : THAILAND_MENTAL_HEALTH_HOTLINE.nameEn}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#C9B896]">
            {msg('knowledgeCenter:thaiNewsReportsDescribeThisServiceAs2', {
              lastChecked: THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked,
            })}
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={THAILAND_MENTAL_HEALTH_HOTLINE.href}
              className="btn-primary-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold"
            >
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {msg('knowledgeCenter:call', { number: THAILAND_MENTAL_HEALTH_HOTLINE.number })}
              </span>
            </a>

            {supportArticle && (
              <Link
                to={`/lab/knowledge/${supportArticle.slug}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#8A6D3B] bg-[#380E20] px-4 py-2.5 text-sm font-semibold text-[#FFF4DC] hover:border-[#F5D98A]"
              >
                <span>{msg('knowledgeCenter:readWarningSignsFamilyConversationGuide')}</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
