// The build script reads this file with plain Node, so it can import types only.
import type { LotteryScenarioId, SlotScenarioId } from '@/engine';
import type { PlaceholderAssetId } from '@/shared/constants/placeholders';

interface CatalogEntryBase {
  id: string;
  name: { th: string; en: string };
  cover: PlaceholderAssetId;
  hot: boolean;
}

export interface SlotEntry extends CatalogEntryBase {
  kind: 'slot';
  scenarioId: SlotScenarioId;
}

export interface LotteryEntry extends CatalogEntryBase {
  kind: 'lottery';
  scenarioId: LotteryScenarioId;
}

/** Invented games. Each one is a published engine scenario with its own cover. */
export const GAME_CATALOG: readonly (SlotEntry | LotteryEntry)[] = [
  {
    kind: 'slot',
    id: 'golden-reels',
    name: { th: 'วงล้อทองคำ', en: 'Golden Reels' },
    cover: 'cover-golden-reels',
    hot: true,
    scenarioId: 'slot-standard',
  },
  {
    kind: 'slot',
    id: 'crown-vault',
    name: { th: 'คลังมงกุฎ', en: 'Crown Vault' },
    cover: 'cover-crown-vault',
    hot: true,
    scenarioId: 'slot-high-volatility',
  },
  {
    kind: 'slot',
    id: 'cherry-lane',
    name: { th: 'ตรอกเชอร์รี', en: 'Cherry Lane' },
    cover: 'cover-cherry-lane',
    hot: false,
    scenarioId: 'slot-low-volatility',
  },
  {
    kind: 'slot',
    id: 'night-bells',
    name: { th: 'ระฆังราตรี', en: 'Night Bells' },
    cover: 'cover-night-bells',
    hot: false,
    scenarioId: 'slot-low-return',
  },
  {
    kind: 'lottery',
    id: 'quick-draw',
    name: { th: 'หวยด่วน', en: 'Quick Draw' },
    cover: 'cover-quick-draw',
    hot: true,
    scenarioId: 'lottery-standard',
  },
  {
    kind: 'lottery',
    id: 'vip-draw',
    name: { th: 'หวยด่วน VIP', en: 'VIP Draw' },
    cover: 'cover-vip-draw',
    hot: false,
    scenarioId: 'lottery-higher-payout',
  },
];

export function gamePath(game: { kind: string; id: string }): string {
  return `/${game.kind}/${game.id}`;
}
