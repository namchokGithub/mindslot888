import type {
  AuditDistributionEntry,
  DistributionEntry,
  GameModel,
  MultiplierX100,
  SlotOutcome,
  SlotScenarioId,
  SlotSymbol,
} from '../../core/types';
import { SLOT_MODEL_VERSION } from '../../core/versions';
import { nextInt } from '../../rng/index';

export type SlotDetail = { modelId: 'slot'; reels: [SlotSymbol, SlotSymbol, SlotSymbol] };

export type SlotWeightSetId = 'standard' | 'lowVol' | 'highVol' | 'altered';
export type SlotPayTableId = 'standard' | 'lowReturn' | 'lowVol' | 'highVol' | 'shortPay';

export const SLOT_SYMBOLS: readonly SlotSymbol[] = [
  'SEVEN',
  'CROWN',
  'BELL',
  'GEM',
  'CLOVER',
  'CHERRY',
  'BLANK',
];

export const SLOT_OUTCOMES: readonly SlotOutcome[] = [
  'SEVEN3',
  'CROWN3',
  'BELL3',
  'GEM3',
  'CLOVER3',
  'CHERRY3',
  'CHERRY2',
  'CHERRY1',
  'LOSS',
];

export const SLOT_WEIGHT_SETS: Record<SlotWeightSetId, Record<SlotSymbol, number>> = {
  standard: { SEVEN: 2, CROWN: 3, BELL: 4, GEM: 5, CLOVER: 6, CHERRY: 5, BLANK: 7 },
  lowVol: { SEVEN: 2, CROWN: 3, BELL: 4, GEM: 5, CLOVER: 6, CHERRY: 7, BLANK: 5 },
  highVol: { SEVEN: 1, CROWN: 2, BELL: 4, GEM: 5, CLOVER: 6, CHERRY: 4, BLANK: 10 },
  altered: { SEVEN: 1, CROWN: 2, BELL: 3, GEM: 4, CLOVER: 6, CHERRY: 5, BLANK: 11 },
};

export const SLOT_PAY_TABLES: Record<SlotPayTableId, Record<SlotOutcome, MultiplierX100>> = {
  standard: {
    SEVEN3: 30000,
    CROWN3: 12000,
    BELL3: 6000,
    GEM3: 3000,
    CLOVER3: 1800,
    CHERRY3: 2000,
    CHERRY2: 300,
    CHERRY1: 50,
    LOSS: 0,
  },
  lowReturn: {
    SEVEN3: 20000,
    CROWN3: 10000,
    BELL3: 5000,
    GEM3: 2800,
    CLOVER3: 1800,
    CHERRY3: 2000,
    CHERRY2: 300,
    CHERRY1: 50,
    LOSS: 0,
  },
  lowVol: {
    SEVEN3: 10000,
    CROWN3: 4000,
    BELL3: 2500,
    GEM3: 1500,
    CLOVER3: 1200,
    CHERRY3: 800,
    CHERRY2: 200,
    CHERRY1: 100,
    LOSS: 0,
  },
  highVol: {
    SEVEN3: 650000,
    CROWN3: 80000,
    BELL3: 12000,
    GEM3: 4000,
    CLOVER3: 1000,
    CHERRY3: 1000,
    CHERRY2: 200,
    CHERRY1: 0,
    LOSS: 0,
  },
  shortPay: {
    SEVEN3: 10000,
    CROWN3: 6000,
    BELL3: 3000,
    GEM3: 3000,
    CLOVER3: 1800,
    CHERRY3: 2000,
    CHERRY2: 300,
    CHERRY1: 50,
    LOSS: 0,
  },
};

export interface SlotScenarioSpec {
  id: SlotScenarioId;
  weightSet: SlotWeightSetId;
  payTable: SlotPayTableId;
}

export const SLOT_SCENARIOS: Record<SlotScenarioId, SlotScenarioSpec> = {
  'slot-standard': { id: 'slot-standard', weightSet: 'standard', payTable: 'standard' },
  'slot-low-return': { id: 'slot-low-return', weightSet: 'standard', payTable: 'lowReturn' },
  'slot-low-volatility': { id: 'slot-low-volatility', weightSet: 'lowVol', payTable: 'lowVol' },
  'slot-high-volatility': { id: 'slot-high-volatility', weightSet: 'highVol', payTable: 'highVol' },
};

