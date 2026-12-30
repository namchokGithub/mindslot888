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
  | 'psychology-topic'
  | 'article';

export interface PlaceholderEntry {
  assetId: PlaceholderAssetId;
  color: string;
  labelColor: string;
  ratio: string;
  desktopRatio?: string;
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
    color: '#B8862B',
    labelColor: '#0C0A08',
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
    color: '#5A1230',
    labelColor: '#FFF4DC',
    ratio: '3 / 1',
  },
  'banner-check-in': {
    assetId: 'banner-check-in',
    color: '#3E2A5C',
    labelColor: '#FFF4DC',
    ratio: '3 / 1',
  },
  'banner-cashback': {
    assetId: 'banner-cashback',
    color: '#1F4E5F',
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
    color: '#8C1C2B',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-crown': {
    assetId: 'symbol-crown',
    color: '#D4AF37',
    labelColor: '#0C0A08',
    ratio: '1 / 1',
  },
  'symbol-bell': {
    assetId: 'symbol-bell',
    color: '#B8862B',
    labelColor: '#0C0A08',
    ratio: '1 / 1',
  },
  'symbol-gem': {
    assetId: 'symbol-gem',
    color: '#2F5D8C',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-clover': {
    assetId: 'symbol-clover',
    color: '#2F6B4A',
    labelColor: '#FFF4DC',
    ratio: '1 / 1',
  },
  'symbol-cherry': {
    assetId: 'symbol-cherry',
    color: '#A13D5B',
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
  'psychology-topic': {
    assetId: 'psychology-topic',
    color: '#380E20',
    labelColor: '#FFF4DC',
    ratio: '16 / 9',
  },
  article: {
    assetId: 'article',
    color: '#1F4E5F',
    labelColor: '#FFF4DC',
    ratio: '16 / 9',
  },
};
