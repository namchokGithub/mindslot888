import type {
  FairnessId,
  LotteryBet,
  LotteryScenarioId,
  SlotScenarioId,
} from '@/engine';

export interface ScenarioLabelInfo {
  nameTh: string;
  nameEn: string;
  descriptionTh: string;
  descriptionEn: string;
}

export const SLOT_SCENARIO_LIST: readonly SlotScenarioId[] = [
  'slot-standard',
  'slot-low-return',
  'slot-low-volatility',
  'slot-high-volatility',
];

export const SLOT_SCENARIO_LABELS: Record<SlotScenarioId, ScenarioLabelInfo> = {
  'slot-standard': {
    nameTh: 'สล็อตมาตรฐาน (RTP 95.09%)',
    nameEn: 'Standard Slot (95.09% RTP)',
    descriptionTh: 'ออกรางวัลบ่อย 41.3% แต่ 33.4% คืนเพียงครึ่งเดียวของเครดิตที่ลง',
    descriptionEn: 'Hits on 41.3% of spins, but 33.4% return only half the wager.',
  },
  'slot-low-return': {
    nameTh: 'สล็อตผลตอบแทนต่ำ (RTP 88.29%)',
    nameEn: 'Low-Return Slot (88.29% RTP)',
    descriptionTh: 'ความถี่ที่ออกรางวัลเท่ากับสล็อตมาตรฐาน แต่จ่ายรางวัลใหญ่ลดลง',
    descriptionEn: 'Same hit frequency as standard slot, but top payouts are lower.',
  },
  'slot-low-volatility': {
    nameTh: 'สล็อตผันผวนต่ำ (RTP 95.11%)',
    nameEn: 'Low-Volatility Slot (95.11% RTP)',
    descriptionTh: 'ยอดแกว่งแคบกว่าและได้คืนบ่อยกว่า แต่ความได้เปรียบเจ้ามือยังอยู่',
    descriptionEn: 'Smaller swings and more frequent returns, but house edge remains.',
  },
  'slot-high-volatility': {
    nameTh: 'สล็อตผันผวนสูง (RTP 94.81%)',
    nameEn: 'High-Volatility Slot (94.81% RTP)',
    descriptionTh: 'ออกรางวัลเพียง 5.56% ของรอบ มีรางวัลใหญ่หายากแต่ช่วงขาดทุนยาว',
    descriptionEn: 'Hits only 5.56% of spins with rare jackpots and long losing streaks.',
  },
};

export const LOTTERY_SCENARIO_LIST: readonly LotteryScenarioId[] = [
  'lottery-standard',
  'lottery-higher-payout',
];

export const LOTTERY_SCENARIO_LABELS: Record<LotteryScenarioId, ScenarioLabelInfo> = {
  'lottery-standard': {
    nameTh: 'หวยมาตรฐาน (2 ตัว 70x)',
    nameEn: 'Standard Lottery (2-digit 70x)',
    descriptionTh: 'อัตราจ่ายจำลองระดับมาตรฐาน ความได้เปรียบเจ้ามือ 30% ถึง 50%',
    descriptionEn: 'Standard teaching pay table with 30% to 50% house edge.',
  },
  'lottery-higher-payout': {
    nameTh: 'หวยอัตราจ่ายสูงขึ้น (2 ตัว 90x)',
    nameEn: 'Higher-Payout Lottery (2-digit 90x)',
    descriptionTh: 'จ่ายสูงกว่ามาตรฐาน แต่ความได้เปรียบเจ้ามือยังอยู่ที่ 10% ถึง 22%',
    descriptionEn: 'Higher payouts than standard, yet house edge stays 10% to 22%.',
  },
};

export const LOTTERY_BET_TYPES: readonly LotteryBet['type'][] = [
  'twoDigit',
  'threeStraight',
  'threeAnyOrder',
  'runDigit',
];

export const LOTTERY_BET_LABELS: Record<
  LotteryBet['type'],
  { nameTh: string; nameEn: string; defaultPick: string; hintTh: string; hintEn: string }
> = {
  twoDigit: {
    nameTh: 'เลขท้าย 2 ตัว',
    nameEn: 'Last 2 digits',
    defaultPick: '37',
    hintTh: 'เลข 2 หลัก (00-99)',
    hintEn: '2 digits (00-99)',
  },
  threeStraight: {
    nameTh: '3 ตัวตรง',
    nameEn: '3 digits straight',
    defaultPick: '537',
    hintTh: 'เลข 3 หลัก (000-999)',
    hintEn: '3 digits (000-999)',
  },
  threeAnyOrder: {
    nameTh: '3 ตัวโต๊ด',
    nameEn: '3 digits any order',
    defaultPick: '123',
    hintTh: 'เลข 3 หลักไม่ซ้ำกัน (เช่น 123)',
    hintEn: '3 distinct digits (e.g. 123)',
  },
  runDigit: {
    nameTh: 'เลขวิ่ง 1 ตัว',
    nameEn: 'Run single digit',
    defaultPick: '7',
    hintTh: 'เลข 1 หลัก (0-9)',
    hintEn: '1 digit (0-9)',
  },
};

