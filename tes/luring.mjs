// Tes mode tanpa internet di web: internet sungguh diputus, lalu tiga rilis diganti-ganti untuk memastikan isinya tidak pernah tercampur.
// Pakai: node tes/luring.mjs [folder hasil build = dist]
import { chromium } from 'playwright';
import { cpSync, existsSync, linkSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { cap } from '../alat/luring.mjs';
import { layani } from './server.mjs';

const dist = resolve(process.argv[2] ?? 'dist'), kerja = resolve(import.meta.dirname, 'hasil/luring-' + process.pid);
if (!existsSync(join(dist, 'sw.js')) || !readdirSync(join(dist, 'assets')).some(f => f.endsWith('.js') && readFileSync(join(dist, 'assets', f), 'utf8').includes('sw.js'))) { console.log('DILEWATI: sw.js belum didaftarkan di halamannya (lihat pasangLuring)'); process.exit(0); }
let gagal = 0; const cek = (nama, benar, ket = '') => { if (!benar) gagal++; console.log(`${benar ? 'ok   ' : 'GAGAL'} ${nama}${benar ? '' : ' ' + ket}`); };

/* Tiga rilis: isi data dan rekamannya berbeda, nama berkasnya sama. */
const UBAH_JSON = ['mandarin/data/l1.json', 'mandarin/data/l3.json', 'jerman/pack/a1.json'], UBAH_MP3 = 'mandarin/audio/k1-0.mp3';
function rilis(r) {
  const ke = join(kerja, r);
  cpSync(dist, ke, { recursive: true, filter: f => !f.endsWith('.mp3') && !f.endsWith('.map') });
  for (const f of readdirSync(dist, { recursive: true })) if (f.endsWith('.mp3')) { mkdirSync(dirname(join(ke, f)), { recursive: true }); if (f === UBAH_MP3) writeFileSync(join(ke, f), Buffer.concat([readFileSync(join(dist, f)), Buffer.from('RILIS-' + r)])); else linkSync(join(dist, f), join(ke, f)); }
  for (const f of UBAH_JSON) writeFileSync(join(ke, f), JSON.stringify({ ...JSON.parse(readFileSync(join(ke, f), 'utf8')), _rilis: r }));
  return { ke, versi: cap(ke).versi, r };
}
mkdirSync(kerja, { recursive: true });
const [A, B, C] = ['A', 'B', 'C'].map(rilis), nama = v => [A, B, C].find(x => x.versi === v)?.r ?? v;
const s = await layani(A.ke), b = await chromium.launch();
const PROGRES = { 'empatnada:1': JSON.stringify({ kartu: { 5: [1, 2, 3, 1, 0, 2, 1, 1, 0] }, bab: {}, jurus: {}, rekor: {}, tes: [], atur: { suara: true, lingkup: 1, pinyin: true, laju: 1 } }) };

/** Rilis yang dilihat satu halaman: dari HTML-nya, dari data, dan dari rekaman. */
const lihat = p => p.evaluate(async () => {
  const j = f => fetch(f).then(r => r.ok ? r.json().then(o => o._rilis) : r.status, () => 'putus');
  const a = await fetch('../mandarin/audio/k1-0.mp3').then(async r => r.ok ? new TextDecoder().decode((await r.arrayBuffer()).slice(-1)) : r.status, () => 'putus');
  return { versi: document.querySelector('meta[name=versi]')?.content, l1: await j('../mandarin/data/l1.json'), a1: await j('../jerman/pack/a1.json'), k: a };
}).then(o => ({ ...o, versi: nama(o.versi) }));
const sama = (o, r) => o.versi === r && o.l1 === r && o.a1 === r && o.k === r, tulis = o => JSON.stringify(o);
const siap = p => p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
/** Tunggu sampai simpanan hanya berisi halaman dari rilis `r`: rilis itu sudah bertugas dan yang lama sudah dibersihkan. */
const tugas = async (p, r) => { for (let i = 0; i < 80; i++) { const v = await p.evaluate(async () => (await (await caches.open('polikambing-isi')).keys()).map(x => x.url).filter(u => /\.html\?/.test(u)).map(u => u.split('sidik=')[1])); if (v.length && v.every(x => x === r.versi)) return true; await p.waitForTimeout(100); } return false; };

try {
  /* 1. Pemasangan pertama dan pemakaian tanpa internet */
  {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), galat = []; p.on('pageerror', e => galat.push(e.message));
    await p.goto(s.alamat); await siap(p); await p.waitForTimeout(300);
    const awal = s.catatan.filter(u => /\.mp3|\/data\/|\/pack\//.test(u) && !u.startsWith('/assets/'));   // suara kambing (33 KB) memang ikut disiapkan
    cek('pemasangan tidak mengunduh data atau audio', !awal.length, awal.slice(0, 3).join(' '));
    const besar = await p.evaluate(async () => { const c = await caches.open('polikambing-isi'); let n = 0; for (const q of await c.keys()) n += (await (await c.match(q)).arrayBuffer()).byteLength; return n; });
    cek(`yang disiapkan di awal ${(besar / 1e6).toFixed(1)} MB`, besar > 2e5 && besar < 5e6);
    await p.goto(s.alamat + 'belajar.html'); await p.click('.kartu.mandarin a'); await p.waitForSelector('main'); await p.waitForLoadState('networkidle');
    const potong = () => p.evaluate(async () => { const r = await fetch('../jerman/audio/a1-1.mp3', { headers: { range: 'bytes=1000-1999' } }); return [r.status, r.headers.get('content-range'), (await r.arrayBuffer()).byteLength]; });
    const p1 = await potong(); await p.evaluate(() => Promise.all(['l1', 'l2'].map(l => fetch(`./data/${l}.json`))));
    s.mati = true;
    const isi = await p.locator('main').innerText();
    await p.reload(); await p.waitForSelector('main'); await p.waitForTimeout(400);
    cek('ruang Mandarin terbuka lagi tanpa internet', (await p.locator('main').innerText()).slice(0, 80) === isi.slice(0, 80));
    cek('potongan rekaman sama dengan dan tanpa internet', p1[0] === 206 && tulis(await potong()) === tulis(p1), tulis(p1));
    const bunyi = await p.evaluate(() => new Promise(x => { const a = new Audio('../jerman/audio/a1-1.mp3'); a.preload = 'auto'; a.onloadedmetadata = () => { a.currentTime = 20; }; a.onseeked = () => x([a.duration > 30, Math.round(a.currentTime)]); a.onerror = () => x('gagal'); a.load(); setTimeout(() => x('lama'), 5000); }));
    cek('pemutar audio bisa melompat ke tengah rekaman tanpa internet', tulis(bunyi) === '[true,20]', tulis(bunyi));
    cek('rekaman yang belum pernah dipakai memang belum ada', (await p.evaluate(() => fetch('./audio/k6-0.mp3').then(() => 'ada', () => 'putus'))) === 'putus');
    await p.goto(s.alamat + 'belajar.html'); cek('halaman pilih bahasa terbuka tanpa internet', await p.locator('.kartu').count() >= 2);
    await p.goto(s.alamat + 'jerman'); cek('alamat folder tanpa garis miring tetap benar tanpa internet', p.url() === s.alamat + 'jerman/' && await p.evaluate(() => !!document.querySelector('#app').children.length), p.url());
    await p.goto(s.alamat + 'tidak/ada'); cek('alamat tak dikenal kembali ke halaman depan', p.url() === s.alamat, p.url());
    cek('tidak ada galat JS', !galat.length, galat.join(' | '));
    s.mati = false; s.tunda = 6000; const t0 = Date.now(); await p.goto(s.alamat + 'index.html', { waitUntil: 'commit' }); const t = Date.now() - t0; s.tunda = 0;
    cek(`internet lambat: halaman simpanan tampil setelah ${(t / 1000).toFixed(1)} detik`, t > 3000 && t < 5500);
    await c.close();
  }
  /* 2. Rilis baru saat dua tab terbuka */
  {
    s.akar = A.ke; const c = await b.newContext(), p1 = await c.newPage();
    await p1.goto(s.alamat); await siap(p1); await p1.evaluate(o => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)), PROGRES);
    await p1.goto(s.alamat + 'mandarin/index.html'); await p1.waitForSelector('main');
    cek('tab lama memakai rilis A', sama(await lihat(p1), 'A')); await p1.evaluate(() => fetch('./audio/k1-1.mp3').then(r => r.arrayBuffer()));
    s.akar = B.ke; s.catatan.length = 0;
    const p2 = await c.newPage(); await p2.goto(s.alamat + 'jerman/index.html'); await p2.waitForSelector('#app > *');
    cek('tab baru langsung memakai rilis B', sama(await lihat(p2), 'B'), tulis(await lihat(p2)));
    await p2.waitForTimeout(800);
    cek('tab lama tetap memakai rilis A', sama(await lihat(p1), 'A'), tulis(await lihat(p1)));
    cek('data yang belum tersimpan tidak diambil dari rilis B', await p1.evaluate(() => fetch('./data/l3.json').then(r => r.status)) === 409);
    await p1.waitForSelector('#rilis-baru', { timeout: 3000 }).then(() => cek('tab lama ditawari memuat ulang', true), () => cek('tab lama ditawari memuat ulang', false));
    cek('berkas yang isinya tidak berubah tetap terbuka di tab lama', await p1.evaluate(() => fetch('./data/l2.json').then(r => r.ok)));
    await p1.click('#rilis-baru >> text=Muat ulang'); await p1.waitForLoadState('load'); await p1.waitForSelector('main');
    cek('setelah dimuat ulang, tab lama memakai rilis B', sama(await lihat(p1), 'B'), tulis(await lihat(p1)));
    const kini = JSON.parse(await p1.evaluate(() => localStorage.getItem('empatnada:1')));
    cek('progres utuh setelah pembaruan', tulis(kini.kartu) === tulis(JSON.parse(PROGRES['empatnada:1']).kartu), tulis(kini.kartu));
    s.mati = true; await p1.reload(); await p1.waitForSelector('main'); cek('internet putus sebelum rilis B bertugas: seluruhnya rilis A', sama(await lihat(p1), 'A'), tulis(await lihat(p1))); s.mati = false;
    await p2.close(); await p1.goto('about:blank'); await p1.waitForTimeout(1500); await p1.goto(s.alamat + 'mandarin/index.html'); await p1.waitForSelector('main');
    cek('setelah semua tab ditutup, rilis B bertugas dan simpanan rilis A dibersihkan', await tugas(p1, B));
    s.catatan.length = 0; await p1.evaluate(() => fetch('./audio/k1-1.mp3').then(r => r.arrayBuffer()));
    cek('rekaman yang tidak berubah tidak diunduh ulang', !s.catatan.some(u => u.includes('k1-1.mp3')));
    await lihat(p1); s.mati = true; await p1.reload(); await p1.waitForSelector('main');
    cek('tanpa internet setelah pembaruan: seluruhnya rilis B', sama(await lihat(p1), 'B'), tulis(await lihat(p1))); s.mati = false;
    cek('progres tetap utuh tanpa internet', tulis(JSON.parse(await p1.evaluate(() => localStorage.getItem('empatnada:1'))).kartu) === tulis(kini.kartu));
    await c.close();
  }
  /* 3. Satu tab, rilis berganti-ganti, internet kadang putus: setiap halaman harus melihat satu rilis saja */
  {
    s.akar = A.ke; const c = await b.newContext(), p = await c.newPage(); await p.goto(s.alamat); await siap(p);
    let campur = [], n = 0; const urut = [A, B, B, C, A, C, B, A, A, C, B, C];
    for (const [i, r] of urut.entries()) {
      s.akar = r.ke; s.mati = false;
      await p.goto(s.alamat + (i % 2 ? 'jerman/index.html' : 'mandarin/index.html')); const o = await lihat(p); n++;
      if (!sama(o, r.r)) campur.push(`${r.r}: ${tulis(o)}`);
      if (i % 3 === 0) await p.waitForTimeout(700);   // kadang rilis barunya sempat terpasang, kadang tidak
      if (i % 4 === 3) { await p.goto('about:blank'); await p.waitForTimeout(600); }   // semua tab tertutup: rilis baru boleh bertugas
      s.mati = true; await p.goto(s.alamat + 'mandarin/index.html'); const t = await lihat(p); n++;
      if (new Set([t.versi, t.l1, t.a1, t.k].filter(x => x !== 'putus')).size !== 1) campur.push(`putus setelah ${r.r}: ${tulis(t)}`);
    }
    cek(`${n} kunjungan selama rilis berganti: tidak ada campuran`, !campur.length, '\n' + campur.join('\n'));
    await c.close();
  }
} finally { await b.close(); await s.tutup(); rmSync(kerja, { recursive: true, force: true }); }
console.log(gagal ? `${gagal} gagal` : 'mode tanpa internet: semua lulus'); process.exit(gagal ? 1 : 0);
