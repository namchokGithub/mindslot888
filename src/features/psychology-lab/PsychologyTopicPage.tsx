import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Eye, PhoneCall } from 'lucide-react';
import { THAILAND_MENTAL_HEALTH_HOTLINE } from '@/shared/constants/help';
import { useSettingsStore } from '@/stores/settings';
import { PsychologyTopicDemo } from './demos';
import { PSYCHOLOGY_TOPICS, getPsychologyTopic } from './topics';

export default function PsychologyTopicPage() {
  const { topicId } = useParams<{ topicId: string }>();
  const lang = useSettingsStore((s) => s.language);
  const topic = getPsychologyTopic(topicId);

  useEffect(() => {
    if (topic) {
      document.title =
        lang === 'th'
          ? `${topic.title.th} — ห้องทดลองจิตวิทยา — MindsLot888`
          : `${topic.title.en} — Psychology Lab — MindsLot888`;
    } else {
      document.title =
        lang === 'th'
          ? 'ไม่พบหัวข้อ — ห้องทดลองจิตวิทยา — MindsLot888'
          : 'Topic Not Found — Psychology Lab — MindsLot888';
    }
  }, [lang, topic]);

  if (!topic) {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-semibold text-ms-text">
          {lang === 'th' ? 'ไม่พบหัวข้อจิตวิทยาที่ต้องการ' : 'Psychology topic not found'}
        </h1>
        <p className="text-sm text-ms-muted">
          {lang === 'th'
            ? 'ลิงก์นี้อาจไม่ถูกต้อง ลองเลือกหัวข้อจากหน้ารวมห้องทดลองจิตวิทยา'
            : 'This topic link is not recognized. Please choose a topic from the Psychology Lab index.'}
        </p>
        <Link
          to="/psychology"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-4 text-sm font-medium text-ms-text hover:border-ms-gold"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'th' ? 'กลับไปหน้าห้องทดลองจิตวิทยา' : 'Back to Psychology Lab'}</span>
        </Link>
      </div>
    );
  }

  const currentIndex = PSYCHOLOGY_TOPICS.findIndex((t) => t.topicId === topic.topicId);
  const prevTopic = currentIndex > 0 ? PSYCHOLOGY_TOPICS[currentIndex - 1] : undefined;
  const nextTopic =
    currentIndex >= 0 && currentIndex < PSYCHOLOGY_TOPICS.length - 1
      ? PSYCHOLOGY_TOPICS[currentIndex + 1]
      : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/psychology"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-3 text-sm font-medium text-ms-text hover:border-ms-gold"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'th' ? 'ห้องทดลองจิตวิทยา' : 'Psychology Lab'}</span>
        </Link>
        <span className="text-xs text-ms-muted tabular-nums">
          {lang === 'th' ? `หัวข้อที่ ${topic.order} จาก 9` : `Topic ${topic.order} of 9`}
        </span>
      </div>

      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold text-ms-text sm:text-3xl">
          {topic.title[lang]}
        </h1>
        <p className="text-sm leading-relaxed text-ms-muted">{topic.summary[lang]}</p>
      </header>

      <section className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5 space-y-2">
        <h2 className="font-heading text-base font-semibold text-ms-gold">
          {lang === 'th' ? 'สถานการณ์ตัวอย่าง' : 'Scenario'}
        </h2>
        <p className="text-sm leading-relaxed text-ms-text">{topic.scenario[lang]}</p>
      </section>

      <section className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="font-heading text-base font-semibold text-ms-gold">
            {lang === 'th' ? 'การสาธิตเชิงโต้ตอบ' : 'Interactive demonstration'}
          </h2>
          <p className="text-xs text-ms-muted">
            {lang === 'th'
              ? 'คำนวณด้วยเอนจินจำลองแบบเครดิตจำลอง จบในครั้งเดียวโดยไม่มีรางวัลซ้ำ'
              : 'Calculated by the simulation engine using virtual credits. Ends after one demonstration with no repeat reward.'}
          </p>
        </div>
        <PsychologyTopicDemo key={topic.topicId} topicId={topic.topicId} />
      </section>

      <section className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-ms-gold" aria-hidden="true" />
          <h2 className="font-heading text-base font-semibold text-ms-gold">
            {lang === 'th' ? 'แนวคิดจากงานวิจัย' : 'Research idea'}
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-ms-text">{topic.researchIdea[lang]}</p>
        {topic.reference && (
          <a
            href={topic.reference.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-ms-info underline-offset-4 hover:underline"
          >
            <span>{topic.reference.citation[lang]}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        )}
      </section>

      <section className="surface-accent rounded-xl border border-ms-border p-4 sm:p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-ms-gold-highlight" aria-hidden="true" />
          <h2 className="font-heading text-base font-semibold text-ms-gold-highlight">
            {lang === 'th' ? 'สิ่งที่ควรสังเกต' : 'What to notice'}
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-ms-text">{topic.whatToNotice[lang]}</p>
      </section>

      <aside className="rounded-xl border border-ms-border bg-ms-surface p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-ms-text">
              {lang === 'th'
                ? 'หากรู้สึกกังวลเรื่องการพนันหรืออยากพูดคุยกับผู้เชี่ยวชาญ'
                : 'If gambling is causing stress or you want someone to talk to'}
            </p>
            <p className="text-xs text-ms-muted">
              {lang === 'th'
                ? `${THAILAND_MENTAL_HEALTH_HOTLINE.nameTh} — ฟรี โปรดตรวจสอบเวลาให้บริการล่าสุด (ตรวจสอบเมื่อ ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked})`
                : `${THAILAND_MENTAL_HEALTH_HOTLINE.nameEn} — free support; please confirm current hours (checked ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked}).`}
            </p>
          </div>
          <a
            href={THAILAND_MENTAL_HEALTH_HOTLINE.href}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-bg px-4 text-sm font-semibold text-ms-gold hover:border-ms-gold tabular-nums"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>
              {lang === 'th'
                ? `โทร ${THAILAND_MENTAL_HEALTH_HOTLINE.number}`
                : `Call ${THAILAND_MENTAL_HEALTH_HOTLINE.number}`}
            </span>
          </a>
        </div>
      </aside>

      <nav
        aria-label={lang === 'th' ? 'นำทางระหว่างหัวข้อ' : 'Topic navigation'}
        className="flex flex-wrap items-center justify-between gap-3 border-t border-ms-border pt-4"
      >
        {prevTopic ? (
          <Link
            to={`/psychology/${prevTopic.topicId}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-4 py-2 text-sm font-medium text-ms-text hover:border-ms-gold"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{prevTopic.title[lang]}</span>
          </Link>
        ) : (
          <span />
        )}
        {nextTopic && (
          <Link
            to={`/psychology/${nextTopic.topicId}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-4 py-2 text-sm font-medium text-ms-text hover:border-ms-gold"
          >
            <span>{nextTopic.title[lang]}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  );
}
