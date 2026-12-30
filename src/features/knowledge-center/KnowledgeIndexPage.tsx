import { useEffect, useMemo, useState } from 'react';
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
  const [glossaryQuery, setGlossaryQuery] = useState('');

  useEffect(() => {
    document.title =
      lang === 'th' ? 'คลังความรู้ — MindsLot888' : 'Knowledge Center — MindsLot888';
  }, [lang]);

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
            {lang === 'th' ? 'คลังความรู้' : 'Knowledge Center'}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-ms-muted">
            {lang === 'th'
              ? 'คำอธิบายภาษาที่เข้าใจง่ายเกี่ยวกับกลไกคณิตศาสตร์ของเกมพนัน คำศัพท์พื้นฐาน ความเข้าใจผิดที่พบบ่อย แหล่งอ้างอิงที่ตรวจสอบได้ และช่องทางขอความช่วยเหลือ'
              : 'Plain-language guides to the math behind gambling games, core glossary terms, common misconceptions, verified references, and support resources.'}
          </p>
        </div>

        {/* Section quick navigation */}
        <nav
          aria-label={lang === 'th' ? 'ข้ามไปยังหัวข้อในหน้านี้' : 'Jump to section'}
          className="flex flex-wrap gap-2"
        >
          <a
            href="#articles"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {lang === 'th' ? 'บทความแนวคิด' : 'Articles'}
          </a>
          <a
            href="#glossary"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {lang === 'th' ? 'คำศัพท์ (12 คำ)' : 'Glossary (12)'}
          </a>
          <a
            href="#myths-and-facts"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {lang === 'th' ? 'ความเข้าใจผิดกับข้อเท็จจริง' : 'Myths & Facts'}
          </a>
          <a
            href="#references"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {lang === 'th' ? 'แหล่งอ้างอิง' : 'References'}
          </a>
          <a
            href="#support"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
          >
            {lang === 'th' ? 'ขอความช่วยเหลือ' : 'Get help'}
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
            {lang === 'th' ? 'บทความแนวคิดพื้นฐาน' : 'Concept Articles'}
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
                  assetId="article"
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
                    to={`/knowledge/${article.slug}`}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-ms-border-control bg-ms-bg px-4 py-2 text-sm font-semibold text-ms-text hover:border-ms-gold-highlight"
                  >
                    <span>{lang === 'th' ? 'อ่านบทความ' : 'Read article'}</span>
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
                {lang === 'th' ? 'คำศัพท์สำคัญ' : 'Glossary'}
              </h2>
            </div>
            <p className="text-sm text-ms-muted">
              {lang === 'th'
                ? 'ค้นหาได้ทั้งภาษาไทยและภาษาอังกฤษ เช่น RTP, RNG หรือ ความผันผวน'
                : 'Search in Thai or English, such as RTP, RNG, volatility, or turnover.'}
            </p>
          </div>

          <div className="w-full sm:max-w-xs">
            <label htmlFor="glossary-search" className="sr-only">
              {lang === 'th' ? 'ค้นหาคำศัพท์' : 'Search glossary terms'}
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
                placeholder={lang === 'th' ? 'กรองคำศัพท์...' : 'Filter glossary...'}
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-surface py-2 pr-11 pl-9 text-sm text-ms-text placeholder:text-ms-muted"
              />
              {glossaryQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGlossaryQuery('')}
                  aria-label={lang === 'th' ? 'ล้างคำค้นหา' : 'Clear search'}
                  className="absolute right-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ms-muted hover:text-ms-text"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-ms-muted tabular-nums" aria-live="polite">
          {lang === 'th'
            ? `แสดง ${filteredGlossary.length} จาก ${GLOSSARY_TERMS.length} คำศัพท์`
            : `Showing ${filteredGlossary.length} of ${GLOSSARY_TERMS.length} terms`}
        </p>

        {filteredGlossary.length === 0 ? (
          <div className="rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
            <p className="text-sm text-ms-muted">
              {lang === 'th'
                ? 'ไม่พบคำศัพท์ที่ตรงกับคำค้นหานี้ ลองใช้คำสั้นลงหรือล้างตัวกรอง'
                : 'No glossary terms match that search. Try a shorter keyword or clear the filter.'}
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
                      {lang === 'th' ? 'ตัวอย่าง: ' : 'Example: '}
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
      <section
        id="myths-and-facts"
        aria-labelledby="knowledge-myths-heading"
        className="space-y-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-5 shrink-0 text-ms-gold" aria-hidden="true" />
            <h2
              id="knowledge-myths-heading"
              className="font-heading text-xl font-semibold text-ms-gold"
            >
              {lang === 'th' ? 'ความเข้าใจผิดกับข้อเท็จจริง' : 'Myths & Facts'}
            </h2>
          </div>
          <p className="text-sm text-ms-muted">
            {lang === 'th'
              ? '6 ความเข้าใจผิดที่พบบ่อยเกี่ยวกับเกมสุ่มและอัตราต่อรอง พร้อมข้อเท็จจริงที่ตรวจสอบได้ผ่านการจำลอง'
              : 'Six common misconceptions about random games and odds, paired with plain-language facts you can test in the labs.'}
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
                    {lang === 'th'
                      ? `ความเข้าใจผิด #${index + 1}`
                      : `Misconception #${index + 1}`}
                  </span>
                  <h3 className="font-heading text-base font-semibold text-ms-text">
                    {lang === 'th' ? pair.mythTh : pair.mythEn}
                  </h3>
                </div>

                <div className="space-y-1 rounded-lg border border-ms-gain/30 bg-ms-bg p-3">
                  <span className="block text-xs font-semibold text-ms-gain">
                    {lang === 'th' ? 'ข้อเท็จจริง' : 'Fact'}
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
            {lang === 'th' ? 'แหล่งอ้างอิงที่ตรวจสอบแล้ว' : 'Verified References'}
          </h2>
          <p className="text-sm text-ms-muted">
            {lang === 'th'
              ? 'แหล่งข้อมูลด้านล่างคือมาตรฐานทางเทคนิคและงานวิจัยที่ตรวจสอบแล้ว หัวข้อที่ไม่มีลิงก์อ้างอิงเฉพาะเป็นการอธิบายแนวคิดทางคณิตศาสตร์และการศึกษาทั่วไป'
              : 'The sources below are verified technical standards and peer-reviewed studies. Topics without a listed source explain general mathematical or educational concepts.'}
          </p>
        </div>

        <ul className="space-y-2.5">
          {VERIFIED_REFERENCES.map((ref) => (
            <li
              key={ref.id}
              className="rounded-xl border border-ms-border bg-ms-surface p-4"
            >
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
                  <span>{lang === 'th' ? 'เปิดแหล่งอ้างอิง' : 'Open source'}</span>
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
              {lang === 'th'
                ? 'การตระหนักรู้ผลกระทบและขอความช่วยเหลือ'
                : 'Harm Awareness & Support'}
            </h2>
            <p className="text-sm leading-relaxed text-ms-text">
              {lang === 'th'
                ? 'หากคุณหรือคนในครอบครัวกำลังกังวลเรื่องผลกระทบจากการพนัน ทั้งด้านการเงิน เวลา หรือความเครียด สามารถพูดคุยกับผู้ให้คำปรึกษาได้โดยไม่มีการตัดสิน'
                : 'If you or someone in your family is worried about how gambling is affecting money, time, or stress, confidential and non-judgmental support is available.'}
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
            {lang === 'th'
              ? `รายงานข่าวในประเทศไทยระบุว่าให้บริการปรึกษาฟรีตลอด 24 ชั่วโมง รวมถึงคำปรึกษาเกี่ยวกับปัญหาการพนัน (ตรวจสอบข้อมูลล่าสุดเมื่อ ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked} กรุณายืนยันเวลาให้บริการปัจจุบันอีกครั้ง)`
              : `Thai news reports describe this service as free, open 24 hours, and offering advice about gambling. (Last checked ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked}; please confirm current hours.)`}
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={THAILAND_MENTAL_HEALTH_HOTLINE.href}
              className="btn-primary-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold"
            >
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'th'
                  ? `โทร ${THAILAND_MENTAL_HEALTH_HOTLINE.number}`
                  : `Call ${THAILAND_MENTAL_HEALTH_HOTLINE.number}`}
              </span>
            </a>

            {supportArticle && (
              <Link
                to={`/knowledge/${supportArticle.slug}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#8A6D3B] bg-[#380E20] px-4 py-2.5 text-sm font-semibold text-[#FFF4DC] hover:border-[#F5D98A]"
              >
                <span>
                  {lang === 'th'
                    ? 'อ่านแนวทางสังเกตสัญญาณและการคุยกับครอบครัว'
                    : 'Read warning signs & family conversation guide'}
                </span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
