import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Dices, X } from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import type {
  ExperimentConfig,
  GameSelection,
  RunSummary,
  SavedConfigRecord,
  StopReason,
  TrialResult,
  TrialSession,
} from '@/engine';
import { experimentService } from '@/services/experiment';
import { decodeExperimentShareFragment } from '@/services/share-link';
import { generateDefaultSeed, simulationService } from '@/services/simulation';
import { experimentConfigSchema } from '@/shared/schemas/domain';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import {
  creditsToMinor,
  formatCredits,
  formatNetOutcome,
  minorToCredits,
} from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { useSimulationStore } from '@/stores/simulation';
import { BatchPanel } from './BatchPanel';
import { ResultsRevealPanel } from './ResultsRevealPanel';
import { SetupPanel, type SetupFormState } from './SetupPanel';
import { SingleTrialPanel } from './SingleTrialPanel';

type ValidModelId = 'slot' | 'lottery';
type LabTab = 'single' | 'batch';

function createDefaultGame(modelId: ValidModelId): GameSelection {
  if (modelId === 'slot') {
    return { modelId: 'slot', scenarioId: 'slot-standard' };
  }
  return {
    modelId: 'lottery',
    scenarioId: 'lottery-standard',
    bet: { type: 'twoDigit', pick: '37' },
  };
}

function configToFormState(config: ExperimentConfig): SetupFormState {
  return {
    game: config.game,
    initialBalanceCredits: String(minorToCredits(config.initialBalance)),
    wagerCredits: String(minorToCredits(config.wager)),
    trials: String(config.trials),
    seed: config.seed,
    stopWhenDepleted: config.stop.stopWhenDepleted,
    profitTargetCredits:
      config.stop.profitTarget !== undefined
        ? String(minorToCredits(config.stop.profitTarget))
        : '',
    lossLimitCredits:
      config.stop.lossLimit !== undefined ? String(minorToCredits(config.stop.lossLimit)) : '',
  };
}

function createInitialFormState(modelId: ValidModelId): SetupFormState {
  return {
    game: createDefaultGame(modelId),
    initialBalanceCredits: '1000',
    wagerCredits: '10',
    trials: '1000',
    seed: generateDefaultSeed(),
    stopWhenDepleted: true,
    profitTargetCredits: '',
    lossLimitCredits: '',
  };
}

function parseFormToConfig(
  form: SetupFormState,
  lang: 'th' | 'en',
): { config: ExperimentConfig; error: null } | { config: null; error: string } {
  const msg = getMessages(lang);
  const initialBalanceNum = Number(form.initialBalanceCredits);
  const wagerNum = Number(form.wagerCredits);
  const trialsNum = Number(form.trials);

  if (
    !Number.isFinite(initialBalanceNum) ||
    initialBalanceNum < 1 ||
    initialBalanceNum > 1_000_000
  ) {
    return {
      config: null,
      error: msg('simulationLab:initialBalanceMustBeBetween1And'),
    };
  }

  if (!Number.isInteger(wagerNum) || wagerNum < 1 || wagerNum > 1_000) {
    return {
      config: null,
      error: msg('simulationLab:wagerPerTrialMustBeAWhole'),
    };
  }

  if (!Number.isInteger(trialsNum) || trialsNum < 1 || trialsNum > 1_000_000) {
    return {
      config: null,
      error: msg('simulationLab:batchTrialsMustBeAWholeNumber'),
    };
  }

  let profitTarget: number | undefined;
  if (form.profitTargetCredits.trim() !== '') {
    const val = Number(form.profitTargetCredits);
    if (!Number.isFinite(val) || val <= 0) {
      return {
        config: null,
        error: msg('simulationLab:profitTargetMustBeGreaterThan0'),
      };
    }
    profitTarget = creditsToMinor(val);
  }

  let lossLimit: number | undefined;
  if (form.lossLimitCredits.trim() !== '') {
    const val = Number(form.lossLimitCredits);
    if (!Number.isFinite(val) || val <= 0) {
      return {
        config: null,
        error: msg('simulationLab:lossLimitMustBeGreaterThan0'),
      };
    }
    lossLimit = creditsToMinor(val);
  }

  const candidate: ExperimentConfig = {
    schemaVersion: 1,
    game: form.game,
    initialBalance: creditsToMinor(initialBalanceNum),
    wager: creditsToMinor(wagerNum),
    trials: trialsNum,
    seed: form.seed.trim(),
    stop: {
      stopWhenDepleted: form.stopWhenDepleted,
      ...(profitTarget !== undefined ? { profitTarget } : {}),
      ...(lossLimit !== undefined ? { lossLimit } : {}),
    },
  };

  const parsed = experimentConfigSchema.safeParse(candidate);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    if (form.game.modelId === 'lottery') {
      return {
        config: null,
        error: msg('simulationLab:enterAValidLotteryPickForThe'),
      };
    }
    return {
      config: null,
      error: firstIssue?.message ?? msg('simulationLab:invalidSetupValues'),
    };
  }

  return { config: parsed.data, error: null };
}

