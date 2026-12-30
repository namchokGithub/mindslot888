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
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import type { AppLanguage } from '@/app/i18n/setup';
import { experimentService, type StorageStatus } from '@/services/experiment';
import { THAILAND_MENTAL_HEALTH_HOTLINE } from '@/shared/constants/help';
import { formatNumber, formatPercent } from '@/shared/utils/format';
import { useSettingsStore, type AppTheme, type MotionPreference } from '@/stores/settings';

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

function ConfirmDialog({ action, lang, busy, onCancel, onConfirm }: ConfirmDialogProps) {
  const msg = getMessages(lang);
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
    ? msg('settings:confirmResetAllData')
    : msg('settings:confirmClearHistory');

  const intro = isResetAll
    ? msg('settings:thisActionCannotBeUndoneTheFollowing')
    : msg('settings:thisActionCannotBeUndoneTheFollowing2');

  const items = isResetAll
    ? [
        msg('settings:allSavedExperimentHistoryRecordsAndReports'),
        msg('settings:allSavedExperimentSetups'),
        msg('settings:allAppPreferencesLanguageThemeAndMotion'),
      ]
    : [
        msg('settings:allSavedExperimentHistoryRecordsAndReports'),
        msg('settings:yourSavedSetupsAndAppPreferencesLanguage'),
      ];

  const confirmLabel = isResetAll
    ? msg('settings:yesResetAllData')
    : msg('settings:yesClearHistory');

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
            {msg('settings:cancel')}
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
            <span>{busy ? msg('settings:working') : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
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

  usePageTitle(msg('titles:settings'));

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
      label: getMessages(lang)('common:languageThai'),
      detail: msg('settings:defaultLanguage'),
    },
    {
      value: 'en',
      label: 'English (EN)',
      detail: msg('settings:englishInterface'),
    },
  ];

  const themeOptions: { value: AppTheme; label: string; detail: string }[] = [
    {
      value: 'dark',
      label: msg('settings:darkTheme'),
      detail: msg('settings:darkPaletteDefault'),
    },
    {
      value: 'light',
      label: msg('settings:lightTheme'),
      detail: msg('settings:lightPaletteForBrightLight'),
    },
  ];

  const motionOptions: { value: MotionPreference; label: string; detail: string }[] = [
    {
      value: 'system',
      label: msg('settings:system'),
      detail: msg('settings:followDeviceReducedMotionSetting'),
    },
    {
      value: 'reduced',
      label: msg('settings:reduced'),
      detail: msg('settings:showFinalStatesWithoutMovement'),
    },
    {
      value: 'full',
      label: msg('settings:full'),
      detail: msg('settings:showStandardReelAndChartMotion'),
    },
  ];

  const estimate = storageStatus?.estimate ?? null;
  const usagePercent = estimate ? Math.min(100, Math.max(0, estimate.ratio * 100)) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Page Header */}
      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold text-ms-text sm:text-3xl">
          {msg('settings:settingsDataManagement')}
        </h1>
        <p className="text-sm text-ms-muted sm:text-base">
          {msg('settings:adjustLanguageThemeAndMotionPreferencesAnd')}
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
            {msg('settings:appearancePreferences')}
          </h2>
          <p className="text-sm text-ms-muted">
            {msg('settings:changesApplyImmediatelyAndAreSavedOnly')}
          </p>
        </div>

        {/* Language */}
        <fieldset className="space-y-2">
          <legend className="flex items-center gap-2 text-sm font-semibold text-ms-text">
            <Globe className="h-4 w-4 text-ms-gold" aria-hidden="true" />
            <span>{msg('settings:language')}</span>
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
            <span>{msg('settings:theme')}</span>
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
            <span>{msg('settings:motionPreference')}</span>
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
              <span>{msg('settings:localStoragePrivacy')}</span>
            </h2>
            <p className="text-sm text-ms-muted">
              {msg('settings:thisAppRunsEntirelyOnYourDevice')}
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
            <span>{msg('settings:refreshStatus')}</span>
          </button>
        </div>

        {/* Explicit local-only / no-backup / browser-clear notice */}
        <div className="rounded-lg border border-ms-info/40 bg-ms-info/10 p-4 text-sm text-ms-text">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ms-info" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">
                {msg('settings:experimentHistoryExistsOnlyInThisBrowser')}
              </p>
              <p className="text-ms-muted">{msg('settings:thereIsNoBackupOnAnyServer')}</p>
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
                  {msg('settings:indexeddbStorageIsUnavailableInThisBrowser')}
                </p>
                <p className="text-ms-muted">
                  {msg('settings:youCanStillRunSimulationsNormallyBut')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Storage Usage Estimate */}
        <div className="rounded-lg border border-ms-border bg-ms-bg p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ms-text">
            <HardDrive className="h-4 w-4 text-ms-gold" aria-hidden="true" />
            <span>{msg('settings:estimatedBrowserStorage')}</span>
          </div>

          {loadingStorage ? (
            <p className="mt-2 text-sm text-ms-muted">{msg('settings:checkingStorageUsage')}</p>
          ) : estimate ? (
            <div className="mt-3 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="tabular-nums text-ms-text">
                  {msg('settings:used')}
                  <strong className="font-semibold">{formatBytes(estimate.usage, lang)}</strong>
                  {msg('settings:of')}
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
                aria-label={msg('settings:storageUsagePercentage')}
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
                  <p>{msg('settings:storageUsageIsAtOrAbove80')}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-ms-muted">
              {msg('settings:thisBrowserDoesNotReportAnEstimated')}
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
          <h2
            id="settings-data-heading"
            className="font-heading text-lg font-semibold text-ms-gold"
          >
            {msg('settings:dataManagement')}
          </h2>
          <p className="text-sm text-ms-muted">
            {msg('settings:youCanClearSavedExperimentHistoryOr')}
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
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ms-gain" aria-hidden="true" />
              )}
              <p>
                {feedback.failed
                  ? msg('settings:couldNotCompleteTheDataRemovalPlease')
                  : feedback.action === 'clearHistory'
                    ? feedback.storageUnavailable
                      ? msg('settings:indexeddbIsUnavailableSoNoStoredHistory')
                      : msg('settings:allSavedExperimentHistoryHasBeenCleared')
                    : feedback.storageUnavailable
                      ? msg('settings:appPreferencesHaveBeenResetToDefaults')
                      : msg('settings:allExperimentHistorySavedSetupsAndApp')}
              </p>
            </div>
          )}
        </div>

        <div className="divide-y divide-ms-border rounded-lg border border-ms-border bg-ms-bg">
          {/* Clear history row */}
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h3 className="font-heading text-base font-semibold text-ms-text">
                {msg('settings:clearHistory')}
              </h3>
              <p className="text-sm text-ms-muted">
                {msg('settings:deletesAllSavedExperimentHistoryRecords')}
              </p>
            </div>
            <button
              ref={clearBtnRef}
              type="button"
              onClick={() => openConfirm('clearHistory')}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border border-ms-loss/50 bg-ms-loss/10 px-4 py-2 text-sm font-semibold text-ms-loss hover:bg-ms-loss/20"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{msg('settings:clearHistory')}</span>
            </button>
          </div>

          {/* Reset all data row */}
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h3 className="font-heading text-base font-semibold text-ms-text">
                {msg('settings:resetAllData')}
              </h3>
              <p className="text-sm text-ms-muted">
                {msg('settings:deletesAllExperimentHistoryAllSavedSetups')}
              </p>
            </div>
            <button
              ref={resetBtnRef}
              type="button"
              onClick={() => openConfirm('resetAll')}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border border-ms-loss/60 bg-ms-loss/15 px-4 py-2 text-sm font-semibold text-ms-loss hover:bg-ms-loss/25"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{msg('settings:resetAllData')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Calm Help Resource */}
      <aside
        aria-label={msg('settings:supportResource')}
        className="rounded-xl border border-ms-border bg-ms-surface p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-heading text-base font-semibold text-ms-gold">
              {msg('settings:calmSupportAndHelpResources')}
            </h2>
            <p className="text-sm text-ms-text">
              {msg('settings:thaiNewsReportsDescribeThisServiceAs', {
                name:
                  lang === 'th'
                    ? THAILAND_MENTAL_HEALTH_HOTLINE.nameTh
                    : THAILAND_MENTAL_HEALTH_HOTLINE.nameEn,
              })}
            </p>
            <p className="text-xs text-ms-muted">
              {msg('settings:lastCheckedPleaseConfirmCurrentOperating', {
                lastChecked: THAILAND_MENTAL_HEALTH_HOTLINE.lastChecked,
              })}
            </p>
          </div>

          <a
            href={THAILAND_MENTAL_HEALTH_HOTLINE.href}
            className="btn-primary-gold inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold tabular-nums"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>
              {msg('settings:callGetHelp', { number: THAILAND_MENTAL_HEALTH_HOTLINE.number })}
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
