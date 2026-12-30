import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Dices, Eye, FlaskConical } from 'lucide-react';
import { getMessages } from '@/app/i18n/messages';
import type {
  ExperimentConfig,
  GameSelection,
  MinorUnits,
  StopReason,
  TrialResult,
  TrialSession,
} from '@/engine';
import { buildExperimentSharePath } from '@/services/share-link';
import { generateDefaultSeed, simulationService } from '@/services/simulation';
import { ScenarioPicker } from '@/shared/components/ScenarioPicker';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { experimentConfigSchema } from '@/shared/schemas/domain';
import { creditsToMinor, formatCredits, formatNetOutcome } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { GamePanel } from './GamePanel';

type ModelId = 'slot' | 'lottery';

const INITIAL_BALANCE = creditsToMinor(1000);
const MAX_WAGER_CREDITS = 1000;
const MAX_ROUNDS = 1000;
const RECENT_ROUNDS = 50;

const DEFAULT_GAME: Record<ModelId, GameSelection> = {
  slot: { modelId: 'slot', scenarioId: 'slot-standard' },
  lottery: {
    modelId: 'lottery',
    scenarioId: 'lottery-standard',
    bet: { type: 'twoDigit', pick: '37' },
  },
};

interface PlaySetup {
  game: GameSelection;
  wagerCredits: string;
  seed: string;
}

interface PlayState {
  balance: MinorUnits;
  trialsRun: number;
  net: MinorUnits;
  stopReason: StopReason | null;
  recentTrials: TrialResult[];
  sceneTrial: TrialResult | null;
  spinKey: number;
  liveAnnouncement: string;
}

const NEW_GAME: PlayState = {
  balance: INITIAL_BALANCE,
  trialsRun: 0,
  net: 0,
  stopReason: null,
  recentTrials: [],
  sceneTrial: null,
  spinKey: 0,
  liveAnnouncement: '',
};

function toConfig(setup: PlaySetup): ExperimentConfig | null {
  const wager = Number(setup.wagerCredits);
  if (!Number.isInteger(wager) || wager < 1 || wager > MAX_WAGER_CREDITS) return null;
  const parsed = experimentConfigSchema.safeParse({
    schemaVersion: 1,
    game: setup.game,
    initialBalance: INITIAL_BALANCE,
    wager: creditsToMinor(wager),
    trials: MAX_ROUNDS,
    seed: setup.seed,
    stop: { stopWhenDepleted: true },
  });
  return parsed.success ? parsed.data : null;
}