function buildReelLookup(weights: Record<SlotSymbol, number>): SlotSymbol[] {
  const lookup: SlotSymbol[] = [];
  for (const symbol of SLOT_SYMBOLS) {
    const count = weights[symbol];
    for (let i = 0; i < count; i += 1) {
      lookup.push(symbol);
    }
  }
  return lookup;
}

function computeSlotWays(weights: Record<SlotSymbol, number>): Record<SlotOutcome, number> {
  let totalStops = 0;
  for (const symbol of SLOT_SYMBOLS) {
    totalStops += weights[symbol];
  }
  const totalCombos = totalStops * totalStops * totalStops;

  const seven3 = weights.SEVEN ** 3;
  const crown3 = weights.CROWN ** 3;
  const bell3 = weights.BELL ** 3;
  const gem3 = weights.GEM ** 3;
  const clover3 = weights.CLOVER ** 3;
  const cherry3 = weights.CHERRY ** 3;
  const nonCherry = totalStops - weights.CHERRY;
  const cherry2 = 3 * weights.CHERRY * weights.CHERRY * nonCherry;
  const cherry1 = 3 * weights.CHERRY * nonCherry * nonCherry;
  const loss =
    totalCombos -
    (seven3 + crown3 + bell3 + gem3 + clover3 + cherry3 + cherry2 + cherry1);

  return {
    SEVEN3: seven3,
    CROWN3: crown3,
    BELL3: bell3,
    GEM3: gem3,
    CLOVER3: clover3,
    CHERRY3: cherry3,
    CHERRY2: cherry2,
    CHERRY1: cherry1,
    LOSS: loss,
  };
}

export function classifySlotReels(reels: readonly [SlotSymbol, SlotSymbol, SlotSymbol]): SlotOutcome {
  const [r0, r1, r2] = reels;
  if (r0 === r1 && r1 === r2 && r0 !== 'BLANK') {
    switch (r0) {
      case 'SEVEN':
        return 'SEVEN3';
      case 'CROWN':
        return 'CROWN3';
      case 'BELL':
        return 'BELL3';
      case 'GEM':
        return 'GEM3';
      case 'CLOVER':
        return 'CLOVER3';
      case 'CHERRY':
        return 'CHERRY3';
    }
  }

  const cherries =
    (r0 === 'CHERRY' ? 1 : 0) + (r1 === 'CHERRY' ? 1 : 0) + (r2 === 'CHERRY' ? 1 : 0);
  if (cherries === 2) return 'CHERRY2';
  if (cherries === 1) return 'CHERRY1';
  return 'LOSS';
}

export function createCustomSlotModel(
  id: string,
  weightSetId: SlotWeightSetId,
  payTableId: SlotPayTableId,
): GameModel<SlotOutcome, SlotDetail> {
  const weights = SLOT_WEIGHT_SETS[weightSetId];
  const payTable = SLOT_PAY_TABLES[payTableId];
  const lookup = buildReelLookup(weights);
  const totalStops = lookup.length;
  const ways = computeSlotWays(weights);

  const dist: DistributionEntry<SlotOutcome>[] = SLOT_OUTCOMES.map((outcome) => ({
    outcome,
    ways: ways[outcome],
    multiplier: payTable[outcome],
  }));

  const auditDist: AuditDistributionEntry[] = SLOT_OUTCOMES.map((outcome) => ({
    key: outcome,
    ways: ways[outcome],
  }));

  return {
    id,
    version: SLOT_MODEL_VERSION,
    distribution(): DistributionEntry<SlotOutcome>[] {
      return dist.map((entry) => ({ ...entry }));
    },
    draw(rng: () => number): SlotDetail {
      const s0 = lookup[nextInt(rng, totalStops)]!;
      const s1 = lookup[nextInt(rng, totalStops)]!;
      const s2 = lookup[nextInt(rng, totalStops)]!;
      return { modelId: 'slot', reels: [s0, s1, s2] };
    },
    classify(detail: SlotDetail): SlotOutcome {
      return classifySlotReels(detail.reels);
    },
    auditDistribution(): AuditDistributionEntry[] {
      return auditDist.map((entry) => ({ ...entry }));
    },
    auditKey(detail: SlotDetail): string {
      return classifySlotReels(detail.reels);
    },
  };
}

export function createSlotModel(scenarioId: SlotScenarioId): GameModel<SlotOutcome, SlotDetail> {
  const spec = SLOT_SCENARIOS[scenarioId];
  return createCustomSlotModel(spec.id, spec.weightSet, spec.payTable);
}
