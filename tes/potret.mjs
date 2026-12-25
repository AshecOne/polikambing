// Potret beberapa halaman sekaligus: node tes/potret.mjs <folder hasil> <alamat dasar> nama=halaman[#hash][@LxT][@gelap] ...
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [ke, dasar, ...daftar] = process.argv.slice(2); mkdirSync(ke, { recursive: true });
const b = await chromium.launch(); let galat = 0;
await Promise.all(daftar.map(async d => {
  const [nama, sisa] = d.split(/=(.*)/s), [jalan, ...o] = sisa.split('@'), uk = o.find(x => /^\d+x\d+$/.test(x)) ?? '390x844', [w, t] = uk.split('x').map(Number);
  const c = await b.newContext({ viewport: { width: w, height: t }, colorScheme: o.includes('gelap') ? 'dark' : 'light', reducedMotion: 'reduce', deviceScaleFactor: w < 600 ? 2 : 1 }), h = await c.newPage();
  h.on('pageerror', e => { galat++; console.log(`${nama}: ${e.message}`); }); h.on('response', r => { if (r.status() >= 400) { galat++; console.log(`${nama}: ${r.status()} ${r.url()}`); } });
  await h.goto(dasar + jalan); await h.waitForLoadState('networkidle'); await h.waitForTimeout(300);
  const lebih = await h.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (lebih > 1) { galat++; console.log(`${nama}: melebar ${lebih}px`); }
  await h.screenshot({ path: `${ke}/${nama}.png` }); await c.close();
}));
await b.close(); console.log(`${daftar.length} potret, ${galat} masalah`); process.exit(galat ? 1 : 0);
