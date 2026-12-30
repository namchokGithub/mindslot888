export type PlaceholderAssetId =
  | 'hero-try'
  | 'hero-odds'
  | 'hero-cost'
  | 'cover-golden-reels'
  | 'cover-crown-vault'
  | 'cover-cherry-lane'
  | 'cover-night-bells'
  | 'cover-quick-draw'
  | 'cover-vip-draw'
  | 'banner-welcome'
  | 'banner-check-in'
  | 'banner-cashback'
  | 'cover-slot'
  | 'cover-lottery'
  | 'cover-coming-later'
  | 'symbol-seven'
  | 'symbol-crown'
  | 'symbol-bell'
  | 'symbol-gem'
  | 'symbol-clover'
  | 'symbol-cherry'
  | 'symbol-blank'
  | 'lottery-ball'
  | 'psychology-near-miss'
  | 'psychology-gamblers-fallacy'
  | 'psychology-loss-chasing'
  | 'psychology-illusion-of-control'
  | 'psychology-sunk-cost'
  | 'psychology-variable-rewards'
  | 'psychology-confirmation-bias'
  | 'psychology-losses-as-wins'
  | 'psychology-advertising'
  | 'article-rtp'
  | 'article-house-edge'
  | 'article-short-term-luck'
  | 'article-pay-table'
  | 'article-fair-game'
  | 'article-support';

export interface PlaceholderEntry {
  assetId: PlaceholderAssetId;
  color: string;
  labelColor: string;
  ratio: string;
  desktopRatio?: string;
}

function wideEntry(assetId: PlaceholderAssetId, color: string): PlaceholderEntry {
  return { assetId, color, labelColor: '#FFF4DC', ratio: '16 / 9' };
}

export const PLACEHOLDER_REGISTRY: Record<PlaceholderAssetId, PlaceholderEntry> = {
  'hero-try': {
    assetId: 'hero-try',
    color: '#380E20',
    labelColor: '#FFF4DC',
    ratio: '16 / 9',
    desktopRatio: '3 / 1',
  },
  'hero-odds': {
    assetId: 'hero-odds',
    color: '#3E2A5C',
    labelColor: '#FFF4DC',
    ratio: '16 / 9',
    desktopRatio: '3 / 1',
  },
  'hero-cost': {
    assetId: 'hero-cost',
    color: '#1F4E5F',
    labelColor: '#FFF4DC',
    ratio: '16 / 9',
    desktopRatio: '3 / 1',
  },
  'cover-golden-reels': {
    assetId: 'cover-golden-reels',
    color: '#380E20',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'cover-crown-vault': {
    assetId: 'cover-crown-vault',
    color: '#5B2A86',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'cover-cherry-lane': {
    assetId: 'cover-cherry-lane',
    color: '#A13D5B',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'cover-night-bells': {
    assetId: 'cover-night-bells',
    color: '#23406B',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'cover-quick-draw': {
    assetId: 'cover-quick-draw',
    color: '#1F6B4A',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'cover-vip-draw': {
    assetId: 'cover-vip-draw',
    color: '#8C1C2B',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'banner-welcome': {
    assetId: 'banner-welcome',
    color: '#2A0A18',
    labelColor: '#FFF4DC',
    ratio: '3 / 1',
  },
  'banner-check-in': {
    assetId: 'banner-check-in',
    color: '#2A0A18',
    labelColor: '#FFF4DC',
    ratio: '3 / 1',
  },
  'banner-cashback': {
    assetId: 'banner-cashback',
    color: '#2A0A18',
    labelColor: '#FFF4DC',
    ratio: '3 / 1',
  },
  'cover-slot': {
    assetId: 'cover-slot',
    color: '#8C1C2B',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'cover-lottery': {
    assetId: 'cover-lottery',
    color: '#2F5D8C',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'cover-coming-later': {
    assetId: 'cover-coming-later',
    color: '#49351C',
    labelColor: '#FFF4DC',
    ratio: '3 / 4',
  },
  'symbol-seven': {
    assetId: 'symbol-seven',
    color: '#1A1510',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-crown': {
    assetId: 'symbol-crown',
    color: '#1A1510',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-bell': {
    assetId: 'symbol-bell',
    color: '#1A1510',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-gem': {
    assetId: 'symbol-gem',
    color: '#1A1510',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-clover': {
    assetId: 'symbol-clover',
    color: '#1A1510',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-cherry': {
    assetId: 'symbol-cherry',
    color: '#1A1510',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-blank': {
    assetId: 'symbol-blank',
    color: '#1A1510',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'lottery-ball': {
    assetId: 'lottery-ball',
    color: '#F5D98A',
    labelColor: '#0C0A08',
    ratio: '1 / 1',
  },
  'psychology-near-miss': wideEntry('psychology-near-miss', '#380E20'),
  'psychology-gamblers-fallacy': wideEntry('psychology-gamblers-fallacy', '#380E20'),
  'psychology-loss-chasing': wideEntry('psychology-loss-chasing', '#380E20'),
  'psychology-illusion-of-control': wideEntry('psychology-illusion-of-control', '#380E20'),
  'psychology-sunk-cost': wideEntry('psychology-sunk-cost', '#380E20'),
  'psychology-variable-rewards': wideEntry('psychology-variable-rewards', '#380E20'),
  'psychology-confirmation-bias': wideEntry('psychology-confirmation-bias', '#380E20'),
  'psychology-losses-as-wins': wideEntry('psychology-losses-as-wins', '#380E20'),
  'psychology-advertising': wideEntry('psychology-advertising', '#380E20'),
  'article-rtp': wideEntry('article-rtp', '#1F4E5F'),
  'article-house-edge': wideEntry('article-house-edge', '#1F4E5F'),
  'article-short-term-luck': wideEntry('article-short-term-luck', '#1F4E5F'),
  'article-pay-table': wideEntry('article-pay-table', '#1F4E5F'),
  'article-fair-game': wideEntry('article-fair-game', '#1F4E5F'),
  'article-support': wideEntry('article-support', '#1F4E5F'),
};

/** These stay a solid color, because the code draws them with text. */
const WITHOUT_PICTURE: readonly PlaceholderAssetId[] = ['symbol-blank', 'lottery-ball'];

/** URL of the picture, or `undefined` when the asset is a solid color. */
export function artworkUrl(assetId: PlaceholderAssetId): string | undefined {
  if (WITHOUT_PICTURE.includes(assetId)) return undefined;
  return `${import.meta.env.BASE_URL}images/artwork/${assetId}.webp`;
}
