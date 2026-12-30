/* Uji halaman Empat Nada di browser: satu dudukan Belajar, satu sesi Ulang, tes kilat, tutup-buka di tengah tes, penempatan, cadangan, gagal muat, papan ketik,
   tombol kembali browser, peragaan yang tampil sekali, bagian terkunci dan tes lompat.
   node mandarin/tes/halaman-layar.mjs                               membangun situsnya sendiri ke folder sementara, lalu menguji semuanya
   node mandarin/tes/halaman-layar.mjs ulang,cadangan                uji tertentu saja
   node mandarin/tes/halaman-layar.mjs http://localhost:4173/ ulang  situs yang sudah dilayani */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { layani } from '../../tes/server.mjs';
const arg = process.argv.slice(2), alamat = arg[0]?.startsWith('http') ? arg.shift() : '', hanya = arg[0] ?? '';
let dasar = alamat, tutup = async () => {};
if (!alamat) {
  const akar = join(import.meta.dirname, '../..'), ke = mkdtempSync(join(tmpdir(), 'halaman-')), jalan = (...a) => execFileSync(process.execPath, a, { cwd: akar, stdio: ['ignore', 'ignore', 'inherit'] });
  jalan('jerman/alat/index.mjs'); jalan('node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error', '--outDir', ke, '--emptyOutDir');
  const s = await layani(ke); dasar = s.alamat; tutup = async () => { await s.tutup(); rmSync(ke, { recursive: true, force: true }); };
}
const HAL = dasar.replace(/\/?$/, '/') + 'mandarin/index.html';
let gagal = 0; const cek = (nama, ok, ket = '') => { if (!ok) gagal++; console.log(`${ok ? 'ok   ' : 'GAGAL'} ${nama}${ket === '' ? '' : `  [${ket}]`}`); };
const l1 = JSON.parse(readFileSync(new URL('../../public/mandarin/data/l1.json', import.meta.url))), menit = Math.round(Date.now() / 60000);
const kartu = (tempo, kuat, state = 2) => [menit + tempo, kuat, 5, 3, 0, state, menit - 9000, Math.round(kuat), 0];
/** Semua peragaan dianggap sudah dilihat, supaya uji lain langsung sampai ke isinya. Peragaannya sendiri diuji di `peragaan` dan `pemula`. */
const PERMAINAN = ['nada', 'embus', 'jalur', 'lima', 'sisip', 'tulis', 'rakit', 'dikte'];
const tutor = Object.fromEntries([...PERMAINAN.map(x => `main:${x}`), 'ulang', ...['jodoh', 'ingat', 'dengar', 'tulis'].map(x => `ulang:${x}`), 'belajar', 'belajar:awal', 'belajar:kata'].map(x => [x, 1]));
const kosong = { kartu: {}, bab: {}, tutor, jurus: {}, rekor: {}, tes: [], atur: { suara: false, lingkup: 1, pinyin: true, laju: 1 } };
/** Semua bab dan pola sudah tuntas, jadi bacaan pertama yang sedang dikerjakan dan tidak terkunci. */
const terbuka = (isi = kosong) => ({ ...structuredClone(isi), bab: Object.fromEntries([...l1.bab, ...l1.pola].map(x => [x.id, 1])) });

const b = await chromium.launch();
async function buka(isi, rute, o = {}) {
  const c = await b.newContext({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], ...o }), h = await c.newPage(); h.setDefaultTimeout(6000);
  h.galat = []; h.on('pageerror', e => h.galat.push(e.message));
  if (isi) { await h.goto(dasar.replace(/\/?$/, '/') + 'privasi.html'); await h.evaluate(x => localStorage.setItem('empatnada:1', x), typeof isi === 'string' ? isi : JSON.stringify(isi)); }
  await h.goto(`${HAL}#${rute}`); return h;
}
const simpanan = async h => { await h.waitForTimeout(350); return h.evaluate(() => JSON.parse(localStorage.getItem('empatnada:1'))); };
const klikJika = async l => { if (await l.count()) { await l.first().click(); return true; } return false; };

