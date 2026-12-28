// Tes aplikasi gabungan: halaman depan, perpindahan bahasa, cadangan semua bahasa, tautan, dan permintaan ke luar situs.
// Pakai: node tes/gabungan.mjs [folder hasil build = dist]        potretnya di tes/hasil/gabungan
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { layani } from './server.mjs';

const dist = resolve(process.argv[2] ?? 'dist'), potret = join(import.meta.dirname, 'hasil/gabungan'); mkdirSync(potret, { recursive: true });
let gagal = 0, lulus = 0;
const cek = (nama, benar, ket = '') => { if (benar) lulus++; else { gagal++; console.log(`GAGAL ${nama}${ket === '' ? '' : ': ' + ket}`); } };
// Tanpa 3D: di mesin tanpa GPU, belasan kanvas sekaligus menghabiskan prosesor. Gunung 3D-nya diperiksa sendiri di gunung().
const s = await layani(dist), b = await chromium.launch({ args: ['--disable-3d-apis'] }), J = JSON.stringify, galat = new Set(), luar = new Set(), hilang = new Set();

async function layar(o = {}, br = b) {
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block', ...o }), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => galat.add(`${p.url().replace(s.alamat, '/')}: ${e.message}`));
  c.on('request', q => { if (!q.url().startsWith(s.alamat) && !/^(data|blob):/.test(q.url())) luar.add(q.url()); });
  c.on('response', r => { if (r.status() >= 400) hilang.add(`${r.status()} ${r.url().replace(s.alamat, '/')}`); });
  return p;
}
/** Buka halaman dari awal dan tunggu sampai isinya berhenti berubah (pindah #alamat saja tidak memicu muatan yang bisa ditunggu). */
const buka = async (p, a) => {
  await p.goto('about:blank'); await p.goto(s.alamat + a); await p.waitForLoadState('networkidle');
  for (let dulu = -1, sama = 0, i = 0; sama < 3 && i < 60; i++) { const n = await p.evaluate(() => document.body.innerHTML.length); sama = n === dulu ? sama + 1 : 0; dulu = n; await p.waitForTimeout(60); }
};
const depan = async p => { await p.goto(s.alamat + 'belajar.html'); await p.waitForSelector('.kartu'); };
const isiSimpanan = async (p, o) => { await depan(p); await p.evaluate(o => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, o); await p.reload(); await p.waitForSelector('.kartu'); };
const simpanan = (p, k) => p.evaluate(k => localStorage.getItem(k), k);

/* Simpanan tiruan dalam bentuk asli tiap aplikasi */
const menit = h => Math.round(Date.now() / 60000) + h * 1440;
const mandarin = (n, tempo) => ({ kartu: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, [menit(i < tempo ? -1 : 9), 3.1, 5.2, 2, 0, 2, menit(-3), 9, 0]])), bab: {}, jurus: { baca: [n, 1] }, rekor: {}, tes: [], atur: { suara: true, lingkup: 1, pinyin: true, laju: 1 } });
const jerman = (n, tempo) => ({ v: 1, bricks: Object.fromEntries(Array.from({ length: n }, (_, i) => [`a1-${i % 8 + 1}/Kata${i}`, { b: i % 5 + 1, due: Date.now() + (i < tempo ? -864e5 : 9 * 864e5), seen: '2026-1-1' }])), done: {}, exam: {}, notes: { 'a1-1': 'Ich heiße Budi.' }, last: null, level: 'a1', mute: false, quiet: false, slow: false });
const KM = 'empatnada:1', KJ = 'baukasten.v1';