interface WorkspaceProps {
  modelId: ValidModelId;
  initialHash: string;
}

function SimulationLabWorkspace({ modelId, initialHash }: WorkspaceProps) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const reducedMotion = useReducedMotion();
  const simRun = useSimulationStore((s) => s.run);
  const isBatchBusy = simRun.status === 'running' || simRun.status === 'paused';

  const initialShare = useMemo(() => {
    if (!initialHash || !initialHash.startsWith('#c=')) {
      return { kind: 'none' as const };
    }
    const decoded = decodeExperimentShareFragment(initialHash);
    if (decoded.ok && decoded.config.game.modelId === modelId) {
      return { kind: 'loaded' as const, config: decoded.config };
    }
    return { kind: 'invalid' as const };
  }, [initialHash, modelId]);

  const [form, setForm] = useState<SetupFormState>(() =>
    initialShare.kind === 'loaded'
      ? configToFormState(initialShare.config)
      : createInitialFormState(modelId),
  );
  const [showShareBanner, setShowShareBanner] = useState(initialShare.kind === 'loaded');
  const [showShareInvalidBanner, setShowShareInvalidBanner] = useState(
    initialShare.kind === 'invalid',
  );
  const [activeTab, setActiveTab] = useState<LabTab>('single');

  // Saved configs from IndexedDB via experimentService
  const [savedConfigs, setSavedConfigs] = useState<SavedConfigRecord[]>([]);
  const [storageUnavailable, setStorageUnavailable] = useState(false);

  // Single-trial session state
  const sessionRef = useRef<TrialSession | null>(null);
  const [singleState, setSingleState] = useState<{
    balance: number;
    trialsRun: number;
    net: number;
    stopReason: StopReason | null;
    recentTrials: TrialResult[];
    sceneTrial: TrialResult | null;
    summary: RunSummary | null;
    spinKey: number;
    liveAnnouncement: string;
  }>(() => {
    const startBal =
      initialShare.kind === 'loaded' ? initialShare.config.initialBalance : creditsToMinor(1000);
    return {
      balance: startBal,
      trialsRun: 0,
      net: 0,
      stopReason: null,
      recentTrials: [],
      sceneTrial: null,
      summary: null,
      spinKey: 0,
      liveAnnouncement: '',
    };
  });
  const [skipAnimation, setSkipAnimation] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  // Holds the finished trial until the animation ends, so the text does not reveal it early
  const revealTrialRef = useRef<(() => void) | null>(null);
  const [singleSaveFeedback, setSingleSaveFeedback] = useState<string | null>(null);

  // Batch result state scoped to this workspace
  const [batchResult, setBatchResult] = useState<{
    summary: RunSummary;
    config: ExperimentConfig;
    recordId: string | null;
  } | null>(null);

  const parsed = useMemo(() => parseFormToConfig(form, lang), [form, lang]);

  useEffect(() => {
    let cancelled = false;
    void experimentService.listSavedConfigs().then((res) => {
      if (cancelled) return;
      setSavedConfigs(res.records);
      setStorageUnavailable(res.storageUnavailable);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  usePageTitle(msg(modelId === 'slot' ? 'titles:slotLab' : 'titles:lotteryLab'));

  function resetSingleSessionState(nextInitialBalanceMinor: number) {
    sessionRef.current = null;
    revealTrialRef.current = null;
    setIsAnimating(false);
    setSingleSaveFeedback(null);
    setSingleState({
      balance: nextInitialBalanceMinor,
      trialsRun: 0,
      net: 0,
      stopReason: null,
      recentTrials: [],
      sceneTrial: null,
      summary: null,
      spinKey: 0,
      liveAnnouncement: '',
    });
  }

  function handleFormChange(next: SetupFormState) {
    setForm(next);
    const nextBal = Number(next.initialBalanceCredits);
    const balMinor = Number.isFinite(nextBal) && nextBal >= 1 ? creditsToMinor(nextBal) : 0;
    resetSingleSessionState(balMinor);
  }

  function handleRandomizeSeed() {
    handleFormChange({ ...form, seed: generateDefaultSeed() });
  }

  async function handleSaveSetup(name: string): Promise<boolean> {
    if (!parsed.config) return false;
    const record: SavedConfigRecord = {
      id: crypto.randomUUID(),
      name,
      createdAt: new Date().toISOString(),
      config: parsed.config,
    };
    const res = await experimentService.saveConfig(record);
    setStorageUnavailable(res.storageUnavailable);
    if (res.saved) {
      const list = await experimentService.listSavedConfigs();
      setSavedConfigs(list.records);
      return true;
    }
    return false;
  }

  function handleLoadSetup(record: SavedConfigRecord) {
    const nextForm = configToFormState(record.config);
    setForm(nextForm);
    resetSingleSessionState(record.config.initialBalance);
  }

  async function handleDeleteSetup(id: string): Promise<void> {
    const res = await experimentService.deleteConfig(id);
    setStorageUnavailable(res.storageUnavailable);
    const list = await experimentService.listSavedConfigs();
    setSavedConfigs(list.records);
  }

  function handleRunOneTrial() {
    if (!parsed.config) return;
    if (!sessionRef.current) {
      sessionRef.current = simulationService.createSingleTrialSession(parsed.config);
    }
    const session = sessionRef.current;
    const trial = session.nextTrial();
    if (!trial) {
      setSingleState((prev) => ({
        ...prev,
        stopReason: session.getStopReason(),
        summary: session.getTrialsRun() > 0 ? session.getSummary() : prev.summary,
      }));
      return;
    }

    const summary = session.getSummary();
    const formatted = formatNetOutcome(trial.payout, trial.wager, lang);
    const detailText =
      trial.detail.modelId === 'slot'
        ? trial.detail.reels.join(' ')
        : `${msg('simulationLab:draw')} ${trial.detail.draw}`;
    const announcement = msg('simulationLab:trialBalance', {
      index: trial.index,
      detailText,
      primaryLabel: formatted.primaryLabel,
      value: formatted.secondaryLabel ? ` (${formatted.secondaryLabel})` : '',
      balanceAfter: formatCredits(trial.balanceAfter, lang),
    });

    const revealTrial = () =>
      setSingleState((prev) => ({
        ...prev,
        balance: session.getBalance(),
        trialsRun: session.getTrialsRun(),
        net: summary.net,
        stopReason: session.getStopReason(),
        recentTrials: [trial, ...prev.recentTrials].slice(0, 50),
        summary,
        liveAnnouncement: announcement,
      }));

    setSingleSaveFeedback(null);
    setSingleState((prev) => ({ ...prev, sceneTrial: trial, spinKey: prev.spinKey + 1 }));
    if (skipAnimation || reducedMotion) {
      revealTrial();
    } else {
      revealTrialRef.current = revealTrial;
      setIsAnimating(true);
    }
  }

  function handleAnimationEnd() {
    const revealTrial = revealTrialRef.current;
    revealTrialRef.current = null;
    revealTrial?.();
    setIsAnimating(false);
  }

  function handleResetSingle() {
    const balMinor = parsed.config ? parsed.config.initialBalance : creditsToMinor(1000);
    resetSingleSessionState(balMinor);
  }

  async function handleSaveSingleSession() {
    if (!parsed.config || !sessionRef.current || singleState.trialsRun === 0) return;
    const title = msg('simulationLab:singleTrials', {
      value: modelId === 'slot' ? msg('simulationLab:slot') : msg('simulationLab:lottery'),
      trialsRun: singleState.trialsRun,
    });
    const res = await simulationService.saveSingleTrialSession(
      parsed.config,
      sessionRef.current,
      title,
    );
    setStorageUnavailable(res.storageUnavailable);
    if (res.saved) {
      setSingleSaveFeedback(
        msg('simulationLab:savedTrialsToLocalHistory', { trialsRun: singleState.trialsRun }),
      );
    } else {
      setSingleSaveFeedback(msg('simulationLab:couldNotSaveToBrowserStorage'));
    }
  }

  async function handleStartBatch() {
    if (!parsed.config) return;
    const cfg = parsed.config;
    const title = msg('simulationLab:trials2', {
      scenarioId: cfg.game.scenarioId,
      trials: cfg.trials.toLocaleString(),
    });
    const outcome = await simulationService.runBatch(cfg, { title, autoSave: true });
    if (outcome) {
      setBatchResult({
        summary: outcome.summary,
        config: cfg,
        recordId: outcome.recordId,
      });
    }
  }

  const activeSummary =
    activeTab === 'batch' ? (batchResult?.summary ?? null) : singleState.summary;
  const activeConfig =
    activeTab === 'batch' ? (batchResult?.config ?? parsed.config) : parsed.config;
  const modeLabel =
    activeTab === 'batch' ? msg('simulationLab:batch') : msg('simulationLab:singleTrial');

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold text-ms-gold">
          {modelId === 'slot'
            ? msg('simulationLab:slotSimulationLab')
            : msg('simulationLab:lotterySimulationLab')}
        </h1>
        <p className="text-sm text-ms-muted">
          {msg('simulationLab:experimentWithVirtualCreditsCompareShort')}
        </p>
      </header>

      {showShareBanner && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-ms-info bg-ms-surface p-3 text-sm text-ms-info"
        >
          <p>{msg('simulationLab:sharedConfigurationLoadedReviewSettingsAnd')}</p>
          <button
            type="button"
            aria-label={msg('simulationLab:dismissBanner')}
            onClick={() => setShowShareBanner(false)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg hover:bg-ms-bg"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {showShareInvalidBanner && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-ms-loss bg-ms-surface p-3 text-sm text-ms-loss"
        >
          <p>{msg('simulationLab:theSharedConfigurationLinkIsInvalidOr')}</p>
          <button
            type="button"
            aria-label={msg('simulationLab:dismissBanner')}
            onClick={() => setShowShareInvalidBanner(false)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg hover:bg-ms-bg"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Setup + Simulation controls */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label={msg('simulationLab:simulationMode')}
            className="grid grid-cols-2 gap-2 rounded-xl border border-ms-border bg-ms-surface p-1.5"
          >
            <button
              type="button"
              role="tab"
              id="tab-single"
              aria-selected={activeTab === 'single'}
              aria-controls="panel-single"
              onClick={() => setActiveTab('single')}
              className={`min-h-[44px] rounded-lg px-3 text-sm font-semibold transition-colors ${
                activeTab === 'single'
                  ? 'border border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                  : 'text-ms-muted hover:text-ms-text'
              }`}
            >
              {msg('simulationLab:singleTrial2')}
            </button>
            <button
              type="button"
              role="tab"
              id="tab-batch"
              aria-selected={activeTab === 'batch'}
              aria-controls="panel-batch"
              onClick={() => setActiveTab('batch')}
              className={`min-h-[44px] rounded-lg px-3 text-sm font-semibold transition-colors ${
                activeTab === 'batch'
                  ? 'border border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                  : 'text-ms-muted hover:text-ms-text'
              }`}
            >
              {msg('simulationLab:batchSimulation2')}
            </button>
          </div>

          {activeTab === 'single' ? (
            <div role="tabpanel" id="panel-single" aria-labelledby="tab-single">
              <SingleTrialPanel
                modelId={modelId}
                config={parsed.config}
                balance={singleState.balance}
                trialsRun={singleState.trialsRun}
                net={singleState.net}
                stopReason={singleState.stopReason}
                recentTrials={singleState.recentTrials}
                sceneTrial={singleState.sceneTrial}
                spinKey={singleState.spinKey}
                skipAnimation={skipAnimation}
                isAnimating={isAnimating}
                liveAnnouncement={singleState.liveAnnouncement}
                saveFeedback={singleSaveFeedback}
                onRunOneTrial={handleRunOneTrial}
                onAnimationEnd={handleAnimationEnd}
                onToggleSkipAnimation={(skip) => {
                  setSkipAnimation(skip);
                  if (skip) setIsAnimating(false);
                }}
                onReset={handleResetSingle}
                onSaveSession={() => void handleSaveSingleSession()}
                onSwitchToBatch={() => setActiveTab('batch')}
              />
            </div>
          ) : (
            <div role="tabpanel" id="panel-batch" aria-labelledby="tab-batch">
              <BatchPanel
                trialsValue={parsed.config?.trials ?? null}
                canStart={Boolean(parsed.config)}
                lastSavedRecordId={batchResult?.recordId ?? null}
                onSelectPreset={(trials) => handleFormChange({ ...form, trials: String(trials) })}
                onStartBatch={() => void handleStartBatch()}
              />
            </div>
          )}

          <SetupPanel
            modelId={modelId}
            form={form}
            validationError={parsed.error}
            disabled={isBatchBusy}
            savedConfigs={savedConfigs}
            storageUnavailable={storageUnavailable}
            onFormChange={handleFormChange}
            onRandomizeSeed={handleRandomizeSeed}
            onSaveSetup={handleSaveSetup}
            onLoadSetup={handleLoadSetup}
            onDeleteSetup={handleDeleteSetup}
          />
        </div>

        {/* Right column: Results & Reveal */}
        <div className="min-w-0 lg:col-span-7">
          <ResultsRevealPanel
            modelId={modelId}
            summary={activeSummary}
            config={activeConfig}
            modeLabel={modeLabel}
          />
        </div>
      </div>
    </div>
  );
}

export default function SimulationLabPage() {
  const { modelId } = useParams();
  const location = useLocation();
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);

  const isValidModel = modelId === 'slot' || modelId === 'lottery';

  usePageTitle(isValidModel ? null : msg('titles:gameNotFound'));

  if (!isValidModel) {
    return (
      <section className="mx-auto max-w-xl space-y-4 rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
        <Dices className="mx-auto size-8 text-ms-gold" aria-hidden="true" />
        <h1 className="font-heading text-xl font-semibold text-ms-gold">
          {msg('simulationLab:simulationModelNotFound')}
        </h1>
        <p className="text-sm text-ms-muted">
          {msg('simulationLab:theSimulationLabCurrentlySupportsSlotAnd')}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/lab/slot"
            className="btn-primary-gold inline-flex min-h-[44px] items-center rounded-lg px-5 text-sm font-semibold"
          >
            {msg('simulationLab:openSlotLab')}
          </Link>
          <Link
            to="/lab/lottery"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-ms-border-control bg-ms-bg px-5 text-sm font-medium text-ms-text hover:border-ms-gold"
          >
            {msg('simulationLab:openLotteryLab')}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <SimulationLabWorkspace
      key={`${modelId}:${location.hash}`}
      modelId={modelId}
      initialHash={location.hash}
    />
  );
}
