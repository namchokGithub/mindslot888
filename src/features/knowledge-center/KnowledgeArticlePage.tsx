import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  HeartHandshake,
  Phone,
} from 'lucide-react';
import { Placeholder } from '@/shared/components/Placeholder';
import { THAILAND_MENTAL_HEALTH_HOTLINE } from '@/shared/constants/help';
import { useSettingsStore } from '@/stores/settings';
import {
  getArticleBySlug,
  KNOWLEDGE_ARTICLES,
  VERIFIED_REFERENCES_BY_ID,
} from './content';

export default function KnowledgeArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const lang = useSettingsStore((s) => s.language);
  const article = getArticleBySlug(slug);

  useEffect(() => {
    if (!article) {
      document.title =
        lang === 'th'
          ? 'ไม่พบบทความ — คลังความรู้ — MindsLot888'
          : 'Article not found — Knowledge Center — MindsLot888';
      return;
    }
    const title = lang === 'th' ? article.title.th : article.title.en;
    document.title =
      lang === 'th'
        ? `${title} — คลังความรู้ — MindsLot888`
        : `${title} — Knowledge Center — MindsLot888`;
  }, [article, lang]);

  if (!article) {
    return (
      <section className="mx-auto max-w-lg space-y-4 rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
        <h1 className="font-heading text-2xl font-semibold text-ms-gold">
          {lang === 'th' ? 'ไม่พบบทความที่ต้องการ' : 'Article not found'}
        </h1>
        <p className="text-sm leading-relaxed text-ms-muted">
          {lang === 'th'
            ? 'ลิงก์บทความนี้อาจไม่ถูกต้องหรือไม่มีอยู่ในคลังความรู้ คุณสามารถกลับไปเลือกอ่านบทความทั้งหมดได้ที่หน้าคลังความรู้'
            : 'This article link does not match any entry in the Knowledge Center. Return to the Knowledge Center to browse all articles.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <Link
            to="/knowledge"
            className="btn-primary-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold"
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>{lang === 'th' ? 'กลับไปคลังความรู้' : 'Back to Knowledge Center'}</span>
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-bg px-5 py-2.5 text-sm font-semibold text-ms-text hover:border-ms-gold-highlight"
          >
            {lang === 'th' ? 'กลับหน้าแรก' : 'Back home'}
          </Link>
        </div>
      </section>
    );
  }

  const references = article.referenceIds.map((id) => VERIFIED_REFERENCES_BY_ID[id]);
  const otherArticles = KNOWLEDGE_ARTICLES.filter((item) => item.slug !== article.slug);

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      {/* Back navigation */}
      <nav aria-label={lang === 'th' ? 'เส้นทางหน้า' : 'Breadcrumb'}>
        <Link
          to="/knowledge"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm font-medium text-ms-text hover:border-ms-gold-highlight"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          <span>{lang === 'th' ? 'กลับไปคลังความรู้' : 'Back to Knowledge Center'}</span>
        </Link>
      </nav>

      {/* Article header */}
      <header className="space-y-4">
        <Placeholder
          assetId="article"
          label={lang === 'th' ? article.placeholderLabel.th : article.placeholderLabel.en}
        />

        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
            {lang === 'th' ? article.title.th : article.title.en}
          </h1>
          <p className="text-base leading-relaxed text-ms-muted">
            {lang === 'th' ? article.summary.th : article.summary.en}
          </p>
        </div>

        {/* Key takeaway box */}
        <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <p className="text-xs font-semibold tracking-wide text-ms-gold uppercase">
            {lang === 'th' ? 'สรุปประเด็นสำคัญ' : 'Key takeaway'}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ms-text">
            {lang === 'th' ? article.keyTakeaway.th : article.keyTakeaway.en}
          </p>
        </div>
      </header>

      {/* Article body sections */}
      <div className="space-y-5">
        {article.sections.map((section, idx) => (
          <section
            key={idx}
            className="space-y-3 rounded-xl border border-ms-border bg-ms-surface p-5"
          >
            <h2 className="font-heading text-lg font-semibold text-ms-gold sm:text-xl">
              {lang === 'th' ? section.heading.th : section.heading.en}
            </h2>

            <div className="space-y-3 text-sm leading-relaxed text-ms-text sm:text-base">
              {section.paragraphs.map((paragraph, pIdx) => (
                <p key={pIdx}>{lang === 'th' ? paragraph.th : paragraph.en}</p>
              ))}
            </div>

            {section.bullets && section.bullets.length > 0 && (
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ms-text sm:text-base">
                {section.bullets.map((bullet, bIdx) => (
                  <li key={bIdx}>{lang === 'th' ? bullet.th : bullet.en}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {/* Help box for harm/support topics */}
      {article.showHelpBox && (
        <section
          aria-labelledby="article-help-heading"
          className="surface-accent space-y-3 rounded-xl border border-ms-border p-5"
        >
          <div className="flex items-start gap-3">
            <HeartHandshake
              className="mt-0.5 size-6 shrink-0 text-ms-gold-highlight"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <h2
                id="article-help-heading"
                className="font-heading text-lg font-semibold text-ms-gold-highlight"
              >
                {lang === 'th'
                  ? THAILAND_MENTAL_HEALTH_HOTLINE.nameTh
                  : THAILAND_MENTAL_HEALTH_HOTLINE.nameEn}
              </h2>
              <p className="text-sm leading-relaxed text-ms-text">
                {lang === 'th'
                  ? `รายงานข่าวในประเทศไทยระบุว่าให้บริการปรึกษาฟรีตลอด 24 ชั่วโมง รวมถึงคำปรึกษาเรื่องการพนัน (ตรวจสอบข้อมูลล่าสุดเมื่อ ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked} กรุณายืนยันเวลาให้บริการปัจจุบันอีกครั้ง)`
                  : `Thai news reports describe this service as free, open 24 hours, and offering advice about gambling. (Last checked ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked}; please confirm current hours.)`}
              </p>
            </div>
          </div>

          <div className="pt-1">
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
          </div>
        </section>
      )}

      {/* Sources / concept note */}
      <section
        aria-labelledby="article-sources-heading"
        className="space-y-3 rounded-xl border border-ms-border bg-ms-surface p-5"
      >
        <h2
          id="article-sources-heading"
          className="font-heading text-base font-semibold text-ms-gold"
        >
          {lang === 'th' ? 'ที่มาและแหล่งอ้างอิง' : 'Sources & basis'}
        </h2>

        {article.isGeneralConcept && (
          <p className="text-xs leading-relaxed text-ms-muted">
            {lang === 'th'
              ? 'หน้านี้อธิบายแนวคิดพื้นฐานทางคณิตศาสตร์ สถิติ หรือแนวทางด้านการศึกษาทั่วไป และไม่ได้อ้างอิงหรือกล่าวหาเว็บไซต์ใดเป็นการเฉพาะ'
              : 'This page explains general mathematical, statistical, or educational concepts and does not refer to any specific website.'}
          </p>
        )}

        {references.length > 0 && (
          <ul className="space-y-2">
            {references.map((ref) => (
              <li key={ref.id} className="text-sm text-ms-text">
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-ms-gold hover:underline"
                >
                  <span>{lang === 'th' ? ref.citationTh : ref.citationEn}</span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Related labs */}
      <section aria-labelledby="article-related-labs-heading" className="space-y-3">
        <h2
          id="article-related-labs-heading"
          className="font-heading text-lg font-semibold text-ms-gold"
        >
          {lang === 'th' ? 'ทดลองต่อในห้องแล็บ' : 'Try it in the labs'}
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {article.relatedLabs.map((lab) => (
            <Link
              key={lab.to}
              to={lab.to}
              className="flex min-h-[44px] flex-col justify-between gap-2 rounded-xl border border-ms-border-control bg-ms-surface p-4 hover:border-ms-gold-highlight"
            >
              <div className="space-y-1">
                <p className="font-heading text-base font-semibold text-ms-text">
                  {lang === 'th' ? lab.labelTh : lab.labelEn}
                </p>
                <p className="text-xs leading-relaxed text-ms-muted">
                  {lang === 'th' ? lab.descriptionTh : lab.descriptionEn}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-ms-gold">
                <span>{lang === 'th' ? 'เปิดหน้าทดลอง' : 'Open lab'}</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Other articles */}
      <section aria-labelledby="article-more-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="size-4 shrink-0 text-ms-gold" aria-hidden="true" />
          <h2
            id="article-more-heading"
            className="font-heading text-base font-semibold text-ms-gold"
          >
            {lang === 'th' ? 'บทความอื่นในคลังความรู้' : 'More in Knowledge Center'}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {otherArticles.map((other) => (
            <Link
              key={other.slug}
              to={`/knowledge/${other.slug}`}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-surface px-3.5 py-2 text-sm text-ms-text hover:border-ms-gold-highlight"
            >
              {lang === 'th' ? other.title.th : other.title.en}
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}