export const FAIRNESS_SCENARIO_LIST: readonly FairnessId[] = [
  'fair-control',
  'altered-odds',
  'short-pay',
  'biased-drum',
];

export const FAIRNESS_SCENARIO_LABELS: Record<
  FairnessId,
  {
    nameTh: string;
    nameEn: string;
    declaredTh: string;
    declaredEn: string;
    actualTh: string;
    actualEn: string;
    noteTh: string;
    noteEn: string;
  }
> = {
  'fair-control': {
    nameTh: 'สถานการณ์ A (ชุดควบคุมยุติธรรม)',
    nameEn: 'Scenario A (Fair control)',
    declaredTh: 'สล็อตมาตรฐาน (RTP 95.09%)',
    declaredEn: 'Standard Slot (95.09% RTP)',
    actualTh: 'ตรงตามที่ประกาศทุกประการ (RTP 95.09%)',
    actualEn: 'Identical to declared rules (95.09% RTP)',
    noteTh: 'เกมสุ่มอย่างยุติธรรมตามที่ประกาศ แต่ผู้เล่นก็ยังขาดทุนเฉลี่ย 4.91% ในระยะยาว',
    noteEn: 'Fairly random as declared, yet players still lose 4.91% on average over time.',
  },
  'altered-odds': {
    nameTh: 'สถานการณ์ B (ปรับน้ำหนักวงล้อ)',
    nameEn: 'Scenario B (Altered reel weights)',
    declaredTh: 'สล็อตมาตรฐาน (RTP 95.09%)',
    declaredEn: 'Standard Slot (95.09% RTP)',
    actualTh: 'เพิ่มช่องว่างและลดสัญลักษณ์รางวัลใหญ่ ทำให้ RTP จริงเหลือ 69.37%',
    actualEn: 'More BLANK stops and fewer top symbols reduce actual RTP to 69.37%.',
    noteTh: 'ตารางจ่ายรางวัลดูเหมือนเดิม แต่ความน่าจะเป็นเบื้องหลังถูกเปลี่ยน',
    noteEn: 'The pay table looks unchanged, but the hidden reel weights were altered.',
  },
  'short-pay': {
    nameTh: 'สถานการณ์ C (จ่ายต่ำกว่าตาราง)',
    nameEn: 'Scenario C (Short pay)',
    declaredTh: 'สล็อตมาตรฐาน (RTP 95.09%)',
    declaredEn: 'Standard Slot (95.09% RTP)',
    actualTh: 'วงล้อเดิม แต่รางวัลใหญ่จ่ายต่ำกว่าที่ประกาศ ทำให้ RTP จริงเหลือ 79.41%',
    actualEn: 'Same reels, but top symbols pay less than declared, dropping RTP to 79.41%.',
    noteTh: 'ตรวจพบได้ทันทีเมื่อรางวัลที่ออกจ่ายไม่ตรงตาราง ไม่ต้องรอตัวอย่างจำนวนมาก',
    noteEn: 'Directly detectable on the first payout mismatch without needing a huge sample.',
  },
  'biased-drum': {
    nameTh: 'สถานการณ์ D (วงล้อหวยเอนเอียง)',
    nameEn: 'Scenario D (Biased lottery drum)',
    declaredTh: 'หวยมาตรฐาน เลขท้าย 2 ตัว "37" (RTP 70.00%, ตัวเลขสม่ำเสมอ)',
    declaredEn: 'Standard Lottery 2-digit "37" (70.00% RTP, uniform digits)',
    actualTh: 'หลักหน่วย 0-4 มีน้ำหนัก 14 และ 5-9 มีน้ำหนัก 6 ทำให้เลข 37 เหลือ RTP 42.00%',
    actualEn: 'Units digits 0-4 have weight 14 and 5-9 have weight 6, cutting RTP for "37" to 42.00%.',
    noteTh:
      'ความเอนเอียงไม่ได้ทำให้ทุกเลขเสียเปรียบเท่ากัน เลขที่ลงท้ายด้วย 0-4 เช่น "12" จะมี RTP 98.00%',
    noteEn:
      'Bias affects picks unevenly: a pick ending in 0-4 such as "12" has an RTP of 98.00%.',
  },
};

export const COMING_LATER_GAMES = [
  { id: 'dice', nameTh: 'ไฮโล / ลูกเต๋า', nameEn: 'Dice' },
  { id: 'roulette', nameTh: 'รูเล็ต', nameEn: 'Roulette' },
  { id: 'baccarat', nameTh: 'บาคาร่า', nameEn: 'Baccarat' },
  { id: 'blackjack', nameTh: 'แบล็คแจ็ค', nameEn: 'Blackjack' },
  { id: 'crash', nameTh: 'เกมกราฟ (Crash)', nameEn: 'Crash' },
  { id: 'hilo', nameTh: 'สูง-ต่ำ (Hi-Lo)', nameEn: 'Hi-Lo' },
  { id: 'plinko', nameTh: 'พลิงโกะ (Plinko)', nameEn: 'Plinko' },
] as const;
