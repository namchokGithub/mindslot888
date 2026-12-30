import { Pause, Play, Square } from 'lucide-react';
import { simulationService } from '@/services/simulation';
import { useSettingsStore } from '@/stores/settings';
import { useSimulationStore } from '@/stores/simulation';
import { formatNumber, formatPercent } from '@/shared/utils/format';

export function RunControls() {
  const lang = useSettingsStore((s) => s.language);
  const run = useSimulationStore((s) => s.run);

  const isRunning = run.status === 'running';
  const isPaused = run.status === 'paused';

  const statusAnnouncement =
    run.status === 'done'
      ? lang === 'th'
        ? 'การจำลองเสร็จสิ้นแล้ว'
        : 'Simulation completed.'
      : run.status === 'cancelled'
        ? lang === 'th'
          ? 'ยกเลิกการจำลองแล้ว'
          : 'Simulation cancelled.'
        : run.status === 'error'
          ? run.message
          : '';

  return (
    <div className="space-y-2">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusAnnouncement}
      </div>

      {(isRunning || isPaused) && (
        <div className="rounded-xl border border-ms-border bg-ms-surface p-4">
          <div className="mb-2 flex items-center justify-between text-xs tabular-nums">
            <span className="font-medium text-ms-text">
              {isPaused
                ? lang === 'th'
                  ? 'หยุดชั่วคราว'
                  : 'Paused'
                : lang === 'th'
                  ? 'กำลังจำลอง...'
                  : 'Running simulation...'}
            </span>
            <span className="text-ms-muted">
              {formatNumber(run.progress.completed, lang, 0)} /{' '}
              {formatNumber(run.progress.total, lang, 0)} ({formatPercent(run.progress.ratio, lang, 0)})
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={Math.round(run.progress.ratio * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2.5 w-full overflow-hidden rounded-full bg-ms-bg"
          >
            <div
              className="h-full bg-ms-gold transition-all"
              style={{ width: `${Math.round(run.progress.ratio * 100)}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {isRunning ? (
              <button
                type="button"
                onClick={() => simulationService.pause()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-4 text-sm font-medium text-ms-text"
              >
                <Pause className="size-4" />
                <span>{lang === 'th' ? 'หยุดชั่วคราว' : 'Pause'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => simulationService.resume()}
                className="btn-primary-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-sm font-semibold"
              >
                <Play className="size-4" />
                <span>{lang === 'th' ? 'ทำต่อ' : 'Resume'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => simulationService.cancel()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-loss px-4 text-sm font-medium text-ms-loss"
            >
              <Square className="size-4" />
              <span>{lang === 'th' ? 'ยกเลิก' : 'Cancel'}</span>
            </button>
          </div>
        </div>
      )}

      {run.status === 'error' && (
        <div role="alert" className="rounded-xl border border-ms-loss bg-ms-surface p-3 text-sm text-ms-loss">
          {run.message}
        </div>
      )}
    </div>
  );
}
