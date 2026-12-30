import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Info,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import { ENGINE_VERSION, type ExperimentConfig, type ExperimentRecord } from '@/engine';
import type { AppLanguage } from '@/app/i18n/setup';
import { experimentService } from '@/services/experiment';
import { buildExperimentReport, type ExperimentReportView } from '@/services/report';
import {
  FAIRNESS_SCENARIO_LABELS,
  LOTTERY_BET_LABELS,
  LOTTERY_SCENARIO_LABELS,
  SLOT_SCENARIO_LABELS,
} from '@/shared/constants/scenarios';
import { formatCredits, formatDateTime, formatNumber } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { FairnessReportSection, PopulationReportSection, RunsReportSection } from './ReportCharts';

const MAX_NOTE_LENGTH = 2000;

function formatScenarioName(config: ExperimentConfig, lang: AppLanguage): string {
  if (config.game.modelId === 'slot') {
    const info = SLOT_SCENARIO_LABELS[config.game.scenarioId];
    return lang === 'th' ? info.nameTh : info.nameEn;
  }
  const info = LOTTERY_SCENARIO_LABELS[config.game.scenarioId];
  const betInfo = LOTTERY_BET_LABELS[config.game.bet.type];
  const scenarioName = lang === 'th' ? info.nameTh : info.nameEn;
  const betName = lang === 'th' ? betInfo.nameTh : betInfo.nameEn;
  return `${scenarioName} · ${betName} (${config.game.bet.pick})`;
}

function formatStopConditions(config: ExperimentConfig, lang: AppLanguage): string {
  const msg = getMessages(lang);
  const parts: string[] = [
    config.stop.stopWhenDepleted
      ? msg('experimentReport:stopWhenDepleted')
      : msg('experimentReport:continuePast0Balance'),
  ];
  if (config.stop.profitTarget !== undefined) {
    parts.push(
      msg('experimentReport:profitTarget', {
        profitTarget: formatCredits(config.stop.profitTarget, lang),
      }),
    );
  }
  if (config.stop.lossLimit !== undefined) {
    parts.push(
      msg('experimentReport:lossLimit', { lossLimit: formatCredits(config.stop.lossLimit, lang) }),
    );
  }
  return parts.join(' · ');
}

