import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Globe,
  HardDrive,
  Info,
  Moon,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import type { AppLanguage } from '@/app/i18n/setup';
import { experimentService, type StorageStatus } from '@/services/experiment';
import { THAILAND_MENTAL_HEALTH_HOTLINE } from '@/shared/constants/help';
import { formatNumber, formatPercent } from '@/shared/utils/format';
import {
  useSettingsStore,
  type AppTheme,
  type MotionPreference,
} from '@/stores/settings';

type ConfirmAction = 'clearHistory' | 'resetAll';

interface ActionFeedback {
  action: ConfirmAction;
  storageUnavailable: boolean;
  failed?: boolean;
}

function formatBytes(bytes: number, lang: AppLanguage): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 KB';
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${formatNumber(kb, lang, 1)} KB`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${formatNumber(mb, lang, 2)} MB`;
  }
  const gb = mb / 1024;
  return `${formatNumber(gb, lang, 2)} GB`;
}

interface ConfirmDialogProps {
  action: ConfirmAction;
  lang: AppLanguage;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

function ConfirmDialog({
  action,
  lang,
  busy,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    cancelBtnRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key === 'Tab') {
        const focusables = [cancelBtnRef.current, confirmBtnRef.current].filter(
          (el): el is HTMLButtonElement => el !== null && !el.disabled,
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [busy, onCancel]);

  const isResetAll = action === 'resetAll';

  const title = isResetAll
    ? lang === 'th'
      ? 'ยืนยันการรีเซ็ตข้อมูลทั้งหมด'
      : 'Confirm reset all data'
    : lang === 'th'
      ? 'ยืนยันการลบประวัติการทดลอง'
      : 'Confirm clear history';

  const intro = isResetAll
    ? lang === 'th'
      ? 'การดำเนินการนี้ไม่สามารถย้อนกลับได้ และจะลบข้อมูลต่อไปนี้ออกจากเบราว์เซอร์นี้ทั้งหมด:'
      : 'This action cannot be undone. The following items will be permanently removed from this browser:'
    : lang === 'th'
      ? 'การดำเนินการนี้ไม่สามารถย้อนกลับได้ และจะลบข้อมูลต่อไปนี้ออกจากเบราว์เซอร์นี้:'
      : 'This action cannot be undone. The following items will be permanently removed from this browser:';

  const items = isResetAll
    ? lang === 'th'
      ? [
          'ประวัติการทดลองและรายงานผลที่บันทึกไว้ทั้งหมด',
          'ชุดการตั้งค่าการทดลองที่บันทึกไว้ทั้งหมด (Saved setups)',
          'การตั้งค่าแอปพลิเคชันทั้งหมด (ภาษา ธีม และการเคลื่อนไหว) จะกลับเป็นค่าเริ่มต้น',
        ]
      : [
          'All saved experiment history records and reports',
          'All saved experiment setups',
          'All app preferences (language, theme, and motion) will return to defaults',
        ]
    : lang === 'th'
      ? [
          'ประวัติการทดลองและรายงานผลที่บันทึกไว้ทั้งหมด',
          'ชุดการตั้งค่าที่บันทึกไว้และการตั้งค่าแอป (ภาษา ธีม การเคลื่อนไหว) จะยังคงอยู่',
        ]
      : [
          'All saved experiment history records and reports',
          'Your saved setups and app preferences (language, theme, motion) will be kept',
        ];

  const confirmLabel = isResetAll
    ? lang === 'th'
      ? 'ยืนยันรีเซ็ตข้อมูลทั้งหมด'
      : 'Yes, reset all data'
    : lang === 'th'
      ? 'ยืนยันลบประวัติการทดลอง'
      : 'Yes, clear history';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-ms-border bg-ms-surface p-5 shadow-xl sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-ms-loss/40 bg-ms-loss/10 text-ms-loss">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <h2 id={titleId} className="font-heading text-lg font-semibold text-ms-text">
              {title}
            </h2>
            <p id={descId} className="text-sm text-ms-muted">
              {intro}
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ms-text">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-ms-border-control bg-ms-bg px-4 py-2 text-sm font-medium text-ms-text hover:bg-muted disabled:opacity-50"
          >
            {lang === 'th' ? 'ยกเลิก' : 'Cancel'}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-ms-loss/60 bg-ms-loss/15 px-4 py-2 text-sm font-semibold text-ms-loss hover:bg-ms-loss/25 disabled:opacity-50"
          >
            {isResetAll ? (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{busy ? (lang === 'th' ? 'กำลังดำเนินการ...' : 'Working...') : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const lang = useSettingsStore((s) => s.language);
  const theme = useSettingsStore((s) => s.theme);
  const motion = useSettingsStore((s) => s.motion);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setMotion = useSettingsStore((s) => s.setMotion);

  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [loadingStorage, setLoadingStorage] = useState<boolean>(true);
  const [pendingAction, setPendingAction] = useState<ConfirmAction | null>(null);
  const [actionBusy, setActionBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);

  const clearBtnRef = useRef<HTMLButtonElement | null>(null);
  const resetBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<ConfirmAction | null>(null);

  useEffect(() => {
    document.title =
      lang === 'th'
        ? 'ตั้งค่าและการจัดการข้อมูล | MindsLot888'
        : 'Settings & Data Management | MindsLot888';
  }, [lang]);

  const refreshStorageStatus = useCallback(async () => {
    setLoadingStorage(true);
    try {
      const status = await experimentService.getStorageStatus();
      setStorageStatus(status);
    } catch {
      setStorageStatus({ available: false, estimate: null });
    } finally {
      setLoadingStorage(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void experimentService
      .getStorageStatus()
      .then((status) => {
        if (active) {
          setStorageStatus(status);
        }
      })
      .catch(() => {
        if (active) {
          setStorageStatus({ available: false, estimate: null });
        }
      })
      .finally(() => {
        if (active) {
          setLoadingStorage(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  function openConfirm(action: ConfirmAction) {
    lastTriggerRef.current = action;
    setFeedback(null);
    setPendingAction(action);
  }

  const closeConfirm = useCallback(() => {
    setPendingAction(null);
    const trigger = lastTriggerRef.current;
    if (trigger === 'clearHistory') {
      clearBtnRef.current?.focus();
    } else if (trigger === 'resetAll') {
      resetBtnRef.current?.focus();
    }
  }, []);

  async function handleConfirmAction() {
    if (!pendingAction) return;
    const action = pendingAction;
    setActionBusy(true);
    try {
      if (action === 'clearHistory') {
        const res = await experimentService.clearHistory();
        setFeedback({ action, storageUnavailable: res.storageUnavailable });
      } else {
        const res = await experimentService.resetAllData();
        setFeedback({ action, storageUnavailable: res.storageUnavailable });
      }
      setPendingAction(null);
      await refreshStorageStatus();
    } catch {
      setFeedback({ action, storageUnavailable: false, failed: true });
      setPendingAction(null);
    } finally {
      setActionBusy(false);
    }
  }

  const languageOptions: { value: AppLanguage; label: string; detail: string }[] = [
    {
      value: 'th',
      label: 'ไทย (TH)',
      detail: lang === 'th' ? 'ค่าเริ่มต้นของแอป' : 'Default language',
    },
    {
      value: 'en',
      label: 'English (EN)',
      detail: lang === 'th' ? 'ภาษาอังกฤษ' : 'English interface',
    },
  ];

  const themeOptions: { value: AppTheme; label: string; detail: string }[] = [
    {
      value: 'dark',
      label: lang === 'th' ? 'โหมดมืด (Dark)' : 'Dark theme',
      detail: lang === 'th' ? 'พื้นหลังเข้ม สบายตา (ค่าเริ่มต้น)' : 'Dark palette (default)',
    },
    {
      value: 'light',
      label: lang === 'th' ? 'โหมดสว่าง (Light)' : 'Light theme',
      detail: lang === 'th' ? 'พื้นหลังสว่าง อ่านชัดในที่แสงมาก' : 'Light palette for bright light',
    },
  ];

  const motionOptions: { value: MotionPreference; label: string; detail: string }[] = [
    {
      value: 'system',
      label: lang === 'th' ? 'ตามระบบ (System)' : 'System',
      detail:
        lang === 'th'
          ? 'ใช้ค่าการลดการเคลื่อนไหวของอุปกรณ์'
          : 'Follow device reduced-motion setting',
    },
    {
      value: 'reduced',
      label: lang === 'th' ? 'ลดการเคลื่อนไหว (Reduced)' : 'Reduced',
      detail:
        lang === 'th'
          ? 'แสดงผลลัพธ์ทันทีโดยไม่มีแอนิเมชัน'
          : 'Show final states without movement',
    },
    {
      value: 'full',
      label: lang === 'th' ? 'ปกติ (Full)' : 'Full',
      detail:
        lang === 'th'
          ? 'แสดงแอนิเมชันของวงล้อและกราฟตามปกติ'
          : 'Show standard reel and chart motion',
    },
  ];

  const estimate = storageStatus?.estimate ?? null;
  const usagePercent = estimate ? Math.min(100, Math.max(0, estimate.ratio * 100)) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Page Header */}
      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold text-ms-text sm:text-3xl">
          {lang === 'th' ? 'ตั้งค่าและการจัดการข้อมูล' : 'Settings & Data Management'}
        </h1>
        <p className="text-sm text-ms-muted sm:text-base">
          {lang === 'th'
            ? 'ปรับแต่งภาษา ธีม การเคลื่อนไหว และจัดการข้อมูลการทดลองที่บันทึกไว้ในเบราว์เซอร์ของคุณ'
            : 'Adjust language, theme, and motion preferences, and manage experiment data stored locally in your browser.'}
        </p>
      </header>

      {/* Section 1: Appearance & Preferences */}
      <section
        aria-labelledby="settings-preferences-heading"
        className="space-y-5 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-6"
      >
        <div className="space-y-1">
          <h2
            id="settings-preferences-heading"
            className="font-heading text-lg font-semibold text-ms-gold"
          >
            {lang === 'th' ? 'การแสดงผลและการตั้งค่า' : 'Appearance & Preferences'}
          </h2>
          <p className="text-sm text-ms-muted">
            {lang === 'th'
              ? 'การเปลี่ยนแปลงจะมีผลทันทีและถูกเก็บไว้ในอุปกรณ์นี้เท่านั้น'
              : 'Changes apply immediately and are saved only on this device.'}
          </p>
        </div>

        {/* Language */}
        <fieldset className="space-y-2">
          <legend className="flex items-center gap-2 text-sm font-semibold text-ms-text">
            <Globe className="h-4 w-4 text-ms-gold" aria-hidden="true" />
            <span>{lang === 'th' ? 'ภาษา (Language)' : 'Language'}</span>
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
            {languageOptions.map((option) => {
              const selected = lang === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setLanguage(option.value)}
                  className={`flex min-h-[44px] flex-col items-start justify-center rounded-lg border px-4 py-3 text-left transition-colors ${
                    selected
                      ? 'border-ms-gold bg-ms-gold/15 text-ms-text'
                      : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold/60'
                  }`}
                >
                  <span className="text-sm font-semibold">{option.label}</span>
                  <span className="text-xs text-ms-muted">{option.detail}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Theme */}
        <fieldset className="space-y-2">
          <legend className="flex items-center gap-2 text-sm font-semibold text-ms-text">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-ms-gold" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4 text-ms-gold" aria-hidden="true" />
            )}
            <span>{lang === 'th' ? 'ธีมสี (Theme)' : 'Theme'}</span>
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
            {themeOptions.map((option) => {
              const selected = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(option.value)}
                  className={`flex min-h-[44px] flex-col items-start justify-center rounded-lg border px-4 py-3 text-left transition-colors ${
                    selected
                      ? 'border-ms-gold bg-ms-gold/15 text-ms-text'
                      : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold/60'
                  }`}
                >
                  <span className="text-sm font-semibold">{option.label}</span>
                  <span className="text-xs text-ms-muted">{option.detail}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Motion */}
        <fieldset className="space-y-2">
          <legend className="flex items-center gap-2 text-sm font-semibold text-ms-text">
            <Sparkles className="h-4 w-4 text-ms-gold" aria-hidden="true" />
            <span>{lang === 'th' ? 'การเคลื่อนไหว (Motion)' : 'Motion preference'}</span>
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup">
            {motionOptions.map((option) => {
              const selected = motion === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMotion(option.value)}
                  className={`flex min-h-[44px] flex-col items-start justify-center rounded-lg border px-4 py-3 text-left transition-colors ${
                    selected
                      ? 'border-ms-gold bg-ms-gold/15 text-ms-text'
                      : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold/60'
                  }`}
                >
                  <span className="text-sm font-semibold">{option.label}</span>
                  <span className="text-xs text-ms-muted">{option.detail}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      {/* Section 2: Local Storage & Privacy Notice */}
      <section
        aria-labelledby="settings-storage-heading"
        className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="settings-storage-heading"
              className="flex items-center gap-2 font-heading text-lg font-semibold text-ms-gold"
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span>
                {lang === 'th' ? 'การจัดเก็บข้อมูลและความเป็นส่วนตัว' : 'Local Storage & Privacy'}
              </span>
            </h2>
            <p className="text-sm text-ms-muted">
              {lang === 'th'
                ? 'แอปทำงานบนอุปกรณ์ของคุณทั้งหมด ไม่มีบัญชีผู้ใช้ และไม่ส่งข้อมูลไปยังเซิร์ฟเวอร์ภายนอก'
                : 'This app runs entirely on your device, with no user accounts and no external data transfer.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshStorageStatus()}
            disabled={loadingStorage}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-ms-border-control bg-ms-bg px-3 py-2 text-sm font-medium text-ms-text hover:border-ms-gold/60 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingStorage ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{lang === 'th' ? 'ตรวจสอบพื้นที่อีกครั้ง' : 'Refresh status'}</span>
          </button>
        </div>

        {/* Explicit local-only / no-backup / browser-clear notice */}
        <div className="rounded-lg border border-ms-info/40 bg-ms-info/10 p-4 text-sm text-ms-text">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ms-info" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">
                {lang === 'th'
                  ? 'ประวัติการทดลองมีอยู่เฉพาะในเบราว์เซอร์นี้เท่านั้น'
                  : 'Experiment history exists only in this browser'}
              </p>
              <p className="text-ms-muted">
                {lang === 'th'
                  ? 'ข้อมูลทั้งหมดไม่มีการสำรองไว้บนเซิร์ฟเวอร์ และจะสูญหายเมื่อคุณล้างข้อมูลเบราว์เซอร์ ใช้โหมดไม่ระบุตัวตน หรือเปลี่ยนอุปกรณ์'
                  : 'There is no backup on any server. All saved history and setups are lost when browser data is cleared, in private browsing sessions, or if you switch devices.'}
              </p>
            </div>
          </div>
        </div>

        {/* IndexedDB unavailable notice */}
        {storageStatus && !storageStatus.available && (
          <div
            role="alert"
            className="rounded-lg border border-ms-loss/50 bg-ms-loss/10 p-4 text-sm text-ms-text"
          >
            <div className="flex items-start gap-3">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-ms-loss" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold text-ms-loss">
                  {lang === 'th'
                    ? 'ไม่สามารถใช้งาน IndexedDB ในเบราว์เซอร์นี้ได้'
                    : 'IndexedDB storage is unavailable in this browser'}
                </p>
                <p className="text-ms-muted">
                  {lang === 'th'
                    ? 'คุณยังสามารถรันการจำลองได้ตามปกติ แต่ระบบจะไม่สามารถบันทึกประวัติการทดลองหรือชุดการตั้งค่าไว้ได้'
                    : 'You can still run simulations normally, but experiment history and saved setups will not be saved.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Storage Usage Estimate */}
        <div className="rounded-lg border border-ms-border bg-ms-bg p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ms-text">
            <HardDrive className="h-4 w-4 text-ms-gold" aria-hidden="true" />
            <span>
              {lang === 'th' ? 'พื้นที่จัดเก็บโดยประมาณของเบราว์เซอร์' : 'Estimated browser storage'}
            </span>
          </div>

          {loadingStorage ? (
            <p className="mt-2 text-sm text-ms-muted">
              {lang === 'th' ? 'กำลังตรวจสอบพื้นที่จัดเก็บ...' : 'Checking storage usage...'}
            </p>
          ) : estimate ? (
            <div className="mt-3 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="tabular-nums text-ms-text">
                  {lang === 'th' ? 'ใช้งานแล้ว ' : 'Used '}
                  <strong className="font-semibold">{formatBytes(estimate.usage, lang)}</strong>
                  {lang === 'th' ? ' จาก ' : ' of '}
                  <strong className="font-semibold">{formatBytes(estimate.quota, lang)}</strong>
                </span>
                <span
                  className={`font-heading text-sm font-semibold tabular-nums ${
                    estimate.isNearLimit ? 'text-ms-loss' : 'text-ms-gold'
                  }`}
                >
                  {formatPercent(estimate.ratio, lang, 1)}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={
                  lang === 'th' ? 'เปอร์เซ็นต์การใช้งานพื้นที่จัดเก็บ' : 'Storage usage percentage'
                }
                aria-valuenow={Math.round(usagePercent)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2.5 w-full overflow-hidden rounded-full bg-ms-surface"
              >
                <div
                  className={`h-full rounded-full ${
                    estimate.isNearLimit ? 'bg-ms-loss' : 'bg-ms-gold'
                  }`}
                  style={{ width: `${Math.max(usagePercent, estimate.usage > 0 ? 1 : 0)}%` }}
                />
              </div>

              {estimate.isNearLimit && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-ms-loss/50 bg-ms-loss/10 p-3 text-sm text-ms-text"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-ms-loss"
                    aria-hidden="true"
                  />
                  <p>
                    {lang === 'th'
                      ? 'พื้นที่จัดเก็บถูกใช้งานตั้งแต่ 80% ขึ้นไป แนะนำให้ลบประวัติการทดลองที่ไม่จำเป็นเพื่อป้องกันปัญหาในการบันทึกข้อมูลใหม่'
                      : 'Storage usage is at or above 80% of the browser quota. Consider clearing old experiment history to avoid save failures.'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-ms-muted">
              {lang === 'th'
                ? 'เบราว์เซอร์นี้ไม่รองรับการแสดงข้อมูลประมาณการพื้นที่จัดเก็บ (navigator.storage.estimate)'
                : 'This browser does not report an estimated storage quota (navigator.storage.estimate).'}
            </p>
          )}
        </div>
      </section>

      {/* Section 3: Data Management */}
      <section
        aria-labelledby="settings-data-heading"
        className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-6"
      >
        <div className="space-y-1">
          <h2 id="settings-data-heading" className="font-heading text-lg font-semibold text-ms-gold">
            {lang === 'th' ? 'การจัดการข้อมูล' : 'Data Management'}
          </h2>
          <p className="text-sm text-ms-muted">
            {lang === 'th'
              ? 'คุณสามารถลบประวัติการทดลองหรือรีเซ็ตข้อมูลทั้งหมดในเบราว์เซอร์นี้ได้ทุกเมื่อ'
              : 'You can clear saved experiment history or reset all local data in this browser at any time.'}
          </p>
        </div>

        {/* Live region feedback */}
        <div aria-live="polite" role="status" className="min-h-0">
          {feedback && (
            <div
              className={`flex items-start gap-3 rounded-lg border p-3.5 text-sm ${
                feedback.failed
                  ? 'border-ms-loss/50 bg-ms-loss/10 text-ms-text'
                  : 'border-ms-gain/50 bg-ms-gain/10 text-ms-text'
              }`}
            >
              {feedback.failed ? (
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-ms-loss"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-ms-gain"
                  aria-hidden="true"
                />
              )}
              <p>
                {feedback.failed
                  ? lang === 'th'
                    ? 'ไม่สามารถดำเนินการลบข้อมูลได้ กรุณาลองใหม่อีกครั้ง'
                    : 'Could not complete the data removal. Please try again.'
                  : feedback.action === 'clearHistory'
                    ? feedback.storageUnavailable
                      ? lang === 'th'
                        ? 'ไม่พบพื้นที่จัดเก็บ IndexedDB จึงไม่มีประวัติที่ต้องลบ'
                        : 'IndexedDB is unavailable, so no stored history was removed.'
                      : lang === 'th'
                        ? 'ลบประวัติการทดลองทั้งหมดเรียบร้อยแล้ว'
                        : 'All saved experiment history has been cleared.'
                    : feedback.storageUnavailable
                      ? lang === 'th'
                        ? 'รีเซ็ตการตั้งค่าแอปกลับเป็นค่าเริ่มต้นแล้ว (IndexedDB ไม่พร้อมใช้งาน)'
                        : 'App preferences have been reset to defaults (IndexedDB was unavailable).'
                      : lang === 'th'
                        ? 'รีเซ็ตประวัติการทดลอง ชุดการตั้งค่า และการตั้งค่าแอปทั้งหมดเรียบร้อยแล้ว'
                        : 'All experiment history, saved setups, and app preferences have been reset.'}
              </p>
            </div>
          )}
        </div>

        <div className="divide-y divide-ms-border rounded-lg border border-ms-border bg-ms-bg">
          {/* Clear history row */}
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h3 className="font-heading text-base font-semibold text-ms-text">
                {lang === 'th' ? 'ลบประวัติการทดลอง' : 'Clear history'}
              </h3>
              <p className="text-sm text-ms-muted">
                {lang === 'th'
                  ? 'ลบรายการประวัติการทดลองที่บันทึกไว้ทั้งหมด โดยยังคงชุดการตั้งค่าและการตั้งค่าแอปไว้'
                  : 'Deletes all saved experiment history records while keeping saved setups and app preferences.'}
              </p>
            </div>
            <button
              ref={clearBtnRef}
              type="button"
              onClick={() => openConfirm('clearHistory')}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border border-ms-loss/50 bg-ms-loss/10 px-4 py-2 text-sm font-semibold text-ms-loss hover:bg-ms-loss/20"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'th' ? 'ลบประวัติการทดลอง' : 'Clear history'}</span>
            </button>
          </div>

          {/* Reset all data row */}
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h3 className="font-heading text-base font-semibold text-ms-text">
                {lang === 'th' ? 'รีเซ็ตข้อมูลทั้งหมด' : 'Reset all data'}
              </h3>
              <p className="text-sm text-ms-muted">
                {lang === 'th'
                  ? 'ลบประวัติการทดลอง ชุดการตั้งค่าที่บันทึกไว้ทั้งหมด และคืนค่าภาษา ธีม และการเคลื่อนไหวเป็นค่าเริ่มต้น'
                  : 'Deletes all experiment history, all saved setups, and resets language, theme, and motion preferences to defaults.'}
              </p>
            </div>
            <button
              ref={resetBtnRef}
              type="button"
              onClick={() => openConfirm('resetAll')}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border border-ms-loss/60 bg-ms-loss/15 px-4 py-2 text-sm font-semibold text-ms-loss hover:bg-ms-loss/25"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'th' ? 'รีเซ็ตข้อมูลทั้งหมด' : 'Reset all data'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Calm Help Resource */}
      <aside
        aria-label={lang === 'th' ? 'ช่องทางขอความช่วยเหลือ' : 'Support resource'}
        className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-heading text-base font-semibold text-ms-gold">
              {lang === 'th'
                ? 'ช่องทางขอความช่วยเหลือและปรึกษา'
                : 'Calm support and help resources'}
            </h2>
            <p className="text-sm text-ms-text">
              {lang === 'th'
                ? `${THAILAND_MENTAL_HEALTH_HOTLINE.nameTh} — มีรายงานข่าวในไทยระบุว่าให้บริการฟรี ตลอด 24 ชั่วโมง และให้คำปรึกษาเรื่องการพนันได้`
                : `${THAILAND_MENTAL_HEALTH_HOTLINE.nameEn} — Thai news reports describe this service as free, open 24 hours, and offering advice about gambling.`}
            </p>
            <p className="text-xs text-ms-muted">
              {lang === 'th'
                ? `ตรวจสอบข้อมูลล่าสุดเมื่อ ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked} โปรดตรวจสอบเวลาให้บริการปัจจุบันอีกครั้ง`
                : `Last checked ${THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked}. Please confirm current operating hours.`}
            </p>
          </div>

          <a
            href={THAILAND_MENTAL_HEALTH_HOTLINE.href}
            className="btn-primary-gold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold tabular-nums"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>
              {lang === 'th'
                ? `โทร ${THAILAND_MENTAL_HEALTH_HOTLINE.number} (ขอความช่วยเหลือ)`
                : `Call ${THAILAND_MENTAL_HEALTH_HOTLINE.number} (Get help)`}
            </span>
          </a>
        </div>
      </aside>

      {/* Accessible Confirmation Dialog */}
      {pendingAction && (
        <ConfirmDialog
          action={pendingAction}
          lang={lang}
          busy={actionBusy}
          onCancel={closeConfirm}
          onConfirm={() => void handleConfirmAction()}
        />
      )}
    </div>
  );
}
