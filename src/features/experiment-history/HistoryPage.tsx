import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, ArrowRight, Check, Filter, History, Pencil, Trash2, X } from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import type { ExperimentRecord } from '@/engine';
import type { AppLanguage } from '@/app/i18n/setup';
import { experimentService } from '@/services/experiment';
import { FAIRNESS_SCENARIO_LABELS } from '@/shared/constants/scenarios';
import { formatCredits, formatDateTime, formatNumber, formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

type KindFilter = 'all' | ExperimentRecord['kind'];
type ModelFilter = 'all' | 'slot' | 'lottery';

const KIND_OPTIONS: readonly { value: KindFilter; th: string; en: string }[] = [
  {
    value: 'all',
    th: inThai('experimentHistory:allKinds'),
    en: inEnglish('experimentHistory:allKinds'),
  },
  {
    value: 'single',
    th: inThai('experimentHistory:batchRuns'),
    en: inEnglish('experimentHistory:batchRuns'),
  },
  {
    value: 'batch',
    th: inThai('experimentHistory:batchRun'),
    en: inEnglish('experimentHistory:batchRun'),
  },
  {
    value: 'comparison',
    th: inThai('experimentHistory:comparison'),
    en: inEnglish('experimentHistory:comparison'),
  },
  {
    value: 'fairness',
    th: inThai('experimentHistory:fairnessLab'),
    en: inEnglish('experimentHistory:fairnessLab'),
  },
  {
    value: 'population',
    th: inThai('experimentHistory:population'),
    en: inEnglish('experimentHistory:population'),
  },
];

const MODEL_OPTIONS: readonly { value: ModelFilter; th: string; en: string }[] = [
  {
    value: 'all',
    th: inThai('experimentHistory:allModels'),
    en: inEnglish('experimentHistory:allModels'),
  },
  { value: 'slot', th: inThai('experimentHistory:slot'), en: inEnglish('experimentHistory:slot') },
  {
    value: 'lottery',
    th: inThai('experimentHistory:lottery'),
    en: inEnglish('experimentHistory:lottery'),
  },
];

const KIND_BADGE_LABELS: Record<ExperimentRecord['kind'], { th: string; en: string }> = {
  single: { th: inThai('experimentHistory:single'), en: inEnglish('experimentHistory:single') },
  batch: { th: inThai('experimentHistory:batch'), en: inEnglish('experimentHistory:batch') },
  comparison: {
    th: inThai('experimentHistory:comparison2'),
    en: inEnglish('experimentHistory:comparison2'),
  },
  fairness: {
    th: inThai('experimentHistory:fairness'),
    en: inEnglish('experimentHistory:fairness'),
  },
  population: {
    th: inThai('experimentHistory:population2'),
    en: inEnglish('experimentHistory:population2'),
  },
};

function getRecordModelLabel(record: ExperimentRecord, lang: AppLanguage): string {
  const msg = getMessages(lang);
  if (record.kind === 'fairness') {
    const isLottery = record.config.fairnessId === 'biased-drum';
    return isLottery ? msg('experimentHistory:lottery') : msg('experimentHistory:slot');
  }
  if (record.kind === 'population') {
    return record.config.game.modelId === 'lottery'
      ? msg('experimentHistory:lottery')
      : msg('experimentHistory:slot');
  }
  const models = new Set(record.runs.map((r) => r.config.game.modelId));
  if (models.size > 1) {
    return msg('experimentHistory:slotLottery');
  }
  const only = record.runs[0]?.config.game.modelId;
  return only === 'lottery' ? msg('experimentHistory:lottery') : msg('experimentHistory:slot');
}

function getNetColorClass(value: number): string {
  if (value < 0) return 'text-ms-loss';
  if (value > 0) return 'text-ms-gain';
  return 'text-ms-text';
}

interface RecordKeyMetrics {
  primaryLabel: string;
  primaryValue: string;
  primaryClass: string;
  secondaryItems: { label: string; value: string }[];
}

function getRecordKeyMetrics(record: ExperimentRecord, lang: AppLanguage): RecordKeyMetrics {
  const msg = getMessages(lang);
  if (record.kind === 'fairness') {
    const scenarioLabel = FAIRNESS_SCENARIO_LABELS[record.config.fairnessId];
    return {
      primaryLabel: msg('experimentHistory:netTestedGame'),
      primaryValue: formatCredits(record.result.actual.net, lang, { signed: true }),
      primaryClass: getNetColorClass(record.result.actual.net),
      secondaryItems: [
        {
          label: msg('experimentHistory:scenario'),
          value: lang === 'th' ? scenarioLabel.nameTh : scenarioLabel.nameEn,
        },
        {
          label: msg('experimentHistory:trials'),
          value: formatNumber(record.result.actual.trials, lang, 0),
        },
        {
          label: msg('experimentHistory:observedRtp'),
          value:
            record.result.actual.observedRtp === null
              ? '—'
              : formatPercent(record.result.actual.observedRtp, lang, 2),
        },
      ],
    };
  }

  if (record.kind === 'population') {
    return {
      primaryLabel: msg('experimentHistory:houseProfit'),
      primaryValue: formatCredits(record.summary.houseProfit, lang, { signed: true }),
      primaryClass:
        record.summary.houseProfit > 0
          ? 'text-ms-gold'
          : record.summary.houseProfit < 0
            ? 'text-ms-gain'
            : 'text-ms-text',
      secondaryItems: [
        {
          label: msg('experimentHistory:players'),
          value: formatNumber(record.players, lang, 0),
        },
        {
          label: msg('experimentHistory:aheadBehind'),
          value: `${formatNumber(record.summary.aheadPlayers, lang, 0)} / ${formatNumber(record.summary.behindPlayers, lang, 0)}`,
        },
        {
          label: msg('experimentHistory:depleted'),
          value: formatNumber(record.summary.depletedPlayers, lang, 0),
        },
      ],
    };
  }

  if (record.kind === 'comparison') {
    const totalTrials = record.runs.reduce((acc, r) => acc + r.summary.trials, 0);
    const nets = record.runs.map((r) => r.summary.net);
    const minNet = nets.length > 0 ? Math.min(...nets) : 0;
    const maxNet = nets.length > 0 ? Math.max(...nets) : 0;
    return {
      primaryLabel: msg('experimentHistory:netRange'),
      primaryValue:
        minNet === maxNet
          ? formatCredits(minNet, lang, { signed: true })
          : `${formatCredits(minNet, lang, { signed: true, showUnit: false })} .. ${formatCredits(maxNet, lang, { signed: true })}`,
      primaryClass: maxNet < 0 ? 'text-ms-loss' : minNet > 0 ? 'text-ms-gain' : 'text-ms-text',
      secondaryItems: [
        {
          label: msg('experimentHistory:runsCompared'),
          value: formatNumber(record.runs.length, lang, 0),
        },
        {
          label: msg('experimentHistory:totalTrials'),
          value: formatNumber(totalTrials, lang, 0),
        },
      ],
    };
  }

  const firstRun = record.runs[0];
  if (!firstRun) {
    return {
      primaryLabel: msg('experimentHistory:net'),
      primaryValue: '—',
      primaryClass: 'text-ms-text',
      secondaryItems: [],
    };
  }

  return {
    primaryLabel:
      firstRun.summary.net < 0
        ? msg('experimentHistory:netLoss')
        : firstRun.summary.net > 0
          ? msg('experimentHistory:netGain')
          : msg('experimentHistory:net'),
    primaryValue: formatCredits(firstRun.summary.net, lang, { signed: true }),
    primaryClass: getNetColorClass(firstRun.summary.net),
    secondaryItems: [
      {
        label: msg('experimentHistory:trials'),
        value: formatNumber(firstRun.summary.trials, lang, 0),
      },
      {
        label: msg('experimentHistory:observedRtp'),
        value:
          firstRun.summary.observedRtp === null
            ? '—'
            : formatPercent(firstRun.summary.observedRtp, lang, 2),
      },
      {
        label: 'Seed',
        value: firstRun.config.seed,
      },
    ],
  };
}

export default function HistoryPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);

  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [modelFilter, setModelFilter] = useState<ModelFilter>('all');
  const [records, setRecords] = useState<ExperimentRecord[]>([]);
  const [skippedCount, setSkippedCount] = useState(0);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);

  // Inline rename state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [renameBusy, setRenameBusy] = useState(false);

  // Delete confirmation dialog state
  const [pendingDelete, setPendingDelete] = useState<ExperimentRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  usePageTitle(msg('titles:history'));

  useEffect(() => {
    let cancelled = false;
    void experimentService
      .listExperiments({
        kind: kindFilter === 'all' ? undefined : kindFilter,
        modelId: modelFilter === 'all' ? undefined : modelFilter,
      })
      .then((result) => {
        if (cancelled) return;
        setRecords(result.records);
        setSkippedCount(result.skippedCount);
        setStorageUnavailable(result.storageUnavailable);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [kindFilter, modelFilter]);

  useEffect(() => {
    if (!pendingDelete) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !deleteBusy) {
        setPendingDelete(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDelete, deleteBusy]);

  function startRename(record: ExperimentRecord) {
    setEditingId(record.id);
    setEditingTitle(record.title);
  }

  function cancelRename() {
    setEditingId(null);
    setEditingTitle('');
  }

  async function submitRename(e: FormEvent, id: string) {
    e.preventDefault();
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    setRenameBusy(true);
    const res = await experimentService.updateExperimentMeta(id, { title: trimmed });
    setRenameBusy(false);
    if (res.storageUnavailable) {
      setStorageUnavailable(true);
      return;
    }
    if (res.updated) {
      setRecords((prev) =>
        prev.map((item) => (item.id === id ? { ...item, title: trimmed } : item)),
      );
    }
    setEditingId(null);
    setEditingTitle('');
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    const res = await experimentService.deleteExperiment(pendingDelete.id);
    setDeleteBusy(false);
    if (res.storageUnavailable) {
      setStorageUnavailable(true);
    } else if (res.deleted) {
      setRecords((prev) => prev.filter((item) => item.id !== pendingDelete.id));
    }
    setPendingDelete(null);
  }

  const hasActiveFilter = kindFilter !== 'all' || modelFilter !== 'all';

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-ms-gold">
          <History className="size-6" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-bold text-ms-gold sm:text-3xl">
            {msg('experimentHistory:experimentHistory')}
          </h1>
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-ms-muted">
          {msg('experimentHistory:reviewExperimentsSavedInThisBrowserRename')}
        </p>
      </header>

      {/* Storage unavailable warning */}
      {storageUnavailable && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border-2 border-ms-loss bg-ms-surface p-4 text-sm text-ms-text"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-ms-loss" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ms-loss">
              {msg('experimentHistory:browserStorageIsUnavailable')}
            </p>
            <p className="mt-1 text-xs text-ms-muted">
              {msg('experimentHistory:yourBrowserMayBeInPrivateMode')}
            </p>
          </div>
        </div>
      )}

      {/* Skipped invalid records warning */}
      {skippedCount > 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-ms-gold bg-ms-surface p-4 text-sm text-ms-text"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-ms-gold" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-ms-muted">
            {msg('experimentHistory:skippedInvalidOrCorruptedRecordSWhile', {
              skippedCount: formatNumber(skippedCount, lang, 0),
            })}
          </p>
        </div>
      )}

      {/* Filter bar */}
      <section
        aria-label={msg('experimentHistory:filterExperimentHistory')}
        className="rounded-xl border border-ms-border bg-ms-surface p-4"
      >
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-ms-gold">
          <Filter className="size-4" aria-hidden="true" />
          <span>{msg('experimentHistory:filters')}</span>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5">
            <span className="block text-xs text-ms-muted">
              {msg('experimentHistory:experimentKind')}
            </span>
            <div className="flex flex-wrap gap-2">
              {KIND_OPTIONS.map((opt) => {
                const active = kindFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setKindFilter(opt.value)}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-ms-gold bg-ms-accent text-[#FFF4DC]'
                        : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold'
                    }`}
                  >
                    {opt[lang]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs text-ms-muted">
              {msg('experimentHistory:gameModel')}
            </span>
            <div className="flex flex-wrap gap-2">
              {MODEL_OPTIONS.map((opt) => {
                const active = modelFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setModelFilter(opt.value)}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-ms-gold bg-ms-accent text-[#FFF4DC]'
                        : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold'
                    }`}
                  >
                    {opt[lang]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      {loading ? (
        <div className="rounded-xl border border-ms-border bg-ms-surface p-8 text-center text-sm text-ms-muted">
          {msg('experimentHistory:loadingExperimentHistory')}
        </div>
      ) : records.length === 0 ? (
        <section className="rounded-xl border border-ms-border bg-ms-surface p-8 text-center">
          <p className="font-heading text-lg font-semibold text-ms-gold">
            {hasActiveFilter
              ? msg('experimentHistory:noExperimentsMatchTheseFilters')
              : msg('experimentHistory:noSavedExperimentsYet')}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-ms-muted">
            {hasActiveFilter
              ? msg('experimentHistory:tryChangingTheKindOrModelFilter')
              : msg('experimentHistory:runAnExperimentInTheSimulationLab')}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setKindFilter('all');
                  setModelFilter('all');
                }}
                className="min-h-[44px] rounded-lg border border-ms-border-control bg-ms-bg px-4 text-sm font-medium text-ms-text hover:border-ms-gold"
              >
                {msg('experimentHistory:clearFilters')}
              </button>
            )}
            <Link
              to="/lab/slot"
              className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-semibold"
            >
              <span>{msg('experimentHistory:openSlotSimulationLab')}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <ul className="space-y-4">
          {records.map((record) => {
            const metrics = getRecordKeyMetrics(record, lang);
            const isEditing = editingId === record.id;
            const kindBadge = KIND_BADGE_LABELS[record.kind][lang];
            const modelBadge = getRecordModelLabel(record, lang);

            return (
              <li
                key={record.id}
                className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md border border-ms-gold/60 bg-ms-accent px-2.5 py-0.5 font-medium text-[#FFF4DC]">
                        {kindBadge}
                      </span>
                      <span className="rounded-md border border-ms-border bg-ms-bg px-2.5 py-0.5 text-ms-muted">
                        {modelBadge}
                      </span>
                      <time dateTime={record.createdAt} className="text-ms-muted tabular-nums">
                        {formatDateTime(record.createdAt, lang)}
                      </time>
                    </div>

                    {isEditing ? (
                      <form
                        onSubmit={(e) => void submitRename(e, record.id)}
                        className="flex flex-wrap items-center gap-2 pt-1"
                      >
                        <label htmlFor={`rename-${record.id}`} className="sr-only">
                          {msg('experimentHistory:newExperimentTitle')}
                        </label>
                        <input
                          id={`rename-${record.id}`}
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') cancelRename();
                          }}
                          maxLength={200}
                          required
                          autoFocus
                          className="min-h-[44px] min-w-[220px] flex-1 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
                        />
                        <button
                          type="submit"
                          disabled={renameBusy || editingTitle.trim().length === 0}
                          className="btn-primary-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold disabled:opacity-50"
                        >
                          <Check className="size-4" aria-hidden="true" />
                          <span>{msg('experimentHistory:save')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={cancelRename}
                          disabled={renameBusy}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3.5 text-xs font-medium text-ms-text"
                        >
                          <X className="size-4" aria-hidden="true" />
                          <span>{msg('experimentHistory:cancel')}</span>
                        </button>
                      </form>
                    ) : (
                      <h2 className="font-heading text-lg font-semibold text-ms-text">
                        <Link
                          to={`/lab/history/${record.id}`}
                          className="hover:text-ms-gold hover:underline"
                        >
                          {record.title}
                        </Link>
                      </h2>
                    )}

                    {/* Key metrics */}
                    <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1.5 pt-1 text-xs tabular-nums">
                      <div>
                        <span className="text-ms-muted">{metrics.primaryLabel}: </span>
                        <span className={`font-semibold ${metrics.primaryClass}`}>
                          {metrics.primaryValue}
                        </span>
                      </div>
                      {metrics.secondaryItems.map((item) => (
                        <div key={item.label}>
                          <span className="text-ms-muted">{item.label}: </span>
                          <span className="font-medium text-ms-text">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Card actions */}
                  <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                    <Link
                      to={`/lab/history/${record.id}`}
                      className="btn-primary-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
                    >
                      <span>{msg('experimentHistory:viewReport')}</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startRename(record)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3.5 text-xs font-medium text-ms-text hover:border-ms-gold"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                        <span>{msg('experimentHistory:rename')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPendingDelete(record)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-loss/60 bg-ms-bg px-3.5 text-xs font-medium text-ms-loss hover:bg-ms-loss/10"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      <span>{msg('experimentHistory:delete')}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Accessible delete confirmation dialog */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => {
            if (!deleteBusy) setPendingDelete(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-history-dialog-title"
            aria-describedby="delete-history-dialog-desc"
            className="w-full max-w-md rounded-xl border border-ms-border bg-ms-surface p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="delete-history-dialog-title"
              className="font-heading text-lg font-semibold text-ms-loss"
            >
              {msg('experimentHistory:confirmExperimentDeletion')}
            </h2>
            <p
              id="delete-history-dialog-desc"
              className="mt-2 text-sm leading-relaxed text-ms-text"
            >
              {msg('experimentHistory:deleteFromThisBrowsersHistoryThisAction', {
                title: pendingDelete.title,
              })}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleteBusy}
                className="min-h-[44px] rounded-lg border border-ms-border-control bg-ms-bg px-4 text-sm font-medium text-ms-text"
              >
                {msg('experimentHistory:cancel')}
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleteBusy}
                className="min-h-[44px] rounded-lg border border-ms-loss bg-ms-loss px-4 text-sm font-semibold text-ms-bg disabled:opacity-50"
              >
                {deleteBusy
                  ? msg('experimentHistory:deleting')
                  : msg('experimentHistory:deleteExperiment')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
