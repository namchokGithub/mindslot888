import { useEffect, useRef, useState } from 'react';
import type { GameSelection, MinorUnits, TrialResult, TrialSession } from '@/engine';
import { casinoService } from '@/services/casino';
import { useCasinoStore } from '@/stores/casino';

/** A payout of at least this many wagers opens the big win screen. */
export const BIG_WIN_MULTIPLE = 10;

interface RoundState {
  /** Round on screen. Its result stays hidden while `isPlaying` is true. */
  trial: TrialResult | null;
  roundKey: number;
  isPlaying: boolean;
  bigWin: TrialResult | null;
}

export function useRound(gameId: string, game: GameSelection, wager: MinorUnits) {
  const [round, setRound] = useState<RoundState>({
    trial: null,
    roundKey: 0,
    isPlaying: false,
    bigWin: null,
  });
  const sessionRef = useRef<{ key: string; session: TrialSession } | null>(null);

  // Leaving during the animation must not leave the payout hidden
  useEffect(() => () => useCasinoStore.getState().revealPayout(), []);

  /** Returns false when the round could not start. */
  function play(): boolean {
    const { balance, commitRound } = useCasinoStore.getState();
    if (round.isPlaying || wager > balance) return false;

    const key = JSON.stringify([game, wager]);
    if (sessionRef.current?.key !== key) {
      sessionRef.current = { key, session: casinoService.createGameSession(game, wager) };
    }
    const trial = sessionRef.current.session.nextTrial();
    if (!trial) {
      sessionRef.current = null;
      return false;
    }

    // The result is final and paid before the animation starts
    commitRound({
      id: crypto.randomUUID(),
      playedAt: new Date().toISOString(),
      gameId,
      result: trial.detail.modelId === 'slot' ? trial.detail.reels.join(' · ') : trial.detail.draw,
      wager: trial.wager,
      payout: trial.payout,
    });
    setRound((prev) => ({
      trial,
      roundKey: prev.roundKey + 1,
      isPlaying: true,
      bigWin: null,
    }));
    return true;
  }

  function finish() {
    useCasinoStore.getState().revealPayout();
    setRound((prev) => ({
      ...prev,
      isPlaying: false,
      bigWin:
        prev.isPlaying && prev.trial && prev.trial.payout >= prev.trial.wager * BIG_WIN_MULTIPLE
          ? prev.trial
          : prev.bigWin,
    }));
  }

  function closeBigWin() {
    setRound((prev) => ({ ...prev, bigWin: null }));
  }

  return { ...round, play, finish, closeBigWin };
}
