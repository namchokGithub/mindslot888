import {
  DEFAULT_LOTTERY_BET,
  computeTheoreticalMetrics,
  createLotteryModel,
  createSlotModel,
  type TheoreticalMetrics,
} from '@/engine';
import type { PlaceholderAssetId } from '@/shared/constants/placeholders';

export interface AvailableGameInfo {
  id: 'slot' | 'lottery';
  category: 'slot' | 'lottery';
  coverAssetId: PlaceholderAssetId;
  nameTh: string;
  nameEn: string;
  coverLabelTh: string;
  coverLabelEn: string;
  mechanicTh: string;
  mechanicEn: string;
  assumptionTh: string;
  assumptionEn: string;
  playPath: string;
  labPath: string;
  behindPath: string;
  metrics: TheoreticalMetrics;
}

const slotStandardModel = createSlotModel('slot-standard');
const slotLowReturnModel = createSlotModel('slot-low-return');
const slotLowVolModel = createSlotModel('slot-low-volatility');
const lotteryStandardModel = createLotteryModel('lottery-standard', DEFAULT_LOTTERY_BET);

export const SLOT_STANDARD_METRICS = computeTheoreticalMetrics(slotStandardModel.distribution());
export const SLOT_LOW_RETURN_METRICS = computeTheoreticalMetrics(slotLowReturnModel.distribution());
export const SLOT_LOW_VOL_METRICS = computeTheoreticalMetrics(slotLowVolModel.distribution());
export const LOTTERY_STANDARD_METRICS = computeTheoreticalMetrics(
  lotteryStandardModel.distribution(),
);

// Exact partial-return rate on slot-standard (outcomes where 0 < multiplier < 100)
const slotStandardDist = slotStandardModel.distribution();
const slotStandardTotalWays = slotStandardDist.reduce((sum, entry) => sum + entry.ways, 0);
const slotStandardPartialWays = slotStandardDist
  .filter((entry) => entry.multiplier > 0 && entry.multiplier < 100)
  .reduce((sum, entry) => sum + entry.ways, 0);

export const SLOT_STANDARD_PARTIAL_RETURN_RATE =
  slotStandardTotalWays > 0 ? slotStandardPartialWays / slotStandardTotalWays : 0;

export const AVAILABLE_GAMES: readonly AvailableGameInfo[] = [
  {
    id: 'slot',
    category: 'slot',
    coverAssetId: 'cover-slot',
    nameTh: 'สล็อตจำลอง 3 วงล้อ',
    nameEn: '3-Reel Slot Simulator',
    coverLabelTh: 'สล็อต 3 วงล้อ',
    coverLabelEn: '3-Reel Slot',
    mechanicTh: 'สุ่มสัญลักษณ์ 3 วงล้อที่เป็นอิสระต่อกัน และจ่ายตามตารางผลลัพธ์',
    mechanicEn: 'Three independent weighted reels paid against a fixed pay table.',
    assumptionTh: 'ค่าเริ่มต้น: สล็อตมาตรฐาน (สมมติ)',
    assumptionEn: 'Default: Standard Slot (hypothetical)',
    playPath: '/play/slot',
    labPath: '/lab/slot',
    behindPath: '/behind/slot',
    metrics: SLOT_STANDARD_METRICS,
  },
  {
    id: 'lottery',
    category: 'lottery',
    coverAssetId: 'cover-lottery',
    nameTh: 'หวยเลข 3 หลักจำลอง',
    nameEn: '3-Digit Lottery Simulator',
    coverLabelTh: 'หวย 3 หลัก',
    coverLabelEn: '3-Digit Lottery',
    mechanicTh: 'สุ่มเลข 000–999 อย่างสม่ำเสมอ รองรับ 2 ตัว, 3 ตัวตรง, โต๊ด และเลขวิ่ง',
    mechanicEn: 'Uniform 000–999 draw supporting 2-digit, straight, any-order, and run bets.',
    assumptionTh: 'ค่าเริ่มต้น: หวยมาตรฐาน เลขท้าย 2 ตัว "37" (สมมติ)',
    assumptionEn: 'Default: Standard Lottery, last 2 digits "37" (hypothetical)',
    playPath: '/play/lottery',
    labPath: '/lab/lottery',
    behindPath: '/behind/lottery',
    metrics: LOTTERY_STANDARD_METRICS,
  },
] as const;
