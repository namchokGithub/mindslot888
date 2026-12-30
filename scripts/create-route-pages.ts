import fs from 'node:fs';
import path from 'node:path';
import { titles } from '../src/app/i18n/th/titles.ts';
import { GAME_CATALOG, gamePath } from '../src/features/casino/catalog.ts';
import { KNOWLEDGE_ARTICLES } from '../src/features/knowledge-center/content.ts';
import { PSYCHOLOGY_TOPICS } from '../src/features/psychology-lab/topics.ts';
import { formatPageTitle } from '../src/shared/utils/page-title.ts';

interface RouteMeta {
  route: string;
  title: string;
  description: string;
}

const SITE_URL = (process.env.SITE_URL || 'https://namchokgithub.github.io/mindslot888').replace(
  /\/+$/,
  '',
);

const ROUTES: RouteMeta[] = [
  {
    route: '',
    title: titles.home,
    description:
      'เว็บแอปเพื่อการศึกษาที่ช่วยทำความเข้าใจกลไกการพนันออนไลน์ผ่านการทดลองด้วยเครดิตจำลอง ไม่มีการใช้เงินจริง',
  },
  {
    route: 'slot',
    title: titles.slots,
    description: 'รวมสล็อตจำลองเพื่อการศึกษา เล่นด้วยเครดิตจำลอง ไม่มีการใช้เงินจริง',
  },
  {
    route: 'lottery',
    title: titles.lotteries,
    description: 'รวมหวยจำลองเพื่อการศึกษา เล่นด้วยเครดิตจำลอง ไม่มีการใช้เงินจริง',
  },
  ...GAME_CATALOG.map((game) => ({
    route: gamePath(game).slice(1),
    title: game.name.th,
    description: 'เกมจำลองเพื่อการศึกษา เล่นด้วยเครดิตจำลอง ไม่มีการใช้เงินจริง',
  })),
  {
    route: 'promotions',
    title: titles.promotions,
    description: 'โปรโมชันจำลองที่แจกเครดิตจำลอง ไม่มีการใช้เงินจริง',
  },
  {
    route: 'bets',
    title: titles.bets,
    description: 'ประวัติการเล่นด้วยเครดิตจำลองในอุปกรณ์นี้',
  },
  {
    route: 'lab',
    title: titles.labHome,
    description: 'รวมเครื่องมือจำลองและวิเคราะห์ที่อธิบายว่าเกมพนันทำงานอย่างไร',
  },
  {
    route: 'lab/slot',
    title: titles.slotLab,
    description: 'จำลองสล็อตครั้งละหลายรอบด้วยเครดิตจำลอง พร้อมกราฟ ผลสุทธิ และ RTP',
  },
  {
    route: 'lab/lottery',
    title: titles.lotteryLab,
    description: 'จำลองแทงหวยครั้งละหลายงวด ทั้ง 2 ตัว 3 ตัวตรง 3 ตัวโต๊ด และเลขวิ่ง พร้อมกราฟและผลสุทธิ',
  },
  {
    route: 'lab/behind/slot',
    title: titles.behindSlot,
    description: 'ดูการทำงานของ RNG ตารางจ่ายรางวัล ความน่าจะเป็น RTP และความผันผวนของเกมสล็อต',
  },
  {
    route: 'lab/behind/lottery',
    title: titles.behindLottery,
    description: 'ดูความน่าจะเป็น ค่าคาดหมาย และความได้เปรียบของเจ้ามือในการแทงหวยแต่ละประเภท',
  },
  {
    route: 'lab/fairness',
    title: titles.fairness,
    description: 'เปรียบเทียบสถานการณ์สมมติระหว่างเกมยุติธรรมและเกมที่ถูกปรับอัตราต่อรองด้วยสถิติ',
  },
  {
    route: 'lab/long-term',
    title: titles.longTerm,
    description: 'ดูการลู่เข้าของ RTP ตั้งแต่ 100 ถึง 1,000,000 รอบและแนวโน้มขาดทุนสะสมในระยะยาว',
  },
  {
    route: 'lab/population',
    title: titles.population,
    description: 'จำลองผู้เล่น 100 ถึง 10,000 คน เพื่อเห็นสัดส่วนคนหมดทุนและกำไรรวมของเจ้ามือ',
  },
  {
    route: 'lab/impact',
    title: titles.impact,
    description: 'ประมาณการยอดหมุนเวียน ขาดทุนคาดหมาย และเวลาที่ใช้ต่อปีเทียบกับทางเลือกอื่น',
  },
  {
    route: 'lab/psychology',
    title: titles.psychology,
    description: 'เรียนรู้ 9 กลไกทางจิตวิทยาที่ทำให้คนเข้าใจผิดเกี่ยวกับการพนันผ่านตัวอย่างโต้ตอบ',
  },
  ...PSYCHOLOGY_TOPICS.map((topic) => ({
    route: `lab/psychology/${topic.topicId}`,
    title: topic.title.th,
    description: topic.summary.th,
  })),
  {
    route: 'lab/knowledge',
    title: titles.knowledge,
    description: 'พจนานุกรมคำศัพท์ บทความ ความเข้าใจผิดที่พบบ่อย เอกสารอ้างอิง และช่องทางขอความช่วยเหลือ',
  },
  ...KNOWLEDGE_ARTICLES.map((article) => ({
    route: `lab/knowledge/${article.slug}`,
    title: article.title.th,
    description: article.summary.th,
  })),
  {
    route: 'lab/history',
    title: titles.history,
    description: 'ดูรายการทดลองที่บันทึกไว้ในอุปกรณ์นี้ กรอง เปลี่ยนชื่อ หรือเปิดรายงานย้อนหลัง',
  },
  {
    route: 'lab/settings',
    title: titles.settings,
    description: 'ปรับภาษา ธีม การเคลื่อนไหว ตรวจสอบพื้นที่จัดเก็บ และล้างข้อมูลในอุปกรณ์นี้',
  },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectRouteMeta(baseHtml: string, meta: RouteMeta): string {
  const url = meta.route ? `${SITE_URL}/${meta.route}` : `${SITE_URL}/`;
  const title = escapeHtml(formatPageTitle(meta.title));
  const desc = escapeHtml(meta.description);

  let html = baseHtml.replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${desc}" />`,
  );

  const ogTags = [
    `    <meta property="og:title" content="${title}" />`,
    `    <meta property="og:description" content="${desc}" />`,
    `    <meta property="og:type" content="website" />`,
    `    <meta property="og:url" content="${escapeHtml(url)}" />`,
  ].join('\n');

  html = html.replace('</head>', `${ogTags}\n  </head>`);
  return html;
}

const distDir = path.resolve(import.meta.dirname, '..', 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');
const baseHtml = fs.readFileSync(indexHtmlPath, 'utf8');

// Copy clean index.html to 404.html for deep links like /history/:id
fs.writeFileSync(path.join(distDir, '404.html'), baseHtml, 'utf8');

for (const meta of ROUTES) {
  const rendered = injectRouteMeta(baseHtml, meta);
  if (!meta.route) {
    fs.writeFileSync(indexHtmlPath, rendered, 'utf8');
    continue;
  }
  const routeDir = path.join(distDir, meta.route);
  fs.mkdirSync(routeDir, { recursive: true });
  fs.writeFileSync(path.join(routeDir, 'index.html'), rendered, 'utf8');
}

console.log(`Generated ${ROUTES.length} route pages and 404.html in dist/`);
