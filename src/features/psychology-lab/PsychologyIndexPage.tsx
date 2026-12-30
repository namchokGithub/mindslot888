import { Link } from 'react-router';
import { ArrowRight, Brain } from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import { Placeholder } from '@/shared/components/Placeholder';
import { useSettingsStore } from '@/stores/settings';
import { PSYCHOLOGY_TOPICS } from './topics';

export default function PsychologyIndexPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);

  usePageTitle(msg('titles:psychology'));

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-ms-gold">
          <Brain className="h-4 w-4" aria-hidden="true" />
          <span>{msg('psychologyLab:psychologyLab')}</span>
        </div>
        <h1 className="font-heading text-2xl font-semibold text-ms-text sm:text-3xl">
          {msg('psychologyLab:psychologyBehindGamblingDecisions')}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ms-muted">
          {msg('psychologyLab:explore9CognitiveBiasesAndDesignPatterns')}
        </p>
      </header>

      <section
        aria-label={msg('psychologyLab:psychologyTopics')}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {PSYCHOLOGY_TOPICS.map((topic) => (
          <Link
            key={topic.topicId}
            to={`/lab/psychology/${topic.topicId}`}
            className="group flex min-h-[44px] flex-col overflow-hidden rounded-xl border border-ms-border bg-ms-surface transition-colors hover:border-ms-gold"
          >
            <div className="p-3 pb-0">
              <Placeholder
                assetId="psychology-topic"
                label={`${topic.order}. ${topic.title[lang]}`}
                className="text-xs sm:text-sm"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between gap-3 p-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-ms-muted tabular-nums">
                  <span>{msg('psychologyLab:topicOf9', { order: topic.order })}</span>
                  {topic.reference ? (
                    <span className="rounded-md border border-ms-border px-1.5 py-0.5 text-[11px] text-ms-info">
                      {msg('psychologyLab:citedStudy')}
                    </span>
                  ) : (
                    <span className="rounded-md border border-ms-border px-1.5 py-0.5 text-[11px] text-ms-muted">
                      {msg('psychologyLab:generalConcept')}
                    </span>
                  )}
                </div>
                <h2 className="font-heading text-base font-semibold text-ms-text group-hover:text-ms-gold">
                  {topic.title[lang]}
                </h2>
                <p className="text-xs leading-relaxed text-ms-muted">{topic.summary[lang]}</p>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold text-ms-gold">
                <span>{msg('psychologyLab:openDemonstration')}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}
