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
import {
  FairnessReportSection,
  PopulationReportSection,
  RunsReportSection,
} from './ReportCharts';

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
  const parts: string[] = [
    config.stop.stopWhenDepleted
      ? lang === 'th'
        ? 'หยุดเมื่อเครดิตหมด'
        : 'Stop when depleted'
      : lang === 'th'
        ? 'เล่นต่อแม้เครดิตติดลบ'
        : 'Continue past 0 balance',
  ];
  if (config.stop.profitTarget !== undefined) {
    parts.push(
      lang === 'th'
        ? `เป้ากำไร ${formatCredits(config.stop.profitTarget, lang)}`
        : `Profit target ${formatCredits(config.stop.profitTarget, lang)}`,
    );
  }
  if (config.stop.lossLimit !== undefined) {
    parts.push(
      lang === 'th'
        ? `จำกัดขาดทุน ${formatCredits(config.stop.lossLimit, lang)}`
        : `Loss limit ${formatCredits(config.stop.lossLimit, lang)}`,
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

  useEffect(() => {
    if (record) {
      document.title =
        lang === 'th'
          ? `${record.title} — รายงานการทดลอง — MindsLot888`
          : `${record.title} — Experiment Report — MindsLot888`;
    } else {
      document.title =
        lang === 'th'
          ? 'รายงานการทดลอง — MindsLot888'
          : 'Experiment Report — MindsLot888';
    }
  }, [record, lang]);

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

    setRecord((prev) =>
      prev ? { ...prev, title: trimmedTitle, note: boundedNote } : prev,
    );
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
    navigate('/history');
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-bold text-ms-gold">
          {lang === 'th' ? 'รายงานการทดลอง' : 'Experiment Report'}
        </h1>
        <div className="rounded-xl border border-ms-border bg-ms-surface p-8 text-center text-sm text-ms-muted">
          {lang === 'th' ? 'กำลังโหลดรายงาน...' : 'Loading experiment report...'}
        </div>
      </div>
    );
  }

  if (!record || !report) {
    return (
      <div className="space-y-6">
        <h1 className="font-heading text-2xl font-bold text-ms-gold">
          {lang === 'th' ? 'ไม่พบรายงานการทดลอง' : 'Experiment Report Not Found'}
        </h1>

        <section className="rounded-xl border border-ms-border bg-ms-surface p-6 space-y-4">
          <p className="text-sm text-ms-muted">
            {storageUnavailable
              ? lang === 'th'
                ? 'ไม่สามารถเข้าถึงพื้นที่จัดเก็บในเบราว์เซอร์ได้ในขณะนี้'
                : 'Browser storage is currently unavailable.'
              : invalidRecord
                ? lang === 'th'
                  ? 'ข้อมูลรายงานนี้ไม่สมบูรณ์หรือไม่ตรงตามรูปแบบที่รองรับ'
                  : 'This saved record is corrupted or incompatible with the current format.'
                : lang === 'th'
                  ? 'ไม่พบรายการการทดลองที่คุณต้องการ อาจถูกลบไปแล้วหรือบันทึกไว้ในเบราว์เซอร์อื่น'
                  : 'The requested experiment could not be found. It may have been deleted or saved in another browser.'}
          </p>
          <Link
            to="/history"
            className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-sm font-semibold"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{lang === 'th' ? 'กลับไปประวัติการทดลอง' : 'Back to history'}</span>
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
          to="/history"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-3.5 text-xs font-medium text-ms-text hover:border-ms-gold"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{lang === 'th' ? 'กลับไปประวัติการทดลอง' : 'Back to history'}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {report.sharePath && (
            <>
              <Link
                to={report.sharePath}
                className="btn-primary-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>
                  {lang === 'th' ? 'ทดลองซ้ำด้วย seed เดิม' : 'Re-run with same seed'}
                </span>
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
                    ? lang === 'th'
                      ? 'คัดลอกลิงก์แล้ว'
                      : 'Link copied'
                    : lang === 'th'
                      ? 'คัดลอกลิงก์แชร์การตั้งค่า'
                      : 'Copy share link'}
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
            <span>{lang === 'th' ? 'ลบรายงาน' : 'Delete'}</span>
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
          {lang === 'th' ? 'บันทึกเมื่อ ' : 'Saved '}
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
            {lang === 'th'
              ? 'ไม่สามารถคัดลอกอัตโนมัติได้ สามารถคัดลอกลิงก์ด้านล่างด้วยตนเอง:'
              : 'Automatic copy unavailable. You can copy the share URL below:'}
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
            {lang === 'th'
              ? 'ไม่สามารถบันทึกการเปลี่ยนแปลงลงในพื้นที่จัดเก็บของเบราว์เซอร์ได้'
              : 'Unable to save changes to browser storage.'}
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
              {lang === 'th'
                ? 'เวอร์ชันของเอนจินจำลองแตกต่างจากปัจจุบัน'
                : 'Engine version mismatch'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ms-muted">
              {lang === 'th'
                ? `รายงานนี้ถูกสร้างด้วยเอนจินเวอร์ชัน ${record.engineVersion} ขณะที่แอปปัจจุบันใช้เวอร์ชัน ${ENGINE_VERSION} การทดลองซ้ำด้วย seed เดิมอาจให้ผลลัพธ์แตกต่างจากรายงานนี้`
                : `This record was created with engine version ${record.engineVersion}, while the app currently runs ${ENGINE_VERSION}. Re-running with the same seed may produce different results.`}
            </p>
          </div>
        </div>
      )}

      {/* Configuration, seed, and versions */}
      <section className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5">
        <h2 className="mb-3 font-heading text-base font-semibold text-ms-gold">
          {lang === 'th' ? 'การตั้งค่าและข้อมูลรุ่นของเอนจิน' : 'Configuration, seed & versions'}
        </h2>

        <dl className="grid grid-cols-1 gap-3 text-xs tabular-nums sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-ms-muted">Seed</dt>
            <dd className="mt-1 break-all font-mono text-sm font-semibold text-ms-gold">
              {seedDisplay}
            </dd>
          </div>

          <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
            <dt className="text-ms-muted">
              {lang === 'th' ? 'เวอร์ชันเอนจิน / โมเดล' : 'Engine / Model version'}
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-ms-text">
              {record.engineVersion} / {record.modelVersion}
            </dd>
          </div>

          {record.kind === 'fairness' && (
            <>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">
                  {lang === 'th' ? 'สถานการณ์ความยุติธรรม' : 'Fairness scenario'}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {lang === 'th'
                    ? FAIRNESS_SCENARIO_LABELS[record.config.fairnessId].nameTh
                    : FAIRNESS_SCENARIO_LABELS[record.config.fairnessId].nameEn}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">
                  {lang === 'th' ? 'เครดิตเริ่มต้น / เดิมพันต่อรอบ' : 'Initial balance / Wager'}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatCredits(record.config.initialBalance, lang)} /{' '}
                  {formatCredits(record.config.wager, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">
                  {lang === 'th' ? 'จำนวนรอบที่ตั้งไว้' : 'Configured trials'}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatNumber(record.config.trials, lang, 0)}
                </dd>
              </div>
            </>
          )}

          {record.kind === 'population' && (
            <>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{lang === 'th' ? 'สถานการณ์เกม' : 'Game scenario'}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatScenarioName(record.config, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">
                  {lang === 'th' ? 'ผู้เล่น × รอบต่อคน' : 'Players × Trials per player'}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatNumber(record.players, lang, 0)} ×{' '}
                  {formatNumber(record.config.trials, lang, 0)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">
                  {lang === 'th' ? 'เครดิตเริ่มต้น / เดิมพันต่อรอบ' : 'Initial balance / Wager'}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatCredits(record.config.initialBalance, lang)} /{' '}
                  {formatCredits(record.config.wager, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3 sm:col-span-2">
                <dt className="text-ms-muted">
                  {lang === 'th' ? 'เงื่อนไขการหยุด' : 'Stop conditions'}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatStopConditions(record.config, lang)}
                </dd>
              </div>
            </>
          )}

          {(record.kind === 'single' || record.kind === 'batch') && record.runs[0] && (
            <>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">{lang === 'th' ? 'สถานการณ์เกม' : 'Game scenario'}</dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatScenarioName(record.runs[0].config, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">
                  {lang === 'th' ? 'เครดิตเริ่มต้น / เดิมพันต่อรอบ' : 'Initial balance / Wager'}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatCredits(record.runs[0].config.initialBalance, lang)} /{' '}
                  {formatCredits(record.runs[0].config.wager, lang)}
                </dd>
              </div>
              <div className="rounded-lg border border-ms-border bg-ms-bg p-3">
                <dt className="text-ms-muted">
                  {lang === 'th' ? 'เงื่อนไขการหยุด' : 'Stop conditions'}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ms-text">
                  {formatStopConditions(record.runs[0].config, lang)}
                </dd>
              </div>
            </>
          )}

          {record.kind === 'comparison' && (
            <div className="rounded-lg border border-ms-border bg-ms-bg p-3 sm:col-span-2 lg:col-span-3">
              <dt className="text-ms-muted">
                {lang === 'th' ? 'ชุดการทดลองที่นำมาเปรียบเทียบ' : 'Compared runs'}
              </dt>
              <dd className="mt-2 space-y-1.5 text-xs text-ms-text">
                {record.runs.map((run, idx) => (
                  <div key={`${run.label}-${idx}`} className="flex flex-wrap gap-x-3 gap-y-0.5">
                    <span className="font-semibold text-ms-gold">{run.label}:</span>
                    <span>{formatScenarioName(run.config, lang)}</span>
                    <span className="text-ms-muted">
                      ({formatNumber(run.config.trials, lang, 0)}{' '}
                      {lang === 'th' ? 'รอบ' : 'trials'},{' '}
                      {formatCredits(run.config.wager, lang)}/{lang === 'th' ? 'รอบ' : 'trial'})
                    </span>
                  </div>
                ))}
              </dd>
            </div>
          )}
        </dl>

        {report.sharePath && (
          <p className="mt-3 text-xs text-ms-muted">
            {lang === 'th'
              ? 'ลิงก์แชร์จะเข้ารหัสเฉพาะการตั้งค่าและ seed ไว้ใน URL fragment (#c=...) โดยไม่ส่งข้อมูลไปยังเซิร์ฟเวอร์ และไม่รวมผลลัพธ์ ชื่อ หรือบันทึกส่วนตัว'
              : 'Share links encode only the configuration and seed in the URL fragment (#c=...). Fragments are not sent to servers and never include results, titles, or personal notes.'}
          </p>
        )}
      </section>

      {/* Kind-specific results & charts */}
      {(record.kind === 'single' ||
        record.kind === 'batch' ||
        record.kind === 'comparison') && (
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
          {lang === 'th' ? 'ชื่อรายงานและบันทึกส่วนตัว' : 'Report title & personal note'}
        </h2>
        <form onSubmit={(e) => void handleSaveMeta(e)} className="space-y-4">
          <div>
            <label htmlFor="report-title-input" className="block text-xs font-medium text-ms-muted">
              {lang === 'th' ? 'ชื่อการทดลอง' : 'Experiment title'}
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
                {lang === 'th' ? 'บันทึกข้อสังเกตส่วนตัว' : 'Personal observation note'}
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
              placeholder={
                lang === 'th'
                  ? 'จดสิ่งที่สังเกตเห็นจากการทดลองนี้ (เก็บไว้เฉพาะในเบราว์เซอร์นี้)...'
                  : 'Write what you noticed from this experiment (stored only in this browser)...'
              }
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
                {savingMeta
                  ? lang === 'th'
                    ? 'กำลังบันทึก...'
                    : 'Saving...'
                  : lang === 'th'
                    ? 'บันทึกการแก้ไข'
                    : 'Save changes'}
              </span>
            </button>

            {metaFeedback === 'saved' && (
              <span role="status" className="inline-flex items-center gap-1 text-xs text-ms-gain">
                <Check className="size-4" aria-hidden="true" />
                <span>{lang === 'th' ? 'บันทึกแล้ว' : 'Saved'}</span>
              </span>
            )}
            {metaFeedback === 'error' && (
              <span role="alert" className="text-xs text-ms-loss">
                {lang === 'th' ? 'ไม่สามารถบันทึกได้' : 'Could not save changes'}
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
            {lang === 'th' ? 'สมมติฐานและข้อจำกัดของแบบจำลอง' : 'Assumptions & limitations'}
          </h2>
        </div>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-ms-muted">
          <li>
            {lang === 'th'
              ? 'การทดลองทั้งหมดใช้เครดิตจำลองเท่านั้น ไม่มีเงินจริง และไม่ได้สะท้อนอัตราจ่ายของเว็บไซต์หรือผู้ให้บริการใดโดยเฉพาะ'
              : 'All runs use virtual credits only, involve no real money, and do not represent any specific real-world operator.'}
          </li>
          <li>
            {lang === 'th'
              ? 'ตัวเลขสุ่มสร้างจากตัวสร้างเลขสุ่มเทียมแบบกำหนดค่าเริ่มต้นได้ (deterministic PRNG) การใช้การตั้งค่า seed และเอนจินเวอร์ชันเดียวกันจะให้ผลลัพธ์เหมือนเดิม'
              : 'Outcomes come from a deterministic PRNG: the same configuration, seed, and engine version always reproduce the same sequence.'}
          </li>
          <li>
            {lang === 'th'
              ? 'การได้คืนบางส่วนที่น้อยกว่าเครดิตที่ลงถือเป็นการขาดทุนสุทธิ ผลระยะสั้นอาจเบี่ยงเบนจาก RTP ตามทฤษฎีได้มากจากความผันผวน'
              : 'Any partial return smaller than the wager is counted as a net loss. Short-term runs can deviate widely from theoretical RTP due to variance.'}
          </li>
          {record.kind === 'population' && (
            <li>
              {lang === 'th'
                ? 'ในการจำลองผู้เล่นหลายคน อาจมีผู้เล่นบางส่วนจบด้วยกำไรจากความบังเอิญ แต่ค่าคาดหมายของเจ้ามือเป็นบวกในทุกสถานการณ์และเพิ่มขึ้นตามยอดหมุนเวียน'
                : 'In population simulations, some individuals finish ahead by chance, while expected house profit remains positive in every scenario and scales with turnover.'}
            </li>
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
              {lang === 'th' ? 'ยืนยันการลบรายงาน' : 'Confirm report deletion'}
            </h2>
            <p id="delete-report-dialog-desc" className="mt-2 text-sm leading-relaxed text-ms-text">
              {lang === 'th'
                ? `คุณต้องการลบรายงาน "${record.title}" ออกจากเบราว์เซอร์นี้หรือไม่? การลบนี้ไม่สามารถย้อนกลับได้`
                : `Delete report "${record.title}" from this browser? This action cannot be undone.`}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteDialog(false)}
                disabled={deleting}
                className="min-h-[44px] rounded-lg border border-ms-border-control bg-ms-bg px-4 text-sm font-medium text-ms-text"
              >
                {lang === 'th' ? 'ยกเลิก' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="min-h-[44px] rounded-lg border border-ms-loss bg-ms-loss px-4 text-sm font-semibold text-ms-bg disabled:opacity-50"
              >
                {deleting
                  ? lang === 'th'
                    ? 'กำลังลบ...'
                    : 'Deleting...'
                  : lang === 'th'
                    ? 'ลบรายงานนี้'
                    : 'Delete report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
