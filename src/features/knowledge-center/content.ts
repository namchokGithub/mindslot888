import type { PlaceholderAssetId } from '@/shared/constants/placeholders';
export type BilingualText = {
  readonly th: string;
  readonly en: string;
};

export type ReferenceId =
  | 'ukgc-rts-3'
  | 'ukgc-rts-7'
  | 'clark-2009'
  | 'dixon-2010'
  | 'langer-1975'
  | 'tversky-kahneman-1971'
  | 'arkes-blumer-1985';

export interface VerifiedReference {
  readonly id: ReferenceId;
  readonly citationTh: string;
  readonly citationEn: string;
  readonly topicTh: string;
  readonly topicEn: string;
  readonly url: string;
}

export interface RelatedLabLink {
  readonly to: string;
  readonly labelTh: string;
  readonly labelEn: string;
  readonly descriptionTh: string;
  readonly descriptionEn: string;
}

export interface ArticleSection {
  readonly heading: BilingualText;
  readonly paragraphs: readonly BilingualText[];
  readonly bullets?: readonly BilingualText[];
}

export type KnowledgeArticleSlug =
  | 'how-rtp-works'
  | 'why-the-house-wins'
  | 'luck-in-the-short-term'
  | 'how-to-read-a-pay-table'
  | 'what-a-fair-game-means'
  | 'harm-awareness-and-support';

export interface KnowledgeArticle {
  readonly slug: KnowledgeArticleSlug;
  readonly assetId: PlaceholderAssetId;
  readonly title: BilingualText;
  readonly summary: BilingualText;
  readonly placeholderLabel: BilingualText;
  readonly category: 'concept' | 'support';
  readonly keyTakeaway: BilingualText;
  readonly sections: readonly ArticleSection[];
  readonly referenceIds: readonly ReferenceId[];
  readonly isGeneralConcept: boolean;
  readonly showHelpBox: boolean;
  readonly relatedLabs: readonly RelatedLabLink[];
}

export interface GlossaryTerm {
  readonly id: string;
  readonly code?: string;
  readonly termTh: string;
  readonly termEn: string;
  readonly definitionTh: string;
  readonly definitionEn: string;
  readonly exampleTh: string;
  readonly exampleEn: string;
}

export interface MythAndFact {
  readonly id: string;
  readonly mythTh: string;
  readonly mythEn: string;
  readonly factTh: string;
  readonly factEn: string;
  readonly relatedPath: string;
  readonly relatedLabelTh: string;
  readonly relatedLabelEn: string;
}

export const VERIFIED_REFERENCES_BY_ID: Readonly<Record<ReferenceId, VerifiedReference>> = {
  'ukgc-rts-3': {
    id: 'ukgc-rts-3',
    citationTh: 'UK Gambling Commission — RTS 3: กติกาเกม คำอธิบายเกม และโอกาสในการชนะ',
    citationEn:
      'UK Gambling Commission — RTS 3: Rules, game descriptions and the likelihood of winning',
    topicTh: 'การเปิดเผยกติกา ตารางจ่ายรางวัล และอัตราผลตอบแทนตามทฤษฎี',
    topicEn: 'Disclosure of game rules, pay tables, and theoretical return to player',
    url: 'https://www.gamblingcommission.gov.uk/standards/remote-gambling-and-software-technical-standards/rts-3-rules-game-descriptions-and-the-likelihood-of-winning',
  },
  'ukgc-rts-7': {
    id: 'ukgc-rts-7',
    citationTh: 'UK Gambling Commission — RTS 7: การสร้างผลลัพธ์แบบสุ่ม',
    citationEn: 'UK Gambling Commission — RTS 7: Generation of random outcomes',
    topicTh: 'มาตรฐานตัวสร้างเลขสุ่ม (RNG) ความเป็นอิสระของแต่ละรอบ และการตรวจสอบความยุติธรรม',
    topicEn: 'Random number generator standards, round independence, and fairness testing',
    url: 'https://www.gamblingcommission.gov.uk/manual/remote-gambling-and-software-technical-standards/rts-7-generation-of-random-outcomes',
  },
  'clark-2009': {
    id: 'clark-2009',
    citationTh: 'Clark et al. (2009), การศึกษาภาวะเกือบชนะ (Near Misses), Neuron 61, 481-490',
    citationEn: 'Clark et al. (2009), Near misses, Neuron 61, 481-490',
    topicTh: 'ผลกระทบทางจิตวิทยาและสมองเมื่อผลลัพธ์ดูเหมือนเกือบชนะทั้งที่ขาดทุนเต็มจำนวน',
    topicEn: 'Psychological and neural response to near-miss outcomes that still pay zero',
    url: 'https://doi.org/10.1016/j.neuron.2008.12.031',
  },
  'dixon-2010': {
    id: 'dixon-2010',
    citationTh:
      'Dixon et al. (2010), การขาดทุนที่ดูเหมือนชนะ (Losses Disguised as Wins), Addiction 105, 1819-1824',
    citationEn: 'Dixon et al. (2010), Losses disguised as wins, Addiction 105, 1819-1824',
    topicTh: 'การได้เงินคืนบางส่วนที่น้อยกว่าเงินเดิมพัน ซึ่งแท้จริงคือการขาดทุนสุทธิ',
    topicEn: 'Partial returns smaller than the wager, which are net losses',
    url: 'https://doi.org/10.1111/j.1360-0443.2010.03050.x',
  },
  'langer-1975': {
    id: 'langer-1975',
    citationTh:
      'Langer (1975), ภาพลวงตาของการควบคุม (The Illusion of Control), Journal of Personality and Social Psychology 32, 311-328',
    citationEn:
      'Langer (1975), The illusion of control, Journal of Personality and Social Psychology 32, 311-328',
    topicTh: 'เหตุใดผู้เล่นจึงรู้สึกว่าการเลือกเลขหรือจังหวะกดช่วยเพิ่มโอกาสชนะในเกมสุ่ม',
    topicEn: 'Why choosing numbers or timing feels like it improves odds in random games',
    url: 'https://doi.org/10.1037/0022-3514.32.2.311',
  },
  'tversky-kahneman-1971': {
    id: 'tversky-kahneman-1971',
    citationTh:
      'Tversky & Kahneman (1971), ความเชื่อในกฎของจำนวนน้อย (Belief in the Law of Small Numbers), Psychological Bulletin 76, 105-110',
    citationEn:
      'Tversky and Kahneman (1971), Belief in the law of small numbers, Psychological Bulletin 76, 105-110',
    topicTh: 'เหตุใดคนเราจึงคาดหวังว่าผลลัพธ์ระยะสั้นจะสะท้อนค่าเฉลี่ยระยะยาวทันที',
    topicEn: 'Why people expect small samples to mirror long-run averages immediately',
    url: 'https://doi.org/10.1037/h0031322',
  },
  'arkes-blumer-1985': {
    id: 'arkes-blumer-1985',
    citationTh:
      'Arkes & Blumer (1985), จิตวิทยาของต้นทุนจม (The Psychology of Sunk Cost), Organizational Behavior and Human Decision Processes 35, 124-140',
    citationEn:
      'Arkes and Blumer (1985), The psychology of sunk cost, Organizational Behavior and Human Decision Processes 35, 124-140',
    topicTh: 'เหตุใดเงินและเวลาที่เสียไปแล้วจึงชักจูงให้เล่นต่อ ทั้งที่โอกาสในอนาคตไม่เปลี่ยน',
    topicEn: 'Why past losses pull people to keep going even though future odds are unchanged',
    url: 'https://doi.org/10.1016/0749-5978(85)90049-4',
  },
};

