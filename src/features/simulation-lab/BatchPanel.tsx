import { Link } from 'react-router';
import { Play } from 'lucide-react';
import { RunControls } from '@/shared/components/RunControls';
import { formatNumber } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { useSimulationStore } from '@/stores/simulation';
import { getMessages } from '@/app/i18n/messages';

const BATCH_PRESETS = [100, 1_000, 10_000, 100_000, 1_000_000] as const;

export interface BatchPanelProps {
  trialsValue: number | null;
  canStart: boolean;
  lastSavedRecordId: string | null;
  onSelectPreset: (trials: number) => void;
  onStartBatch: () => void;
}

export function BatchPanel({
  trialsValue,
  canStart,
  lastSavedRecordId,
  onSelectPreset,
  onStartBatch,
}: BatchPanelProps) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const run = useSimulationStore((s) => s.run);
  const isBusy = run.status === 'running' || run.status === 'paused';

  return (
    <section
      aria-labelledby="batch-panel-heading"
      className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4"
    >
      <div className="space-y-1">
        <h2 id="batch-panel-heading" className="font-heading text-base font-semibold text-ms-gold">
          {msg('simulationLab:batchSimulation')}
        </h2>
        <p className="text-xs text-ms-muted">
          {msg('simulationLab:chooseATrialCountToObserveLong')}
        </p>
      </div>

      <div>
        <div className="mb-1.5 text-xs font-medium text-ms-muted">
          {msg('simulationLab:presetTrialCounts')}
        </div>
        <div className="flex flex-wrap gap-2">
          {BATCH_PRESETS.map((preset) => {
            const active = trialsValue === preset;
            return (
              <button
                key={preset}
                type="button"
                disabled={isBusy}
                onClick={() => onSelectPreset(preset)}
                className={`min-h-[44px] rounded-lg border px-3 text-xs font-medium tabular-nums transition-colors disabled:opacity-50 ${
                  active
                    ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                    : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold'
                }`}
              >
                {formatNumber(preset, lang, 0)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!canStart || isBusy}
          onClick={onStartBatch}
          className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="size-4" aria-hidden="true" />
          <span>{msg('simulationLab:startSimulation')}</span>
        </button>

        {lastSavedRecordId && !isBusy && (
          <Link
            to={`/lab/history/${lastSavedRecordId}`}
            className="inline-flex min-h-[44px] items-center text-xs font-medium text-ms-gold underline-offset-4 hover:underline"
          >
            {msg('simulationLab:openSavedReport')}
          </Link>
        )}
      </div>

      <RunControls />
    </section>
  );
}
