import type { PlaceholderAssetId } from '@/shared/constants/placeholders';

export type PsychologyTopicId =
  | 'near-miss'
  | 'gamblers-fallacy'
  | 'loss-chasing'
  | 'illusion-of-control'
  | 'sunk-cost'
  | 'variable-rewards'
  | 'confirmation-bias'
  | 'losses-disguised-as-wins'
  | 'advertising';

export interface BilingualText {
  th: string;
  en: string;
}

export interface VerifiedReference {
  citation: BilingualText;
  url: string;
}

export interface PsychologyTopic {
  topicId: PsychologyTopicId;
  assetId: PlaceholderAssetId;
  order: number;
  title: BilingualText;
  summary: BilingualText;
  scenario: BilingualText;
  researchIdea: BilingualText;
  reference: VerifiedReference | null;
  whatToNotice: BilingualText;
}

export const PSYCHOLOGY_TOPICS: readonly PsychologyTopic[] = [
  {
    topicId: 'near-miss',
    assetId: 'psychology-near-miss',
    order: 1,
    title: {
      th: 'การเกือบถูกรางวัล (Near Miss)',
      en: 'Near Miss',
    },
    summary: {
      th: 'ผลที่ดูเหมือนเกือบชนะ แต่ในทางคณิตศาสตร์จ่าย 0 เท่ากับการแพ้ธรรมดา',
      en: 'An outcome that looks close to a win, yet pays 0 just like any plain loss.',
    },
    scenario: {
      th: 'สมมติว่าวงล้อหยุดที่ SEVEN, SEVEN และ GEM คุณอาจรู้สึกว่า "อีกนิดเดียวก็จะได้รางวัลใหญ่แล้ว" ทั้งที่ในความเป็นจริง ผลลัพธ์นี้ไม่ต่างจากการออก BLANK, BLANK, GEM เลย',
      en: 'Suppose the reels stop on SEVEN, SEVEN, and GEM. It can feel like you almost hit the top payout, even though this outcome pays the exact same 0 as BLANK, BLANK, GEM.',
    },
    researchIdea: {
      th: 'งานวิจัยของ Clark และคณะ (2009) พบว่าผลแบบ "เกือบถูกรางวัล" กระตุ้นบริเวณสมองที่เกี่ยวข้องกับรางวัลใกล้เคียงกับตอนชนะ และเพิ่มแรงกระตุ้นให้เล่นต่อ แม้ผู้เล่นจะไม่ได้เงินคืนเลยก็ตาม',
      en: 'Clark et al. (2009) found that near-miss outcomes activate reward-related brain regions similarly to wins and increase the urge to continue playing, even though no credit is returned.',
    },
    reference: {
      citation: {
        th: 'Clark et al. (2009), Near misses, Neuron 61, 481–490',
        en: 'Clark et al. (2009), Near misses, Neuron 61, 481–490',
      },
      url: 'https://doi.org/10.1016/j.neuron.2008.12.031',
    },
    whatToNotice: {
      th: 'รูปแบบสัญลักษณ์ที่ดู "ใกล้เคียง" ไม่ได้แปลว่ารอบถัดไปมีโอกาสชนะมากขึ้น ทุกรอบยังคงสุ่มแยกจากกัน และผลจ่าย 0 ก็คือการขาดทุนเต็มจำนวน',
      en: 'A visually close pattern does not make the next trial more likely to win. Every draw is independent, and a 0 payout is a full loss.',
    },
  },
  {
    topicId: 'gamblers-fallacy',
    assetId: 'psychology-gamblers-fallacy',
    order: 2,
    title: {
      th: 'ความเชื่อผิดเรื่องรอบถัดไป (Gambler’s Fallacy)',
      en: 'Gambler’s Fallacy',
    },
    summary: {
      th: 'การคิดว่าแพ้ติดกันหลายรอบแล้ว รอบต่อไปต้องมีโอกาสชนะมากขึ้น',
      en: 'Believing that after several losses in a row, the next trial is due to win.',
    },
    scenario: {
      th: 'คุณเห็นการแพ้ติดต่อกัน 5 รอบรวด หลายคนรู้สึกว่า "แพ้มาเยอะแล้ว รอบที่ 6 น่าจะถึงตาชนะเสียที" แต่ระบบสุ่มไม่ได้จำว่าก่อนหน้านี้เกิดอะไรขึ้น',
      en: 'You see 5 losses in a row. Many people feel the 6th trial is now due for a win, yet an independent random generator has no memory of past outcomes.',
    },
    researchIdea: {
      th: 'Tversky และ Kahneman (1971) อธิบายความเชื่อเรื่อง "กฎของจำนวนน้อย" ว่าผู้คนมักคาดหวังให้ผลลัพธ์ระยะสั้นสมดุลกันเอง ทั้งที่เหตุการณ์อิสระไม่มีกลไกชดเชยในรอบถัดไป',
      en: 'Tversky and Kahneman (1971) described the "belief in the law of small numbers," showing that people expect short sequences to self-correct even when trials are statistically independent.',
    },
    reference: {
      citation: {
        th: 'Tversky & Kahneman (1971), Belief in the law of small numbers, Psychological Bulletin 76, 105–110',
        en: 'Tversky & Kahneman (1971), Belief in the law of small numbers, Psychological Bulletin 76, 105–110',
      },
      url: 'https://doi.org/10.1037/h0031322',
    },
    whatToNotice: {
      th: 'แม้จะดูเฉพาะรอบที่เกิดหลังการแพ้ติดกัน 5 รอบ อัตราชนะในรอบถัดไปก็ยังคงเท่าเดิมตามความน่าจะเป็นทางทฤษฎี',
      en: 'Even when you look only at trials immediately following a 5-loss streak, the next-trial win rate stays at the same theoretical probability.',
    },
  },
  {
    topicId: 'loss-chasing',
    assetId: 'psychology-loss-chasing',
    order: 3,
    title: {
      th: 'การไล่ตามทุนคืน (Loss Chasing)',
      en: 'Loss Chasing',
    },
    summary: {
      th: 'การเพิ่มเงินเดิมพันเมื่อแพ้เพื่อหวังเอาทุนคืน ซึ่งขยายความเสี่ยงขาดทุนหนักโดยไม่ลดความได้เปรียบเจ้ามือ',
      en: 'Raising stakes after losses to recover money, which magnifies drawdown without changing the house edge.',
    },
    scenario: {
      th: 'หลังขาดทุนติดกัน หลายคนเลือกเพิ่มเดิมพันเป็นสองเท่าในรอบถัดไปเพราะหวังว่าชนะครั้งเดียวจะได้ทุนคืนทั้งหมด แต่เมื่อเจอช่วงแพ้ต่อเนื่อง ยอดเดิมพันจะโตเร็วมากจนกระทบทุนทั้งหมด',
      en: 'After losing several rounds, it is tempting to double the wager hoping one win will recover everything. When a losing run occurs, the stake grows rapidly and puts the entire balance at risk.',
    },
    researchIdea: {
      th: 'หน้านี้ธิบายแนวคิดทั่วไปเรื่องพฤติกรรมการไล่ตามทุนคืนและการเดินเงินแบบทบต้น โดยไม่ได้อ้างอิงงานวิจัยเฉพาะชิ้นใดชิ้นหนึ่ง การเปลี่ยนขนาดเดิมพันไม่สามารถเปลี่ยนความได้เปรียบของเจ้ามือได้',
      en: 'This page explains a general concept about loss chasing and doubling stakes rather than citing a single primary study. Changing wager size never changes the house edge.',
    },
    reference: null,
    whatToNotice: {
      th: 'การทบเงินไม่ได้เป็นกลยุทธ์เอาชนะเกม แม้ใช้ลำดับผลสุ่มชุดเดียวกันทุกประการ การทบเงินทำให้เดิมพันสูงสุดและช่วงขาดทุนลึก (Max Drawdown) เพิ่มขึ้นอย่างมาก',
      en: 'Doubling is not a winning strategy. Over the exact same sequence of outcomes, doubling dramatically increases peak stake size and maximum drawdown.',
    },
  },
  {
    topicId: 'illusion-of-control',
    assetId: 'psychology-illusion-of-control',
    order: 4,
    title: {
      th: 'ภาพลวงตาของการควบคุม (Illusion of Control)',
      en: 'Illusion of Control',
    },
    summary: {
      th: 'ความรู้สึกว่าการเลือกเลขเองหรือกดหยุดเองทำให้โอกาสชนะสูงกว่าการสุ่ม',
      en: 'Feeling that picking your own number or timing a button gives better odds than random chance.',
    },
    scenario: {
      th: 'ในเกมสลาก 2 ตัว หลายคนรู้สึกมั่นใจในเลขที่เลือกเอง เช่น วันเกิดหรือเลขที่คิดมาอย่างดี มากกว่าเลขที่ระบบสุ่มให้ ทั้งที่ทุกหมายเลขตั้งแต่ 00 ถึง 99 มีโอกาสออกเท่ากันคือ 1 ใน 100',
      en: 'In a 2-digit lottery, people often feel more confident in a personally chosen number than a random pick, even though every number from 00 to 99 has the exact same 1-in-100 chance.',
    },
    researchIdea: {
      th: 'Langer (1975) พบว่าเมื่อผู้เข้าร่วมได้เลือกด้วยตนเองในสถานการณ์ที่ขึ้นกับโชคล้วนๆ พวกเขามักประเมินโอกาสสำเร็จสูงเกินจริงและให้คุณค่ากับตั๋วที่เลือกเองมากกว่าตั๋วที่ได้รับสุ่ม',
      en: 'Langer (1975) demonstrated that when people make personal choices in purely chance-driven tasks, they overestimate their likelihood of success and value self-selected tickets more than randomly assigned ones.',
    },
    reference: {
      citation: {
        th: 'Langer (1975), The illusion of control, Journal of Personality and Social Psychology 32, 311–328',
        en: 'Langer (1975), The illusion of control, Journal of Personality and Social Psychology 32, 311–328',
      },
      url: 'https://doi.org/10.1037/0022-3514.32.2.311',
    },
    whatToNotice: {
      th: 'เมื่อทดสอบเป็นแสนงวด เลขที่คุณเลือกเองกับเลขที่ระบบสุ่มให้มีอัตราชนะและ RTP ใกล้เคียงกันมาก การเลือกเองไม่ได้เพิ่มความได้เปรียบใดๆ',
      en: 'Across 100,000 draws, your chosen number and a random number produce nearly identical hit counts and observed RTP. Personal choice adds zero advantage.',
    },
  },
  {
    topicId: 'sunk-cost',
    assetId: 'psychology-sunk-cost',
    order: 5,
    title: {
      th: 'ต้นทุนจม (Sunk Cost)',
      en: 'Sunk Cost',
    },
    summary: {
      th: 'การฝืนเล่นต่อเพราะเสียดายเงินที่เสียไปแล้ว ทั้งที่เงินในอดีตไม่เปลี่ยนโอกาสในอนาคต',
      en: 'Continuing to play because of money already lost, even though past losses do not change future odds.',
    },
    scenario: {
      th: 'ผู้เล่น ก. เหลือเครดิต 500 โดยก่อนหน้านี้ขาดทุนไปแล้ว 200 ส่วนผู้เล่น ข. เหลือเครดิต 500 เท่ากัน แต่ก่อนหน้านี้ขาดทุนไปแล้ว 2,000 ผู้เล่น ข. มักรู้สึกว่า "เสียไปเยอะแล้ว หยุดตอนนี้ไม่ได้"',
      en: 'Player A has 500 credits left after losing 200. Player B also has 500 credits left, but after losing 2,000. Player B often feels unable to stop because so much has already been spent.',
    },
    researchIdea: {
      th: 'Arkes และ Blumer (1985) แสดงให้เห็นว่าผู้คนมักทุ่มทรัพยากรเพิ่มในทางเลือกที่ขาดทุนไปแล้วเพื่อหลีกเลี่ยงความรู้สึกว่า "เสียเปล่า" แม้การตัดสินใจอย่างมีเหตุผลควรพิจารณาเฉพาะผลลัพธ์ในอนาคต',
      en: 'Arkes and Blumer (1985) showed that people tend to commit further resources to losing endeavors to avoid feeling that past spending was wasted, even though rational decisions depend only on future outcomes.',
    },
    reference: {
      citation: {
        th: 'Arkes & Blumer (1985), The psychology of sunk cost, Organizational Behavior and Human Decision Processes 35, 124–140',
        en: 'Arkes & Blumer (1985), The psychology of sunk cost, Organizational Behavior and Human Decision Processes 35, 124–140',
      },
      url: 'https://doi.org/10.1016/0749-5978(85)90049-4',
    },
    whatToNotice: {
      th: 'เกมไม่รับรู้ว่าคุณเคยเสียมามากน้อยแค่ไหน ค่าคาดหวัง (Expected Value) ของรอบถัดไปสำหรับทั้งสองคนเท่ากันทุกประการและยังคงติดลบ',
      en: 'The game does not know how much you previously lost. The expected value of future trials is identical for both players and remains negative.',
    },
  },
  {
    topicId: 'variable-rewards',
    assetId: 'psychology-variable-rewards',
    order: 6,
    title: {
      th: 'รางวัลที่ไม่สม่ำเสมอ (Variable Rewards)',
      en: 'Variable Rewards',
    },
    summary: {
      th: 'การจ่ายคืนแบบคาดเดาไม่ได้ดึงดูดความสนใจได้มากกว่าการจ่ายคงที่ แม้มูลค่ารวมจะเท่ากัน',
      en: 'Unpredictable payouts hold attention more strongly than steady ones, even when the total return is identical.',
    },
    scenario: {
      th: 'ลองเปรียบเทียบ 20 รอบที่คืนเครดิตเท่ากันทุกตา กับ 20 รอบที่ส่วนใหญ่จ่าย 0 แต่มีบางตาจ่ายคืนก้อนใหญ่กว่า แบบที่สองมักทำให้คนจดจ่อรอ "รอบถัดไป" มากกว่า แม้ยอดรวมสุทธิจะขาดทุนเท่ากันเป๊ะ',
      en: 'Compare 20 trials that return the same small amount each time against 20 trials where most pay 0 and a few pay larger amounts. The irregular pattern keeps attention hooked on the next spin even when the total net loss is identical.',
    },
    researchIdea: {
      th: 'หน้านี้ธิบายแนวคิดทั่วไปทางจิตวิทยาพฤติกรรมเรื่องตารางรางวัลแบบไม่แน่นอน (Variable-ratio schedule) โดยไม่ได้อ้างอิงงานวิจัยเฉพาะชิ้นใดชิ้นหนึ่ง ความไม่แน่นอนของจังหวะรางวัลช่วยยืดระยะเวลาการเล่นแม้ผลรวมจะติดลบ',
      en: 'This page explains a general behavioral psychology concept about variable reward schedules rather than citing a single primary study. Uncertainty in reward timing sustains engagement even when the cumulative total is negative.',
    },
    reference: null,
    whatToNotice: {
      th: 'ดูที่ยอดรวมสุทธิเสมอ อย่าดูเฉพาะแท่งกราฟที่พุ่งสูงเป็นบางรอบ เพราะรอบที่จ่าย 0 จำนวนมากมักกลบยอดเหล่านั้นจนหมด',
      en: 'Always look at the cumulative net total rather than isolated spikes; the many zero-payout trials offset the occasional larger returns.',
    },
  },
  {
    topicId: 'confirmation-bias',
    assetId: 'psychology-confirmation-bias',
    order: 7,
    title: {
      th: 'อคติการจดจำ (Confirmation Bias)',
      en: 'Confirmation Bias',
    },
    summary: {
      th: 'เรามักจำรอบที่ชนะได้ชัดกว่ารอบที่แพ้ ทำให้ประเมินภาพรวมของตัวเองสูงกว่าความเป็นจริง',
      en: 'Wins stand out in memory more vividly than small losses, leading people to overestimate their overall results.',
    },
    scenario: {
      th: 'หลังผ่านไป 15 รอบที่มีทั้งได้และเสีย หากไม่ได้จดบันทึกตัวเลขจริง หลายคนจะจำรอบที่จ่ายคืนเด่นๆ ได้แม่นยำกว่า แต่ลืมรอบที่เสียเล็กน้อยสะสมกันจนกลายเป็นขาดทุนสุทธิ',
      en: 'After 15 mixed trials without keeping written totals, standout winning rounds are easier to recall than repeated small losses that quietly add up to a net loss.',
    },
    researchIdea: {
      th: 'หน้านี้ธิบายแนวคิดทั่วไปเรื่องอคติการยืนยันและการจดจำแบบเลือกจำ (Confirmation bias) โดยไม่ได้อ้างอิงงานวิจัยเฉพาะชิ้นใดชิ้นหนึ่ง การบันทึกยอดสุทธิช่วยลดความคลาดเคลื่อนจากความทรงจำ',
      en: 'This page explains a general cognitive psychology concept about confirmation bias and selective recall rather than citing a single primary study. Tracking exact net totals counteracts memory distortion.',
    },
    reference: null,
    whatToNotice: {
      th: 'ความรู้สึกว่า "วันนี้ได้เยอะ" อาจสวนทางกับยอดสุทธิจริง การดูผลรวมทุกตาอย่างครบถ้วนคือวิธีเดียวที่เห็นภาพจริง',
      en: 'The feeling of being ahead can contradict the actual balance. Counting every single trial is the only reliable way to see the true net result.',
    },
  },
  {
    topicId: 'losses-disguised-as-wins',
    assetId: 'psychology-losses-as-wins',
    order: 8,
    title: {
      th: 'การแพ้ที่ถูกนำเสนอเหมือนชนะ (Losses Disguised as Wins)',
      en: 'Losses Disguised as Wins',
    },
    summary: {
      th: 'เมื่อเดิมพัน 10 แต่ได้คืน 5 ตัวเลข "จ่าย 5" อาจทำให้เข้าใจผิดว่าชนะ ทั้งที่จริงคือขาดทุนสุทธิ -5',
      en: 'Wagering 10 and receiving 5 back can look like a "win of 5," when it is actually a net loss of -5.',
    },
    scenario: {
      th: 'ในสล็อตมาตรฐาน เมื่อออก CHERRY 1 ตัวจากเดิมพัน 10 เครดิต ระบบจะคืน 5 เครดิต (0.5x) หากหน้าจอเน้นข้อความว่า "ได้ 5" ผู้เล่นอาจรู้สึกเหมือนชนะ ทั้งที่ยอดคงเหลือลดลง 5 เครดิต',
      en: 'In the standard slot, hitting 1 CHERRY on a 10-credit wager returns 5 credits (0.5x). If the screen highlights "Paid 5," it can feel like a win even though your balance dropped by 5.',
    },
    researchIdea: {
      th: 'Dixon และคณะ (2010) ศึกษา "Losses Disguised as Wins" (LDWs) และพบว่าเมื่อเกมนำเสนอการได้คืนบางส่วนด้วยสัญญาณเหมือนการชนะ ร่างกายและผู้เล่นตอบสนองคล้ายตอนชนะจริง ทำให้ประเมินจำนวนครั้งที่ชนะสูงเกินจริง',
      en: 'Dixon et al. (2010) studied "losses disguised as wins" (LDWs) and showed that when partial returns are framed like wins, players respond physiologically as if they won and overestimate how often they actually came out ahead.',
    },
    reference: {
      citation: {
        th: 'Dixon et al. (2010), Losses disguised as wins, Addiction 105, 1819–1824',
        en: 'Dixon et al. (2010), Losses disguised as wins, Addiction 105, 1819–1824',
      },
      url: 'https://doi.org/10.1111/j.1360-0443.2010.03050.x',
    },
    whatToNotice: {
      th: 'ลองสลับมุมมองระหว่าง "แสดงยอดจ่ายคืน" กับ "แสดงผลลัพธ์สุทธิ" จะเห็นได้ชัดว่ารอบที่ได้คืนน้อยกว่าเงินเดิมพันคือการขาดทุน ไม่ใช่การชนะ',
      en: 'Toggle between "Payout shown" and "Net shown" to see how partial returns are immediately revealed as net losses when framed honestly.',
    },
  },
  {
    topicId: 'advertising',
    assetId: 'psychology-advertising',
    order: 9,
    title: {
      th: 'โฆษณาและเงื่อนไขเทิร์นโอเวอร์ (Advertising & Turnover)',
      en: 'Advertising & Turnover Conditions',
    },
    summary: {
      th: 'ถอดรหัสเงื่อนไขยอดหมุนเวียน (Turnover) ในตัวอย่างสมมติ เพื่อดูว่าผลขาดทุนคาดหวังอาจสูงกว่าโบนัส',
      en: 'Decode hidden turnover requirements in a fictional example to see how expected loss can exceed the bonus.',
    },
    scenario: {
      th: 'ข้อเสนอโฆษณามักชูตัวเลขโบนัสขนาดใหญ่ไว้ด้านหน้า แต่เงื่อนไขสำคัญอย่าง "ต้องทำยอดหมุนเวียน 20 เท่า" มักอยู่ในตัวอักษรขนาดเล็ก ซึ่งหมายความว่าคุณต้องเดิมพันรวมเป็นเงินก้อนใหญ่มากก่อนจะถอนได้',
      en: 'Promotional ads highlight a large headline bonus while placing a "20x turnover requirement" in fine print. That condition requires wagering a massive cumulative amount before any withdrawal is allowed.',
    },
    researchIdea: {
      th: 'หน้านี้ธิบายแนวคิดทั่วไปเรื่องการอ่านเงื่อนไขยอดหมุนเวียนและค่าคาดหวังทางคณิตศาสตร์ โดยไม่ได้อ้างอิงงานวิจัยเฉพาะชิ้นใดชิ้นหนึ่ง ตัวอย่างด้านล่างเป็นสื่อสมมติเพื่อการศึกษาเท่านั้น ไม่ใช่โปรโมชันจริง',
      en: 'This page explains a general concept about turnover conditions and expected loss math rather than citing a single primary study. The example below is strictly a fictional teaching illustration, not a real promotion.',
    },
    reference: null,
    whatToNotice: {
      th: 'ความได้เปรียบเจ้ามือคิดจาก "ยอดเดิมพันสะสมทั้งหมด (Turnover)" ไม่ใช่ยอดฝากครั้งแรก ยิ่งต้องทำเทิร์นโอเวอร์สูง ผลขาดทุนคาดหวังยิ่งโตตามไปด้วย',
      en: 'The house edge applies to total cumulative turnover, not just the initial deposit. The higher the turnover multiplier, the larger the expected loss.',
    },
  },
] as const;

export function getPsychologyTopic(topicId: string | undefined): PsychologyTopic | undefined {
  if (!topicId) return undefined;
  return PSYCHOLOGY_TOPICS.find((t) => t.topicId === topicId);
}
