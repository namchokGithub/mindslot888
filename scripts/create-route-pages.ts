import fs from 'node:fs';
import path from 'node:path';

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
    title: 'MindsLot888 | แบบจำลองเพื่อการศึกษาเรื่องการพนันออนไลน์',
    description:
      'เว็บแอปเพื่อการศึกษาที่ช่วยทำความเข้าใจกลไกการพนันออนไลน์ผ่านการทดลองด้วยเครดิตจำลอง ไม่มีการใช้เงินจริง',
  },
  {
    route: 'lab',
    title: 'ห้องทดลองเกม | MindsLot888',
    description: 'เลือกเกมจำลองสล็อตหรือหวยเพื่อทดลองกลไกความน่าจะเป็นและดูเบื้องหลังคณิตศาสตร์',
  },
  {
    route: 'lab/slot',
    title: 'ห้องทดลองสล็อต | MindsLot888',
    description: 'ทดลองหมุนสล็อตทีละรอบและจำลองเป็นชุดด้วยเครดิตจำลอง พร้อมดูผลสุทธิและ RTP',
  },
  {
    route: 'lab/lottery',
    title: 'ห้องทดลองหวย | MindsLot888',
    description: 'ทดลองแทงเลขจำลอง 2 ตัว 3 ตัวตรง 3 ตัวโต๊ด และเลขวิ่ง เพื่อเห็นอัตราต่อรองจริง',
  },
  {
    route: 'behind/slot',
    title: 'เบื้องหลังเกมสล็อต | MindsLot888',
    description: 'ดูการทำงานของ RNG ตารางจ่ายรางวัล ความน่าจะเป็น RTP และความผันผวนของเกมสล็อต',
  },
  {
    route: 'behind/lottery',
    title: 'เบื้องหลังเกมหวย | MindsLot888',
    description: 'ดูความน่าจะเป็น ค่าคาดหมาย และความได้เปรียบของเจ้ามือในการแทงหวยแต่ละประเภท',
  },
  {
    route: 'fairness',
    title: 'ห้องทดลองความยุติธรรม | MindsLot888',
    description: 'เปรียบเทียบสถานการณ์สมมติระหว่างเกมยุติธรรมและเกมที่ถูกปรับอัตราต่อรองด้วยสถิติ',
  },
  {
    route: 'long-term',
    title: 'การจำลองระยะยาว | MindsLot888',
    description: 'ดูการลู่เข้าของ RTP ตั้งแต่ 100 ถึง 1,000,000 รอบและแนวโน้มขาดทุนสะสมในระยะยาว',
  },
  {
    route: 'population',
    title: 'จำลองผู้เล่นจำนวนมาก | MindsLot888',
    description: 'จำลองผู้เล่น 100 ถึง 10,000 คน เพื่อเห็นสัดส่วนคนหมดทุนและกำไรรวมของเจ้ามือ',
  },
  {
    route: 'impact',
    title: 'ผลกระทบด้านการเงินและเวลา | MindsLot888',
    description: 'ประมาณการยอดหมุนเวียน ขาดทุนคาดหมาย และเวลาที่ใช้ต่อปีเทียบกับทางเลือกอื่น',
  },
  {
    route: 'psychology',
    title: 'ห้องทดลองจิตวิทยาการพนัน | MindsLot888',
    description: 'เรียนรู้ 9 กลไกทางจิตวิทยาที่ทำให้คนเข้าใจผิดเกี่ยวกับการพนันผ่านตัวอย่างโต้ตอบ',
  },
  {
    route: 'psychology/near-miss',
    title: 'ผลลัพธ์เกือบชนะ (Near-Miss) | MindsLot888',
    description: 'ทำความเข้าใจว่าผลที่ดูเหมือนเกือบชนะยังคงจ่าย 0 เท่ากับการแพ้ปกติ',
  },
  {
    route: 'psychology/gamblers-fallacy',
    title: 'ความเข้าใจผิดของนักพนัน | MindsLot888',
    description: 'พิสูจน์ว่าผลแพ้ติดกันไม่ได้เพิ่มโอกาสชนะในรอบถัดไปของการสุ่มอิสระ',
  },
  {
    route: 'psychology/loss-chasing',
    title: 'การไล่ตามทุนคืน (Loss Chasing) | MindsLot888',
    description: 'เปรียบเทียบการลงคงที่กับการทบเงินหลังแพ้บนผลลัพธ์ชุดเดียวกัน',
  },
  {
    route: 'psychology/illusion-of-control',
    title: 'ภาพลวงตาของการควบคุม | MindsLot888',
    description: 'เปรียบเทียบเลขที่เลือกเองกับเลขสุ่มตลอด 100,000 งวดจำลอง',
  },
  {
    route: 'psychology/sunk-cost',
    title: 'ต้นทุนจม (Sunk Cost) | MindsLot888',
    description: 'เงินที่เสียไปแล้วไม่เปลี่ยนค่าคาดหมายในอนาคตของการเล่นรอบถัดไป',
  },
  {
    route: 'psychology/variable-rewards',
    title: 'รางวัลที่ไม่สม่ำเสมอ | MindsLot888',
    description: 'เปรียบเทียบรูปแบบการจ่ายคงที่กับแบบสุ่มที่มีผลรวมเท่ากัน',
  },
  {
    route: 'psychology/confirmation-bias',
    title: 'อคติยืนยันความเชื่อ | MindsLot888',
    description: 'เหตุใดคนจึงจำรอบที่ได้รางวัลได้ชัดกว่าผลขาดทุนสุทธิรวม',
  },
  {
    route: 'psychology/losses-disguised-as-wins',
    title: 'ขาดทุนที่พรางตัวเป็นชัยชนะ | MindsLot888',
    description: 'สลับมุมมองระหว่างยอดที่ได้คืนกับผลขาดทุนสุทธิบน 20 รอบจำลอง',
  },
  {
    route: 'psychology/advertising',
    title: 'เงื่อนไขแฝงในโฆษณาสมมติ | MindsLot888',
    description: 'วิเคราะห์เงื่อนไขยอดเทิร์นโอเวอร์ในตัวอย่างโฆษณาสมมติเพื่อการศึกษา',
  },
  {
    route: 'knowledge',
    title: 'ศูนย์ความรู้ | MindsLot888',
    description: 'พจนานุกรมคำศัพท์ บทความ ความเข้าใจผิดที่พบบ่อย เอกสารอ้างอิง และช่องทางขอความช่วยเหลือ',
  },
  {
    route: 'knowledge/how-rtp-works',
    title: 'RTP ทำงานอย่างไร | MindsLot888',
    description: 'ทำความเข้าใจอัตราผลตอบแทนตามทฤษฎีในระยะยาวและความต่างจากผลลัพธ์ระยะสั้น',
  },
  {
    route: 'knowledge/why-the-house-wins',
    title: 'ทำไมเจ้ามือจึงได้เปรียบ | MindsLot888',
    description: 'อธิบายความได้เปรียบทางคณิตศาสตร์ของเจ้ามือที่ฝังอยู่ในกติกาเกม',
  },
  {
    route: 'knowledge/luck-in-the-short-term',
    title: 'โชคในระยะสั้นกับคณิตศาสตร์ระยะยาว | MindsLot888',
    description: 'เหตุใดการชนะในระยะสั้นจึงไม่ยืนยันว่าเกมหรือกลยุทธ์จะทำกำไรในระยะยาว',
  },
  {
    route: 'knowledge/how-to-read-a-pay-table',
    title: 'วิธีอ่านตารางจ่ายรางวัล | MindsLot888',
    description: 'เรียนรู้การดูตัวคูณ ความถี่การออกรางวัล และผลคืนบางส่วนที่ยังขาดทุน',
  },
  {
    route: 'knowledge/what-a-fair-game-means',
    title: 'เกมที่ยุติธรรมหมายความว่าอย่างไร | MindsLot888',
    description: 'แยกความแตกต่างระหว่างความได้เปรียบตามกติกากับการบิดเบือนผลลัพธ์',
  },
  {
    route: 'knowledge/harm-awareness-and-support',
    title: 'การรู้เท่าทันผลกระทบและช่องทางช่วยเหลือ | MindsLot888',
    description: 'สัญญาณเตือน วิธีพูดคุยกับคนใกล้ชิด และสายด่วนสุขภาพจิต 1323',
  },
  {
    route: 'history',
    title: 'ประวัติการทดลอง | MindsLot888',
    description: 'ดูรายการทดลองที่บันทึกไว้ในอุปกรณ์นี้ กรอง เปลี่ยนชื่อ หรือเปิดรายงานย้อนหลัง',
  },
  {
    route: 'settings',
    title: 'ตั้งค่าและการจัดการข้อมูล | MindsLot888',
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
  const title = escapeHtml(meta.title);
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