function PlayWorkspace({ modelId }: { modelId: ModelId }) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const reducedMotion = useReducedMotion();

  const [setup, setSetup] = useState<PlaySetup>(() => ({
    game: DEFAULT_GAME[modelId],
    wagerCredits: '10',
    seed: generateDefaultSeed(),
  }));
  const [play, setPlay] = useState<PlayState>(NEW_GAME);
  const [skipAnimation, setSkipAnimation] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const sessionRef = useRef<TrialSession | null>(null);
  // Holds the finished round until the animation ends, so the text does not reveal it early
  const revealRef = useRef<(() => void) | null>(null);

  const config = useMemo(() => toConfig(setup), [setup]);
  const labPath = config ? buildExperimentSharePath(config) : null;

  usePageTitle(msg(modelId === 'slot' ? 'titles:playSlot' : 'titles:playLottery'));

  function clearSaved() {
    setSaveFeedback(null);
    setSavedRecordId(null);
  }

  // Every new game takes a new seed. With the old seed, the player would already know the results.
  function startNewGame(change: Partial<Omit<PlaySetup, 'seed'>> = {}) {
    sessionRef.current = null;
    revealRef.current = null;
    setIsAnimating(false);
    clearSaved();
    setPlay(NEW_GAME);
    setSetup((prev) => ({ ...prev, ...change, seed: generateDefaultSeed() }));
  }

  function handlePlayRound() {
    if (!config) return;
    sessionRef.current ??= simulationService.createSingleTrialSession(config);
    const session = sessionRef.current;
    const trial = session.nextTrial();
    if (!trial) {
      setPlay((prev) => ({ ...prev, stopReason: session.getStopReason() }));
      return;
    }

    const { net } = session.getSummary();
    const outcome = formatNetOutcome(trial.payout, trial.wager, lang);
    const liveAnnouncement = msg('play:roundAnnouncement', {
      index: trial.index,
      detailText:
        trial.detail.modelId === 'slot'
          ? trial.detail.reels.join(' ')
          : `${msg('play:draw')} ${trial.detail.draw}`,
      primaryLabel: outcome.primaryLabel,
      secondaryText: outcome.secondaryLabel ? ` (${outcome.secondaryLabel})` : '',
      balanceAfter: formatCredits(trial.balanceAfter, lang),
    });
    const reveal = () =>
      setPlay((prev) => ({
        ...prev,
        balance: session.getBalance(),
        trialsRun: session.getTrialsRun(),
        net,
        stopReason: session.getStopReason(),
        recentTrials: [trial, ...prev.recentTrials].slice(0, RECENT_ROUNDS),
        liveAnnouncement,
      }));

    clearSaved();
    setPlay((prev) => ({ ...prev, sceneTrial: trial, spinKey: prev.spinKey + 1 }));
    if (skipAnimation || reducedMotion) {
      reveal();
    } else {
      revealRef.current = reveal;
      setIsAnimating(true);
    }
  }

  function handleAnimationEnd() {
    const reveal = revealRef.current;
    revealRef.current = null;
    reveal?.();
    setIsAnimating(false);
  }

  async function handleSave() {
    const session = sessionRef.current;
    if (!config || !session || play.trialsRun === 0) return;
    const title = msg(modelId === 'slot' ? 'play:slotRecordTitle' : 'play:lotteryRecordTitle', {
      trialsRun: play.trialsRun,
    });
    const res = await simulationService.saveSingleTrialSession(config, session, title);
    // The player may have started another game while the record was saving
    if (sessionRef.current !== session) return;
    setSavedRecordId(res.saved ? res.record.id : null);
    setSaveFeedback(
      res.saved
        ? msg('play:savedToHistory', { trialsRun: play.trialsRun })
        : msg('play:couldNotSave'),
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-semibold text-ms-gold">
            {msg(modelId === 'slot' ? 'play:slotHeading' : 'play:lotteryHeading')}
          </h1>
          <p className="text-sm text-ms-muted">{msg('play:intro')}</p>
        </div>
        <nav aria-label={msg('play:switchGame')} className="flex gap-1.5">
          {(['slot', 'lottery'] as const).map((id) => (
            <Link
              key={id}
              to={`/play/${id}`}
              aria-current={modelId === id ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-lg border px-4 text-sm font-medium transition-colors ${
                modelId === id
                  ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-surface text-ms-text hover:border-ms-gold'
              }`}
            >
              {msg(id === 'slot' ? 'play:slot' : 'play:lottery')}
            </Link>
          ))}
        </nav>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <GamePanel
            modelId={modelId}
            config={config}
            balance={play.balance}
            trialsRun={play.trialsRun}
            net={play.net}
            stopReason={play.stopReason}
            recentTrials={play.recentTrials}
            sceneTrial={play.sceneTrial}
            spinKey={play.spinKey}
            skipAnimation={skipAnimation}
            isAnimating={isAnimating}
            liveAnnouncement={play.liveAnnouncement}
            saveFeedback={saveFeedback}
            savedRecordId={savedRecordId}
            labPath={labPath}
            onRunOneTrial={handlePlayRound}
            onAnimationEnd={handleAnimationEnd}
            onToggleSkipAnimation={setSkipAnimation}
            onReset={() => startNewGame()}
            onSaveSession={() => void handleSave()}
          />
        </div>

        <aside className="min-w-0 space-y-4 lg:col-span-4" aria-label={msg('play:betAndOdds')}>
          <section
            aria-labelledby="play-setup-heading"
            className="space-y-3 rounded-xl border border-ms-border bg-ms-surface p-4"
          >
            <h2
              id="play-setup-heading"
              className="font-heading text-base font-semibold text-ms-gold"
            >
              {msg('play:betAndOdds')}
            </h2>
            <div>
              <label htmlFor="play-wager" className="mb-1 block text-xs font-medium text-ms-muted">
                {msg('play:wagerPerRound')}
              </label>
              <input
                id="play-wager"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_WAGER_CREDITS}
                step={1}
                value={setup.wagerCredits}
                disabled={isAnimating}
                onChange={(e) => startNewGame({ wagerCredits: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
              />
            </div>
            <ScenarioPicker
              value={setup.game}
              onChange={(game) => startNewGame({ game })}
              fixedScenario
              disabled={isAnimating}
            />
            {!config && (
              <p role="alert" className="text-xs text-ms-loss">
                {msg(modelId === 'slot' ? 'play:invalidWager' : 'play:invalidWagerOrPick')}
              </p>
            )}
            <p className="text-xs text-ms-muted">{msg('play:changeStartsNewGame')}</p>
            <p className="text-xs text-ms-muted">{msg('play:fairRounds')}</p>
          </section>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <Link
              to={`/behind/${modelId}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-4 text-sm font-semibold text-ms-text hover:border-ms-gold"
            >
              <Eye className="size-4 text-ms-gold" aria-hidden="true" />
              <span>{msg('play:behindTheGame')}</span>
            </Link>
            {labPath && (
              <Link
                to={labPath}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-ms-border-control bg-ms-surface px-4 text-sm font-semibold text-ms-text hover:border-ms-gold"
              >
                <FlaskConical className="size-4 text-ms-gold" aria-hidden="true" />
                <span>{msg('play:continueInLab')}</span>
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function GameNotFound() {
  const msg = getMessages(useSettingsStore((s) => s.language));
  usePageTitle(msg('titles:gameNotFound'));

  return (
    <section className="mx-auto max-w-xl space-y-4 rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
      <Dices className="mx-auto size-8 text-ms-gold" aria-hidden="true" />
      <h1 className="font-heading text-xl font-semibold text-ms-gold">
        {msg('play:gameNotFound')}
      </h1>
      <Link
        to="/lab"
        className="btn-primary-gold inline-flex min-h-[44px] items-center rounded-lg px-5 text-sm font-semibold"
      >
        {msg('play:openLobby')}
      </Link>
    </section>
  );
}

export default function PlayPage() {
  const { modelId } = useParams();
  if (modelId !== 'slot' && modelId !== 'lottery') return <GameNotFound />;
  return <PlayWorkspace key={modelId} modelId={modelId} />;
}