export const VERIFIED_REFERENCES: readonly VerifiedReference[] = [
  VERIFIED_REFERENCES_BY_ID['ukgc-rts-3'],
  VERIFIED_REFERENCES_BY_ID['ukgc-rts-7'],
  VERIFIED_REFERENCES_BY_ID['clark-2009'],
  VERIFIED_REFERENCES_BY_ID['dixon-2010'],
  VERIFIED_REFERENCES_BY_ID['langer-1975'],
  VERIFIED_REFERENCES_BY_ID['tversky-kahneman-1971'],
  VERIFIED_REFERENCES_BY_ID['arkes-blumer-1985'],
];

export const KNOWLEDGE_ARTICLES: readonly KnowledgeArticle[] = [
  {
    slug: 'how-rtp-works',
    assetId: 'article-rtp',
    title: {
      th: 'RTP ทำงานอย่างไร',
      en: 'How RTP works',
    },
    summary: {
      th: 'ทำความเข้าใจอัตราผลตอบแทนตามทฤษฎี (RTP) ว่าตัวเลขนี้คำนวณจากยอดหมุนเวียนระยะยาวอย่างไร และทำไมแต่ละรอบจึงไม่ได้คืนตามเปอร์เซ็นต์นั้น',
      en: 'Understand what Return to Player (RTP) actually measures over large volumes of wagers and why individual sessions vary widely.',
    },
    placeholderLabel: {
      th: 'บทความ: RTP ทำงานอย่างไร',
      en: 'Article: How RTP works',
    },
    category: 'concept',
    keyTakeaway: {
      th: 'RTP คือค่าเฉลี่ยระยะยาวของเงินที่คืนเทียบกับยอดเดิมพันทั้งหมด ไม่ใช่การรับประกันว่าจะได้คืนเท่าเดิมทุกครั้งที่เล่น',
      en: 'RTP is a long-run average of total returns divided by total wagers, not a guarantee for any single session.',
    },
    sections: [
      {
        heading: {
          th: 'RTP หมายถึงอะไร',
          en: 'What RTP means',
        },
        paragraphs: [
          {
            th: 'อัตราผลตอบแทนตามทฤษฎี หรือ Return to Player (RTP) คือสัดส่วนเฉลี่ยของเครดิตที่เกมจะจ่ายคืนให้ผู้เล่น เมื่อเทียบกับยอดเดิมพันทั้งหมดในช่วงจำนวนรอบที่มากพอ เช่น หากแบบจำลองมี RTP 95% หมายความว่าจากยอดเดิมพันสะสมทุก 100 เครดิต คาดว่าจะได้รับคืนเฉลี่ย 95 เครดิต และอีก 5 เครดิตคือความได้เปรียบของเจ้ามือ',
            en: 'Return to Player (RTP) is the theoretical average share of all wagered credits that a game pays back over a very large number of trials. If a model has a 95% RTP, then out of every 100 credits wagered in total, an average of 95 credits is returned and 5 credits remain as the house edge.',
          },
          {
            th: 'สิ่งที่มักเข้าใจคลาดเคลื่อนคือ RTP คิดจาก "ยอดหมุนเวียน" (Turnover) ไม่ใช่จากเงินตั้งต้นเพียงครั้งเดียว หากคุณมี 1,000 เครดิต แล้วนำเครดิตที่ได้คืนกลับมาเดิมพันซ้ำจนมียอดเดิมพันสะสม 10,000 เครดิต ค่าความคาดหมายของการขาดทุนจะคิดจาก 10,000 เครดิตนั้น',
            en: 'A common point of confusion is that RTP applies to total turnover, not just the starting balance. If you begin with 1,000 credits and keep re-wagering returned credits until total wagers reach 10,000 credits, the expected loss applies to the full 10,000 credits.',
          },
        ],
      },
      {
        heading: {
          th: 'ทำไมการเล่นระยะสั้นจึงไม่ตรงกับ RTP',
          en: 'Why short sessions rarely match RTP',
        },
        paragraphs: [
          {
            th: 'ในการทดลอง 20 หรือ 100 รอบ ผลลัพธ์จริงอาจสูงกว่าหรือต่ำกว่า RTP ตามทฤษฎีได้มาก เพราะรางวัลบางรายการมีตัวคูณสูงแต่เกิดได้ยาก ขณะที่หลายรอบจ่าย 0 หรือจ่ายคืนน้อยกว่าเงินเดิมพัน',
            en: 'Over 20 or 100 trials, observed RTP can sit far above or below the theoretical figure. Some outcomes have large multipliers that occur rarely, while many rounds return zero or less than the wager.',
          },
          {
            th: 'เมื่อจำนวนรอบเพิ่มขึ้นเป็นหมื่นหรือล้านรอบ อัตราผลตอบแทนที่สังเกตได้จะค่อยๆ เคลื่อนเข้าใกล้ RTP ตามทฤษฎี ขณะที่ยอดขาดทุนสุทธิโดยเฉลี่ยจะค่อยๆ เพิ่มขึ้นตามยอดเดิมพันสะสม',
            en: 'As the number of trials grows into tens of thousands or millions, observed RTP gradually settles closer to the theoretical RTP while the expected total net loss grows with total amount wagered.',
          },
        ],
      },
      {
        heading: {
          th: 'วิธีดูค่า RTP อย่างถูกต้อง',
          en: 'How to read an RTP number',
        },
        paragraphs: [
          {
            th: 'เมื่อเห็นค่า RTP ของเกมใดก็ตาม ลองนำ 100% ลบด้วย RTP เพื่อดูความได้เปรียบของเจ้ามือทันที เช่น RTP 95.09% หมายถึงความได้เปรียบของเจ้ามือประมาณ 4.91% ต่อทุกหน่วยที่วางเดิมพัน',
            en: 'Whenever you see an RTP percentage, subtract it from 100% to see the house edge right away. For example, a 95.09% RTP corresponds to a house edge of about 4.91% on every unit wagered.',
          },
        ],
        bullets: [
          {
            th: 'RTP ต่ำกว่า 100% เสมอในเกมพนันทั่วไป จึงมีค่าคาดหมายเป็นลบสำหรับผู้เล่นในระยะยาว',
            en: 'Standard gambling games set RTP below 100%, creating a negative expected value over the long run.',
          },
          {
            th: 'เกมที่มี RTP สูงกว่าอาจยังผันผวนสูง ทำให้ยอดเครดิตหมดลงเร็วในระยะสั้นได้',
            en: 'A higher RTP game can still have high volatility, causing a balance to deplete quickly in the short term.',
          },
        ],
      },
    ],
    referenceIds: ['ukgc-rts-3'],
    isGeneralConcept: true,
    showHelpBox: false,
    relatedLabs: [
      {
        to: '/lab/behind/slot',
        labelTh: 'ดูเบื้องหลังเกมสล็อต',
        labelEn: 'Inspect Behind the Game (Slot)',
        descriptionTh: 'ดูการคำนวณ RTP จากตารางจ่ายรางวัลจริงของแบบจำลอง',
        descriptionEn: 'See how RTP is summed directly from the model pay table',
      },
      {
        to: '/lab/long-term',
        labelTh: 'จำลองระยะยาว',
        labelEn: 'Long-term simulation',
        descriptionTh: 'เปรียบเทียบ 100 ถึง 1,000,000 รอบ เพื่อดู RTP ที่ลู่เข้าหาค่าทฤษฎี',
        descriptionEn: 'Compare 100 to 1,000,000 trials and watch observed RTP converge',
      },
    ],
  },
  {
    slug: 'why-the-house-wins',
    assetId: 'article-house-edge',
    title: {
      th: 'ทำไมเจ้ามือจึงได้เปรียบในระยะยาว',
      en: 'Why the house wins',
    },
    summary: {
      th: 'ความได้เปรียบของเจ้ามือไม่ได้ต้องอาศัยการโกง แต่ถูกออกแบบไว้ในกติกา อัตราจ่าย และความน่าจะเป็นตั้งแต่ต้น',
      en: 'The house advantage does not require rigging. It is built directly into the rules, probabilities, and payout structure.',
    },
    placeholderLabel: {
      th: 'บทความ: ทำไมเจ้ามือจึงได้เปรียบ',
      en: 'Article: Why the house wins',
    },
    category: 'concept',
    keyTakeaway: {
      th: 'แม้เกมจะสุ่มอย่างยุติธรรมเต็มร้อย โครงสร้างอัตราจ่ายที่ต่ำกว่าความน่าจะเป็นจริงทำให้เจ้ามือมีกำไรคาดหมายเป็นบวกเสมอเมื่อมียอดเล่นจำนวนมาก',
      en: 'Even when a game is completely fair and random, payouts set below true odds give the house a positive expected profit over large volume.',
    },
    sections: [
      {
        heading: {
          th: 'แยกความได้เปรียบทางคณิตศาสตร์ออกจากการโกง',
          en: 'Separating mathematical edge from cheating',
        },
        paragraphs: [
          {
            th: 'หลายคนคิดว่าการเสียเงินเกิดจากระบบโกงเท่านั้น แต่ในความเป็นจริง เกมที่สุ่มอย่างโปร่งใสและตรงตามกติกาทุกประการก็ยังทำให้ผู้เล่นขาดทุนเฉลี่ยในระยะยาวได้ เพราะอัตราจ่ายถูกกำหนดให้ต่ำกว่าอัตราต่อรองที่แท้จริงเล็กน้อย',
            en: 'Many people assume losses only happen when a system is rigged. In reality, a transparent game that follows its stated probabilities still produces an average loss for players because payouts are slightly lower than the true odds.',
          },
          {
            th: 'ตัวอย่างที่เห็นชัดคือหวยเลขท้าย 2 ตัว มีเลขที่เป็นไปได้ 100 หมายเลข (00 ถึง 99) หากจ่ายอย่างเท่าเทียมจริงต้องจ่าย 100 เท่า แต่หากกติกาจ่าย 70 เท่า ส่วนต่าง 30% นั้นคือความได้เปรียบของเจ้ามือโดยไม่ต้องปรับเปลี่ยนผลสุ่มใดๆ',
            en: 'A simple example is a two-digit number draw with 100 possible outcomes (00 to 99). A break-even payout would be 100x. When the rule pays 70x instead, the 30% gap is the house edge—without needing to alter a single draw.',
          },
        ],
      },
      {
        heading: {
          th: 'บทบาทของจำนวนผู้เล่นและยอดหมุนเวียน',
          en: 'The role of player volume and turnover',
        },
        paragraphs: [
          {
            th: 'ผู้เล่นหนึ่งคนอาจโชคดีได้กำไรในคืนหนึ่ง แต่เจ้ามือไม่ได้เผชิญหน้ากับผู้เล่นเพียงคนเดียว เจ้ามือรับยอดเดิมพันจากผู้เล่นจำนวนมากและจำนวนรอบมหาศาล เมื่อรวมผลของทุกคนเข้าด้วยกัน ความผันผวนเฉพาะบุคคลจะหักล้างกัน จนเหลือเป็นกำไรเฉลี่ยตามความได้เปรียบของเจ้ามือ',
            en: 'An individual player can finish ahead on a lucky evening, but the operator faces thousands of players and millions of rounds. Across that total volume, individual swings average out and total house profit tracks the house edge.',
          },
        ],
      },
      {
        heading: {
          th: 'การได้คืนบางส่วนก็ยังเป็นการขาดทุน',
          en: 'Partial returns are still net losses',
        },
        paragraphs: [
          {
            th: 'ในหลายเกม เมื่อวางเดิมพัน 10 เครดิตแล้วได้คืน 5 เครดิต ผลลัพธ์สุทธิคือขาดทุน 5 เครดิต ไม่ใช่การชนะ การมองผลลัพธ์เป็นยอดสุทธิช่วยให้เห็นภาพจริงได้ชัดขึ้นว่ายอดเครดิตลดลงอย่างไรในแต่ละรอบ',
            en: 'When you wager 10 credits and receive 5 credits back, the net result is a loss of 5 credits, not a win. Looking at every outcome as a net amount makes it much easier to see how the balance actually changes.',
          },
        ],
      },
    ],
    referenceIds: [],
    isGeneralConcept: true,
    showHelpBox: false,
    relatedLabs: [
      {
        to: '/lab/population',
        labelTh: 'จำลองประชากรผู้เล่น',
        labelEn: 'Population simulation',
        descriptionTh: 'ดูผลลัพธ์ของผู้เล่น 100 ถึง 10,000 คนพร้อมกัน และกำไรรวมของเจ้ามือ',
        descriptionEn: 'See 100 to 10,000 players at once alongside total house profit',
      },
      {
        to: '/lab/impact',
        labelTh: 'ผลกระทบด้านเงินและเวลา',
        labelEn: 'Financial and time impact',
        descriptionTh: 'ประเมินยอดหมุนเวียนและค่าคาดหมายของการขาดทุนในระยะรายเดือนและรายปี',
        descriptionEn: 'Estimate turnover and expected loss across months and years',
      },
    ],
  },
  {
    slug: 'luck-in-the-short-term',
    assetId: 'article-short-term-luck',
    title: {
      th: 'โชคในระยะสั้นกับค่าเฉลี่ยระยะยาว',
      en: 'Luck in the short term',
    },
    summary: {
      th: 'ทำไมบางคนจึงได้กำไรในช่วงแรก และทำไมผลลัพธ์ระยะสั้นจึงไม่สามารถใช้ยืนยันได้ว่าเกมหรือวิธีเล่นใดทำกำไรได้จริง',
      en: 'Why some players finish ahead early on, and why short-term results cannot prove that a game or method is profitable.',
    },
    placeholderLabel: {
      th: 'บทความ: โชคในระยะสั้น',
      en: 'Article: Luck in the short term',
    },
    category: 'concept',
    keyTakeaway: {
      th: 'ความแปรปรวนทำให้เกิดผู้ชนะในระยะสั้นได้เสมอ แต่ยิ่งเล่นนานขึ้น โอกาสที่ยอดรวมจะอยู่ฝั่งขาดทุนยิ่งเพิ่มขึ้น',
      en: 'Variance always creates short-term winners, yet the longer play continues, the more likely the cumulative total is negative.',
    },
    sections: [
      {
        heading: {
          th: 'ความสุ่มไม่ได้กระจายสม่ำเสมอในช่วงสั้นๆ',
          en: 'Randomness does not smooth out in small samples',
        },
        paragraphs: [
          {
            th: 'งานวิจัยของ Tversky และ Kahneman (1971) ชี้ให้เห็นว่าคนเรามักคาดหวังให้ตัวอย่างขนาดเล็กสะท้อนค่าเฉลี่ยระยะยาวทันที แต่ในความจริง การทดลองเพียงไม่กี่สิบรอบสามารถเกิดการชนะติดกันหรือแพ้ติดกันได้ตามธรรมชาติของความสุ่ม',
            en: 'Research by Tversky and Kahneman (1971) showed that people often expect small samples to behave like large ones. In reality, a few dozen random trials can easily contain clusters of gains or losses purely by chance.',
          },
        ],
      },
      {
        heading: {
          th: 'เหตุใดเราจึงมักได้ยินเรื่องคนที่ได้กำไร',
          en: 'Why winning stories are more visible',
        },
        paragraphs: [
          {
            th: 'หากมีผู้เล่น 1,000 คนทดลองเล่นเกมเดียวกันคนละไม่กี่ร้อยรอบ จะมีกลุ่มหนึ่งที่จบลงด้วยกำไรสุทธิจากโชคในระยะสั้น เรื่องราวของคนที่ได้กำไรมักถูกเล่าต่อมากกว่าเรื่องของคนส่วนใหญ่ที่ขาดทุน ทำให้ภาพรวมดูเหมือนชนะได้ง่ายกว่าความจริง',
            en: 'If 1,000 people run a few hundred rounds of the same game, a share of them will finish ahead by chance. Stories from that group are shared far more often than quiet losses, making winning look more common than the math supports.',
          },
        ],
      },
      {
        heading: {
          th: 'สิ่งที่เกิดขึ้นเมื่อจำนวนรอบเพิ่มขึ้น',
          en: 'What happens as trial count grows',
        },
        paragraphs: [
          {
            th: 'การได้กำไรในช่วง 50 รอบแรกไม่ได้เปลี่ยนความน่าจะเป็นของรอบที่ 51 แต่ละรอบยังคงเป็นอิสระจากกันและมีค่าคาดหมายติดลบเท่าเดิม เมื่อจำนวนรอบเพิ่มขึ้นมากพอ ความได้เปรียบของเจ้ามือจะค่อยๆ ชัดเจนกว่าความผันผวนของโชค',
            en: 'Finishing ahead after 50 rounds does not change the odds of round 51. Each round remains independent with the same negative expected value. Over enough trials, the house edge outweighs short-term luck.',
          },
        ],
      },
    ],
    referenceIds: ['tversky-kahneman-1971'],
    isGeneralConcept: true,
    showHelpBox: false,
    relatedLabs: [
      {
        to: '/lab/slot',
        labelTh: 'ห้องทดลองสล็อต',
        labelEn: 'Slot Simulation Lab',
        descriptionTh: 'จำลอง 100 รอบ แล้วเทียบกับ 1,000,000 รอบด้วย seed เดียวกัน',
        descriptionEn:
          'Simulate 100 trials, then compare them with 1,000,000 trials from the same seed',
      },
      {
        to: '/lab/population',
        labelTh: 'จำลองประชากรผู้เล่น',
        labelEn: 'Population simulation',
        descriptionTh: 'ดูสัดส่วนคนที่จบด้วยกำไรและคนที่ขาดทุนในกลุ่มผู้เล่นจำลอง',
        descriptionEn: 'See the share of simulated players who finish ahead versus behind',
      },
    ],
  },
  {
    slug: 'how-to-read-a-pay-table',
    assetId: 'article-pay-table',
    title: {
      th: 'วิธีอ่านตารางจ่ายรางวัล',
      en: 'How to read a pay table',
    },
    summary: {
      th: 'ตัวคูณรางวัลเพียงอย่างเดียวบอกไม่ได้ว่าเกมคุ้มค่าหรือไม่ ต้องดูควบคู่กับความน่าจะเป็นของแต่ละผลลัพธ์เสมอ',
      en: 'Payout multipliers alone never tell the full story. Each multiplier has to be read alongside its probability.',
    },
    placeholderLabel: {
      th: 'บทความ: วิธีอ่านตารางจ่ายรางวัล',
      en: 'Article: How to read a pay table',
    },
    category: 'concept',
    keyTakeaway: {
      th: 'นำความน่าจะเป็นของแต่ละรางวัลคูณกับตัวคูณจ่าย แล้วรวมทุกแถวเข้าด้วยกัน จะได้ค่า RTP ตามทฤษฎีของเกมนั้น',
      en: 'Multiply each outcome probability by its payout multiplier and add all rows together to get the exact theoretical RTP.',
    },
    sections: [
      {
        heading: {
          th: 'ดูมากกว่าตัวเลขรางวัลใหญ่',
          en: 'Look past the headline multiplier',
        },
        paragraphs: [
          {
            th: 'ตารางจ่ายรางวัลมักแสดงตัวคูณสูงสุดไว้อย่างเด่นชัด เช่น 100 เท่า หรือ 500 เท่า แต่ถ้าไม่ทราบว่าผลลัพธ์นั้นมีโอกาสเกิดขึ้นกี่ครั้งในหนึ่งแสนรอบ ตัวเลขตัวคูณก็ยังไม่สามารถบอกได้ว่าผลตอบแทนเฉลี่ยเป็นเท่าไร',
            en: 'Pay tables often highlight the largest multiplier, such as 100x or 500x. Without knowing how rarely that outcome occurs, the multiplier alone does not tell you what the game returns on average.',
          },
        ],
      },
      {
        heading: {
          th: 'สูตรพื้นฐาน: ความน่าจะเป็น × ตัวคูณ',
          en: 'The basic calculation: probability × multiplier',
        },
        paragraphs: [
          {
            th: 'แต่ละแถวในตารางจ่ายรางวัลมีส่วนแบ่งต่อ RTP เท่ากับ (ความน่าจะเป็นของผลลัพธ์นั้น) คูณด้วย (ตัวคูณที่จ่ายคืน) เมื่อนำทุกแถวมารวมกันจะได้ค่า RTP ตามทฤษฎีทั้งหมดของเกม',
            en: 'Every row in a pay table contributes (probability of that outcome) × (payout multiplier) to the RTP. Adding the contributions of every paying outcome yields the game’s exact theoretical RTP.',
          },
        ],
        bullets: [
          {
            th: 'หากตัวคูณน้อยกว่า 1 เท่า (เช่น 0.5 เท่า) นั่นคือการได้คืนบางส่วน แต่ยังขาดทุนสุทธิ',
            en: 'Any multiplier below 1x (such as 0.5x) is a partial return and still a net loss.',
          },
          {
            th: 'หากตัวคูณเท่ากับ 1 เท่า คือเสมอตัว ไม่ได้กำไรและไม่ขาดทุน',
            en: 'A multiplier of exactly 1x is break-even—no gain and no loss.',
          },
          {
            th: 'เฉพาะตัวคูณที่มากกว่า 1 เท่า จึงจะให้กำไรสุทธิในรอบนั้น',
            en: 'Only multipliers strictly greater than 1x produce a net gain on that trial.',
          },
        ],
      },
      {
        heading: {
          th: 'ความถี่รางวัลกับความผันผวน',
          en: 'Hit frequency and volatility',
        },
        paragraphs: [
          {
            th: 'สองเกมอาจมี RTP ใกล้เคียงกัน แต่ตารางจ่ายต่างกันมาก เกมหนึ่งอาจจ่ายรางวัลเล็กบ่อยครั้ง (ความถี่สูง ความผันผวนต่ำกว่า) ขณะที่อีกเกมจ่ายน้อยครั้งแต่มีรางวัลใหญ่ (ความถี่ต่ำ ความผันผวนสูง) ทั้งสองแบบยังคงมีความได้เปรียบของเจ้ามือตาม RTP เช่นเดิม',
            en: 'Two games can share a similar RTP while behaving very differently. One may pay small returns often (higher hit frequency, lower volatility), while another pays rarely with larger prizes (lower hit frequency, higher volatility). Both still carry the house edge implied by their RTP.',
          },
        ],
      },
    ],
    referenceIds: ['ukgc-rts-3'],
    isGeneralConcept: true,
    showHelpBox: false,
    relatedLabs: [
      {
        to: '/lab/behind/slot',
        labelTh: 'ตารางจ่ายรางวัลสล็อต',
        labelEn: 'Slot pay table breakdown',
        descriptionTh: 'สำรวจความน่าจะเป็นและส่วนแบ่ง RTP ของแต่ละสัญลักษณ์',
        descriptionEn: 'Explore each symbol’s probability and RTP contribution',
      },
      {
        to: '/lab/behind/lottery',
        labelTh: 'ตารางจ่ายรางวัลหวยจำลอง',
        labelEn: 'Lottery pay table breakdown',
        descriptionTh: 'เปรียบเทียบอัตราจ่ายและ RTP ของแต่ละรูปแบบการแทง',
        descriptionEn: 'Compare payout multipliers and RTP across lottery bet types',
      },
    ],
  },
  {
    slug: 'what-a-fair-game-means',
    assetId: 'article-fair-game',
    title: {
      th: 'เกมที่ยุติธรรมหมายถึงอะไร',
      en: 'What a fair game means',
    },
    summary: {
      th: 'ในมาตรฐานการกำกับดูแล "ยุติธรรม" หมายถึงผลลัพธ์ตรงตามกติกาที่ประกาศและสุ่มอย่างเป็นอิสระ ไม่ได้หมายถึงผู้เล่นมีโอกาสเท่ากับเจ้ามือ',
      en: 'In technical standards, "fair" means outcomes match the declared rules and random process—not that the player and house have equal odds.',
    },
    placeholderLabel: {
      th: 'บทความ: เกมที่ยุติธรรมคืออะไร',
      en: 'Article: What a fair game means',
    },
    category: 'concept',
    keyTakeaway: {
      th: 'เกมที่ยุติธรรมคือเกมที่สุ่มอิสระและจ่ายตรงตามกติกาที่เปิดเผย แต่ยังคงมีความได้เปรียบของเจ้ามือ และผู้เล่นทั่วไปไม่สามารถแยกเกมยุติธรรมออกจากเกมที่ถูกบิดเบือนได้ง่ายนักจากจำนวนรอบน้อยๆ',
      en: 'A fair game generates independent random outcomes matching its published rules, yet still has a house edge—and small samples rarely reveal whether a game is altered.',
    },
    sections: [
      {
        heading: {
          th: 'นิยามของความยุติธรรมในทางเทคนิค',
          en: 'Technical meaning of fairness',
        },
        paragraphs: [
          {
            th: 'ตามมาตรฐานทางเทคนิค เช่น RTS 3 และ RTS 7 ของ UK Gambling Commission เกมที่ยุติธรรมต้องเปิดเผยกติกาและโอกาสชนะอย่างชัดเจน และสร้างผลลัพธ์จากตัวสร้างเลขสุ่ม (RNG) ที่เป็นอิสระในแต่ละรอบ ไม่ปรับเปลี่ยนตามพฤติกรรมหรือยอดได้เสียที่ผ่านมาของผู้เล่น',
            en: 'Under technical standards such as the UK Gambling Commission’s RTS 3 and RTS 7, a fair game clearly discloses its rules and probabilities and generates each outcome independently using a tested RNG, without adapting to a player’s past wins, losses, or behavior.',
          },
        ],
      },
      {
        heading: {
          th: 'ยุติธรรมไม่ได้แปลว่าโอกาส 50/50',
          en: 'Fair does not mean 50/50',
        },
        paragraphs: [
          {
            th: 'เกมที่ยุติธรรมตามกติกายังคงมี RTP ต่ำกว่า 100% ได้ ความยุติธรรมหมายถึง "ได้ผลลัพธ์ตรงตามที่ประกาศไว้" ไม่ใช่ "ผู้เล่นมีโอกาสได้กำไรระยะยาวเท่ากับเจ้ามือ"',
            en: 'A game can be completely fair to its rules and still have an RTP below 100%. Fairness means the game behaves as declared, not that player and operator share equal expected value.',
          },
        ],
      },
      {
        heading: {
          th: 'ข้อจำกัดของการสังเกตด้วยตัวเอง',
          en: 'Limits of personal observation',
        },
        paragraphs: [
          {
            th: 'แม้แต่การทดสอบทางสถิติก็ต้องการจำนวนรอบสูงมากจึงจะเริ่มแยกความผิดปกติเล็กน้อยออกได้ ในการเล่นจริงเพียงไม่กี่สิบหรือหลายร้อยรอบ ผลที่ดูผิดปกติอาจเกิดจากความสุ่มได้เช่นกัน ดังนั้นความผิดปกติทางสถิติเพียงอย่างเดียวจึงไม่ถือเป็นหลักฐานพิสูจน์การโกง และในทางกลับกัน การชนะในช่วงสั้นก็ไม่ได้ยืนยันว่าระบบโปร่งใส',
            en: 'Even formal statistical tests need large sample sizes to detect subtle changes. Over dozens or hundreds of rounds, unusual streaks can happen in a fair game, so an anomaly alone does not prove cheating—and short-term wins do not verify transparency either.',
          },
        ],
      },
    ],
    referenceIds: ['ukgc-rts-3', 'ukgc-rts-7'],
    isGeneralConcept: false,
    showHelpBox: false,
    relatedLabs: [
      {
        to: '/lab/fairness',
        labelTh: 'ห้องทดลองความยุติธรรม',
        labelEn: 'Fairness Lab',
        descriptionTh: 'เปรียบเทียบสถานการณ์สมมติระหว่างเกมตรงตามกติกากับเกมที่ถูกปรับเปลี่ยน',
        descriptionEn: 'Compare a fair control against hypothetical altered scenarios',
      },
      {
        to: '/lab/behind/slot',
        labelTh: 'ดูการทำงานของ RNG',
        labelEn: 'See how RNG works',
        descriptionTh: 'ทดสอบการสุ่มด้วยเมล็ดสุ่ม (seed) ที่ทำซ้ำได้',
        descriptionEn: 'Test deterministic seeded draws in Behind the Game',
      },
    ],
  },
  {
    slug: 'harm-awareness-and-support',
    assetId: 'article-support',
    title: {
      th: 'การตระหนักรู้ผลกระทบและช่องทางขอความช่วยเหลือ',
      en: 'Harm awareness and support',
    },
    summary: {
      th: 'สัญญาณที่ควรสังเกตในภาษาที่ไม่ตัดสิน แนวทางการพูดคุยกับคนในครอบครัว และช่องทางติดต่อขอคำปรึกษาในประเทศไทย',
      en: 'Non-judgmental warning signs to notice, calm ways to talk with a family member, and support resources in Thailand.',
    },
    placeholderLabel: {
      th: 'บทความ: การตระหนักรู้และขอความช่วยเหลือ',
      en: 'Article: Harm awareness and support',
    },
    category: 'support',
    keyTakeaway: {
      th: 'ปัญหาจากการพนันเกิดขึ้นได้กับทุกคนและสามารถพูดคุยขอความช่วยเหลือได้โดยไม่ต้องรอให้ถึงจุดวิกฤต',
      en: 'Gambling-related harm can affect anyone, and reaching out for support is helpful at any stage—not only in a crisis.',
    },
    sections: [
      {
        heading: {
          th: 'สัญญาณที่ควรสังเกต (โดยไม่กล่าวโทษ)',
          en: 'Signs worth noticing (without blame)',
        },
        paragraphs: [
          {
            th: 'การสังเกตผลกระทบตั้งแต่เนิ่นๆ ช่วยให้รับมือได้ง่ายขึ้น สัญญาณต่อไปนี้ไม่ได้มีไว้เพื่อตีตราใคร แต่ใช้เป็นจุดเริ่มต้นในการทบทวนว่าการใช้เงินและเวลากำลังส่งผลต่อชีวิตประจำวันหรือไม่',
            en: 'Noticing patterns early makes them easier to address. The points below are not labels or judgments; they are practical cues to pause and check how money and time are being affected.',
          },
        ],
        bullets: [
          {
            th: 'ใช้เงินหรือเวลามากกว่าที่ตั้งใจไว้บ่อยครั้ง หรือรู้สึกอยากเล่นต่อเพื่อเอาส่วนที่เสียไปคืน',
            en: 'Regularly spending more money or time than planned, or feeling pulled to keep playing to recover losses.',
          },
          {
            th: 'เริ่มใช้เงินที่กันไว้สำหรับค่าใช้จ่ายจำเป็น หรือต้องหยิบยืมเพื่อมาหมุนเวียน',
            en: 'Dipping into money meant for everyday expenses, or borrowing to cover gaps.',
          },
          {
            th: 'รู้สึกกระวนกระวาย นอนไม่หลับ หรือเครียดเมื่อคิดถึงยอดได้เสียหรือเมื่อหยุดพัก',
            en: 'Feeling restless, stressed, or losing sleep over results or when taking a break.',
          },
          {
            th: 'รู้สึกต้องปกปิดเวลาเล่นหรือยอดเงินที่ใช้จากคนใกล้ชิด',
            en: 'Feeling the need to hide time spent or amounts spent from people close to you.',
          },
        ],
      },
      {
        heading: {
          th: 'แนวทางการพูดคุยกับคนในครอบครัวหรือคนใกล้ชิด',
          en: 'How to talk with a family member or someone close',
        },
        paragraphs: [
          {
            th: 'หากคุณเป็นห่วงคนใกล้ชิด การเริ่มต้นบทสนทนาด้วยความสงบและรับฟังมักช่วยให้เปิดใจได้มากกว่าการตำหนิหรือบังคับ',
            en: 'If you are concerned about someone close to you, starting with calm listening is usually more helpful than criticism or pressure.',
          },
        ],
        bullets: [
          {
            th: 'เลือกเวลาที่ทั้งสองฝ่ายสงบ ไม่พูดคุยในขณะที่เพิ่งเกิดความเครียดหรือทะเลาะกัน',
            en: 'Choose a calm moment rather than bringing it up during an argument or right after a stressful event.',
          },
          {
            th: 'ใช้ภาษาที่เล่าถึงความเป็นห่วงของตัวเอง เช่น "เราเป็นห่วงเรื่องความเครียดและค่าใช้จ่ายช่วงนี้" แทนการกล่าวหา',
            en: 'Speak from care using "I" statements—such as sharing concern about stress or finances—instead of blame.',
          },
          {
            th: 'รับฟังมุมมองของอีกฝ่ายก่อน และถามว่าอยากให้ช่วยอะไรได้บ้าง เช่น ช่วยวางแผนค่าใช้จ่ายหรือติดต่อผู้เชี่ยวชาญด้วยกัน',
            en: 'Listen first, and ask what practical support would help—such as reviewing a budget together or calling a helpline.',
          },
          {
            th: 'ดูแลขอบเขตทางการเงินและสุขภาพใจของตัวคุณเองด้วย คุณสามารถโทรปรึกษาสายด่วนในฐานะคนในครอบครัวได้เช่นกัน',
            en: 'Protect your own financial boundaries and well-being too. Family members can call support lines for guidance as well.',
          },
        ],
      },
      {
        heading: {
          th: 'ก้าวเล็กๆ ที่เริ่มทำได้ทันที',
          en: 'Small practical steps you can take right away',
        },
        paragraphs: [
          {
            th: 'หากต้องการพักหรือทบทวน ลองจดบันทึกยอดเงินและเวลาที่ใช้จริงในหนึ่งสัปดาห์ ตั้งงบค่าใช้จ่ายจำเป็นแยกบัญชีไว้ชัดเจน และพูดคุยกับคนที่ไว้ใจหรือผู้ให้คำปรึกษาที่เป็นกลาง',
            en: 'If you want to pause and reassess, try tracking actual money and time spent over one week, separating essential living expenses, and talking with someone you trust or a neutral counselor.',
          },
        ],
      },
    ],
    referenceIds: [],
    isGeneralConcept: true,
    showHelpBox: true,
    relatedLabs: [
      {
        to: '/lab/impact',
        labelTh: 'คำนวณผลกระทบด้านเงินและเวลา',
        labelEn: 'Financial and time impact',
        descriptionTh: 'เห็นภาพรวมของค่าใช้จ่ายและเวลาสะสมต่อเดือนและต่อปีจากข้อมูลของคุณเอง',
        descriptionEn: 'Estimate monthly and yearly money and time totals from your own inputs',
      },
      {
        to: '/lab/slot',
        labelTh: 'ห้องทดลองสล็อต (เครดิตจำลอง)',
        labelEn: 'Slot Simulation Lab (virtual credits)',
        descriptionTh: 'สังเกตกลไกของเกมโดยไม่ใช้เงินจริง',
        descriptionEn: 'Observe game mechanics safely without real money',
      },
    ],
  },
];