const uji = {
  async belajar() {
    const h = await buka(kosong, 'belajar'); await h.locator('.it.ini .kpit').click(); await h.waitForSelector('.kenal');
    const n = +(await h.locator('.hit').innerText()).split('/')[1]; let langkah = 0;
    while (!(await h.locator('.hsl').count()) && langkah++ < 120) {
      if (await h.locator('.kenal').count()) { await h.locator('.kaki .tbl').last().click(); continue; }
      const p = h.locator('.pil button:not(:disabled)'); if (await p.count()) { await p.nth(langkah % await p.count()).click(); await h.waitForTimeout(40); }
      if (!(await klikJika(h.locator('.kuis .kaki .tbl')))) await h.waitForTimeout(260);
    }
    const s = await simpanan(h), baru = Object.keys(s.kartu).length, bab = l1.bab[0].kata.length;
    cek('Belajar: satu dudukan paling banyak 10 kata, dua langkah per kata', n <= 20 && baru === n / 2, `${baru} dari ${bab} kata, ${langkah} ketukan`);
    cek('Belajar: semua kata baru masuk jadwal arti dulu', !Object.keys(s.bunyi).length && !Object.keys(s.tulisan).length);
    const teks = await h.locator('.hsl').innerText();
    cek('Belajar: titik berhenti menyebut sisanya dan memberi dua pilihan', /Boleh berhenti di sini/.test(teks) && (await h.locator('.hsl .kaki .tbl').allInnerTexts()).join() === 'Lanjut,Cukup dulu', teks.match(/\d+ dari \d+ kata di bab ini[^.]*/)?.[0]);
    await h.getByText('Cukup dulu').click();
    await h.locator('.it.ini').getByText('Lanjut').waitFor({ timeout: 3000 }).catch(() => {});   // daftarnya muncul perlahan, jadi belum terbaca seketika
    cek('Belajar: kembali ke daftar dengan kemajuan bab', /Lanjut/.test(await h.locator('.it.ini').innerText()));
    await h.locator('.it.ini .kpit').click(); await h.waitForSelector('.kenal');
    cek('Belajar: dudukan berikutnya berisi kata yang belum', (await h.locator('.kenal h1').innerText()).length > 0 && !h.galat.length, h.galat.join());
    await h.context().close();
  },
  async cobatulis() {
    // kata dua aksara pertama di bab 1; kata sebelumnya dianggap sudah dipelajari
    const isi = structuredClone(kosong), bab = l1.bab[0].kata.map(i => l1.kata.find(k => k.i === i)), ke = bab.findIndex(k => [...k.h].length === 2);
    bab.slice(0, ke).forEach(k => { isi.kartu[k.i] = kartu(5000, 30); });
    const h = await buka(isi, 'belajar'); await h.locator('.it.ini .kpit').click(); await h.waitForSelector('.kenal');
    const kata = [...await h.locator('.kenal h1 span').innerText()]; await h.getByText('Coba tulis').click(); await h.waitForTimeout(300);
    // goresan bertinta yang tampak di tiap petak (kelompok kedua milik hanzi-writer), dan tebal goresan pengguna di layar
    const tampak = () => h.evaluate(() => [...document.querySelectorAll('.kenal .hz svg')].map(v => { const g = v.querySelectorAll(':scope>g>g')[1]; return getComputedStyle(g).display === 'none' ? 0 : [...g.querySelectorAll('path')].filter(p => +getComputedStyle(p).opacity > 0).length; }).join());
    const tebal = () => h.evaluate(() => { const p = [...document.querySelectorAll('.kenal .hz svg>g>path')].at(-1); return p ? +p.getAttribute('stroke-width') * p.getScreenCTM().a : 0; });
    const data = n => JSON.parse(readFileSync(new URL(`../../public/mandarin/data/${n}.json`, import.meta.url))), penuh = [], hasil = []; let pena = 0;
    for (const [i, c] of kata.entries()) {
      const g = data(`goresan/${data('goresan/peta')[c]}`)[c].medians, k = await h.locator('.kenal .hz>span').nth(i).boundingBox(), t = k.width * .09, sk = (k.width - 2 * t) / 1024;
      for (const m of g) { const [a, ...sisa] = m.map(([x, y]) => [k.x + t + x * sk, k.y + t + (900 - y) * sk]); await h.mouse.move(...a); await h.mouse.down(); for (const q of sisa) await h.mouse.move(...q, { steps: 2 }); pena ||= await tebal(); await h.mouse.up(); }
      await h.waitForTimeout(450); penuh.push(g.length); hasil.push(await tampak());
    }
    cek('Coba tulis: hanzi yang selesai ditulis tetap bertinta', hasil[0] === `${penuh[0]},0` && hasil[1] === penuh.join(), `${kata.join('')}: ${hasil.join(' lalu ')}`);
    cek('Coba tulis: tinta pengguna setidaknya 5 piksel', pena >= 4.99, pena.toFixed(1));
    await h.getByText('Lihat contoh').click(); await h.waitForTimeout(300); await h.getByText('Coba tulis').click(); await h.waitForTimeout(300);
    cek('Coba tulis: mengulang mulai dari petak kosong', (await tampak()) === '0,0' && !h.galat.length, h.galat.join()); await h.context().close();
  },
  async pola() {
    const buka1 = async (p, ganti) => {
      const isi = terbuka(); delete isi.bab[p.id]; const h = await buka(isi, 'belajar'), d = structuredClone(l1); if (ganti) { ganti(d.pola.find(x => x.id === p.id)); await h.route('**/data/l1.json', r => r.fulfill({ json: d })); await h.reload(); }
      await h.locator(`[data-buka="b:${p.id}"]`).click(); await h.waitForSelector('.p-rumus'); return h;
    };
    const jenis = h => h.evaluate(() => document.querySelector('.pol')?.className.replace('pol p-', '') ?? (document.querySelector('.ssn') ? 'soal' : 'akhir')), hit = h => h.locator('.hit').innerText(), utama = h => h.locator('.kaki .tbl').last();
    const jalan = async (h, saat = async () => {}) => {   // dari halaman pertama sampai layar akhir; susunannya dijawab menurut kuncinya
      const lewat = [], label = [], buruk = [], letak = new Set(), jawab = new Map(l1.pola.flatMap(p => p.contoh.map(c => [c.a, c.t.filter(t => t.p).map(t => t.h)])));
      for (let i = 0; i < 30; i++) {
        const j = await jenis(h); if (j === 'akhir') break; lewat.push(j);
        if (j === 'soal') { const g = await h.evaluate(() => Math.max(document.documentElement.scrollHeight - innerHeight, 0) + document.querySelectorAll('.kaki').length); if (g) buruk.push(`soal sebelum dijawab: ${g}`); for (const k of jawab.get(await h.locator('.kuis .tanya').innerText())) await h.locator('.ssn .bawah .kp:not(:disabled)').filter({ hasText: new RegExp(`^${k}$`) }).first().click(); await utama(h).filter({ hasText: 'Lanjut' }).waitFor(); }
        const r = await h.evaluate(() => { const t = [...document.querySelectorAll('.kaki .tbl')].at(-1), b = t.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(t); return { gulir: document.documentElement.scrollHeight - innerHeight, lebar: document.documentElement.scrollWidth - innerWidth, baris: g.getClientRects().length, letak: `${Math.round(b.right)},${Math.round(b.bottom)}`, fokus: document.activeElement.matches('h1, h2, .kaki .tbl'), kaki: [...document.querySelectorAll('.kaki :is(button, a)')].map(x => x.textContent.trim()).join('+'), mundur: document.querySelectorAll('.bilah .mdr').length, keluar: document.querySelectorAll('.bilah [aria-label="Keluar"]').length }; });
        if (r.gulir > 0 || r.lebar > 0 || r.baris !== 1 || !r.fokus || r.keluar !== 1 || r.mundur !== +(i > 0) || r.kaki.split('+').length !== (j === 'soal' ? 1 : 2)) buruk.push(`${j}: ${JSON.stringify(r)}`); letak.add(r.letak); label.push(await utama(h).innerText()); await saat(j, i); await utama(h).click();
      }
      return { lewat, label, buruk, letak: [...letak] };
    };
    const susun = p => p.contoh.filter(c => { const n = c.t.filter(t => t.p).length; return n >= 3 && n <= 11; }).length, p = l1.pola.find(x => x.urai && x.kasus?.t?.[0] && x.contoh.length > 2 && susun(x));
    {
      const h = await buka1(p), n = susun(p), arti = [], r = await jalan(h, async j => { if (j === 'contoh') { arti.push(await h.locator('.srt').count()); await h.locator('.kmt button.tk').first().click(); await h.locator('.gl.ada').waitFor(); } });
      const urut = ['rumus', 'urai', ...p.contoh.slice(1).map(() => 'contoh'), 'awas', ...Array(n).fill('soal')];
      cek('Pola: satu hal per halaman, dari rumus sampai latihan', r.lewat.join() === urut.join(), r.lewat.join(' '));
      cek('Pola: tombolnya Lanjut, lalu Mulai latihan tanpa tambahan apa pun', r.label.join() === urut.map((x, i) => (x !== 'soal' && urut[i + 1] === 'soal' ? 'Mulai latihan' : 'Lanjut')).join(), r.label.join(' / '));
      cek('Pola: semua halamannya pas di 360x640, kakinya paling banyak dua tombol, mundur di bilah atas, tombol utama satu baris dan tidak berpindah', !r.buruk.length && r.letak.length === 1, [...r.buruk, ...r.letak].join(' | '));
      cek('Pola: kata polanya distabilo dan kata di contoh bisa diketuk', arti.length === p.contoh.length - 1 && arti.every(Boolean));
      cek('Pola: tuntas dan semua susunannya tepat', (await simpanan(h)).bab[p.id] === 1 && /Polanya sudah kamu pegang/.test(await h.locator('.kuis h1').innerText()) && (await h.locator('.kuis').innerText()).includes(`${n} dari ${n} kalimat tepat`) && !h.galat.length, h.galat.join());
      await h.getByText('Lihat polanya', { exact: true }).click(); cek('Pola: dari layar akhir kembali ke rumusnya', await jenis(h) === 'rumus' && (await hit(h)).startsWith('1/')); await h.context().close();
    }
    {
      const h = await buka1(p), lanjut = async n => { for (let i = 0; i < n; i++) await utama(h).click(); }, no = async () => +(await hit(h)).split('/')[0], jeda = () => h.waitForTimeout(200);
      cek('Pola: halaman pertama tanpa tombol mundur', await h.locator('.bilah .mdr').count() === 0); await lanjut(3); const a = await no(); await h.locator('.bilah .mdr').click(); const b = await no(); await jeda(); await h.goBack(); await jeda(); const c = await no(); await h.keyboard.press('Escape'); await jeda(); const d = await no();
      cek('Pola: tombol mundur, tombol kembali, dan Escape masing-masing mundur satu halaman', [a, b, c, d].join() === '4,3,2,1', [a, b, c, d].join());
      const m = 2 + p.contoh.length; await lanjut(m); const soal = await jenis(h); await h.locator('.bilah .mdr').click(); cek('Pola: dari latihan pertama mundur ke Hati-hati', soal === 'soal' && await jenis(h) === 'awas', soal);
      const awas = await h.evaluate(() => ({ mau: document.querySelector('.mau').textContent, salah: !!document.querySelector('.slh .crk') && !document.querySelector('.slh button, .slh small'), benar: document.querySelectorAll('.bnr button.tk').length, suara: document.querySelectorAll('.bnr .spk').length }));
      cek('Pola: Hati-hati menyebut maksudnya dulu, yang salah dicoret dan tidak bisa dibunyikan, yang benar bisa', awas.mau === `Mau bilang: ${p.kasus.a}` && awas.salah && awas.benar > 1 && awas.suara === 1, JSON.stringify(awas));
      await h.getByRole('button', { name: 'Keluar', exact: true }).click(); await h.waitForSelector('.jalur'); cek('Pola: tanda silang langsung keluar, belum tuntas', !(await simpanan(h)).bab[p.id] && !h.galat.length, h.galat.join());
      await jeda(); await h.locator(`[data-buka="b:${p.id}"]`).click(); await h.waitForSelector('.p-rumus'); await jeda(); await h.goBack(); await h.waitForSelector('.jalur'); cek('Pola: kembali dari halaman pertama keluar ke daftar', await h.locator('.pol').count() === 0); await h.context().close();
    }
    {
      const h = await buka1(p, x => { delete x.urai; delete x.kasus; for (const c of x.contoh) { delete c.c; delete c.s; } }), r = await jalan(h);
      cek('Pola tanpa uraian dan tanpa contoh salah tetap jalan', r.lewat.join() === ['rumus', ...p.contoh.map(() => 'contoh'), 'awas', ...Array(susun(p)).fill('soal')].join() && !r.buruk.length && !h.galat.length, [r.lewat.join(' '), ...r.buruk, ...h.galat].join(' | ')); await h.context().close();
      const g = await buka1(p, x => { x.contoh = x.contoh.map(c => ({ ...c, t: c.t.slice(0, 2) })); delete x.urai; delete x.kasus; delete x.awas; }), q = await jalan(g);
      cek('Pola tanpa latihan ditutup dengan Selesai dan tercatat tuntas', q.label.at(-1) === 'Selesai' && !q.lewat.includes('soal') && (await simpanan(g)).bab[p.id] === 1 && !g.galat.length, q.label.join(' / ')); await g.context().close();
    }
  },
  async ulang() {
    const isi = structuredClone(kosong); isi.bunyi = {}; isi.tulisan = {};
    l1.kata.slice(0, 16).forEach((k, i) => { if (i < 7) isi.kartu[k.i] = kartu(-30, 1.5, 1); else if (i < 13) isi.kartu[k.i] = kartu(-30, 9); else isi.tulisan[k.i] = kartu(-30, 3); });
    isi.bunyi[l1.kata[8].i] = kartu(-20, 1);   // kata ke-8 juga jatuh tempo bunyinya
    const h = await buka(isi, 'ulang'); await h.locator('.ulg .tbl').waitFor();
    cek('Ulang: satu ajakan, jumlahnya di judul, muat di layar terkecil', await h.locator('.ulg .tbl').innerText() === 'Mulai ulangan' && /^16 kata/.test(await h.locator('.ulg h1').innerText()) && await h.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
    await h.locator('.ulg .tbl').click();
    const jumpa = {}; let i = 0;
    while (!(await h.locator('.hsl').count()) && i++ < 80) {
      if (await h.locator('.papan').count()) {
        jumpa.jodoh = (jumpa.jodoh ?? 0) + 1; const nomor = await h.locator('[data-ki]:not(.ok)').evaluateAll(e => e.map(x => x.dataset.ki));
        for (const [n, x] of nomor.entries()) {
          if (n === 0) { const a = await h.locator(`[data-ki="${x}"]`).boundingBox(), c = await h.locator(`[data-ka="${x}"]`).boundingBox(); await h.mouse.move(a.x + 50, a.y + 20); await h.mouse.down(); await h.mouse.move(a.x + 120, a.y + 30); await h.mouse.move(c.x + 30, c.y + 20); await h.mouse.up(); }
          else { await h.locator(`[data-ki="${x}"]`).click(); await h.locator(`[data-ka="${x}"]`).click(); }
        }
        await h.waitForTimeout(1250); continue;
      }
      if (await klikJika(h.getByText('Tulis di kertas saja'))) jumpa.tulis = (jumpa.tulis ?? 0) + 1;
      if (await klikJika(h.getByRole('button', { name: 'Buka hanzinya' }))) jumpa.ingat = (jumpa.ingat ?? 0) + 1;
      if (await klikJika(h.getByRole('button', { name: 'Ingat', exact: true }))) continue;
      const p = h.locator('.pil button:not(:disabled)');
      if (await p.count()) { jumpa.dengar = (jumpa.dengar ?? 0) + 1; await p.first().click(); await h.waitForTimeout(80); if (!(await klikJika(h.locator('.kuis .kaki .tbl')))) await h.waitForTimeout(800); continue; }
      await h.waitForTimeout(100);
    }
    const s = await simpanan(h);
    cek('Ulang: menjodohkan, mengingat, mendengar, dan menulis semua muncul', ['jodoh', 'ingat', 'dengar', 'tulis'].every(x => jumpa[x]), JSON.stringify(jumpa));
    cek('Ulang: tulisan yang benar dijadwalkan lebih jauh', l1.kata.slice(13, 16).every(k => s.tulisan[k.i][0] > menit + 1000));
    cek('Ulang: tidak ada keterampilan lain yang masih menagih kata yang sama hari ini', l1.kata.slice(0, 16).filter(k => ['kartu', 'bunyi', 'tulisan'].filter(l => s[l][k.i]?.[0] <= menit).length > 0).length === 0);
    cek('Ulang: tanpa galat', !h.galat.length && /kata/.test(await h.locator('.hsl .satuan').innerText()), h.galat.join()); await h.context().close();
  },
  /** Kata yang meleset ditanya sekali lagi di akhir sesi, tanpa dihitung dua kali; sesudahnya jadwalnya bisa dibuka. */
  async meleset() {
    const isi = structuredClone(kosong); isi.bunyi = {}; isi.tulisan = {}; l1.kata.slice(0, 2).forEach(k => { isi.kartu[k.i] = kartu(-30, 1.5, 1); }); isi.kartu[l1.kata[2].i] = kartu(3 * 1440, 9);
    const h = await buka(isi, 'ulang'); await h.locator('.ulg .tbl').click(); const judul = [];
    for (const x of ['Lupa', 'Ingat', 'Ingat']) { judul.push(await h.locator('.igt2 h1').innerText()); await h.getByRole('button', { name: 'Buka hanzinya' }).click(); await h.getByRole('button', { name: x, exact: true }).click(); }
    await h.waitForSelector('.hsl'); const teks = await h.locator('.hsl').innerText();
    cek('Ulang: yang meleset ditanya sekali lagi di akhir', /sekali lagi/.test(judul[2]) && !/sekali lagi/.test(judul[0] + judul[1]), judul.join(' | ')); cek('Ulang: hasil tetap menghitung jawaban pertama', /^1\s+dari 2 kata/.test(teks), teks.slice(0, 40).replace(/\s+/g, ' '));
    await h.locator('.hsl .kaki .tbl').last().click(); await h.locator('.jwl').click(); await h.waitForSelector('.jwh');
    const hari = await h.locator('.jwh h2').allInnerTexts(); await h.locator('.jwh h2 button').last().click(); const isiHari = await h.locator('.jwh .dk li').count(); await h.goBack(); await h.locator('.ulg h1').waitFor();
    cek('Ulang: jadwal per hari bisa dibuka, tombol kembali pulang ke Ulang', hari.length >= 2 && isiHari >= 1 && !h.galat.length, hari.join(' | ').replace(/\s+/g, ' ') + h.galat.join()); await h.context().close();
  },
  async kilat() {
    for (const l of [1, 2, 3, 5]) {
      const isi = structuredClone(kosong); isi.atur.lingkup = l;
      const h = await buka(isi, 'tes'); await h.locator('.pilihan .tbl').first().click(); await h.waitForSelector('.krt .ljk');
      let jawab = 0; const n = await h.locator('.ljk button').count();
      for (let i = 0; i < n; i++) {
        const r = h.locator('.pil [role=radio]');
        if (await r.count()) { await r.nth(i % await r.count()).click(); jawab++; }
        else if (await h.locator('.ssn').count()) { while (await h.locator('.ssn .bawah .kp:not(:disabled)').count()) await h.locator('.ssn .bawah .kp:not(:disabled)').first().click(); jawab++; }
        else if (await klikJika(h.getByText('Tidak bisa menggambar?'))) { await h.locator('.pil button').first().click(); jawab++; }
        await h.locator('.kaki .tbl').last().click();
      }
      await h.locator('.tny').getByText('Kumpulkan', { exact: true }).click(); await h.waitForSelector('.nil');
      const s = await simpanan(h);
      cek(`Tes kilat HSK ${l}: ${n} soal terjawab dan dinilai`, n === 15 && jawab === n && s.tes.length === 1 && s.tes[0].b.reduce((a, x) => a + x[2], 0) === 15 && !(await h.evaluate(() => localStorage.getItem('empatnada:tes'))) && !h.galat.length, `nilai ${s.tes[0]?.n}/${s.tes[0]?.maks} ${h.galat.join()}`);
      await h.context().close();
    }
  },
  async gambar() {
    const layar = async (l, ukuran) => { const isi = structuredClone(kosong); isi.atur.lingkup = l; const h = await buka(isi, 'tes', ukuran ? { viewport: ukuran } : {}); await h.waitForSelector('.tsh .pilihan'); return h; };
    for (const [l, ukuran] of [[1, { width: 360, height: 640 }], [3, { width: 360, height: 640 }], [2, { width: 390, height: 844 }]]) {
      const h = await layar(l, ukuran); await h.locator('.tsh > .pilihan .tbl').nth(1).click(); await h.waitForSelector('.pil.gbr'); await h.waitForTimeout(150);
      const r = await h.evaluate(async () => { const b = [...document.querySelectorAll('.pil.gbr button')], kaki = document.querySelector('.krt>.kaki').getBoundingClientRect().top; return { n: b.length, muat: b.every(x => x.getBoundingClientRect().bottom <= kaki + 1) && document.documentElement.scrollHeight <= innerHeight, nama: b.map(x => x.firstElementChild.getAttribute('aria-label')),
        ada: (await Promise.all(b.map(x => fetch(/url\("?(.+?)"?\)/.exec(getComputedStyle(x.firstElementChild).maskImage)[1]).then(q => q.ok)))).every(Boolean), besar: Math.min(...b.flatMap(x => { const q = x.firstElementChild.getBoundingClientRect(); return [q.width, q.height]; })) }; });
      cek(`Soal bergambar HSK ${l} di ${ukuran.width}x${ukuran.height}: tiga gambar terlihat tanpa menggulir`, r.n === 3 && r.muat && r.ada && r.besar >= 64 && new Set(r.nama).size === 3 && !h.galat.length, `${r.nama.join(' / ')}, ${Math.round(r.besar)} px ${h.galat.join()}`);
      if (l === 1) {
        await h.locator('.pil.gbr button').first().focus(); await h.keyboard.press('ArrowRight'); await h.locator('.pil.gbr button[aria-checked=true]').nth(0).waitFor().catch(() => {}); cek('Soal bergambar: panah berpindah gambar', await h.locator('.pil.gbr button').nth(1).getAttribute('aria-checked') === 'true');
        await h.locator('.bln button').first().click(); cek('Tes panjang: bagian lain diringkas dan bisa dituju', /^21\. Baca/.test(await h.locator('.kuis h1').innerText()) && /1\/20/.test(await h.locator('.bln').innerText()), await h.locator('.bln').innerText());
      }
      await h.context().close();
    }
    const h = await layar(1); await h.route('**/gambar/*.svg', r => r.abort()); await h.locator('.tsh > .pilihan .tbl').first().click(); await h.waitForSelector('.krt .ljk'); let g = 0; for (let i = 0; i < 15; i++) { g += await h.locator('.pil.gbr').count(); await h.locator('.ljk button').nth(i).click(); }
    cek('Gambar gagal dimuat: tesnya tetap jalan dengan pilihan arti', g === 0 && await h.locator('.ljk button').count() === 15 && !h.galat.length, h.galat.join()); await h.context().close();
  },
  async karangan() {
    const isi = structuredClone(kosong); isi.atur = { ...isi.atur, lingkup: 4, buka: 4 }; const h = await buka(isi, 'tes'), l4 = JSON.parse(readFileSync(new URL('../../public/mandarin/data/l4.json', import.meta.url))), contoh = l4.cerita.find(c => c.id === 'cc2').k.map(k => k.t.map(t => t.h).join('')).join('');
    const masuk = async () => { await h.getByText('Latihan karangan').click(); await h.waitForSelector('.krg textarea'); }; await masuk(); const awal = await simpanan(h), judul = await h.locator('.krg h1').innerText();
    cek('Karangan: belum menulis, belum bisa dicocokkan', await h.getByRole('button', { name: 'Cocokkan' }).isDisabled());
    await h.locator('.krg textarea').fill('大熊猫很可爱'); cek('Karangan: kata yang sudah dipakai ditandai, aksara dihitung', await h.locator('.wjb .ada').count() === 2 && /^6\/80/.test(await h.locator('.hit').innerText()));
    await h.reload(); await h.waitForSelector('.tsh h1'); await masuk(); for (let i = 0; i < 9 && await h.locator('.krg h1').innerText() !== judul; i++) await h.getByText('Tugas lain').click();
    cek('Karangan: tulisan bertahan setelah halaman dibuka ulang', await h.locator('.krg textarea').inputValue() === '大熊猫很可爱');
    await h.getByRole('button', { name: 'Cocokkan' }).click(); const t = await h.locator('.krg').innerText(); cek('Karangan: yang kurang disebut', /2 dari 4 kata dipakai/.test(t) && /Belum: 世界、游客/.test(t) && /Kurang 74 dari 80/.test(t));
    await h.waitForTimeout(200); await h.goBack(); await h.waitForTimeout(200); await h.locator('.krg textarea').fill(contoh); await h.getByRole('button', { name: 'Cocokkan' }).click(); cek('Karangan: tombol kembali ke tulisan, lalu semua yang pasti terpenuhi', await h.locator('.ckm li').count() === 3 && !/Belum|Kurang|Pakai/.test(await h.locator('ul.ckm').innerText()));
    await h.getByText('Lihat contoh').click(); cek('Karangan: contohnya bacaan yang ada di buku', (await h.locator('.cth').first().innerText()) === contoh && await h.locator('.cth mark').count() >= 4);
    await h.getByRole('button', { name: 'Selesai' }).click(); await h.waitForSelector('.tsh h1'); const akhir = await simpanan(h);
    cek('Karangan: tidak memengaruhi nilai atau progres', JSON.stringify([akhir.tes, akhir.kartu, akhir.bab]) === JSON.stringify([awal.tes, awal.kartu, awal.bab]) && !h.galat.length, h.galat.join()); await h.context().close();
    const r = await buka(kosong, 'tes'); await r.waitForSelector('.tsh h1'); cek('Karangan: hanya ditawarkan mulai HSK 4', await r.getByText('Latihan karangan').count() === 0); await r.context().close();
  },
  async cakap() {
    // suaranya tiruan (potongan kata HSK 1), supaya alurnya bisa diuji walaupun suara dialognya belum dibuat. `bunyi` mencatat tiap potongan yang mulai berbunyi
    const au = l1.kata.filter(k => k.au && k.au[2] > .45 && k.au[2] < .8).map(k => k.au), kolam = JSON.parse(readFileSync(new URL('../../public/mandarin/data/dialog.json', import.meta.url))); let a = 0;
    for (const d of kolam) for (const x of [...d.k, d.q]) { x.au = au[a++ % au.length]; x.sin = 1; }
    const masuk = async (l, ke, o = {}) => {
      const isi = structuredClone(kosong); isi.atur.lingkup = l; isi.atur.buka = l; const h = await buka(isi, 'rapor', o);
      await h.context().addInitScript(() => { window.bunyi = []; const mulai = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (t, dari, lama) { if (lama) window.bunyi.push([performance.now(), dari, lama]); return mulai.call(this, t, dari, lama); }; });
      await h.route('**/data/dialog.json', r => (o.rusak ? r.abort() : r.fulfill({ json: kolam }))); await h.goto(`${HAL}#tes`); await h.reload(); if (ke !== undefined) { await h.locator('.tsh > .pilihan .tbl').nth(ke).click(); await h.waitForSelector('.krt .ljk'); } return h;
    };
    const soal = h => h.evaluate(() => JSON.parse(localStorage.getItem('empatnada:tes'))), bunyi = h => h.evaluate(() => window.bunyi.splice(0)), status = h => h.locator('.bigspk small').innerText();
    const nomor = async h => { const t = await soal(h); return t.b.flatMap((x, i) => (x.s.suara?.cakap ? [i] : [])); }, ke = (h, i) => h.locator(`.ljk button[aria-label^="Soal ${i + 1},"]`).click(), diputar = (h, i) => h.evaluate(i => JSON.parse(localStorage.getItem('empatnada:tes:jawab')).putar[i] ?? 0, i);
    const habis = h => h.waitForFunction(() => !document.querySelector('.bigspk .bunyi'), null, { timeout: 20000 });
    {
      const h = await masuk(5, 1), n = await nomor(h), t = await soal(h), d = i => t.b[i].s.suara.cakap, utuh = i => [...d(i).k, d(i).q].map(x => x.au[1]).join();
      cek('Percakapan: 14 dialog dan 6 monolog di tes HSK 5 ukuran ujian', n.length === 20 && n.filter(i => d(i).i[0] === 'm').length === 6 && t.b.length === 76, `${n.length} dari ${t.b.length} soal`);
      await bunyi(h); await ke(h, n[0]); await h.waitForFunction(() => window.bunyi.length === 1); const awal = await status(h); await h.locator('.bigspk .spk').click({ force: true });
      await h.waitForFunction(k => window.bunyi.length === k, d(n[0]).k.length + 1, { timeout: 20000 }); const tanya = await status(h); await habis(h); await h.waitForTimeout(900);
      const x = await bunyi(h), layar = await h.locator('main').innerText();
      cek('Percakapan: tiap baris berbunyi sekali, berurutan, tidak bertumpuk, lalu pertanyaannya', x.map(y => y[1]).join() === utuh(n[0]) && x.every((y, i) => !i || y[0] >= x[i - 1][0] + x[i - 1][2] * 1000 - 60), x.map((y, i) => (i ? Math.round(y[0] - x[i - 1][0] - x[i - 1][2] * 1000) : 0)).join(' ') + ' ms');
      cek('Percakapan: layarnya menyebut apa yang sedang terdengar, dan ketukan di tengahnya tidak dihitung', awal === 'Sedang diputar' && tanya === 'Sekarang pertanyaannya' && await status(h) === 'Rekamannya sudah habis diputar' && await h.locator('.bigspk .spk').isDisabled() && await diputar(h, n[0]) === 1, `${awal} / ${tanya}`);
      const rapat = s => s.map(t => t.h).join(''); cek('Percakapan: isi dan pertanyaannya tidak tertulis selama tes', ![...d(n[0]).k, d(n[0]).q].some(y => layar.includes(rapat(y.t)) || layar.includes(y.a)) && await h.locator('.pil button').count() === 4);
      await ke(h, n[1]); await h.waitForFunction(() => window.bunyi.length === 1); await ke(h, n[0]); await h.waitForTimeout(2600); cek('Percakapan: pindah soal menghentikan sisanya', (await bunyi(h)).length === 1);
      await ke(h, n[2]); await h.waitForFunction(() => window.bunyi.length === 1);
      const sembunyi = v => h.evaluate(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
      await sembunyi(true); await h.waitForTimeout(2600); const diam = (await bunyi(h)).length, putar = await diputar(h, n[2]); await sembunyi(false); await h.waitForTimeout(400); const lagi = await status(h), sendiri = (await bunyi(h)).length;
      await h.locator('.bigspk .spk').click(); await habis(h); cek('Percakapan: aplikasi yang tersembunyi menghentikannya, dan putarannya tidak hangus', diam === 1 && putar === 0 && !sendiri && lagi === 'Bisa diputar sekali lagi' && (await bunyi(h)).map(y => y[1]).join() === utuh(n[2]) && await diputar(h, n[2]) === 1, lagi);
      const gulir = []; for (const i of n) { await ke(h, i); await h.waitForTimeout(40); const r = await h.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]); if (r[0] > 0 || r[1] > 0) gulir.push(`${d(i).i} +${r}`); }
      cek('Percakapan: 20 soalnya pas satu layar di 360x640', !gulir.length, gulir.join(' '));
      // satu benar, satu salah, lalu keluar di tengah pemutaran
      for (const [i, benar] of [[n[0], true], [n[1], false], [n[15], false]]) { await ke(h, i); const k = t.b[i].s.kunci; await h.locator('.pil [role=radio]').nth(benar ? k : (k + 1) % 4).click(); }
      await ke(h, n[4]); await bunyi(h); await h.locator('.bigspk .spk:not(:disabled)').click({ timeout: 500 }).catch(() => {}); await ke(h, n[5]); await h.keyboard.press('Escape'); await h.getByText('Lanjutkan nanti').click(); await bunyi(h); await h.waitForTimeout(2600);
      cek('Percakapan: keluar dari tes menghentikannya', (await bunyi(h)).length === 0 && await h.locator('.tnd').count() === 1);
      await h.getByText('Lanjutkan', { exact: true }).click(); await h.waitForSelector('.krt .ljk'); for (const nama of ['Membaca', 'Menulis']) await h.locator(`.bln button[aria-label^="${nama}"]`).click(); await ke(h, 75); await h.locator('.kaki .tbl').last().click(); await h.locator('.tny').getByText('Kumpulkan', { exact: true }).click(); await h.waitForSelector('.nil'); await h.getByText('Lihat semua').click();
      const li = i => h.locator('.prs > li').nth(i), isi = async i => (await li(i).innerText()).replace(/\s+/g, ' '), ada = async i => { const s = await isi(i), c = d(i), b = c.o[c.b]; return [...c.k, c.q].every(y => s.includes(rapat(y.t)) && s.includes(y.a)) && s.includes(`${b.h} ${b.a}`); }, salah = t.b[n[1]].s.isi[(t.b[n[1]].s.kunci + 1) % 4].h;
      cek('Lembar hasil: percakapan per tokoh, terjemahan, pertanyaan, dan jawabannya', await ada(n[0]) && await ada(n[1]) && await ada(n[15]) && await li(n[0]).locator('.ckp b').count() === d(n[0]).k.length && await li(n[15]).locator('.ckp b').count() === 0 && !/Jawabanmu/.test(await isi(n[0])) && (await isi(n[1])).includes(`Jawabanmu: ${salah}`) && !h.galat.length, h.galat.join());
      cek('Lembar hasil: tidak melebar di 360 px', await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await h.context().close();
    }
    {
      const h = await masuk(2, 0), n = await nomor(h), main = () => h.locator('.bigspk .bunyi').waitFor(); await ke(h, n[0]); await main(); await habis(h); const satu = await status(h); await h.locator('.bigspk .spk').click(); await main(); await habis(h);
      cek('Percakapan HSK 2: diputar utuh dua kali, lalu habis', n.length === 2 && satu === 'Bisa diputar sekali lagi' && await status(h) === 'Rekamannya sudah habis diputar' && await diputar(h, n[0]) === 2 && await h.locator('.pil button').count() === 3, satu); await h.context().close();
    }
    {
      // berkasnya gagal dimuat, lalu tes itu (tanpa percakapan, sama seperti simpanan versi lama) dilanjutkan setelah berkasnya ada
      const h = await masuk(3, 0, { rusak: true }), n = (await nomor(h)).length; cek('Percakapan gagal dimuat: tesnya tetap 15 soal dengan soal kalimat', !n && await h.locator('.ljk button').count() === 15 && !h.galat.length, h.galat.join());
      await h.locator('.pil [role=radio]').first().click(); await h.waitForTimeout(300); await h.unroute('**/data/dialog.json'); await h.reload(); await h.getByText('Lanjutkan', { exact: true }).click(); await h.waitForSelector('.krt .ljk'); await ke(h, 14); await h.locator('.kaki .tbl').last().click(); await h.locator('.tny').getByText('Kumpulkan', { exact: true }).click(); await h.waitForSelector('.nil');
      cek('Tes yang tersimpan sebelum ada percakapan tetap bisa dilanjutkan sampai dinilai', (await simpanan(h)).tes.length === 1 && !h.galat.length, h.galat.join()); await h.context().close();
    }
  },
  async tutupbuka() {
    const h = await buka(kosong, 'tes'); await h.locator('.pilihan .tbl').first().click(); await h.waitForSelector('.krt .ljk');
    for (let i = 0; i < 4; i++) { await h.locator('.pil [role=radio]').first().click(); await h.locator('.kaki .tbl').last().click(); }
    const judul = await h.locator('.kuis h1').innerText(); await h.waitForTimeout(1300); const waktu = await h.locator('.hit').innerText();
    const c = h.context(); await h.close();   // halamannya tertutup begitu saja
    const h2 = await c.newPage(); await h2.goto(`${HAL}#tes`); await h2.waitForTimeout(2500);
    cek('Tes tertutup di tengah jalan ditawarkan lagi', /4 dari 15 soal terjawab/.test(await h2.locator('.tnd').innerText()), (await h2.locator('.tnd p').innerText()));
    await h2.getByText('Lanjutkan', { exact: true }).click(); await h2.waitForSelector('.krt .ljk');
    const det = t => { const [m, d] = t.split('.').map(Number); return m * 60 + d; }, w2 = await h2.locator('.hit').innerText();
    cek('Lanjut di soal, jawaban, dan sisa waktu yang sama', (await h2.locator('.kuis h1').innerText()) === judul && (await h2.locator('.ljk .isi').count()) === 4 && Math.abs(det(waktu) - det(w2)) <= 6, `${waktu} lalu ${w2}`);
    await h2.keyboard.press('Escape'); await h2.locator('.tny').waitFor(); await h2.getByText('Lanjutkan nanti').click();
    cek('Keluar sebentar tidak membuang tes', await h2.locator('.tnd').count() === 1);
    await h2.locator('.tsh > .pilihan .tbl').first().click(); cek('Memulai tes baru menanyakan dulu', /akan membuang/.test(await h2.locator('.tnd').innerText()));
    await h2.getByText('Batal', { exact: true }).click(); await h2.getByText('Buang', { exact: true }).click(); await h2.reload(); await h2.waitForSelector('.tsh h1');
    cek('Tes yang dibuang tidak muncul lagi', await h2.locator('.tnd').count() === 0); await c.close();
  },
  async penempatan() {
    const arti = new Map([1, 2, 3, 4, 5, 6].flatMap(l => JSON.parse(readFileSync(new URL(`../../public/mandarin/data/l${l}.json`, import.meta.url))).kata.map(k => [k.h, k])));
    const isi = structuredClone(kosong); isi.atur.lingkup = 0; const h = await buka(isi, 'tes'); await h.getByText('Mulai tes penempatan').click(); let n = 0, tutup = false;
    while (n < 40) {
      await h.waitForSelector('.krt .kuis h1, .nil'); if (await h.locator('.nil').count()) break; n++;
      if (n === 6 && !tutup) { tutup = true; const no = await h.locator('.tsb .hit').innerText(); await h.reload(); await h.getByText('Lanjutkan', { exact: true }).click(); await h.waitForSelector('.krt .kuis h1'); cek('Penempatan bertahan saat halaman dibuka ulang', (await h.locator('.tsb .hit').innerText()) === no, no); }
      await h.getByText('Tidak tahu', { exact: true }).click(); await h.waitForTimeout(60);
    }
    const s = await simpanan(h);
    cek('Penempatan: semua "Tidak tahu" menyarankan HSK 1 dan berhenti lebih awal', /Mulai dari HSK 1/.test(await h.locator('.nil h1').innerText()) && n <= 20 && !h.galat.length, `${n} soal ${h.galat.join()}`);
    cek('Penempatan: kata asing tidak ikut masuk Ulang', !Object.keys(s.kartu).length && !Object.keys(s.bunyi).length && arti.size > 5000); await h.context().close();
  },
  async cadangan() {
    const isi = structuredClone(kosong); l1.kata.slice(0, 5).forEach(k => { isi.kartu[k.i] = kartu(500, 5); });
    const h = await buka(isi, 'rapor'); await h.getByText('Salin cadangan', { exact: true }).click(); await h.getByText('Cadangan tersalin').waitFor();
    const teks = await h.evaluate(() => navigator.clipboard.readText()); cek('Cadangan: tersalin sebagai cadangan Polikambing', JSON.parse(teks).app === 'polikambing' && Object.keys(JSON.parse(teks).isi.mandarin.kartu).length === 5);
    const pulih = async t => { if (!(await h.locator('#pulih').count())) await h.getByRole('button', { name: 'Pulihkan dari cadangan' }).click(); await h.locator('#pulih').fill(t); await h.getByText('Periksa cadangan').click(); };
    // progres berubah setelah cadangan dibuat
    await h.locator('#atur-kontras').check(); await h.evaluate(() => { location.hash = 'belajar'; }); await h.locator('.it.ini .kpit').click(); await h.waitForSelector('.kenal');
    for (let i = 0; i < 10 && await h.locator('.kenal').count(); i++) await h.locator('.kaki .tbl').last().click();
    await h.locator('.pil button').first().click(); await h.waitForTimeout(100); await h.locator('.bilah .x').click(); await h.waitForSelector('.jalur'); await h.waitForTimeout(150); await h.evaluate(() => { location.hash = 'rapor'; }); await h.waitForSelector('.cdg');
    const sebelum = await simpanan(h); cek('Jawaban langsung tersimpan walau pembahasannya belum ditutup; progres sesudah cadangan bertambah', Object.keys(sebelum.kartu).length === 6 && sebelum.atur.kontras);
    await pulih(teks.slice(0, 180)); cek('Cadangan terpotong ditolak, progres tetap', /terpotong/.test(await h.locator('.cdg').innerText()) && Object.keys((await simpanan(h)).kartu).length === 6);
    await pulih(teks.replace(/\[(\d+),5,/, '["x",5,')); cek('Cadangan rusak sebagian ditolak, progres tetap', /rusak, jadi tidak ada yang diubah/.test(await h.locator('.cdg').innerText()) && Object.keys((await simpanan(h)).kartu).length === 6);
    await pulih(teks); cek('Cadangan utuh: isinya ditunjukkan sebelum mengganti', /Mandarin: 5 kata\. Di browser ini sekarang 6 kata/.test(await h.locator('.tmu').innerText()));
    await h.locator('.tmu').getByText('Batal', { exact: true }).click(); cek('Batal sebelum mengganti: progres tetap', Object.keys((await simpanan(h)).kartu).length === 6);
    await h.getByText('Periksa cadangan').click(); await h.getByText('Ganti progres di browser ini').click(); await h.getByText('Cadangan dipulihkan').waitFor();
    cek('Memulihkan dari dalam halaman tidak tertimpa progres di ingatan', Object.keys((await simpanan(h)).kartu).length === 5);
    await h.reload(); await h.waitForSelector('.cdg'); cek('Masih benar setelah dibuka ulang', Object.keys((await simpanan(h)).kartu).length === 5);
    await h.getByText('Batalkan pemulihan terakhir').click(); await h.getByText('sudah kembali').waitFor(); const akhir = await simpanan(h);
    cek('Membatalkan mengembalikan progres terakhir, termasuk pengaturannya', JSON.stringify(akhir.kartu) === JSON.stringify(sebelum.kartu) && akhir.atur.kontras === true && !h.galat.length, h.galat.join()); await h.context().close();
  },
  async simpananlama() {
    const { bunyi, tulisan, tutor: _, ...lama } = { ...structuredClone(kosong), kartu: Object.fromEntries(l1.kata.slice(0, 40).map((k, i) => [k.i, kartu(i < 10 ? -10 : 5000, i < 20 ? 30 : 3)])), bab: { cn1: 1 } };
    const h = await buka(lama, 'belajar'); await h.waitForSelector('.jalur');
    cek('Simpanan lama: 40 kata bertinta, 10 menunggu di Ulang', /^40 dari 300/.test(await h.locator('.jdl p').innerText()) && /10/.test(await h.locator('.pulpen b').innerText()) && await h.locator('.jalur .ktk .s2').count() === 20 && await h.locator('.awl').count() === 0);
    const s = await simpanan(h); await h.reload(); await h.waitForSelector('.jalur'); cek('Simpanan lama: kartunya tidak berubah setelah ditulis ulang', JSON.stringify((await simpanan(h)).kartu) === JSON.stringify(lama.kartu) && !!s);
    await h.goto(dasar.replace(/\/?$/, '/') + 'index.html'); await h.waitForLoadState('networkidle'); cek('Simpanan lama: halaman depan mengenalinya', /Lanjut belajar/.test(await h.locator('body').innerText())); await h.context().close();
    const r = await buka('{"kartu":{"1":[1,2', 'belajar'); await r.waitForSelector('.awl'); cek('Simpanan yang tidak terbaca disisihkan, bukan dibuang', await r.evaluate(() => localStorage.getItem('empatnada:1:rusak')) === '{"kartu":{"1":[1,2'); await r.context().close();
  },
  async gagalmuat() {
    const h = await buka(null, 'rapor'); await h.waitForLoadState('networkidle'); await h.context().close();
    const c = await b.newContext({ viewport: { width: 360, height: 640 } }), g = await c.newPage(); g.setDefaultTimeout(6000);
    await c.addInitScript(x => { localStorage.getItem('empatnada:1') ?? localStorage.setItem('empatnada:1', x); }, JSON.stringify(terbuka()));
    await g.route('**/data/l1.json', r => r.abort()); await g.goto(`${HAL}#belajar`); await g.locator('.ggl').waitFor();
    cek('Gagal memuat: ada pesan dan tombol', /gagal dibuka/.test(await g.locator('.ggl').innerText()));
    await g.unroute('**/data/l1.json'); await g.getByRole('button', { name: 'Coba lagi' }).click(); await g.waitForSelector('.jalur'); cek('Coba lagi berhasil tanpa memuat ulang halaman', true);
    await g.route('**/data/soal-bacaan.json', r => r.fulfill({ status: 404, body: '' })); await g.reload(); await g.locator('.it.cerita .kpit').first().click(); await g.getByRole('button', { name: 'Jawab soal', exact: true }).click(); await g.waitForSelector('.pil');
    cek('Bacaan tetap jalan tanpa berkas soal pemahaman', await g.locator('.hit').innerText() === '1/3'); await c.close();
  },
  async bacaan() {
    const soal = JSON.parse(readFileSync(new URL('../../public/mandarin/data/soal-bacaan.json', import.meta.url))), id = l1.cerita[0].id;
    const h = await buka(terbuka(), 'belajar'); await h.locator('.it.cerita .kpit').first().click(); await h.getByRole('button', { name: 'Jawab soal', exact: true }).click(); let bukti = 0;
    for (const x of soal[id]) { await h.waitForSelector('.kuis .tanya'); await h.locator('.pil button').filter({ hasText: x.o[x.b] }).first().click(); const t = await h.locator('.bahas').innerText(); if (t.includes('Buktinya di bacaan') && t.includes(l1.cerita[0].k[x.k].a)) bukti++; await h.getByText('Lanjut', { exact: true }).click(); }
    cek('Bacaan: tiap soal menunjukkan kalimat buktinya', bukti === soal[id].length, `${bukti} soal`);
    cek('Bacaan: hasil akhir dan tercatat tuntas', /Isinya kamu tangkap semua/.test(await h.locator('.kuis').innerText()) && (await simpanan(h)).bab[id] === 1 && !h.galat.length, h.galat.join()); await h.context().close();
  },
  async suarabacaan() {
    // datanya boleh belum bersuara: tombolnya baru ada kalau semua kalimat di bacaan itu punya suara
    const isi = terbuka(); isi.bab[l1.cerita[0].id] = 1; const h = await buka(isi, 'belajar'), d = structuredClone(l1), au = d.kalimat.filter(k => k.au).map(k => k.au);
    d.cerita[0].k.forEach((k, i) => { k.au = au[i]; k.sin = 1; }); if (d.cerita[1]) delete d.cerita[1].k[0].au;
    await h.route('**/data/l1.json', r => r.fulfill({ json: d })); await h.reload(); await h.locator('.it.cerita .kpit').first().click(); await h.waitForSelector('.kgn');
    const urut = []; await h.getByRole('button', { name: 'Dengarkan semua' }).click();
    for (let i = 0; i < 400 && !(urut.length && await h.getByRole('button', { name: 'Dengarkan semua' }).count()); i++) { const k = await h.evaluate(() => [...document.querySelectorAll('.klm')].findIndex(e => e.classList.contains('kl'))); if (k >= 0 && urut.at(-1) !== k) urut.push(k); await h.waitForTimeout(60); }
    cek('Bacaan bersuara: dibacakan kalimat demi kalimat sampai habis', urut.join() === d.cerita[0].k.map((_, i) => i).join(), urut.join());
    await h.getByRole('button', { name: 'Dengarkan semua' }).click(); await h.waitForTimeout(150); await h.locator('.kgn [role=button]').last().click(); await h.waitForTimeout(700);
    cek('Bacaan bersuara: mengetuk kata menghentikannya', await h.getByRole('button', { name: 'Dengarkan semua' }).count() === 1 && await h.locator('.kl').count() === 1 && !h.galat.length, h.galat.join());
    await h.locator('.bilah .x').click(); await h.locator('.it.cerita .kpit').nth(1).click(); await h.waitForSelector('.kgn'); cek('Bacaan yang suaranya belum lengkap: tombolnya tidak ada', await h.getByRole('button', { name: 'Dengarkan semua' }).count() === 0); await h.context().close();
  },
  async papanketik() {
    const h = await buka(terbuka(), 'belajar'); await h.waitForSelector('.jalur'); const fokus = () => h.evaluate(() => { const e = document.activeElement; return `${e.tagName}.${e.className}|${e.getAttribute('aria-label') ?? e.textContent.trim().slice(0, 30)}`; });
    await h.keyboard.press('Tab'); cek('Tab pertama masuk ke menu utama, tidak melewati seluruh isi dulu', /Belajar/.test(await fokus()), await fokus());
    await h.locator('.dft').first().focus(); await h.keyboard.press('Enter'); await h.waitForSelector('.dfk'); cek('Daftar kata terbuka dengan papan ketik, fokus di judulnya', /^H1/.test(await fokus()));
    cek('Daftar kata terbaca: hanzi, pinyin, arti, keadaan', /belum/.test(await h.locator('.dfk li').first().innerText())); await h.keyboard.press('Escape'); await h.waitForSelector('.jalur'); await h.waitForTimeout(100);
    cek('Escape menutup, fokus kembali ke tombol asalnya', /^Daftar|Daftar \d+ kata/.test((await fokus()).split('|')[1]), await fokus());
    cek('Daftar hanzi di Belajar satu tombol per bab untuk pembaca layar', await h.locator('.dft').count() === l1.bab.length && await h.locator('.jalur .ktk[aria-hidden=true]').count() === l1.bab.length);
    await h.locator('.it.cerita .kpit').first().click(); await h.waitForSelector('.kgn'); await h.locator('.kgn [tabindex="0"]').focus(); await h.keyboard.press('ArrowRight'); await h.keyboard.press('ArrowRight'); await h.waitForTimeout(150);
    cek('Bacaan: panah berpindah kata dan membuka artinya', await h.locator('.kgn [aria-pressed=true]').count() === 1 && await h.locator('.kgn [tabindex="0"]').count() === 1 && /·/.test(await h.locator('.pita .g').innerText())); await h.keyboard.press('Escape');
    const isi = structuredClone(kosong); l1.kata.slice(0, 5).forEach(k => { isi.kartu[k.i] = kartu(-30, 1.5, 1); }); const u = await buka(isi, 'ulang'); await u.locator('.ulg .tbl').press('Enter');
    for (const x of await u.locator('[data-ki]').evaluateAll(e => e.map(y => y.dataset.ki))) { await u.locator(`[data-ki="${x}"]`).press('Enter'); await u.locator(`[data-ka="${x}"]`).press('Enter'); }
    await u.waitForSelector('.hsl'); cek('Ulang: menjodohkan bisa dengan papan ketik saja', /Semuanya masih kamu ingat/.test(await u.locator('.hsl h1').innerText())); await u.context().close();
    const t = await buka(kosong, 'tes'); await t.locator('.pilihan .tbl').first().press('Enter'); await t.waitForSelector('.pil'); await t.locator('.pil [role=radio][tabindex="0"]').focus(); await t.keyboard.press('ArrowDown'); await t.keyboard.press('ArrowDown');
    cek('Tes: panah memilih jawaban', await t.locator('.pil [aria-checked=true]').count() === 1 && await t.locator('.ljk .isi').count() === 1 && !h.galat.length && !t.galat.length); await t.context().close(); await h.context().close();
  },
  async permainan() {
    const h = await buka(kosong, 'main'), nama = await h.locator('[id^=mn-]').evaluateAll(e => e.map(x => x.id)), tetap = [];
    for (const id of nama) { await h.locator(`#${id}`).click(); await h.waitForFunction(() => !document.querySelector('[id^=mn-]') && !document.querySelector('.muat')); await h.waitForTimeout(250); await h.keyboard.press('Escape');
      // ditunggu sampai terjadi, bukan sekian milidetik: di komputer yang sibuk satu bingkai gambar bisa lebih dari 200 ms. Sesudah itu fokusnya harus menetap.
      const pulang = await h.waitForFunction(x => document.activeElement?.id === x, id, { timeout: 5000 }).then(() => true, () => false); await h.waitForTimeout(150);
      if (!pulang || await h.evaluate(() => document.activeElement?.id) !== id) tetap.push(id); if (h.galat.length) break; }
    cek('Main: semua permainan terbuka, Escape kembali dan fokus pulang ke tombolnya', nama.length === PERMAINAN.length && !tetap.length && PERMAINAN.every(x => nama.includes(`mn-${x}`)) && !h.galat.length, `${nama.length} permainan ${[...tetap, ...h.galat].join()}`); await h.context().close();
  },
  async kembali() {
    const jeda = h => h.waitForTimeout(200), balik = async h => { await h.goBack(); await jeda(h); }, bagian = (h, n) => h.locator('.pulpen').getByRole('button', { name: n }).click(), rute = h => h.evaluate(() => location.hash);
    const ada = (h, s) => h.locator(s).first().waitFor({ timeout: 3000 }).then(() => true, () => false), diMain = h => ada(h, '#mn-nada'), diBelajar = h => ada(h, '.jalur');
    const h = await buka(kosong, 'belajar'); await h.waitForSelector('.jalur'); await bagian(h, 'Main'); await h.locator('#mn-nada').click(); await h.waitForSelector('.tkb'); await jeda(h);
    await balik(h); cek('Kembali dari permainan: ke daftar permainan', await diMain(h) && await rute(h) === '#main', await rute(h));
    await balik(h); cek('Kembali sekali lagi: ke bagian sebelumnya', await diBelajar(h) && await rute(h) === '#belajar', await rute(h));
    await h.locator('.it.ini .kpit').click(); await h.waitForSelector('.kenal'); await jeda(h); await balik(h); cek('Kembali dari pelajaran: ke daftar Belajar', await diBelajar(h) && await h.locator('.kenal').count() === 0);
    // ditutup dengan tombol silang: riwayatnya tidak meninggalkan catatan kosong
    await bagian(h, 'Main'); await h.waitForSelector('#mn-nada'); await bagian(h, 'Belajar'); await h.locator('.it.ini .kpit').click(); await h.waitForSelector('.kenal'); await jeda(h);
    await h.locator('.bilah .x').click(); await h.waitForSelector('.jalur'); await jeda(h); await balik(h); cek('Ditutup dengan tombol silang lalu kembali: langsung ke bagian sebelumnya', await diMain(h), await rute(h));
    // halaman dimuat ulang saat permainan terbuka
    await h.locator('#mn-lima').click(); await h.waitForSelector('.tkb'); await jeda(h); await h.reload(); await h.waitForSelector('#mn-lima'); await jeda(h);
    await balik(h); cek('Dimuat ulang di tengah permainan: kembali tetap ke bagian sebelumnya', await diBelajar(h), await rute(h));
    // tes: kembali menanyakan dulu, dan tidak pernah membuang jawaban
    await bagian(h, 'Tes'); await h.locator('.pilihan .tbl').first().click(); await h.waitForSelector('.krt .ljk'); await jeda(h);
    await balik(h); cek('Kembali di tengah tes: ditanya dulu', await ada(h, '.krt .tny'));
    await balik(h); cek('Kembali saat ditanya: pertanyaannya tertutup, tesnya jalan terus', await ada(h, '.krt .ljk') && await h.locator('.tny').count() === 0);
    await balik(h); await h.getByText('Lanjutkan nanti').click(); await h.waitForSelector('.tnd'); await jeda(h); await balik(h); cek('Keluar dari tes lalu kembali: ke bagian sebelumnya', await diBelajar(h) && !h.galat.length, `${await rute(h)} ${h.galat.join()}`); await h.context().close();
    // level yang dibuka dari Seluruh buku
    const isi = structuredClone(kosong); isi.atur.lingkup = 0; isi.atur.buka = 2; const d = await buka(isi, 'belajar'), lingkup = async () => (await simpanan(d)).atur.lingkup;
    await d.locator('.pk').nth(1).click(); await d.waitForSelector('.jalur'); await jeda(d); await balik(d); cek('Kembali dari sebuah level: ke Seluruh buku', await ada(d, '.pk') && await lingkup() === 0);
    await d.locator('.pk').nth(1).click(); await d.waitForSelector('.jalur'); await jeda(d); await bagian(d, 'Main'); await diMain(d); cek('Level dari Seluruh buku tetap terpilih setelah pindah bagian', await lingkup() === 2, `lingkup ${await lingkup()}`); await d.context().close();
    // pintu masuk langsung ke sebuah permainan
    const m = await buka(kosong, 'main-nada'); await m.waitForSelector('.tkb'); await jeda(m); await balik(m);
    cek('Masuk lewat #main-nada lalu kembali: daftar permainan dengan pulpennya', await diMain(m) && await rute(m) === '#main' && await m.locator('.pulpen').count() === 1 && !m.galat.length, `${await rute(m)} ${m.galat.join()}`); await m.context().close();
  },
  async peragaan() {
    const isi = { ...structuredClone(kosong), tutor: { 'belajar:awal': 1 } }, h = await buka(isi, 'main'), buruk = [], pesan = []; h.on('console', x => { if (/Peragaan/.test(x.text())) pesan.push(x.text()); });
    for (const id of PERMAINAN) {
      await h.locator(`#mn-${id}`).click(); const ttr = h.locator('.ttr');
      if (!(await ttr.waitFor({ timeout: 3000 }).then(() => true, () => false))) { buruk.push(`${id}: tidak diperagakan`); await h.keyboard.press('Escape'); await h.waitForTimeout(200); continue; }
      if (!(await h.locator('.ttr .pgg').waitFor({ timeout: 3000 }).then(() => true, () => false))) buruk.push(`${id}: panggungnya kosong`);
      const r = await h.evaluate(() => { const e = document.querySelector('.ttr'); return [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]; }); if (r[0] > 1 || r[1] > 1) buruk.push(`${id}: tidak muat, lebih ${r.join('x')}`);
      await h.waitForTimeout(2500); await ttr.getByRole('button', { name: 'Mulai', exact: true }).click(); await h.waitForSelector('.tkb'); await h.waitForTimeout(200);
      await h.locator('.tkb').click(); if (!(await ttr.waitFor({ timeout: 3000 }).then(() => true, () => false))) buruk.push(`${id}: kambingnya tidak membuka peragaan`);
      await h.waitForTimeout(200); await h.goBack(); await h.waitForTimeout(200); if (await ttr.count() || !(await h.locator('.tkb').count())) buruk.push(`${id}: kembali dari peragaan tidak pulang ke permainannya`);
      await h.goBack(); await h.locator(`#mn-${id}`).waitFor(); await h.locator(`#mn-${id}`).click(); await h.waitForSelector('.tkb'); if (await ttr.count()) buruk.push(`${id}: diperagakan dua kali`);
      await h.keyboard.press('Escape'); await h.locator(`#mn-${id}`).waitFor(); await h.waitForTimeout(200);
    }
    cek('Peragaan: tiap permainan sekali di awal, lalu dari tombol kambing', !buruk.length, buruk.join(' | ')); cek('Peragaan: naskahnya jalan tanpa sasaran yang hilang', !pesan.length && !h.galat.length, [...new Set([...pesan, ...h.galat])].join(' | '));
    cek('Peragaan: tercatat sudah dilihat', Object.keys((await simpanan(h)).tutor).filter(x => x.startsWith('main:')).length === PERMAINAN.length); await h.context().close();
    l1.kata.slice(0, 5).forEach(k => { isi.kartu[k.i] = kartu(-30, 1.5, 1); });
    const u = await buka(isi, 'ulang'); await u.locator('.ttr').waitFor(); await u.getByRole('button', { name: 'Mengerti' }).click(); await u.locator('.ulg .tbl').click(); await u.locator('.ttr').waitFor();
    cek('Ulang: diperagakan dulu, juga bentuk soal yang baru pertama muncul', await u.locator('main .papan').count() === 0); await u.getByRole('button', { name: 'Coba', exact: true }).click(); await u.waitForSelector('main .papan');   // panggung peragaannya juga punya .papan
    const s = await simpanan(u); cek('Ulang: peragaan tidak mencatat jawaban apa pun', !!s.tutor.ulang && !!s.tutor['ulang:jodoh'] && JSON.stringify(s.kartu) === JSON.stringify(isi.kartu) && !u.galat.length, u.galat.join()); await u.context().close();
  },
  async pemula() {
    const h = await buka(null, 'belajar'); await h.locator('.awl').waitFor(); await h.getByRole('button', { name: 'Mulai dari nol' }).click(); await h.locator('.it.ini .tjk').waitFor().catch(() => {});
    cek('Pemula: memilih mulai dari mana, lalu tombol Mulai ditunjuk', await h.locator('.awl').count() === 0 && await h.locator('.it.ini .tjk').count() === 1 && await h.locator('.it.ini').count() === 1);
    cek('Pemula: hanya bagian pertama yang terbuka', await h.locator('.it.kunci').count() === await h.locator('.it').count() - 1);
    await h.locator('.it.ini .kpit').click(); await h.locator('.ttr').waitFor(); await h.getByRole('button', { name: 'Mulai', exact: true }).click(); await h.waitForSelector('.kenal'); await h.locator('.bilah .x').click(); await h.waitForSelector('.jalur');
    cek('Pemula: penunjuknya hilang setelah pelajaran pertama dibuka', await h.locator('.tjk').count() === 0 && !h.galat.length, h.galat.join()); await h.context().close();
    const t = await buka(null, 'belajar'); await t.getByRole('button', { name: 'Sudah, tes dulu' }).click(); cek('Pemula yang sudah bisa: ke tes penempatan', await t.getByText('Mulai tes penempatan').waitFor({ timeout: 3000 }).then(() => true, () => false)); await t.context().close();
  },
  async gerbang() {
    const h = await buka(kosong, 'belajar'), level = n => h.locator('.plv').getByRole('button', { name: n }); await h.waitForSelector('.jalur');
    await level('HSK 2').click(); await h.locator('.grb').waitFor(); await h.waitForSelector('.jalur');
    cek('Level terkunci: isinya terlihat, tidak ada yang bisa dimulai', await h.locator('.it.ini').count() === 0 && await h.locator('.it.kunci').count() === await h.locator('.it').count());
    await h.locator('.it .kpit').first().click(); await h.waitForTimeout(150); cek('Level terkunci: bagiannya tidak terbuka', await h.locator('.kenal').count() === 0 && await h.locator('.knc').count() === 0 && await h.locator('.grb').count() === 1);
    await h.locator('.pulpen').getByRole('button', { name: 'Main' }).click(); await h.locator('.grb').waitFor(); cek('Level terkunci: Main ikut terkunci', await h.locator('#mn-nada').count() === 0);
    await h.locator('.grb').getByRole('button', { name: 'Tes HSK 1' }).click(); await h.waitForSelector('.tsh'); cek('Level terkunci: jalan ke tes level sebelumnya', /Tes HSK 1/.test(await h.locator('.tsh h1').innerText()) && /membuka HSK 2/.test(await h.locator('.tsh').innerText()) && !h.galat.length, h.galat.join()); await h.context().close();
    const isi = structuredClone(kosong); isi.bab = Object.fromEntries([...l1.bab, ...l1.pola, ...l1.cerita].map(x => [x.id, 1]));
    const g = await buka(isi, 'belajar'); await g.locator('.tmt .tbl').click(); await g.locator('.it.ini').waitFor(); const s = await simpanan(g);
    cek('Level selesai: yang berikutnya terbuka, dan hanya satu', s.atur.buka === 2 && s.atur.lingkup === 2 && await g.locator('.grb').count() === 0 && !g.galat.length, `buka ${s.atur.buka} ${g.galat.join()}`); await g.context().close();
  },
  async susulan() {
    // simpanan dari sebelum pola p25-* ada: levelnya sudah tamat tetapi yang berikutnya belum sempat dibuka, dan yang baru sampai setengah jalan
    const lama = x => !x.id.startsWith('p25-'), isi = structuredClone(kosong); isi.atur.buka = 1; isi.bab = Object.fromEntries([...l1.bab, ...l1.pola.filter(lama), ...l1.cerita].map(x => [x.id, 1]));
    const h = await buka(isi, 'belajar'); await h.waitForSelector('.jalur'); await h.waitForTimeout(200); const baru = l1.pola.filter(x => !lama(x)).length, baris = h.locator('.it.pola').filter({ hasText: 'pola baru' });
    cek('Pola susulan: HSK 1 yang sudah tamat tetap tamat, HSK 2 terbuka', (await simpanan(h)).atur.buka === 2 && await h.locator('.it.ini').count() === 0 && await h.locator('.it.kunci').count() === 0);
    cek('Pola susulan: ditandai baru dan bisa dibuka', await baris.count() === baru); await baris.first().locator('.kpit').click(); await h.waitForSelector('.pol'); cek('Pola susulan: lembarnya terbuka, tanpa galat', !h.galat.length, h.galat.join()); await h.context().close();
    const t = structuredClone(kosong); t.bab = Object.fromEntries([...l1.bab.slice(0, 9), ...l1.pola.filter(lama).slice(0, 11), ...l1.cerita.slice(0, 5)].map(x => [x.id, 1]));
    const g = await buka(t, 'belajar'); await g.waitForSelector('.jalur'); const ini = await g.locator('.it.ini .nm').innerText();
    cek('Pola susulan: pemain yang di tengah level tidak ditarik mundur', await g.locator('.it.ini').count() === 1 && !l1.pola.some(x => !lama(x) && ini.includes(x.judul)) && !g.galat.length, ini); await g.context().close();
  },
  async lompat() {
    // bab ketiga: di depannya ada dua bab yang belum disentuh, jadi 10 soal
    const tujuan = l1.bab[2], buka3 = async () => { const h = await buka(kosong, 'belajar'); await h.locator('.it.bab').nth(2).locator('.kpit').click(); await h.waitForSelector('.knc'); return h; };
    const h = await buka3(); cek('Terkunci: ditawari tes singkat, bukan dibuka', /10 soal/.test(await h.locator('.knc').innerText()) && await h.locator('.kenal').count() === 0, (await h.locator('.knc p').innerText()));
    await h.waitForTimeout(200); await h.goBack(); await h.waitForTimeout(200); cek('Terkunci: tombol kembali menutup lembarnya', await h.locator('.knc').count() === 0 && await h.locator('.jalur').count() === 1);
    await h.locator('.it.bab').nth(2).locator('.kpit').click(); await h.locator('.knc').getByText('Tes singkat').click(); let n = 0;
    while (n < 25 && !(await h.locator('.lpt-h').count())) {
      await klikJika(h.getByText('Sedang tidak bisa mendengar')); await h.waitForSelector('.lpt .pil');
      const besar = h.locator('.lpt .besar'), pilihan = (await h.locator('.pil [role=radio]').allTextContents()).map(x => x.replace(/^[甲乙丙丁]/, '')), hanzi = await besar.count() ? await besar.innerText() : '', tanya = hanzi ? '' : await h.locator('.lpt .tanya').innerText();
      const ke = pilihan.findIndex(x => l1.kata.some(k => hanzi ? k.h === hanzi && k.a === x : k.a === tanya && k.h === x)); if (ke < 0) throw new Error(`tidak ada jawaban untuk ${hanzi || tanya}: ${pilihan.join(' / ')}`);
      await h.locator('.pil [role=radio]').nth(ke).click(); await h.getByRole('button', { name: 'Berikutnya' }).click(); n++; await h.waitForTimeout(40);
    }
    const s = await simpanan(h), lewat = [...l1.bab.slice(0, 2), l1.pola[0], l1.pola[1]].map(x => x.id);
    cek('Tes lompat: semua tepat, sampai di tujuan', n === 10 && /Sampai!/.test(await h.locator('.lpt-h h1').innerText()), `${n} soal`);
    cek('Tes lompat: yang di depannya dilewati, yang dijawab tepat langsung dikenal', l1.bab.slice(0, 2).every(b => s.bab[b.id] === 2) && !s.bab[tujuan.id] && Object.keys(s.bab).every(x => lewat.includes(x)) && Object.keys(s.kenal).length === 10 && Object.values(s.kartu).every(k => k[0] > menit + 5 * 1440), Object.entries(s.bab).join(' '));
    await h.locator('.lpt-h .tbl').click(); await h.waitForSelector('.kenal'); await h.locator('.bilah .x').click(); await h.waitForSelector('.jalur');
    cek('Tes lompat: tujuannya menjadi bagian sekarang, yang dilewati tetap bisa dibuka', (await h.locator('.it.ini .nm').innerText()).trim() === tujuan.judul && /dilewati/.test(await h.locator('.it.bab').first().innerText()) && !(await h.locator('.it.bab').first().getAttribute('class')).includes('kunci') && !h.galat.length, h.galat.join()); await h.context().close();
    const g = await buka3(); await g.locator('.knc').getByText('Tes singkat').click(); let m = 0; while (m < 25 && !(await g.locator('.lpt-h').count())) { await g.getByText('Tidak tahu', { exact: true }).click(); m++; await g.waitForTimeout(40); }
    const x = await simpanan(g); cek('Tes lompat: tiga kali "Tidak tahu" berhenti, tanpa mencatat atau membuka apa pun', m === 3 && !Object.keys(x.kartu).length && !Object.keys(x.bab).length && !g.galat.length, `${m} soal ${g.galat.join()}`); await g.context().close();
  },
  async terbaca() {
    const isi = structuredClone(kosong); l1.kata.slice(0, 40).forEach((k, i) => { isi.kartu[k.i] = kartu(i < 12 ? -30 : 5000, i % 2 ? 30 : 3); });
    const rute = { belajar: null, daftar: h => h.locator('.dft').first().click(), pola: h => h.locator('.it.pola .kpit').first().click(), ...Object.fromEntries(['pola urai', 'pola contoh', 'pola awas'].map(n => [n, async h => { await h.locator('.it.pola .kpit').first().click(); while (!(await h.locator(`.p-${n.slice(5)}`).count())) await h.locator('.kaki .tbl').last().click(); }])), cerita: h => h.locator('.it.cerita .kpit').first().click(), main: null, ulang: null,
      terkunci: h => h.locator('.it.kunci .kpit').first().click(), lompat: async h => { await h.locator('.it.kunci .kpit').first().click(); await h.locator('.knc .tbl').first().click(); }, pemula: null, gerbang: null, peragaan: h => h.locator('#mn-lima').click(), sesi: h => h.locator('.ulg .tbl').click(), tes: null, kertas: h => h.locator('.pilihan .tbl').first().click(), karangan: h => h.getByText('Latihan karangan').click(), cocokkan: async h => { await h.getByText('Latihan karangan').click(); await h.locator('.krg textarea').fill('大熊猫很可爱'); await h.getByText('Cocokkan').click(); }, rapor: null, sumber: null };
    for (const tema of ['light', 'dark']) for (const tinggi of [false, true]) {
      isi.atur.kontras = tinggi; const buruk = [], kecil = [], lebar = []; let teks = 0, tombol = 0;
      for (const [n, f] of Object.entries(rute)) {
        const awal = n.startsWith('pola') || n === 'cerita' ? terbuka(isi) : n === 'pemula' ? { ...isi, kartu: {}, tutor: {} } : n === 'peragaan' ? { ...isi, tutor: {} } : n === 'gerbang' ? { ...isi, atur: { ...isi.atur, lingkup: 3 } } : n === 'karangan' || n === 'cocokkan' ? { ...isi, atur: { ...isi.atur, lingkup: 5, buka: 5 } } : isi;
        const h = await buka(awal, { daftar: 'belajar', pola: 'belajar', 'pola urai': 'belajar', 'pola contoh': 'belajar', 'pola awas': 'belajar', cerita: 'belajar', terkunci: 'belajar', lompat: 'belajar', pemula: 'belajar', gerbang: 'belajar', peragaan: 'main', sesi: 'ulang', kertas: 'tes', karangan: 'tes', cocokkan: 'tes' }[n] ?? n, { colorScheme: tema }); await h.waitForLoadState('networkidle'); if (f) await f(h); await h.waitForTimeout(300);
        const r = await h.evaluate(() => {
          const x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
          const lapis = cs => { x.clearRect(0, 0, 1, 1); for (const c of cs) { x.fillStyle = c; x.fillRect(0, 0, 1, 1); } return [...x.getImageData(0, 0, 1, 1).data]; };
          const L = d => { const [r, g, b] = d.slice(0, 3).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
          const kertas = getComputedStyle(document.documentElement).backgroundColor, dasar = lapis([kertas])[3] ? kertas : getComputedStyle(document.body).backgroundColor;
          const lembar = document.querySelector('dialog[open]'), hasil = { teks: [], kecil: [], lebih: document.documentElement.scrollWidth - innerWidth, nt: 0, nb: 0 }, w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) {
            const e = w.currentNode.parentElement, t = w.currentNode.data.trim(); if (!t || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || e.closest('.sr, svg, .pulpen, :disabled, [inert]') || lembar && !lembar.contains(e)) continue;
            const g = [dasar]; for (let p = e, a = []; ; p = p.parentElement) { if (!p) { g.push(...a.reverse()); break; } a.push(getComputedStyle(p).backgroundColor); }
            const c = getComputedStyle(e), a = L(lapis([...g, c.color])), b = L(lapis(g)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), px = parseFloat(c.fontSize); hasil.nt++;
            hasil.teks.push([k, px, `${e.className || e.tagName} ${t.slice(0, 14)}`]);
          }
          for (const e of document.querySelectorAll('button, a[href], [role=button], [role=radio], label:has(input)')) {   // diukur dari bidang yang benar-benar menanggapi sentuhan, dari tengah tombol ke empat arah. Kata di dalam kalimat dan kotak nomor soal tidak termasuk.
            if (!e.getBoundingClientRect().width || e.closest('.kal, .kgn, p, .ljk, .lsn, .tk, .pulpen, [inert]') || lembar && !lembar.contains(e)) continue;   // yang di belakang lembar tidak bisa disentuh
           
            e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, jauh = (a, b) => { let n = 0; for (; n < 44; n++) { const h = document.elementFromPoint(x + a * n, y + b * n); if (!h || !e.contains(h)) break; } return n; };
            hasil.nb++; if (jauh(-1, 0) + jauh(1, 0) < 43.5 || jauh(0, -1) + jauh(0, 1) < 43.5) hasil.kecil.push(`${e.className || e.tagName} ${Math.round(r.width)}x${Math.round(r.height)} ${e.textContent.trim().slice(0, 14)}`); }
          return hasil;
        });
        teks += r.nt; tombol += r.nb; if (r.lebih > 1) lebar.push(`${n} +${r.lebih}`);
        for (const [k, px, t] of r.teks) if (k < (tinggi || px < 24 ? 4.5 : 3) - .02) buruk.push(`${n}: ${t} ${k.toFixed(2)} ${px}px`);
        kecil.push(...r.kecil.map(t => `${n}: ${t}`)); await h.context().close();
      }
      const j = `${tema === 'dark' ? 'gelap' : 'terang'}${tinggi ? ', kontras tinggi' : ''}`, u = a => [...new Set(a)];
      cek(`Terbaca (${j}): ${tinggi ? 'semua tulisan 4,5:1' : 'tulisan kecil 4,5:1, besar 3:1'}`, !buruk.length, buruk.length ? `${buruk.length} dari ${teks}: ${u(buruk).slice(0, 14).join(' | ')}` : `${teks} potong teks`);
      if (tema === 'light') cek(`Tombol minimal 44px, tidak ada yang melebar di 360x640 (${j})`, !kecil.length && !lebar.length, kecil.length || lebar.length ? u([...kecil, ...lebar]).slice(0, 14).join(' | ') : `${tombol} tombol`);
    }
  },
};
await Promise.all(Object.entries(uji).filter(([n]) => !hanya || hanya.split(',').includes(n)).map(async ([n, f]) => { try { await f(); } catch (e) { cek(`${n}: ${e.message.split('\n').slice(0, 3).join(' ')}`, false); } }));
await b.close(); await tutup(); console.log(gagal ? `\n${gagal} GAGAL` : '\nSemua lolos'); process.exit(gagal ? 1 : 0);
