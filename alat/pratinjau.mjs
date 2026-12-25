// Gambar pratinjau link dan ikon toko: node alat/pratinjau.mjs
//   public/pratinjau.jpg (1200 × 630) untuk WhatsApp dan X, toko/ikon-512.png dan toko/fitur-1024x500.png untuk Play Store,
//   public/ikon-*.png untuk memasang situsnya di layar utama HP.
// Kambing, warna, dan hurufnya diambil dari halaman depan, jadi ikut berubah kalau tampilannya berubah. Jalankan npm run build dulu.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = fileURLToPath(new URL('..', import.meta.url)), D = R + 'dist/';
const gagal = s => { console.error('Gagal: ' + s); process.exit(1); };
if (!existsSync(D + 'index.html')) gagal('dist/ belum ada. Jalankan npm run build dulu.');
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
mkdirSync(R + 'toko', { recursive: true });
const b = await chromium.launch();
async function gambar(w, h, css, ke, opsi) {
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: 'light', reducedMotion: 'reduce' });
  await p.route('**/*', r => { const f = D + new URL(r.request().url()).pathname.slice(1); return existsSync(f) ? r.fulfill({ contentType: JENIS[extname(f)] ?? 'application/octet-stream', body: readFileSync(f) }) : r.abort(); });
  await p.goto('http://pratinjau.test/belajar.html'); await p.waitForSelector('.kambing');
  await p.evaluate(() => { const k = document.querySelector('.kambing').cloneNode(true); document.querySelector('main').innerHTML = '<div class="g"><h1>Polikambing</h1><p>Belajar Mandarin dan Jerman,<br>dalam bahasa Indonesia</p><div class="tebing"></div></div>'; document.querySelector('.tebing').append(k); });
  await p.addStyleTag({ content: `body{padding:0}main{max-width:none;padding:0}.g{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:var(--padang);text-align:center}.g h1{font-size:auto}.tebing{position:absolute;left:50%;translate:-50% 0;background:var(--rumput)}.kambing{position:absolute;left:50%;right:auto;translate:-50% 0;bottom:calc(100% - 3px)}` + css });
  await p.evaluate(() => document.fonts.ready);
  const [kiri, kanan] = await p.evaluate(() => { const k = [...document.querySelectorAll('.g h1,.g p')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }); return [Math.min(...k.map(x => x.left)), Math.max(...k.map(x => x.right))]; });
  const aman = Math.min(w, Math.max(h, 600)); if (kiri < (w - aman) / 2 || kanan > (w + aman) / 2) gagal(`${ke}: tulisan keluar dari kotak tengah (${kiri.toFixed()} sampai ${kanan.toFixed()})`);
  await p.screenshot({ path: R + ke, ...opsi }); await p.close();
  const kb = statSync(R + ke).size / 1024; if (kb > 600) gagal(`${ke} ${kb.toFixed()} KB, di atas batas WhatsApp 600 KB`);
  console.log(`Jadi: ${ke} (${w} × ${h}, ${kb.toFixed()} KB)`);
}
await Promise.all([
  gambar(1200, 630, '.g h1{font-size:82px;padding-top:62px}.g p{font-size:33px;line-height:1.3;margin-top:14px}.tebing{width:1200px;height:92px;bottom:0}.kambing{width:290px}', 'public/pratinjau.jpg', { type: 'jpeg', quality: 88 }),
  gambar(1024, 500, '.g h1{font-size:76px;padding-top:46px}.g p{font-size:28px;line-height:1.3;margin-top:10px}.tebing{width:1024px;height:62px;bottom:0}.kambing{width:222px}', 'toko/fitur-1024x500.png', {}),
  // ikon: "maskable" diberi ruang lebih di tepi karena Android memotongnya menjadi lingkaran
  ...[['toko/ikon-512.png', 512], ['public/ikon-512.png', 512], ['public/ikon-192.png', 192], ['public/ikon-maskable-512.png', 512, '8 8 92 92']].map(async ([ke, u, kotak]) => {
    const p = await b.newPage({ viewport: { width: u, height: u } }), svg = readFileSync(R + 'public/ikon.svg', 'utf8');
    await p.setContent(`<style>body{margin:0;background:#1f6b45}svg{display:block;width:${u}px}</style>${kotak ? svg.replace(/viewBox="[^"]*"/, `viewBox="${kotak}"`) : svg}`);
    await p.screenshot({ path: R + ke }); await p.close(); console.log(`Jadi: ${ke}`);
  }),
]);
await b.close();
