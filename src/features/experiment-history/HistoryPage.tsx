import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Filter,
  History,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { ExperimentRecord } from '@/engine';
import type { AppLanguage } from '@/app/i18n/setup';
import { experimentService } from '@/services/experiment';
import { FAIRNESS_SCENARIO_LABELS } from '@/shared/constants/scenarios';
import {
  formatCredits,
  formatDateTime,
  formatNumber,
  formatPercent,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

type KindFilter = 'all' | ExperimentRecord['kind'];
type ModelFilter = 'all' | 'slot' | 'lottery';

const KIND_OPTIONS: readonly { value: KindFilter; th: string; en: string }[] = [
  { value: 'all', th: 'ทุกประเภท', en: 'All kinds' },
  { value: 'single', th: 'ทดลองทีละรอบ', en: 'Single trials' },
  { value: 'batch', th: 'ทดลองหลายรอบ', en: 'Batch run' },
  { value: 'comparison', th: 'เปรียบเทียบระยะยาว', en: 'Comparison' },
  { value: 'fairness', th: 'ห้องตรวจความยุติธรรม', en: 'Fairness Lab' },
  { value: 'population', th: 'จำลองผู้เล่นหลายคน', en: 'Population' },
];

const MODEL_OPTIONS: readonly { value: ModelFilter; th: string; en: string }[] = [
  { value: 'all', th: 'ทุกเกม', en: 'All models' },
  { value: 'slot', th: 'สล็อต', en: 'Slot' },
  { value: 'lottery', th: 'หวย', en: 'Lottery' },
];

const KIND_BADGE_LABELS: Record<ExperimentRecord['kind'], { th: string; en: string }> = {
  single: { th: 'ทีละรอบ', en: 'Single' },
  batch: { th: 'หลายรอบ', en: 'Batch' },
  comparison: { th: 'เปรียบเทียบ', en: 'Comparison' },
  fairness: { th: 'ความยุติธรรม', en: 'Fairness' },
  population: { th: 'ผู้เล่นหลายคน', en: 'Population' },
};

function getRecordModelLabel(record: ExperimentRecord, lang: AppLanguage): string {
  if (record.kind === 'fairness') {
    const isLottery = record.config.fairnessId === 'biased-drum';
    return isLottery ? (lang === 'th' ? 'หวย' : 'Lottery') : lang === 'th' ? 'สล็อต' : 'Slot';
  }
  if (record.kind === 'population') {
    return record.config.game.modelId === 'lottery'
      ? lang === 'th'
        ? 'หวย'
        : 'Lottery'
      : lang === 'th'
        ? 'สล็อต'
        : 'Slot';
  }
  const models = new Set(record.runs.map((r) => r.config.game.modelId));
  if (models.size > 1) {
    return lang === 'th' ? 'สล็อต & หวย' : 'Slot & Lottery';
  }
  const only = record.runs[0]?.config.game.modelId;
  return only === 'lottery' ? (lang === 'th' ? 'หวย' : 'Lottery') : lang === 'th' ? 'สล็อต' : 'Slot';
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
  if (record.kind === 'fairness') {
    const scenarioLabel = FAIRNESS_SCENARIO_LABELS[record.config.fairnessId];
    return {
      primaryLabel: lang === 'th' ? 'ผลสุทธิ (เกมที่ทดลอง)' : 'Net (tested game)',
      primaryValue: formatCredits(record.result.actual.net, lang, { signed: true }),
      primaryClass: getNetColorClass(record.result.actual.net),
      secondaryItems: [
        {
          label: lang === 'th' ? 'สถานการณ์' : 'Scenario',
          value: lang === 'th' ? scenarioLabel.nameTh : scenarioLabel.nameEn,
        },
        {
          label: lang === 'th' ? 'จำนวนรอบ' : 'Trials',
          value: formatNumber(record.result.actual.trials, lang, 0),
        },
        {
          label: lang === 'th' ? 'RTP ที่สังเกตได้' : 'Observed RTP',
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
      primaryLabel: lang === 'th' ? 'กำไรสุทธิเจ้ามือ' : 'House profit',
      primaryValue: formatCredits(record.summary.houseProfit, lang, { signed: true }),
      primaryClass:
        record.summary.houseProfit > 0
          ? 'text-ms-gold'
          : record.summary.houseProfit < 0
            ? 'text-ms-gain'
            : 'text-ms-text',
      secondaryItems: [
        {
          label: lang === 'th' ? 'ผู้เล่น' : 'Players',
          value: formatNumber(record.players, lang, 0),
        },
        {
          label: lang === 'th' ? 'จบกำไร / ขาดทุน' : 'Ahead / Behind',
          value: `${formatNumber(record.summary.aheadPlayers, lang, 0)} / ${formatNumber(record.summary.behindPlayers, lang, 0)}`,
        },
        {
          label: lang === 'th' ? 'เครดิตหมด' : 'Depleted',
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
      primaryLabel: lang === 'th' ? 'ช่วงผลสุทธิ' : 'Net range',
      primaryValue:
        minNet === maxNet
          ? formatCredits(minNet, lang, { signed: true })
          : `${formatCredits(minNet, lang, { signed: true, showUnit: false })} .. ${formatCredits(maxNet, lang, { signed: true })}`,
      primaryClass: maxNet < 0 ? 'text-ms-loss' : minNet > 0 ? 'text-ms-gain' : 'text-ms-text',
      secondaryItems: [
        {
          label: lang === 'th' ? 'ชุดที่เทียบ' : 'Runs compared',
          value: formatNumber(record.runs.length, lang, 0),
        },
        {
          label: lang === 'th' ? 'รอบรวมทั้งหมด' : 'Total trials',
          value: formatNumber(totalTrials, lang, 0),
        },
      ],
    };
  }

  const firstRun = record.runs[0];
  if (!firstRun) {
    return {
      primaryLabel: lang === 'th' ? 'ผลสุทธิ' : 'Net',
      primaryValue: '—',
      primaryClass: 'text-ms-text',
      secondaryItems: [],
    };
  }

  return {
    primaryLabel:
      firstRun.summary.net < 0
        ? lang === 'th'
          ? 'ขาดทุนสุทธิ'
          : 'Net loss'
        : firstRun.summary.net > 0
          ? lang === 'th'
            ? 'กำไรสุทธิ'
            : 'Net gain'
          : lang === 'th'
            ? 'ผลสุทธิ'
            : 'Net',
    primaryValue: formatCredits(firstRun.summary.net, lang, { signed: true }),
    primaryClass: getNetColorClass(firstRun.summary.net),
    secondaryItems: [
      {
        label: lang === 'th' ? 'จำนวนรอบ' : 'Trials',
        value: formatNumber(firstRun.summary.trials, lang, 0),
      },
      {
        label: lang === 'th' ? 'RTP ที่สังเกตได้' : 'Observed RTP',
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

  useEffect(() => {
    document.title =
      lang === 'th'
        ? 'ประวัติการทดลอง — MindsLot888'
        : 'Experiment History — MindsLot888';
  }, [lang]);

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
            {lang === 'th' ? 'ประวัติการทดลอง' : 'Experiment History'}
          </h1>
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-ms-muted">
          {lang === 'th'
            ? 'ดูรายการผลการทดลองที่บันทึกไว้ในเบราว์เซอร์นี้ เปลี่ยนชื่อ เปิดดูรายงานฉบับเต็ม หรือทดลองซ้ำด้วย seed เดิม ข้อมูลทั้งหมดเก็บไว้ในเครื่องของคุณเท่านั้น'
            : 'Review experiments saved in this browser, rename them, open detailed reports, or re-run with the same seed. All data stays local to this browser.'}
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
              {lang === 'th'
                ? 'ไม่สามารถเข้าถึงพื้นที่จัดเก็บในเบราว์เซอร์ได้'
                : 'Browser storage is unavailable'}
            </p>
            <p className="mt-1 text-xs text-ms-muted">
              {lang === 'th'
                ? 'เบราว์เซอร์อาจอยู่ในโหมดส่วนตัวหรือปิดการใช้งาน IndexedDB การทดลองยังคงทำงานได้แต่จะไม่สามารถบันทึกหรือโหลดประวัติได้'
                : 'Your browser may be in private mode or have IndexedDB disabled. Simulations still run, but history cannot be saved or loaded.'}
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
            {lang === 'th'
              ? `ข้ามรายการที่ไม่ถูกต้องหรือไม่สมบูรณ์จำนวน ${formatNumber(skippedCount, lang, 0)} รายการระหว่างโหลดประวัติ`
              : `Skipped ${formatNumber(skippedCount, lang, 0)} invalid or corrupted record(s) while loading history.`}
          </p>
        </div>
      )}

      {/* Filter bar */}
      <section
        aria-label={lang === 'th' ? 'ตัวกรองประวัติการทดลอง' : 'Filter experiment history'}
        className="rounded-xl border border-ms-border bg-ms-surface p-4"
      >
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-ms-gold">
          <Filter className="size-4" aria-hidden="true" />
          <span>{lang === 'th' ? 'กรองรายการ' : 'Filters'}</span>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5">
            <span className="block text-xs text-ms-muted">
              {lang === 'th' ? 'ประเภทการทดลอง' : 'Experiment kind'}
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
                        ? 'border-ms-gold bg-ms-accent text-ms-gold-highlight'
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
              {lang === 'th' ? 'โมเดลเกม' : 'Game model'}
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
                        ? 'border-ms-gold bg-ms-accent text-ms-gold-highlight'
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
          {lang === 'th' ? 'กำลังโหลดประวัติการทดลอง...' : 'Loading experiment history...'}
        </div>
      ) : records.length === 0 ? (
        <section className="rounded-xl border border-ms-border bg-ms-surface p-8 text-center">
          <p className="font-heading text-lg font-semibold text-ms-gold">
            {hasActiveFilter
              ? lang === 'th'
                ? 'ไม่พบการทดลองที่ตรงกับตัวกรอง'
                : 'No experiments match these filters'
              : lang === 'th'
                ? 'ยังไม่มีประวัติการทดลองที่บันทึกไว้'
                : 'No saved experiments yet'}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-ms-muted">
            {hasActiveFilter
              ? lang === 'th'
                ? 'ลองเปลี่ยนประเภทหรือโมเดลเกม หรือล้างตัวกรองเพื่อดูรายการทั้งหมด'
                : 'Try changing the kind or model filter, or clear filters to view all saved experiments.'
              : lang === 'th'
                ? 'เริ่มทดลองในห้องทดลองจำลอง แล้วบันทึกผลหรือรันแบบหลายรอบเพื่อดูรายงานและเปรียบเทียบที่นี่'
                : 'Run an experiment in the Simulation Lab and save or complete a batch run to view reports here.'}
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
                {lang === 'th' ? 'ล้างตัวกรอง' : 'Clear filters'}
              </button>
            )}
            <Link
              to="/lab/slot"
              className="btn-primary-gold inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-semibold"
            >
              <span>{lang === 'th' ? 'ไปที่ห้องทดลองสล็อต' : 'Open Slot Simulation Lab'}</span>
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
                      <span className="rounded-md border border-ms-gold/60 bg-ms-accent px-2.5 py-0.5 font-medium text-ms-gold-highlight">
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
                          {lang === 'th' ? 'ชื่อการทดลองใหม่' : 'New experiment title'}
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
                          <span>{lang === 'th' ? 'บันทึก' : 'Save'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={cancelRename}
                          disabled={renameBusy}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3.5 text-xs font-medium text-ms-text"
                        >
                          <X className="size-4" aria-hidden="true" />
                          <span>{lang === 'th' ? 'ยกเลิก' : 'Cancel'}</span>
                        </button>
                      </form>
                    ) : (
                      <h2 className="font-heading text-lg font-semibold text-ms-text">
                        <Link
                          to={`/history/${record.id}`}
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
                      to={`/history/${record.id}`}
                      className="btn-primary-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
                    >
                      <span>{lang === 'th' ? 'ดูรายงาน' : 'View report'}</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startRename(record)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3.5 text-xs font-medium text-ms-text hover:border-ms-gold"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                        <span>{lang === 'th' ? 'เปลี่ยนชื่อ' : 'Rename'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPendingDelete(record)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-loss/60 bg-ms-bg px-3.5 text-xs font-medium text-ms-loss hover:bg-ms-loss/10"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      <span>{lang === 'th' ? 'ลบ' : 'Delete'}</span>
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
              {lang === 'th' ? 'ยืนยันการลบการทดลอง' : 'Confirm experiment deletion'}
            </h2>
            <p id="delete-history-dialog-desc" className="mt-2 text-sm leading-relaxed text-ms-text">
              {lang === 'th'
                ? `คุณต้องการลบรายการ "${pendingDelete.title}" ออกจากประวัติในเบราว์เซอร์นี้หรือไม่? การลบนี้ไม่สามารถย้อนกลับได้`
                : `Delete "${pendingDelete.title}" from this browser's history? This action cannot be undone.`}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleteBusy}
                className="min-h-[44px] rounded-lg border border-ms-border-control bg-ms-bg px-4 text-sm font-medium text-ms-text"
              >
                {lang === 'th' ? 'ยกเลิก' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleteBusy}
                className="min-h-[44px] rounded-lg border border-ms-loss bg-ms-loss px-4 text-sm font-semibold text-ms-bg disabled:opacity-50"
              >
                {deleteBusy
                  ? lang === 'th'
                    ? 'กำลังลบ...'
                    : 'Deleting...'
                  : lang === 'th'
                    ? 'ลบรายการนี้'
                    : 'Delete experiment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
