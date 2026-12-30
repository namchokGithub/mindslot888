import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Dices, Play, X } from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import type { ExperimentConfig, GameSelection, RunSummary, SavedConfigRecord } from '@/engine';
import { experimentService } from '@/services/experiment';
import { decodeExperimentShareFragment } from '@/services/share-link';
import { generateDefaultSeed, simulationService } from '@/services/simulation';
import { experimentConfigSchema } from '@/shared/schemas/domain';
import { creditsToMinor, minorToCredits } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { useSimulationStore } from '@/stores/simulation';
import { BatchPanel } from './BatchPanel';
import { ResultsRevealPanel } from './ResultsRevealPanel';
import { SetupPanel, type SetupFormState } from './SetupPanel';

type ValidModelId = 'slot' | 'lottery';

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

  // Saved configs from IndexedDB via experimentService
  const [savedConfigs, setSavedConfigs] = useState<SavedConfigRecord[]>([]);
  const [storageUnavailable, setStorageUnavailable] = useState(false);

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

  function handleRandomizeSeed() {
    setForm({ ...form, seed: generateDefaultSeed() });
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
    setForm(configToFormState(record.config));
  }

  async function handleDeleteSetup(id: string): Promise<void> {
    const res = await experimentService.deleteConfig(id);
    setStorageUnavailable(res.storageUnavailable);
    const list = await experimentService.listSavedConfigs();
    setSavedConfigs(list.records);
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
        <Link
          to={`/play/${modelId}`}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-ms-gold underline-offset-4 hover:underline"
        >
          <Play className="size-4" aria-hidden="true" />
          <span>{msg('simulationLab:playRoundByRound')}</span>
        </Link>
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
          <BatchPanel
            trialsValue={parsed.config?.trials ?? null}
            canStart={Boolean(parsed.config)}
            lastSavedRecordId={batchResult?.recordId ?? null}
            onSelectPreset={(trials) => setForm({ ...form, trials: String(trials) })}
            onStartBatch={() => void handleStartBatch()}
          />

          <SetupPanel
            modelId={modelId}
            form={form}
            validationError={parsed.error}
            disabled={isBatchBusy}
            savedConfigs={savedConfigs}
            storageUnavailable={storageUnavailable}
            onFormChange={setForm}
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
            summary={batchResult?.summary ?? null}
            config={batchResult?.config ?? parsed.config}
            modeLabel={msg('simulationLab:batch')}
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