function getRecordSeed(record: ExperimentRecord): string {
  if (record.kind === 'fairness' || record.kind === 'population') {
    return record.config.seed;
  }
  const uniqueSeeds = Array.from(new Set(record.runs.map((r) => r.config.seed)));
  return uniqueSeeds.join(', ') || '—';
}

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);

  const [record, setRecord] = useState<ExperimentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [invalidRecord, setInvalidRecord] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);

  // Editable metadata state
  const [titleInput, setTitleInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaFeedback, setMetaFeedback] = useState<'saved' | 'error' | null>(null);

  // Copy share link state
  const [copyFeedback, setCopyFeedback] = useState<'copied' | 'failed' | null>(null);

  // Delete confirmation state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) {
        setRecord(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      const res = await experimentService.getExperiment(id);
      if (cancelled) return;
      setRecord(res.record);
      setInvalidRecord(res.invalid);
      setStorageUnavailable(res.storageUnavailable);
      if (res.record) {
        setTitleInput(res.record.title);
        setNoteInput(res.record.note);
      }
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const report: ExperimentReportView | null = useMemo(() => {
    if (!record) return null;
    try {
      return buildExperimentReport(record);
    } catch {
      return null;
    }
  }, [record]);

  usePageTitle(record ? `${record.title} | ${msg('titles:report')}` : msg('titles:report'));

  useEffect(() => {
    if (!showDeleteDialog) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !deleting) {
        setShowDeleteDialog(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDeleteDialog, deleting]);

  const fullShareUrl = report?.sharePath
    ? `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}${report.sharePath}`
    : null;

  async function handleSaveMeta(e: FormEvent) {
    e.preventDefault();
    if (!record) return;
    const trimmedTitle = titleInput.trim();
    if (!trimmedTitle) return;
    const boundedNote = noteInput.slice(0, MAX_NOTE_LENGTH);

    setSavingMeta(true);
    setMetaFeedback(null);
    const res = await experimentService.updateExperimentMeta(record.id, {
      title: trimmedTitle,
      note: boundedNote,
    });
    setSavingMeta(false);

    if (res.storageUnavailable || !res.updated) {
      setStorageUnavailable(res.storageUnavailable);
      setMetaFeedback('error');
      return;
    }

    setRecord((prev) => (prev ? { ...prev, title: trimmedTitle, note: boundedNote } : prev));
    setTitleInput(trimmedTitle);
    setNoteInput(boundedNote);
    setMetaFeedback('saved');
  }

  async function handleCopyShareLink() {
    if (!fullShareUrl) return;
    try {
      await navigator.clipboard.writeText(fullShareUrl);
      setCopyFeedback('copied');
      window.setTimeout(() => setCopyFeedback(null), 2500);
    } catch {
      setCopyFeedback('failed');
    }
  }

  async function handleConfirmDelete() {
    if (!record) return;
    setDeleting(true);
    const res = await experimentService.deleteExperiment(record.id);
    setDeleting(false);
    if (res.storageUnavailable) {
      setStorageUnavailable(true);
      setShowDeleteDialog(false);
      return;
    }
    navigate('/lab/history');
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-bold text-ms-gold">
          {msg('experimentReport:experimentReport')}
        </h1>
        <div className="rounded-xl border border-ms-border bg-ms-surface p-8 text-center text-sm text-ms-muted">
          {msg('experimentReport:loadingExperimentReport')}
        </div>
      </div>
    );
  }

  if (!record || !report) {
    return (
      <div className="space-y-6">
        <h1 className="font-heading text-2xl font-bold text-ms-gold">
          {msg('experimentReport:experimentReportNotFound')}
        </h1>

        <section className="rounded-xl border border-ms-border bg-ms-surface p-6 space-y-4">
          <p className="text-sm text-ms-muted">
            {storageUnavailable
              ? msg('experimentReport:browserStorageIsCurrentlyUnavailable')
              : invalidRecord
                ? msg('experimentReport:thisSavedRecordIsCorruptedOrIncompatible')
                : msg('experimentReport:theRequestedExperimentCouldNotBeFound')}
          </p>
          <Link
            to="/lab/history"
            className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-sm font-semibold"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{msg('experimentReport:backToHistory')}</span>
          </Link>
        </section>
      </div>
    );
  }

  const seedDisplay = getRecordSeed(record);
  const metaDirty = titleInput.trim() !== record.title || noteInput !== record.note;

  return (
    <div className="space-y-6">
      {/* Top navigation & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/lab/history"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-3.5 text-xs font-medium text-ms-text hover:border-ms-gold"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{msg('experimentReport:backToHistory')}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {report.sharePath && (
            <>
              <Link
                to={report.sharePath}
                className="btn-primary-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>{msg('experimentReport:reRunWithSameSeed')}</span>
              </Link>

              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-surface px-4 text-xs font-medium text-ms-text hover:border-ms-gold"
              >
                {copyFeedback === 'copied' ? (
                  <Check className="size-4 text-ms-gain" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                <span>
                  {copyFeedback === 'copied'
                    ? msg('experimentReport:linkCopied')
                    : msg('experimentReport:copyShareLink')}
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowDeleteDialog(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-loss/60 bg-ms-surface px-3.5 text-xs font-medium text-ms-loss hover:bg-ms-loss/10"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            <span>{msg('experimentReport:delete')}</span>
          </button>
        </div>
      </div>

      {/* Header */}
      <header className="space-y-2">
        <div className="flex items-start gap-2.5 text-ms-gold">
          <FileText className="mt-1 size-6 shrink-0" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-bold text-ms-gold sm:text-3xl">
            {record.title}
          </h1>
        </div>
        <p className="text-xs text-ms-muted tabular-nums">
          {msg('experimentReport:saved')}
          <time dateTime={record.createdAt}>{formatDateTime(record.createdAt, lang)}</time>
        </p>
      </header>

      {/* Clipboard fallback message */}
      {copyFeedback === 'failed' && fullShareUrl && (
        <div
          role="status"
          className="rounded-xl border border-ms-gold bg-ms-surface p-3 text-xs text-ms-text"
        >
          <p className="font-medium text-ms-gold">
            {msg('experimentReport:automaticCopyUnavailableYouCanCopyThe')}
          </p>
          <p className="mt-1 break-all font-mono text-ms-muted">{fullShareUrl}</p>
        </div>
      )}

      {/* Storage unavailable warning */}
      {storageUnavailable && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border-2 border-ms-loss bg-ms-surface p-4 text-sm text-ms-text"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-ms-loss" aria-hidden="true" />
          <p className="text-xs text-ms-muted">
            {msg('experimentReport:unableToSaveChangesToBrowserStorage')}
          </p>
        </div>
      )}

      {/* Engine version mismatch warning */}
      {report.engineVersionMismatch && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border-2 border-ms-gold bg-ms-surface p-4 text-sm text-ms-text"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-ms-gold" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ms-gold">
              {msg('experimentReport:engineVersionMismatch')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ms-muted">
              {msg('experimentReport:thisRecordWasCreatedWithEngineVersion', {
                engineVersion: record.engineVersion,
                currentVersion: ENGINE_VERSION,
              })}
            </p>
          </div>
        </div>
      )}

      {/* Configuration, seed, and versions */}
      <section className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
        <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">
          {msg('experimentReport:configurationSeedVersions')}
        </h2>

        <dl className="grid grid-cols-1 gap-3 text-xs tabular-nums sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-ms-muted">Seed</dt>
            <dd className="mt-1 break-all font-mono text-sm font-semibold text-ms-gold">
              {seedDisplay}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-ms-muted">{msg('experimentReport:engineModelVersion')}</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-ms-text">
              {record.engineVersion} / {record.modelVersion}
            </dd>
          </div>

          {record.kind === 'fairness' && (
            <>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:fairnessScenario')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {lang === 'th'
                    ? FAIRNESS_SCENARIO_LABELS[record.config.fairnessId].nameTh
                    : FAIRNESS_SCENARIO_LABELS[record.config.fairnessId].nameEn}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:initialBalanceWager')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatCredits(record.config.initialBalance, lang)} /{' '}
                  {formatCredits(record.config.wager, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:configuredTrials')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatNumber(record.config.trials, lang, 0)}
                </dd>
              </div>
            </>
          )}

          {record.kind === 'population' && (
            <>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:gameScenario')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatScenarioName(record.config, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:playersTrialsPerPlayer')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatNumber(record.players, lang, 0)} ×{' '}
                  {formatNumber(record.config.trials, lang, 0)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:initialBalanceWager')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatCredits(record.config.initialBalance, lang)} /{' '}
                  {formatCredits(record.config.wager, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3 sm:col-span-2">
                <dt className="text-ms-muted">{msg('experimentReport:stopConditions')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatStopConditions(record.config, lang)}
                </dd>
              </div>
            </>
          )}

          {(record.kind === 'single' || record.kind === 'batch') && record.runs[0] && (
            <>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:gameScenario')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatScenarioName(record.runs[0].config, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:initialBalanceWager')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatCredits(record.runs[0].config.initialBalance, lang)} /{' '}
                  {formatCredits(record.runs[0].config.wager, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{msg('experimentReport:stopConditions')}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatStopConditions(record.runs[0].config, lang)}
                </dd>
              </div>
            </>
          )}

          {record.kind === 'comparison' && (
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3 sm:col-span-2 lg:col-span-3">
              <dt className="text-ms-muted">{msg('experimentReport:comparedRuns')}</dt>
              <dd className="mt-2 space-y-1.5 text-xs text-ms-text">
                {record.runs.map((run, idx) => (
                  <div key={`${run.label}-${idx}`} className="flex flex-wrap gap-x-3 gap-y-0.5">
                    <span className="font-semibold text-ms-gold">{run.label}:</span>
                    <span>{formatScenarioName(run.config, lang)}</span>
                    <span className="text-ms-muted">
                      ({formatNumber(run.config.trials, lang, 0)} {msg('experimentReport:trials2')},{' '}
                      {formatCredits(run.config.wager, lang)}/{msg('experimentReport:trial2')})
                    </span>
                  </div>
                ))}
              </dd>
            </div>
          )}
        </dl>

        {report.sharePath && (
          <p className="mt-3 text-xs text-ms-muted">
            {msg('experimentReport:shareLinksEncodeOnlyTheConfigurationAnd')}
          </p>
        )}
      </section>

      {/* Kind-specific results & charts */}
      {(record.kind === 'single' || record.kind === 'batch' || record.kind === 'comparison') && (
        <RunsReportSection record={record} theoretical={report.theoretical} />
      )}

      {record.kind === 'fairness' && (
        <FairnessReportSection
          record={record}
          theoretical={report.theoretical}
          detectionSampleSize={report.detectionSampleSize}
        />
      )}

      {record.kind === 'population' && (
        <PopulationReportSection record={record} theoretical={report.theoretical} />
      )}

      {/* Editable title & user note */}
      <section className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
        <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">
          {msg('experimentReport:reportTitlePersonalNote')}
        </h2>
        <form onSubmit={(e) => void handleSaveMeta(e)} className="space-y-4">
          <div>
            <label htmlFor="report-title-input" className="block text-xs font-medium text-ms-muted">
              {msg('experimentReport:experimentTitle')}
            </label>
            <input
              id="report-title-input"
              type="text"
              value={titleInput}
              onChange={(e) => {
                setTitleInput(e.target.value);
                setMetaFeedback(null);
              }}
              maxLength={200}
              required
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="report-note-input" className="text-xs font-medium text-ms-muted">
                {msg('experimentReport:personalObservationNote')}
              </label>
              <span className="text-xs text-ms-muted tabular-nums">
                {formatNumber(noteInput.length, lang, 0)} / {formatNumber(MAX_NOTE_LENGTH, lang, 0)}
              </span>
            </div>
            <textarea
              id="report-note-input"
              rows={4}
              value={noteInput}
              onChange={(e) => {
                setNoteInput(e.target.value.slice(0, MAX_NOTE_LENGTH));
                setMetaFeedback(null);
              }}
              maxLength={MAX_NOTE_LENGTH}
              placeholder={msg('experimentReport:writeWhatYouNoticedFromThisExperiment')}
              className="mt-1.5 w-full rounded-lg border border-ms-border-control bg-ms-bg p-3 text-sm text-ms-text"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingMeta || !metaDirty || titleInput.trim().length === 0}
              className="btn-primary-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold disabled:opacity-50"
            >
              <Save className="size-4" aria-hidden="true" />
              <span>
                {savingMeta ? msg('experimentReport:saving') : msg('experimentReport:saveChanges')}
              </span>
            </button>

            {metaFeedback === 'saved' && (
              <span role="status" className="inline-flex items-center gap-1 text-xs text-ms-gain">
                <Check className="size-4" aria-hidden="true" />
                <span>{msg('experimentReport:saved2')}</span>
              </span>
            )}
            {metaFeedback === 'error' && (
              <span role="alert" className="text-xs text-ms-loss">
                {msg('experimentReport:couldNotSaveChanges')}
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Assumptions and limitations */}
      <section className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
        <div className="flex items-center gap-2 text-ms-gold">
          <Info className="size-4" aria-hidden="true" />
          <h2 className="font-heading text-base font-semibold text-ms-gold">
            {msg('experimentReport:assumptionsLimitations')}
          </h2>
        </div>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-ms-muted">
          <li>{msg('experimentReport:allRunsUseVirtualCreditsOnlyInvolve')}</li>
          <li>{msg('experimentReport:outcomesComeFromADeterministicPrngThe')}</li>
          <li>{msg('experimentReport:anyPartialReturnSmallerThanTheWager')}</li>
          {record.kind === 'population' && (
            <li>{msg('experimentReport:inPopulationSimulationsSomeIndividuals')}</li>
          )}
        </ul>
      </section>

      {/* Accessible delete confirmation dialog */}
      {showDeleteDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => {
            if (!deleting) setShowDeleteDialog(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-report-dialog-title"
            aria-describedby="delete-report-dialog-desc"
            className="w-full max-w-md rounded-xl border border-ms-border bg-ms-surface p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="delete-report-dialog-title"
              className="font-heading text-lg font-semibold text-ms-loss"
            >
              {msg('experimentReport:confirmReportDeletion')}
            </h2>
            <p id="delete-report-dialog-desc" className="mt-2 text-sm leading-relaxed text-ms-text">
              {msg('experimentReport:deleteReportFromThisBrowserThisAction', {
                title: record.title,
              })}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteDialog(false)}
                disabled={deleting}
                className="min-h-[44px] rounded-lg border border-ms-border-control bg-ms-bg px-4 text-sm font-medium text-ms-text"
              >
                {msg('experimentReport:cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="min-h-[44px] rounded-lg border border-ms-loss bg-ms-loss px-4 text-sm font-semibold text-ms-bg disabled:opacity-50"
              >
                {deleting ? msg('experimentReport:deleting') : msg('experimentReport:deleteReport')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
