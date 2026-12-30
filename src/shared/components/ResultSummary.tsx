import type { RunSummary } from '@/engine';
import { useSettingsStore } from '@/stores/settings';
import { formatCredits, formatNumber, formatPercent } from '@/shared/utils/format';
import { getMessages } from '@/app/i18n/messages';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

export interface ResultSummaryProps {
  summary: RunSummary;
  theoreticalRtp?: number;
  title?: string;
}

const STOP_REASON_LABELS = {
  trialsCompleted: {
    th: inThai('shared:completedAllTrials'),
    en: inEnglish('shared:completedAllTrials'),
  },
  depleted: { th: inThai('shared:balanceDepleted'), en: inEnglish('shared:balanceDepleted') },
  profitTarget: {
    th: inThai('shared:reachedProfitTarget'),
    en: inEnglish('shared:reachedProfitTarget'),
  },
  lossLimit: { th: inThai('shared:reachedLossLimit'), en: inEnglish('shared:reachedLossLimit') },
} as const;

export function ResultSummary({ summary, theoreticalRtp, title }: ResultSummaryProps) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const netIsGain = summary.net > 0;
  const netIsLoss = summary.net < 0;

  return (
    <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
      {title && <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">{title}</h2>}

      <dl className="grid grid-cols-2 gap-3 tabular-nums sm:grid-cols-3 lg:grid-cols-4">
        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">{msg('shared:trialsRun')}</dt>
          <dd className="mt-1 text-base font-semibold text-ms-text">
            {formatNumber(summary.trials, lang, 0)}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">{msg('shared:totalWagered')}</dt>
          <dd className="mt-1 text-base font-semibold text-ms-text">
            {formatCredits(summary.totalWagered, lang)}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">{msg('shared:totalPaid')}</dt>
          <dd className="mt-1 text-base font-semibold text-ms-text">
            {formatCredits(summary.totalPaid, lang)}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">
            {netIsLoss
              ? msg('shared:netLoss')
              : netIsGain
                ? msg('shared:netGain')
                : msg('shared:netBreakEven')}
          </dt>
          <dd
            className={`mt-1 text-base font-semibold ${
              netIsLoss ? 'text-ms-loss' : netIsGain ? 'text-ms-gain' : 'text-ms-text'
            }`}
          >
            {formatCredits(summary.net, lang, { signed: true })}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">{msg('shared:observedRtp')}</dt>
          <dd className="mt-1 text-base font-semibold text-ms-text">
            {summary.observedRtp === null ? '—' : formatPercent(summary.observedRtp, lang, 2)}
          </dd>
        </div>

        {theoreticalRtp !== undefined && (
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">{msg('shared:theoreticalRtp')}</dt>
            <dd className="mt-1 text-base font-semibold text-ms-gold">
              {formatPercent(theoreticalRtp, lang, 2)}
            </dd>
          </div>
        )}

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">{msg('shared:maxDrawdown')}</dt>
          <dd className="mt-1 text-base font-semibold text-ms-loss">
            {formatCredits(summary.maxDrawdown, lang)}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">{msg('shared:stopReason')}</dt>
          <dd className="mt-1 text-sm font-semibold text-ms-text">
            {STOP_REASON_LABELS[summary.stopReason][lang]}
          </dd>
        </div>
      </dl>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-ms-border pt-3 text-xs tabular-nums sm:grid-cols-4">
        <div>
          <span className="text-ms-muted">{msg('shared:netWinTrials')}</span>
          <div className="font-semibold text-ms-gain">
            {formatNumber(summary.netWinTrials, lang, 0)}
          </div>
        </div>
        <div>
          <span className="text-ms-muted">{msg('shared:breakEvenTrials')}</span>
          <div className="font-semibold text-ms-text">
            {formatNumber(summary.breakEvenTrials, lang, 0)}
          </div>
        </div>
        <div>
          <span className="text-ms-muted">{msg('shared:partialReturnLoss')}</span>
          <div className="font-semibold text-ms-loss">
            {formatNumber(summary.partialReturnTrials, lang, 0)}
          </div>
        </div>
        <div>
          <span className="text-ms-muted">{msg('shared:totalLossTrials')}</span>
          <div className="font-semibold text-ms-loss">
            {formatNumber(summary.totalLossTrials, lang, 0)}
          </div>
        </div>
      </div>
    </section>
  );
}