export function getArticleBySlug(slug: string | undefined): KnowledgeArticle | undefined {
  if (!slug) return undefined;
  return KNOWLEDGE_ARTICLES.find((article) => article.slug === slug);
}

export const GLOSSARY_TERMS: readonly GlossaryTerm[] = [
  {
    id: 'rng',
    code: 'RNG',
    termTh: 'ตัวสร้างเลขสุ่ม (RNG)',
    termEn: 'Random Number Generator (RNG)',
    definitionTh: 'อัลกอริทึมที่สร้างผลลัพธ์สุ่มในแต่ละรอบอย่างเป็นอิสระ โดยรอบก่อนหน้าไม่มีผลต่อรอบถัดไป',
    definitionEn:
      'An algorithm that produces independent random outcomes for each round, unaffected by previous rounds.',
    exampleTh: 'การหมุนสล็อตแต่ละครั้งสุ่มสัญลักษณ์ใหม่ทั้งหมด แม้รอบก่อนหน้าจะเพิ่งแพ้หรือชนะก็ตาม',
    exampleEn:
      'Every spin draws fresh symbols regardless of whether the previous spin won or lost.',
  },
  {
    id: 'rtp',
    code: 'RTP',
    termTh: 'อัตราผลตอบแทนตามทฤษฎี (RTP)',
    termEn: 'Return to Player (RTP)',
    definitionTh: 'สัดส่วนเฉลี่ยของเครดิตที่เกมจ่ายคืนเทียบกับยอดเดิมพันสะสมทั้งหมดในระยะยาว แสดงเป็นเปอร์เซ็นต์',
    definitionEn:
      'The theoretical long-run percentage of total wagered credits that a game pays back to players.',
    exampleTh: 'RTP 95% หมายความว่าจากยอดเดิมพันสะสม 100,000 เครดิต คาดว่าจะได้คืนเฉลี่ย 95,000 เครดิต',
    exampleEn:
      'A 95% RTP means an expected average return of 95,000 credits per 100,000 credits wagered.',
  },
  {
    id: 'house-edge',
    termTh: 'ความได้เปรียบของเจ้ามือ',
    termEn: 'House edge',
    definitionTh: 'ส่วนต่างระหว่าง 100% กับค่า RTP ซึ่งเป็นสัดส่วนกำไรคาดหมายของเจ้ามือต่อทุกหน่วยที่มีการวางเดิมพัน',
    definitionEn:
      'Equal to 100% minus RTP; the mathematical percentage advantage the house holds on every unit wagered.',
    exampleTh: 'หากเกมมี RTP 95.09% ความได้เปรียบของเจ้ามือคือ 4.91%',
    exampleEn: 'If a game has a 95.09% RTP, the house edge is 4.91%.',
  },
  {
    id: 'expected-value',
    code: 'EV',
    termTh: 'ค่าคาดหมาย (Expected Value)',
    termEn: 'Expected value (EV)',
    definitionTh:
      'ผลลัพธ์สุทธิเฉลี่ยที่คาดว่าจะได้รับต่อหนึ่งรอบ เมื่อคำนวณจากทุกผลลัพธ์ที่เป็นไปได้ถ่วงน้ำหนักด้วยความน่าจะเป็น',
    definitionEn:
      'The probability-weighted average net outcome per trial across all possible results.',
    exampleTh: 'หากเดิมพัน 10 เครดิตในเกมที่เจ้ามือได้เปรียบ 5% ค่าคาดหมายต่อรอบคือ -0.50 เครดิต',
    exampleEn:
      'Wagering 10 credits with a 5% house edge gives an expected value of -0.50 credits per round.',
  },
  {
    id: 'probability',
    termTh: 'ความน่าจะเป็น',
    termEn: 'Probability',
    definitionTh: 'โอกาสที่เหตุการณ์หนึ่งจะเกิดขึ้น มีค่าระหว่าง 0 (ไม่เกิดเลย) ถึง 1 (เกิดขึ้นแน่นอน) หรือ 0% ถึง 100%',
    definitionEn:
      'The mathematical likelihood that an outcome occurs, ranging from 0 (impossible) to 1 (certain), or 0% to 100%.',
    exampleTh: 'การทายเลขท้าย 2 ตัวให้ตรง 1 หมายเลขจาก 00-99 มีความน่าจะเป็น 1 ใน 100 หรือ 1%',
    exampleEn:
      'Matching one exact two-digit number from 00–99 has a probability of 1 in 100, or 1%.',
  },
  {
    id: 'hit-frequency',
    termTh: 'ความถี่ของการได้รับรางวัล',
    termEn: 'Hit frequency',
    definitionTh: 'สัดส่วนของรอบที่มีการจ่ายคืนมากกว่า 0 ซึ่งอาจรวมถึงรอบที่ได้คืนบางส่วนแต่ยังขาดทุนสุทธิด้วย',
    definitionEn:
      'The share of rounds that return any payout above zero, which can include partial returns that are still net losses.',
    exampleTh: 'เกมอาจมีอัตราจ่ายคืน 25% ของจำนวนรอบ แต่ครึ่งหนึ่งของรอบเหล่านั้นอาจได้คืนเพียงครึ่งเดียวของเงินเดิมพัน',
    exampleEn:
      'A game may pay something on 25% of spins, yet many of those returns can be smaller than the wager.',
  },
  {
    id: 'volatility',
    termTh: 'ความผันผวน',
    termEn: 'Volatility',
    definitionTh:
      'ระดับการแกว่งขึ้นลงของผลลัพธ์ในระยะสั้น เกมผันผวนสูงมักจ่ายรางวัลไม่บ่อยแต่ตัวคูณสูง ทำให้ยอดเครดิตขึ้นลงแรง',
    definitionEn:
      'How widely short-term results swing. High-volatility games pay less often with larger prizes, creating sharper balance swings.',
    exampleTh: 'สองเกมที่มี RTP ใกล้กัน เกมที่ผันผวนสูงกว่าอาจทำให้ยอดเครดิตหมดเร็วกว่าในบางช่วง',
    exampleEn:
      'Between two games with similar RTP, the higher-volatility game tends to produce steeper losing stretches.',
  },
  {
    id: 'variance',
    termTh: 'ความแปรปรวน',
    termEn: 'Variance',
    definitionTh: 'ค่าทางสถิติที่วัดการกระจายตัวของผลตอบแทนรอบค่าเฉลี่ย เป็นพื้นฐานเชิงตัวเลขของความผันผวน',
    definitionEn:
      'A statistical measure of how far individual outcomes spread out from the expected average; the numeric basis of volatility.',
    exampleTh: 'เมื่อความแปรปรวนสูง ค่าเฉลี่ยที่สังเกตได้ต้องใช้จำนวนรอบมากขึ้นกว่าจะนิ่งใกล้ค่า RTP ทฤษฎี',
    exampleEn:
      'Higher variance means more trials are required before observed RTP settles close to theoretical RTP.',
  },
  {
    id: 'law-of-large-numbers',
    termTh: 'กฎของจำนวนมาก',
    termEn: 'Law of large numbers',
    definitionTh:
      'หลักคณิตศาสตร์ที่ระบุว่าเมื่อทำซ้ำการทดลองอิสระเป็นจำนวนมากพอ ค่าเฉลี่ยที่สังเกตได้จะเข้าใกล้ค่าคาดหมายทางทฤษฎี',
    definitionEn:
      'A mathematical theorem stating that as independent trials increase, the observed average converges toward the theoretical expected value.',
    exampleTh: 'ที่ 100 รอบ RTP จริงอาจห่างจากทฤษฎีมาก แต่ที่ 1,000,000 รอบจะเข้าใกล้ค่าทฤษฎีมากยิ่งขึ้น',
    exampleEn:
      'At 100 trials observed RTP can be far off, whereas at 1,000,000 trials it stays much closer to theory.',
  },
  {
    id: 'drawdown',
    termTh: 'การลดลงสูงสุดจากจุดยอด (Drawdown)',
    termEn: 'Drawdown',
    definitionTh: 'ระยะห่างที่ยอดเครดิตลดลงมากที่สุดจากจุดสูงสุดที่เคยทำได้ก่อนหน้านั้นในระหว่างการทดลอง',
    definitionEn:
      'The largest drop in balance from a previous peak to a subsequent low during a run.',
    exampleTh: 'หากยอดเครดิตเคยขึ้นไปสูงสุดที่ 1,200 แล้วตกลงมาที่ 750 การลดลงจากจุดยอดคือ 450 เครดิต',
    exampleEn:
      'If a balance peaks at 1,200 credits and later falls to 750, the drawdown is 450 credits.',
  },
  {
    id: 'bankroll',
    termTh: 'ยอดเครดิตตั้งต้น / เงินทุนจำลอง (Bankroll)',
    termEn: 'Bankroll',
    definitionTh: 'จำนวนเครดิตทั้งหมดที่มีอยู่สำหรับใช้ในการทดลอง หากยอดนี้ลดลงจนไม่พอวางเดิมพัน การทดลองจะสิ้นสุดลง',
    definitionEn:
      'The total pool of credits available for a session. When it drops below the wager, play stops.',
    exampleTh: 'การเริ่มด้วยยอดเครดิตจำลอง 1,000 เครดิต และวางรอบละ 10 เครดิต เท่ากับมี 100 หน่วยเดิมพันตั้งต้น',
    exampleEn:
      'Starting with 1,000 virtual credits at 10 credits per round equals 100 initial wager units.',
  },
  {
    id: 'turnover',
    termTh: 'ยอดหมุนเวียน (Turnover)',
    termEn: 'Turnover',
    definitionTh:
      'ผลรวมของเครดิตที่วางเดิมพันทั้งหมดในทุกรอบ ซึ่งมักสูงกว่ายอดเครดิตตั้งต้นมากเพราะเครดิตที่ได้คืนถูกนำกลับมาเล่นซ้ำ',
    definitionEn:
      'The cumulative sum of all wagers placed across every round, often much larger than the starting balance because returned credits are re-wagered.',
    exampleTh:
      'หากเดิมพันรอบละ 10 เครดิต จำนวน 600 รอบ ยอดหมุนเวียนคือ 6,000 เครดิต แม้เริ่มด้วยงบเพียง 1,000 เครดิตก็ตาม',
    exampleEn:
      'Wagering 10 credits for 600 rounds creates 6,000 credits of turnover even if you started with only 1,000.',
  },
];

