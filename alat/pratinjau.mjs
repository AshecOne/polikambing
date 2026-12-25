// Gambar pratinjau link dan ikon toko: node alat/pratinjau.mjs
//   public/pratinjau-2.jpg (1200 × 630) untuk WhatsApp dan X, toko/ikon-512.png dan toko/fitur-1024x500.png untuk Play Store,
//   public/ikon-*.png untuk memasang situsnya di layar utama HP.
// WhatsApp dan X menyimpan gambar menurut alamatnya: kalau gambarnya berubah, naikkan angka di nama pratinjau-2.jpg di sini dan di og:image.
// Kambingnya dirender di Blender (alat/gunung/bangun.sh gambar); huruf dan warnanya diambil dari hasil build. Jalankan npm run build dulu.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = fileURLToPath(new URL('..', import.meta.url)), D = R + 'dist/';
const gagal = s => { console.error('Gagal: ' + s); process.exit(1); };
if (!existsSync(D + 'privasi.html')) gagal('dist/ belum ada. Jalankan npm run build dulu.');
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
mkdirSync(R + 'toko', { recursive: true });
const b = await chromium.launch();
async function gambar(w, h, render, css, ke, opsi) {
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: 'light', reducedMotion: 'reduce' });
  await p.route('**/*', r => { const f = D + new URL(r.request().url()).pathname.slice(1); return existsSync(f) ? r.fulfill({ contentType: JENIS[extname(f)] ?? 'application/octet-stream', body: readFileSync(f) }) : r.abort(); });
  await p.goto('http://pratinjau.test/privasi.html');   // halaman ringan yang sudah memuat huruf dan warnanya
  await p.evaluate(s => { document.body.innerHTML = `<div class="g"><h1>Polikambing</h1><p>Belajar Mandarin dan Jerman,<br>dalam bahasa Indonesia</p><img src="${s}"></div>`; }, `data:image/webp;base64,${readFileSync(`${R}alat/gunung/${render}.webp`, 'base64')}`);
  await p.addStyleTag({ content: `body{padding:0}.g{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:var(--padang);text-align:center}.g h1{font-size:auto;margin:0;line-height:1}.g p{max-width:none;margin:0}.g img{position:absolute;inset:0;width:100%;height:100%}` + css });
  await p.evaluate(() => Promise.all([document.fonts.ready, document.querySelector('img').decode()]));
  const [kiri, kanan] = await p.evaluate(() => { const k = [...document.querySelectorAll('.g h1,.g p')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }); return [Math.min(...k.map(x => x.left)), Math.max(...k.map(x => x.right))]; });
  const aman = Math.min(w, Math.max(h, 600)); if (kiri < (w - aman) / 2 || kanan > (w + aman) / 2) gagal(`${ke}: tulisan keluar dari kotak tengah (${kiri.toFixed()} sampai ${kanan.toFixed()})`);
  await p.screenshot({ path: R + ke, ...opsi }); await p.close();
  const kb = statSync(R + ke).size / 1024; if (kb > 600) gagal(`${ke} ${kb.toFixed()} KB, di atas batas WhatsApp 600 KB`);
  console.log(`Jadi: ${ke} (${w} × ${h}, ${kb.toFixed()} KB)`);
}
await Promise.all([
  gambar(1200, 630, 'pratinjau', '.g h1{font-size:80px;padding-top:44px}.g p{font-size:31px;line-height:1.3;margin-top:12px}', 'public/pratinjau-2.jpg', { type: 'jpeg', quality: 88 }),
  gambar(1024, 500, 'fitur', '.g h1{font-size:74px;padding-top:32px}.g p{font-size:26px;line-height:1.3;margin-top:8px}', 'toko/fitur-1024x500.png', {}),
  // ikon: "maskable" diberi ruang lebih di tepi karena Android memotongnya menjadi lingkaran
  ...[['toko/ikon-512.png', 512], ['public/ikon-512.png', 512], ['public/ikon-192.png', 192], ['public/ikon-maskable-512.png', 512, '8 8 92 92']].map(async ([ke, u, kotak]) => {
    const p = await b.newPage({ viewport: { width: u, height: u } }), svg = readFileSync(R + 'public/ikon.svg', 'utf8');
    await p.setContent(`<style>body{margin:0;background:#1f6b45}svg{display:block;width:${u}px}</style>${kotak ? svg.replace(/viewBox="[^"]*"/, `viewBox="${kotak}"`) : svg}`);
    await p.screenshot({ path: R + ke }); await p.close(); console.log(`Jadi: ${ke}`);
  }),
]);
await b.close();
