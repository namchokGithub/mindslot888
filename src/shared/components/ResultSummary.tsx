import type { RunSummary } from '@/engine';
import { useSettingsStore } from '@/stores/settings';
import { formatCredits, formatNumber, formatPercent } from '@/shared/utils/format';

export interface ResultSummaryProps {
  summary: RunSummary;
  theoreticalRtp?: number;
  title?: string;
}

const STOP_REASON_LABELS = {
  trialsCompleted: { th: 'ครบจำนวนรอบที่กำหนด', en: 'Completed all trials' },
  depleted: { th: 'เครดิตไม่พอสำหรับรอบถัดไป', en: 'Balance depleted' },
  profitTarget: { th: 'ถึงเป้ากำไรที่ตั้งไว้', en: 'Reached profit target' },
  lossLimit: { th: 'ถึงขีดจำกัดขาดทุนที่ตั้งไว้', en: 'Reached loss limit' },
} as const;

export function ResultSummary({ summary, theoreticalRtp, title }: ResultSummaryProps) {
  const lang = useSettingsStore((s) => s.language);
  const netIsGain = summary.net > 0;
  const netIsLoss = summary.net < 0;

  return (
    <section className="rounded-xl border border-ms-border bg-ms-surface p-4">
      {title && (
        <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">{title}</h2>
      )}

      <dl className="grid grid-cols-2 gap-3 tabular-nums sm:grid-cols-3 lg:grid-cols-4">
        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">{lang === 'th' ? 'จำนวนรอบที่เล่น' : 'Trials run'}</dt>
          <dd className="mt-1 text-base font-semibold text-ms-text">
            {formatNumber(summary.trials, lang, 0)}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">
            {lang === 'th' ? 'เครดิตที่ลงรวม' : 'Total wagered'}
          </dt>
          <dd className="mt-1 text-base font-semibold text-ms-text">
            {formatCredits(summary.totalWagered, lang)}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">
            {lang === 'th' ? 'เครดิตที่ได้คืนรวม' : 'Total paid'}
          </dt>
          <dd className="mt-1 text-base font-semibold text-ms-text">
            {formatCredits(summary.totalPaid, lang)}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">
            {netIsLoss
              ? lang === 'th'
                ? 'ขาดทุนสุทธิ'
                : 'Net loss'
              : netIsGain
                ? lang === 'th'
                  ? 'กำไรสุทธิ'
                  : 'Net gain'
                : lang === 'th'
                  ? 'ผลสุทธิ (เท่าทุน)'
                  : 'Net (break even)'}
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
          <dt className="text-xs text-ms-muted">
            {lang === 'th' ? 'RTP ที่เกิดขึ้นจริง' : 'Observed RTP'}
          </dt>
          <dd className="mt-1 text-base font-semibold text-ms-text">
            {summary.observedRtp === null ? '—' : formatPercent(summary.observedRtp, lang, 2)}
          </dd>
        </div>

        {theoreticalRtp !== undefined && (
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-xs text-ms-muted">
              {lang === 'th' ? 'RTP ตามทฤษฎี' : 'Theoretical RTP'}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ms-gold">
              {formatPercent(theoreticalRtp, lang, 2)}
            </dd>
          </div>
        )}

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">
            {lang === 'th' ? 'การลดลงสูงสุด (Drawdown)' : 'Max drawdown'}
          </dt>
          <dd className="mt-1 text-base font-semibold text-ms-loss">
            {formatCredits(summary.maxDrawdown, lang)}
          </dd>
        </div>

        <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
          <dt className="text-xs text-ms-muted">{lang === 'th' ? 'เหตุผลการหยุด' : 'Stop reason'}</dt>
          <dd className="mt-1 text-sm font-semibold text-ms-text">
            {STOP_REASON_LABELS[summary.stopReason][lang]}
          </dd>
        </div>
      </dl>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-ms-border pt-3 text-xs tabular-nums sm:grid-cols-4">
        <div>
          <span className="text-ms-muted">{lang === 'th' ? 'รอบที่กำไรสุทธิ' : 'Net win trials'}</span>
          <div className="font-semibold text-ms-gain">
            {formatNumber(summary.netWinTrials, lang, 0)}
          </div>
        </div>
        <div>
          <span className="text-ms-muted">{lang === 'th' ? 'รอบที่เท่าทุน' : 'Break-even trials'}</span>
          <div className="font-semibold text-ms-text">
            {formatNumber(summary.breakEvenTrials, lang, 0)}
          </div>
        </div>
        <div>
          <span className="text-ms-muted">
            {lang === 'th' ? 'ได้คืนบางส่วน (ยังขาดทุน)' : 'Partial return (loss)'}
          </span>
          <div className="font-semibold text-ms-loss">
            {formatNumber(summary.partialReturnTrials, lang, 0)}
          </div>
        </div>
        <div>
          <span className="text-ms-muted">{lang === 'th' ? 'รอบที่เสียเต็ม' : 'Total loss trials'}</span>
          <div className="font-semibold text-ms-loss">
            {formatNumber(summary.totalLossTrials, lang, 0)}
          </div>
        </div>
      </div>
    </section>
  );
}