const bagian = {
  async pindah() {
    const p = await layar(); await depan(p);
    const id = () => p.locator('.kartu').evaluateAll(x => x.map(k => k.className.split(' ')[1]));
    cek('dua bahasa di halaman depan', (await id()).length >= 2);
    for (const [bhs, judul] of [['jerman', /Baukasten/], ['mandarin', /Empat Nada/], ['jerman', /Baukasten/]]) {
      await p.click(`.kartu.${bhs} a`); await p.waitForSelector('.pulang');
      cek(`kartu ${bhs} membuka ruangnya`, p.url().includes(`/${bhs}/index.html`) && judul.test(await p.title()), p.url());
      const k = await p.locator('.pulang').first().boundingBox(); cek(`tombol kambing di ${bhs} cukup besar`, k.width >= 44 && k.height >= 44, J(k));
      await p.locator('.pulang').first().click(); await p.waitForSelector('.kartu');
      cek(`tombol kambing di ${bhs} pulang ke halaman depan`, p.url() === s.alamat + 'belajar.html', p.url());
      cek(`kambing menunggu di ${bhs} setelah dibuka`, await p.locator('.kartu.dipijak').count() === 1 && await p.locator(`.kartu.${bhs}.dipijak`).count() === 1, (await id()).join());
    }
    await p.goBack(); await p.waitForSelector('.pulang'); cek('tombol kembali browser masuk lagi ke ruang terakhir', p.url().includes('/jerman/')); await p.context().close();
  },

  async progres() {
    const p = await layar(); await depan(p); const kartu = id => p.locator(`.kartu.${id}`).innerText().then(x => x.replace(/\u00a0/g, ' ').split('\n').filter(Boolean).join(' | '));
    const polos = async () => await kartu('mandarin') === 'Empat Nada | Mandarin, HSK 1–6' && await kartu('jerman') === 'Baukasten | Jerman, A1–C2', isi = async () => await kartu('mandarin') + ' ; ' + await kartu('jerman');
    cek('kartu bahasa: hanya nama dan levelnya', await polos(), await isi());
    await isiSimpanan(p, { [KM]: mandarin(1234, 56), [KJ]: jerman(40, 7) }); cek('kartu bahasa tetap sama setelah pernah belajar', await polos(), await isi());
    await isiSimpanan(p, { [KM]: '{rusak', [KJ]: jerman(3, 0) }); cek('simpanan rusak tidak merusak halaman depan', await polos(), await isi());
    // ruangnya sendiri menerima simpanan yang sama tanpa mengubah jumlahnya
    await isiSimpanan(p, { [KM]: mandarin(30, 4), [KJ]: jerman(12, 5) });
    for (const x of ['mandarin', 'jerman']) { await p.goto(`${s.alamat}${x}/index.html`); await p.waitForSelector('.pulang'); await p.waitForLoadState('networkidle'); }
    const n = [Object.keys(JSON.parse(await simpanan(p, KM)).kartu).length, Object.keys(JSON.parse(await simpanan(p, KJ)).bricks).length]; cek('jumlah kata tetap setelah kedua ruang dibuka', J(n) === '[30,12]', J(n));
    await p.context().close();
  },

  async gaya() {
    const p = await layar(), css = {};
    for (const [n, a] of Object.entries({ utama: ['index.html'], tentang: ['tentang.html'], depan: ['belajar.html'], mandarin: ['', '#main', '#ulang', '#tes', '#rapor', '#sumber'].map(h => 'mandarin/index.html' + h), jerman: ['', '#a1-1', '#a1-1-satz', '#kota', '#kata', '#sumber'].map(h => 'jerman/index.html' + h) })) {
      css[n] = new Set();
      for (const x of a) { await buka(p, x); (await p.evaluate(() => [...document.styleSheets].map(s => s.href).filter(Boolean))).forEach(h => css[n].add(h.split('/').pop())); }
      cek(`${n} punya CSS sendiri`, css[n].size > 0);
    }
    for (const [x, y] of [['depan', 'mandarin'], ['depan', 'jerman'], ['mandarin', 'jerman']]) { const sama = [...css[x]].filter(f => css[y].has(f)); cek(`CSS ${x} tidak dimuat ${y}`, !sama.length, sama.join()); }
    // ruang yang sama harus tampak persis sama, dibuka langsung atau setelah ruang lain
    const rupa = () => p.evaluate(() => [document.body, ...document.querySelectorAll('.pulang, h1, main, button')].slice(0, 12).map(e => { const g = getComputedStyle(e); return [e.tagName, g.color, g.backgroundColor, g.font, g.padding].join('|'); }).join('\n'));
    for (const [x, y] of [['mandarin', 'jerman'], ['jerman', 'mandarin']]) { await buka(p, `${x}/index.html`); const a = await rupa(); await buka(p, `${y}/index.html`); await depan(p); await p.click(`.kartu.${x} a`); await p.waitForLoadState('networkidle'); cek(`rupa ${x} tidak berubah setelah ${y}`, a === await rupa()); }
    await p.context().close();
  },

  async cadangan() {
    const p = await layar({ permissions: ['clipboard-read', 'clipboard-write'] }), M = J(mandarin(30, 4)), G = J(jerman(12, 5));
    const bentang = async () => { if (!await p.locator('.lembar[open]').count()) await p.click('.buka'); }, tutup = async () => { if (await p.locator('.lembar[open]').count()) await p.click('.lembar .tutup'); }, kabar = () => p.locator('.cadangan [role=status]').innerText();
    const tempel = async t => { await p.fill('#pulih', t); await p.getByRole('button', { name: 'Periksa cadangan' }).click(); }, ganti = () => p.getByRole('button', { name: 'Ganti progres di perangkat ini' });
    await depan(p); await bentang(); cek('belum ada progres: tidak ada tombol salin', await p.getByRole('button', { name: 'Salin cadangan' }).count() === 0);
    await isiSimpanan(p, { [KM]: M, [KJ]: G }); await bentang(); await p.getByRole('button', { name: 'Salin cadangan' }).click();
    const teks = await p.evaluate(() => navigator.clipboard.readText()), o = JSON.parse(teks);
    cek('cadangan memuat kedua bahasa apa adanya', o.app === 'polikambing' && J(o.isi.mandarin) === M && J(o.isi.jerman) === G); cek('ada kabar tersalin', /tersalin/.test(await kabar()));

    for (const [nama, t, pesan] of [['terpotong', teks.slice(0, -40), /terpotong/], ['bukan cadangan', '{"a":1}', /bukan cadangan/], ['angka saja', '12', /bukan cadangan/], ['null', 'null', /bukan cadangan/], ['daftar', '[1,2]', /bukan cadangan/],
      ['Jerman rusak', J({ ...o, isi: { ...o.isi, jerman: { v: 1, bricks: { x: 5 } } } }), /Jerman.*rusak/], ['Mandarin rusak', J({ ...o, isi: { ...o.isi, mandarin: { kartu: { 1: 'x' } } } }), /Mandarin.*rusak/]]) {
      await tempel(t); cek(`cadangan ${nama} ditolak dengan pesan`, pesan.test(await kabar()) && await ganti().count() === 0, await kabar());
      cek(`cadangan ${nama} tidak mengubah apa pun`, await simpanan(p, KM) === M && await simpanan(p, KJ) === G);
    }
    const M2 = J(mandarin(5, 0)), G2 = J(jerman(2, 0)); await isiSimpanan(p, { [KM]: M2, [KJ]: G2 }); await bentang(); await tempel(teks);
    const temuan = await p.locator('.temuan').innerText(); cek('perbandingan sebelum mengganti', /Mandarin: 30 kata di cadangan, 5 kata di perangkat ini/.test(temuan) && /Jerman: 12 kata di cadangan, 2 kata/.test(temuan), temuan);
    await p.getByRole('button', { name: 'Tidak jadi' }).click(); cek('tidak jadi: progres tetap', await simpanan(p, KM) === M2 && await p.locator('.temuan').count() === 0);
    await p.getByRole('button', { name: 'Periksa cadangan' }).click(); await ganti().click();
    cek('pulihkan mengganti kedua bahasa', await simpanan(p, KM) === M && await simpanan(p, KJ) === G); await tutup();
    await p.goto(s.alamat + 'mandarin/index.html'); await p.waitForSelector('.pulang'); await depan(p); await bentang();
    await p.getByRole('button', { name: 'Batalkan pemulihan terakhir' }).click();
    cek('batalkan mengembalikan keduanya', JSON.parse(await simpanan(p, KM)).kartu[5] !== undefined && Object.keys(JSON.parse(await simpanan(p, KM)).kartu).length === 5 && await simpanan(p, KJ) === G2);
    cek('batalkan hanya sekali', await p.getByRole('button', { name: 'Batalkan pemulihan terakhir' }).count() === 0);

    for (const [nama, t, k, lain] of [['Empat Nada', J(mandarin(77, 0)), KM, KJ], ['Baukasten', J(jerman(66, 0)), KJ, KM]]) {
      await isiSimpanan(p, { [KM]: M2, [KJ]: G2 }); await bentang(); const dulu = await simpanan(p, lain); await tempel(t);
      cek(`cadangan lama ${nama} dikenali`, await p.locator('.temuan li').count() === 1); await ganti().click();
      cek(`cadangan lama ${nama} hanya mengganti bahasanya`, await simpanan(p, k) === t && await simpanan(p, lain) === dulu);
    }
    // cadangan bahasa yang belum pernah dibuka, lalu batalkan: kembali kosong
    await isiSimpanan(p, { [KJ]: G2 }); await bentang(); await tempel(J({ ...o, isi: { mandarin: o.isi.mandarin } })); await ganti().click(); cek('bahasa yang tidak ada di cadangan tidak disentuh', await simpanan(p, KJ) === G2 && await simpanan(p, KM) === M);
    await p.getByRole('button', { name: 'Batalkan pemulihan terakhir' }).click(); cek('batalkan mengosongkan yang tadinya kosong', await simpanan(p, KM) === null);
    // penyimpanan penuh di tengah pemulihan
    await isiSimpanan(p, { [KM]: M2, [KJ]: G2 }); await bentang(); await tempel(teks);
    await p.evaluate(k => { const asli = Storage.prototype.setItem; let kali = 0; Storage.prototype.setItem = function (n, v) { if (n === k && !kali++) throw new DOMException('penuh', 'QuotaExceededError'); return asli.call(this, n, v); }; }, KJ);
    await ganti().click(); cek('penyimpanan penuh: ada pesan dan progres tidak berubah', /penuh/.test(await kabar()) && await simpanan(p, KM) === M2 && await simpanan(p, KJ) === G2, await kabar());
    // pengingat tiap seratus kata
    await isiSimpanan(p, { [KM]: mandarin(150, 0) }); cek('diingatkan setelah 100 kata', /Sudah waktunya/.test(await p.locator('.buka').innerText())); await bentang();
    await p.getByRole('button', { name: 'Ingatkan nanti' }).click(); await tutup(); cek('ingatkan nanti menutup pengingat', !/Sudah waktunya/.test(await p.locator('.buka').innerText()));
    await p.context().close();
    // papan klip diblokir
    const q = await layar(); await q.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('x')) } }); }); await isiSimpanan(q, { [KM]: M });
    await q.click('.buka'); await q.getByRole('button', { name: 'Salin cadangan' }).click(); cek('papan klip diblokir: teksnya ditampilkan', J(JSON.parse(await q.getByLabel('Teks cadangan').inputValue()).isi.mandarin) === M); await q.context().close();
  },

  /* Obrolan Tanya kambing bertahan di perangkat. Servernya tiruan; server aslinya diuji di tes/kambing.mjs. */
  async kambing() {
    const p = await layar(), minta = []; let putus = 0;
    await p.route('**/api/kambing/', async r => { if (putus-- > 0) return r.abort(); const b = r.request().postDataJSON(); minta.push(b); const teks = `Jawaban ${minta.length}.`; await r.fulfill({ contentType: 'application/x-ndjson', body: b.tanya === 'resep' ? J({ ganti: 'Di sini aku cuma bisa bantu soal bahasa.', sisa: 9 }) + '\n' : `${J({ t: teks })}\n${J({ teks, s: 'x'.repeat(27), sisa: 9 })}\n` }); });
    const tombol = { mandarin: () => p.getByRole('button', { name: 'Tanya', exact: true }), jerman: () => p.getByRole('button', { name: 'Tanya kambing', exact: true }) };
    const buka = async x => { await p.goto('about:blank'); await p.goto(`${s.alamat}${x}/index.html`); await tombol[x]().first().click(); await p.waitForSelector('dialog.tka'); };
    const tanya = async t => { const n = await p.locator('.tka-j:not(.tulis)').count(); await p.fill('.tka-kaki textarea', t); await p.click('.tka-kirim'); await p.waitForFunction(n => document.querySelectorAll('.tka-j:not(.tulis)').length > n, n); }, isi = () => p.locator('.tka-t').allInnerTexts().then(x => x.map(y => y.replace(/^Kamu:\s*/, '').trim()).join());
    await isiSimpanan(p, { [KM]: mandarin(30, 0), [KJ]: jerman(12, 0) });
    await buka('mandarin'); await tanya('satu'); await tanya('dua'); cek('kambing: pertanyaan kedua membawa yang pertama', minta[1].riwayat.map(x => x.t).join() === 'satu', J(minta[1].riwayat));
    await tanya('resep'); await buka('mandarin'); cek('kambing: obrolan masih ada setelah aplikasinya ditutup, tanpa yang ditolak', await isi() === 'satu,dua', await isi());
    await tanya('tiga'); cek('kambing: tetap nyambung dengan obrolan kemarin', minta.at(-1).riwayat.map(x => x.t).join() === 'satu,dua', J(minta.at(-1).riwayat));
    await buka('jerman'); cek('kambing: obrolan Mandarin tidak muncul di Jerman', await isi() === '' && await p.locator('.tka-awal').count() === 1); putus = 1; await tanya('eins'); cek('kambing: sinyal putus sebentar dicoba lagi sendiri', minta.at(-1).ruang === 'jerman' && minta.at(-1).riwayat.length === 0 && await p.locator('.tka-j.jadi').count() === 1);
    await p.getByRole('button', { name: 'Mulai baru' }).click(); await p.getByRole('button', { name: 'Kenalan', exact: true }).click(); await p.waitForSelector('.tka-j.jadi'); const n = minta.length;
    await buka('jerman'); cek('kambing: Mulai baru menghapus obrolannya', await isi() === ''); await p.getByRole('button', { name: 'Kenalan', exact: true }).click(); await p.waitForSelector('.tka-j.jadi'); await p.waitForTimeout(200); cek('kambing: latihan ngobrol dilanjutkan, bukan dimulai lagi', minta.length === n, minta.length - n);
    await buka('mandarin'); cek('kambing: obrolan ruang lain tidak ikut terhapus', await isi() === 'satu,dua,tiga', await isi()); await p.evaluate(() => localStorage.setItem('polikambing:obrolan:mandarin', '{rusak')); await buka('mandarin'); cek('kambing: simpanan obrolan yang rusak tidak mengganggu', await isi() === '');
    // Jatah harian: dihitung di perangkat, sama untuk kedua ruang, dan kembali keesokan harinya
    const jatah = (n, geser = 0) => p.evaluate(([n, g]) => localStorage.setItem('polikambing:jatah', JSON.stringify({ t: new Date(Date.now() + 7 * 3600e3 - g * 864e5).toISOString().slice(0, 10), n })), [n, geser]), sudah = minta.length;
    await jatah(19); await buka('mandarin'); cek('kambing: sisa jatah diberitahukan', /Sisa 1 pertanyaan/.test(await p.locator('.tka-sisa').innerText())); await tanya('terakhir'); await p.waitForSelector('.tka-kaki.habis');
    cek('kambing: jatah habis, diarahkan ke Discord', minta.length === sudah + 1 && await p.locator('.tka-kaki textarea').count() === 0 && /^https:\/\/discord\.gg\//.test(await p.locator('.tka-kaki.habis a').getAttribute('href')) && await isi() === 'terakhir', await isi());
    for (const x of ['jerman', 'mandarin']) { await buka(x); const k = await p.locator('.tka-kaki').evaluate(e => ({ geser: e.scrollWidth > e.clientWidth, a: e.querySelector('a')?.getBoundingClientRect().height ?? 0 })); cek(`kambing: jatah tetap habis di ${x} setelah dibuka lagi`, !k.geser && k.a >= 44, J(k)); }
    await buka('jerman'); cek('kambing: tombol yang butuh jatah dimatikan', await p.locator('.tka-saran button:not([disabled]),.tka-adegan button:not([disabled])').count() === 0);
    await jatah(20, 1); await buka('jerman'); await tanya('zwei'); cek('kambing: besoknya bisa bertanya lagi', minta.at(-1).tanya === 'zwei');
    await p.context().close();
  },

  async ukuran() {
    await Promise.all([[360, 640], [390, 844], [1280, 800]].flatMap(([w, h]) => ['light', 'dark'].map(async t => {
      const p = await layar({ viewport: { width: w, height: h }, colorScheme: t }), n = `${w}x${h}-${t === 'dark' ? 'gelap' : 'terang'}`;
      await isiSimpanan(p, { [KM]: mandarin(1234, 56), [KJ]: jerman(140, 7) }); await p.click('.buka');
      await p.fill('#pulih', J(mandarin(1000, 0))); await p.getByRole('button', { name: 'Periksa cadangan' }).click();
      for (const a of ['belajar.html', ...['', '#mandarin', '#jerman', '#puncak'].map(h => 'index.html' + h), ...['', '#cara', '#sumber'].map(h => 'tentang.html' + h), 'privasi.html', 'lisensi/index.html']) {
        if (a !== 'belajar.html') { await p.goto('about:blank'); await p.goto(s.alamat + a); await p.waitForLoadState('networkidle'); }
        const x = await p.evaluate(() => {
          const rgb = c => (c.match(/[\d.]+/g) ?? []).map(Number), L = c => { const [r, g, b] = c.map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          const latar = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] === 1) return c.slice(0, 3); } return [255, 255, 255]; };
          const redup = [], kecil = [];
          for (const e of document.querySelectorAll('body *')) {
            const g = getComputedStyle(e), k = e.getBoundingClientRect(); if (!k.width || g.visibility === 'hidden' || e.closest('[inert]')) continue;
            if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('svg') && !e.matches(':disabled')) { const a = L(rgb(g.color).slice(0, 3)), b = L(latar(e)), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (r < 4.5) redup.push(`${e.className || e.tagName} ${r.toFixed(2)}`); }
            if (e.matches('a,button,summary,textarea') && !e.closest('p,dd,li:not(.kartu)') && k.height < 44) kecil.push(`${e.textContent.slice(0, 24)} ${Math.round(k.height)}px`);
          }
          return { lebih: document.documentElement.scrollWidth - innerWidth, redup, kecil };
        });
        cek(`${a} ${n}: tidak melebar`, x.lebih <= 0, x.lebih + 'px'); cek(`${a} ${n}: kontras teks`, !x.redup.length, x.redup.join(', ')); cek(`${a} ${n}: bidang sentuh 44px`, !x.kecil.length, x.kecil.join(', '));
        await p.screenshot({ path: `${potret}/${a.split(/[/.]/)[0]}${a.includes('#') ? '-' + a.split('#')[1] : ''}-${n}.png`, fullPage: !/privasi|lisensi/.test(a) });
      }
      await p.context().close();
    })));
  },

  async tautan() {
    const p = await layar(), antre = ['index.html', 'tentang.html', 'belajar.html', 'privasi.html', 'lisensi/index.html', ...['', '#belajar', '#main', '#ulang', '#tes', '#rapor', '#sumber'].map(h => 'mandarin/index.html' + h), ...['', '#a1', '#a1-1', '#a1-1-satz', '#tes-a1', '#kota', '#kata', '#sumber'].map(h => 'jerman/index.html' + h)];
    const lihat = new Set(antre), keluar = new Set();
    for (const a of antre) {
      await buka(p, a);
      for (const h of await p.locator('a[href]').evaluateAll(x => x.map(e => [e.href, e.getAttribute('href'), e.target, e.rel]))) {
        if (!h[0].startsWith(s.alamat)) { keluar.add(h[0]); if (!/noopener|noreferrer/.test(h[3])) cek(`tautan keluar di ${a} aman`, false, h[0]); continue; }
        const j = h[0].slice(s.alamat.length); if (lihat.has(j)) continue; lihat.add(j);
        if (!/\.html(#|$)/.test(j)) cek(`alamat di ${a} menyebut index.html (Android tidak mengenal folder)`, false, j);
        const r = await p.request.get(s.alamat + j.split('#')[0]); cek(`tautan ${j}`, r.ok(), r.status());
      }
    }
    cek('tautan keluar semuanya https atau sumber yang memang http', [...keluar].every(u => /^https:|^http:\/\/www\.moe\.gov\.cn/.test(u)), [...keluar].filter(u => /^http:/.test(u)).join());
    const m = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8')); cek('ikon di manifest ada', m.icons.length > 0 && m.icons.every(i => existsSync(join(dist, i.src)))); cek('manifest memulai dari halaman depan', existsSync(join(dist, m.start_url)));
    if (await p.goto(s.alamat + 'privasi.html') && (await p.innerText('main')).includes('KONTAK-DIISI-PEMILIK')) console.log('PERINGATAN privasi.html belum diisi kontak pemilik (KONTAK-DIISI-PEMILIK)');
    const l = spawnSync(process.execPath, [join(import.meta.dirname, '../lisensi/susun.mjs'), '--cek'], { encoding: 'utf8' }); cek('halaman lisensi sesuai sumbernya', !l.status, l.stderr.trim());
    cek('halaman depan ringan', statSync(join(dist, 'index.html')).size < 20000); await p.context().close();
  },
};

/** Gunung 3D-nya benar-benar tampil di tiap halaman, tanpa galat. Dijalankan paling akhir, satu halaman bergantian. */
async function gunung() {
  const g = await chromium.launch(), p = await layar({}, g); p.setDefaultTimeout(30000);
  for (const a of ['index.html', 'tentang.html', 'belajar.html']) { await p.goto(s.alamat + a); cek(`gunung 3D tampil di ${a}`, await p.waitForSelector('.situs.hidup').then(() => true, () => false)); }
  await g.close();
}

const pilih = process.argv.slice(3), t0 = Date.now();
await Promise.all(Object.entries(bagian).filter(([n]) => !pilih.length || pilih.includes(n)).map(([n, f]) => f().catch(e => cek(`${n} selesai`, false, String(e.message).split('\n').slice(0, 3).join(' ')))));
if (!pilih.length || pilih.includes('gunung')) await gunung().catch(e => cek('gunung selesai', false, String(e.message).split('\n')[0]));
cek('tidak ada galat JS', !galat.size, [...galat].join(' | ')); cek('tidak ada permintaan ke luar situs', !luar.size, [...luar].join()); cek('tidak ada berkas hilang', !hilang.size, [...hilang].join());
await b.close(); await s.tutup();
console.log(`gabungan: ${lulus} lulus, ${gagal} gagal (${((Date.now() - t0) / 1000).toFixed(1)} detik)`); process.exit(gagal ? 1 : 0);
