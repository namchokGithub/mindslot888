import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MinorUnits } from '@/engine';

export const WELCOME_CREDITS: MinorUnits = 1_000_00;
export const RELIEF_CREDITS: MinorUnits = 500_00;
/** Free credits are offered when the balance is below this amount. */
export const RELIEF_THRESHOLD: MinorUnits = 10_00;
export const CASHBACK_RATE = 0.05;
/** Reward for each day of the 7-day check-in, in minor units. */
export const CHECK_IN_REWARDS: readonly MinorUnits[] = [
  100_00, 150_00, 200_00, 300_00, 400_00, 500_00, 1_000_00,
];
/** Total wagered that each level needs, in minor units. */
export const VIP_LEVELS = [
  { id: 'bronze', from: 0 },
  { id: 'silver', from: 5_000_00 },
  { id: 'gold', from: 25_000_00 },
  { id: 'platinum', from: 100_000_00 },
  { id: 'diamond', from: 500_000_00 },
] as const satisfies readonly { id: string; from: MinorUnits }[];

const MAX_ROUNDS = 100;

export interface CasinoRound {
  id: string;
  playedAt: string;
  gameId: string;
  result: string;
  wager: MinorUnits;
  payout: MinorUnits;
}

interface CasinoData {
  balance: MinorUnits;
  totalWagered: MinorUnits;
  totalPaid: MinorUnits;
  /** Net result since the last cashback. Cashback pays a part of it when it is negative. */
  netSinceCashback: MinorUnits;
  rounds: CasinoRound[];
  lastCheckIn: string | null;
  checkInStreak: number;
}

export interface CasinoState extends CasinoData {
  /** Payout of the round on screen. It is in the balance already, but not shown until the reveal. */
  hiddenPayout: MinorUnits;
  commitRound: (round: CasinoRound) => void;
  revealPayout: () => void;
  claimCheckIn: () => MinorUnits;
  claimCashback: () => MinorUnits;
  claimRelief: () => MinorUnits;
  resetCasino: () => void;
}

const NEW_PLAYER: CasinoData = {
  balance: WELCOME_CREDITS,
  totalWagered: 0,
  totalPaid: 0,
  netSinceCashback: 0,
  rounds: [],
  lastCheckIn: null,
  checkInStreak: 0,
};

function localDay(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function isCheckInReady(state: Pick<CasinoData, 'lastCheckIn'>): boolean {
  return state.lastCheckIn !== localDay();
}

/** Index of the reward that the next check-in pays. A missed day starts again at day 1. */
export function nextCheckInIndex(state: Pick<CasinoData, 'lastCheckIn' | 'checkInStreak'>): number {
  const keepsStreak = state.lastCheckIn === localDay(-1) || state.lastCheckIn === localDay();
  return keepsStreak ? state.checkInStreak % CHECK_IN_REWARDS.length : 0;
}

export function cashbackAmount(state: Pick<CasinoData, 'netSinceCashback'>): MinorUnits {
  return Math.floor(Math.max(0, -state.netSinceCashback) * CASHBACK_RATE);
}

export const useCasinoStore = create<CasinoState>()(
  persist(
    (set, get) => ({
      ...NEW_PLAYER,
      hiddenPayout: 0,

      commitRound: (round) =>
        set((s) => ({
          balance: s.balance - round.wager + round.payout,
          totalWagered: s.totalWagered + round.wager,
          totalPaid: s.totalPaid + round.payout,
          netSinceCashback: s.netSinceCashback + round.payout - round.wager,
          rounds: [round, ...s.rounds].slice(0, MAX_ROUNDS),
          hiddenPayout: round.payout,
        })),
      revealPayout: () => set({ hiddenPayout: 0 }),

      claimCheckIn: () => {
        const state = get();
        if (!isCheckInReady(state)) return 0;
        const index = nextCheckInIndex(state);
        const reward = CHECK_IN_REWARDS[index]!;
        set({
          balance: state.balance + reward,
          lastCheckIn: localDay(),
          checkInStreak: index + 1,
        });
        return reward;
      },
      claimCashback: () => {
        const state = get();
        const amount = cashbackAmount(state);
        if (amount > 0) set({ balance: state.balance + amount, netSinceCashback: 0 });
        return amount;
      },
      claimRelief: () => {
        const { balance } = get();
        if (balance >= RELIEF_THRESHOLD) return 0;
        set({ balance: balance + RELIEF_CREDITS });
        return RELIEF_CREDITS;
      },
      resetCasino: () => set({ ...NEW_PLAYER, hiddenPayout: 0 }),
    }),
    {
      name: 'mindslot888-casino',
      version: 1,
      partialize: ({
        balance,
        totalWagered,
        totalPaid,
        netSinceCashback,
        rounds,
        lastCheckIn,
        checkInStreak,
      }): CasinoData => ({
        balance,
        totalWagered,
        totalPaid,
        netSinceCashback,
        rounds,
        lastCheckIn,
        checkInStreak,
      }),
    },
  ),
);
