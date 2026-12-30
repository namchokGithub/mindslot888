export type PlaceholderAssetId =
  | 'hero-try'
  | 'hero-odds'
  | 'hero-cost'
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