export const MYTHS_AND_FACTS: readonly MythAndFact[] = [
  {
    id: 'rtp-every-time',
    mythTh: 'RTP 96% หมายความว่าจะได้รับเงินคืน 96% ทุกครั้ง',
    mythEn: 'An RTP of 96% means you get 96% of your money back every time',
    factTh:
      'RTP คือค่าเฉลี่ยระยะยาวจากยอดหมุนเวียนจำนวนมหาศาล ไม่ใช่การรับประกันในแต่ละครั้งที่เล่น ในการเล่นหนึ่งครั้งคุณอาจขาดทุนทั้งหมด ขาดทุนบางส่วน หรือได้กำไรระยะสั้นก็ได้ และเมื่อนำเงินที่ได้คืนมาเล่นซ้ำ ยอดขาดทุนคาดหมายจะคิดจากยอดเดิมพันสะสมทั้งหมด',
    factEn:
      'RTP is a long-run average across massive turnover, not a per-session guarantee. In any single session you can lose the entire balance, lose part of it, or finish ahead briefly—and re-wagering returned credits exposes the same funds to the house edge again.',
    relatedPath: '/lab/long-term',
    relatedLabelTh: 'ทดลองดูในหน้าจำลองระยะยาว',
    relatedLabelEn: 'Test in Long-term simulation',
  },
  {
    id: 'losing-streak-due',
    mythTh: 'แพ้ติดต่อกันหลายครั้งแล้วโอกาสชนะครั้งถัดไปจะเพิ่มขึ้น',
    mythEn: 'After losing several times in a row, the chance of winning the next round increases',
    factTh:
      'ในเกมที่สุ่มอย่างเป็นอิสระ ระบบไม่มีความจำต่อผลลัพธ์ก่อนหน้า ไม่ว่าจะแพ้ติดกัน 5 ครั้งหรือ 20 ครั้ง ความน่าจะเป็นของรอบถัดไปยังคงเท่าเดิมทุกประการ แนวคิดนี้เรียกว่าเหตุผลวิบัติของนักพนัน (Gambler’s Fallacy)',
    factEn:
      'In an independent random game, the RNG has no memory of past outcomes. Whether you lost 5 times or 20 times in a row, the next round has the exact same probabilities. Expecting a win to be "due" is the gambler’s fallacy.',
    relatedPath: '/lab/behind/slot',
    relatedLabelTh: 'ดูการทำงานของ RNG ในเบื้องหลังเกม',
    relatedLabelEn: 'See RNG independence in Behind the Game',
  },
  {
    id: 'frequent-payout-profit',
    mythTh: 'เกมที่จ่ายรางวัลบ่อยจะทำกำไรได้ง่ายกว่า',
    mythEn: 'Games that pay out frequently are easier to profit from',
    factTh:
      'ความถี่ในการจ่ายรางวัลบอกแค่ว่ามีเงินคืนบ่อยแค่ไหน ไม่ได้บอกว่าได้กำไร หลายรอบอาจเป็นการได้คืนน้อยกว่าเงินเดิมพัน (ขาดทุนสุทธิ) และหาก RTP ต่ำกว่า 100% ค่าคาดหมายระยะยาวก็ยังคงติดลบเช่นเดิม',
    factEn:
      'Hit frequency only measures how often a payout above zero occurs, not profitability. Many hits are partial returns smaller than the wager (net losses), and any RTP below 100% still produces a negative long-term expected value.',
    relatedPath: '/lab/behind/slot',
    relatedLabelTh: 'เปรียบเทียบความถี่และ RTP ในเบื้องหลังเกม',
    relatedLabelEn: 'Compare hit frequency and RTP',
  },
  {
    id: 'increase-wager-recover',
    mythTh: 'การเพิ่มเงินเดิมพันสามารถรับประกันการคืนทุนได้',
    mythEn: 'Increasing your wager can guarantee recovering past losses',
    factTh:
      'การเพิ่มขนาดเดิมพันหรือทบยอดหลังแพ้ไม่ได้เปลี่ยนความได้เปรียบของเจ้ามือแม้แต่น้อย แต่จะทำให้ยอดขาดทุนสูงสุดรุนแรงขึ้นอย่างรวดเร็ว และเมื่อเจอรอบแพ้ติดต่อกันหรือชนเพดานงบประมาณ จะสูญเสียเครดิตจำนวนมากในครั้งเดียว',
    factEn:
      'Raising or doubling wagers after losses never changes the house edge. Instead, it increases the size of the worst-case loss and causes a finite balance to run out rapidly during an ordinary losing streak.',
    relatedPath: '/lab/slot',
    relatedLabelTh: 'ทดลองผลกระทบของขนาดเดิมพันในห้องทดลอง',
    relatedLabelEn: 'Test wager sizes in Simulation Lab',
  },
  {
    id: 'fair-means-equal',
    mythTh: 'เกมที่สุ่มอย่างยุติธรรมหมายความว่าผู้เล่นและเจ้ามือมีความได้เปรียบเท่ากัน',
    mythEn: 'A fair, random game means the player and the house have an equal advantage',
    factTh:
      'ความยุติธรรมหมายถึงผลลัพธ์สุ่มอย่างเป็นอิสระและจ่ายตรงตามกติกาที่ประกาศไว้ แต่กติกาเหล่านั้นกำหนดอัตราจ่ายให้ต่ำกว่าความน่าจะเป็นจริง จึงยังคงมีความได้เปรียบของเจ้ามืออยู่ในทุกเกมที่ RTP น้อยกว่า 100%',
    factEn:
      'Fairness means outcomes are genuinely random and match the published rules. Because those published rules set payouts below true odds, the house still holds an advantage whenever RTP is below 100%.',
    relatedPath: '/lab/fairness',
    relatedLabelTh: 'เปรียบเทียบเกมยุติธรรมในห้องทดลองความยุติธรรม',
    relatedLabelEn: 'Compare fair scenarios in Fairness Lab',
  },
  {
    id: 'short-term-win-proves-strategy',
    mythTh: 'การชนะในระยะสั้นเป็นหลักฐานว่ากลยุทธ์นั้นทำกำไรได้ในระยะยาว',
    mythEn: 'Winning in the short term proves that a strategy is profitable in the long run',
    factTh:
      'ความผันผวนทำให้มีผู้เล่นบางส่วนได้กำไรในระยะสั้นได้เสมอโดยไม่เกี่ยวกับสูตรหรือกลยุทธ์ใดๆ หากนำการตั้งค่าเดิมไปจำลองในจำนวนรอบที่มากพอหรือกับผู้เล่นจำนวนมาก จะเห็นว่าค่าเฉลี่ยยังคงเคลื่อนเข้าหาค่าคาดหมายติดลบตามเดิม',
    factEn:
      'Random variance always lets some players finish ahead over a short stretch regardless of any method used. Running the same setup over many trials or across many players shows the average returning to the negative expected value.',
    relatedPath: '/lab/population',
    relatedLabelTh: 'ดูผลลัพธ์กลุ่มผู้เล่นในหน้าจำลองประชากร',
    relatedLabelEn: 'See player distributions in Population simulation',
  },
];
