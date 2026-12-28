/* Robot yang memainkan semua permainan Mandarin sampai lembar hasil, lalu melaporkan yang rusak.

   node mandarin/tes/permainan.mjs [permainan,…|semua] [--level 1,3,6,0] [--cara benar,salah,keyboard] [--alamat http://localhost:5190/]
                                   [--ukuran 360x640] [--gelap] [--potret folder] [--tampak]

   Tiap permainan × level × cara dibuka di halaman sendiri, 4 sekaligus. Yang dilaporkan: galat JS, berkas gagal dimuat, halaman melebar,
   tombol di bawah 44 px, tombol kaki yang menutupi isi, dan permainan yang tidak bisa diselesaikan. Keluar dengan kode 1 kalau ada.
   Satu permainan selesai di bawah satu menit; jalankan beberapa sekaligus dengan membagi namanya:
     node mandarin/tes/permainan.mjs jalur,sisip & node mandarin/tes/permainan.mjs lima,nada & node mandarin/tes/permainan.mjs tulis & node mandarin/tes/permainan.mjs rakit,dikte & wait */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';

const arg = process.argv.slice(2), opsi = (n, d) => { const i = arg.indexOf(`--${n}`); return i < 0 ? d : arg[i + 1] ?? d; };
const SEMUA = ['nada', 'embus', 'jalur', 'lima', 'sisip', 'tulis', 'rakit', 'dikte'];
const pilih = arg[0] && !arg[0].startsWith('--') && arg[0] !== 'semua' ? arg[0].split(',') : SEMUA;
const level = opsi('level', '1,3,6,0').split(',').map(Number), cara = opsi('cara', 'benar,salah,keyboard').split(',');
const alamat = opsi('alamat', 'http://localhost:5190/').replace(/\/?$/, '/'), [W, T] = opsi('ukuran', '360x640').split('x').map(Number), folder = opsi('potret', '');
if (folder) mkdirSync(folder, { recursive: true });
const jeda = ms => new Promise(r => setTimeout(r, ms));

/* ── Tangan ── */
function tangan(h, cdp) {
  const kirim = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  return {
    async ketuk(x, y) { await kirim('touchStart', x, y); await kirim('touchEnd'); },
    /** seret jari lewat titik-titik */
    async seret(titik, langkah = 4) {
      await kirim('touchStart', ...titik[0]);
      for (let i = 1; i < titik.length; i++) for (let k = 1; k <= langkah; k++)
        await kirim('touchMove', titik[i - 1][0] + (titik[i][0] - titik[i - 1][0]) * k / langkah, titik[i - 1][1] + (titik[i][1] - titik[i - 1][1]) * k / langkah);
      await kirim('touchEnd');
    },
    /** ketuk sebuah elemen; menggulung dulu kalau perlu, seperti orang */
    async ketukEl(l) { await l.scrollIntoViewIfNeeded({ timeout: 3000 }); await l.tap({ timeout: 3000 }); },
  };
}
const kotak = async l => { const b = await l.boundingBox(); if (!b) throw new Error('elemen hilang'); return b; };

/* ── Cara main tiap permainan: satu tindakan untuk soal yang sedang tampil. `salah` = jawab keliru ── */
const MAIN = {
  async jalur({ h, k, salah, papanKetik, jari, no }) {
    const p = salah ? k.salah : k.benar, papan = h.locator('.jl-papan');
    if (papanKetik) {
      // Escape membatalkan garis yang sedang ditarik tanpa keluar dari permainan
      await papan.focus(); if (no === 1) { await h.keyboard.press('Enter'); await h.keyboard.press('Escape'); await h.waitForTimeout(30); if (!await papan.count()) throw new Error('Escape menutup permainan padahal garis sedang ditarik'); }
      // bawa kursor ke petak awal, Enter, lalu ikuti jalurnya
      await h.keyboard.press('ArrowUp');
      for (let i = 0; i < 6; i++) { await h.keyboard.press('ArrowUp'); await h.keyboard.press('ArrowLeft'); }
      for (let i = 0; i < Math.floor(p[0] / k.kolom); i++) await h.keyboard.press('ArrowDown');
      for (let i = 0; i < p[0] % k.kolom; i++) await h.keyboard.press('ArrowRight');
      await h.keyboard.press('Enter');
      for (let i = 1; i < p.length; i++) await h.keyboard.press({ 1: 'ArrowRight', [-1]: 'ArrowLeft', [k.kolom]: 'ArrowDown', [-k.kolom]: 'ArrowUp' }[p[i] - p[i - 1]]);
      return;
    }
    await papan.scrollIntoViewIfNeeded();
    const b = await kotak(papan), c = b.width / k.kolom, xy = i => [b.x + (i % k.kolom + .5) * c, b.y + (Math.floor(i / k.kolom) + .5) * c];
    await jari.seret(p.map(xy));
  },
  async sisip({ h, k, salah, papanKetik, jari, no }) {
    if (!k.kata !== salah && !k.kata) { await tekan(h, h.getByRole('button', { name: 'Sudah lengkap' }), papanKetik, jari); return; }
    const kata = salah ? k.pilih.find(x => x !== k.kata) : k.kata, i = k.pilih.indexOf(kata);
    const celah = h.locator(`[data-celah="${salah && k.target < 0 ? 0 : k.target}"]`), kata1 = h.locator('.ss-pilih button').nth(i);
    if (papanKetik) {
      await h.keyboard.press(String(i + 1));
      if (no === 1) { await h.waitForTimeout(30); await h.keyboard.press('Escape'); await h.waitForTimeout(30); if (!await h.locator('.ss-pilih').count()) throw new Error('Escape menutup permainan padahal kata sedang dipegang'); await h.keyboard.press(String(i + 1)); }
    } else if (no % 2) {      // soal ganjil: diseret, soal genap: diketuk
      await celah.scrollIntoViewIfNeeded(); await kata1.scrollIntoViewIfNeeded(); const q = await kotak(kata1), z = await kotak(celah);
      await jari.seret([[q.x + q.width / 2, q.y + q.height / 2], [z.x + z.width / 2, z.y + z.height / 2 + 48]]); return;
    } else await jari.ketukEl(kata1);
    if (papanKetik) {
      const g = await celah.getAttribute('data-celah');
      for (let n = 0; n < 30 && await h.evaluate(() => document.activeElement?.dataset?.celah) !== g; n++) await h.keyboard.press('ArrowRight');
      await h.keyboard.press('Enter');
    } else { await celah.scrollIntoViewIfNeeded(); const b = await kotak(celah); await jari.ketuk(b.x + b.width / 2, b.y + b.height / 2); }
  },
};
/* ── pemain untuk permainan lain ── */
const SUKU = JSON.parse(readFileSync(new URL('../../public/mandarin/data/suku.json', import.meta.url)));
/** kunci rekaman suku kata: shì → shi4, lǜ → lü4 */
const kunciSuku = p => { const d = p.toLowerCase().normalize('NFD'), n = 'x̄́̌̀'.indexOf((d.match(/[\u0304\u0301\u030c\u0300]/) ?? ['?'])[0]); return d.replace(/u\u0308/g, 'ü').replace(/[\u0300-\u036f]/g, '') + n; };
Object.assign(MAIN, {
  /** isi petak yang paling memanjangkan barisan sendiri; `salah` = selalu pilih arti yang keliru */
  async lima({ h, k, salah, papanKetik, jari }) {
    if (k.akhir) { const t = h.locator('.lm-sisi .tbl'); if (await t.count()) await tekan(h, t, papanKetik, jari); await h.waitForSelector('.hsl', { timeout: 6000 }); return; }
    if (k.tanya) { const i = salah ? (k.kunci + 1) % 4 : k.kunci; if (papanKetik) await h.keyboard.press(String(i + 1)); else await jari.ketukEl(h.locator('.lm-pil button').nth(i)); return; }
    const t = h.locator('.lm-sisi .tbl'); if (await t.count()) { await tekan(h, t, papanKetik, jari); await h.waitForTimeout(30); }
    let c = -1, nilai = -1;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const j = Array.from({ length: 5 }, (_, i) => [x + dx * i, y + dy * i]); if (j.some(([a, b]) => a < 0 || a > 7 || b < 0 || b > 7)) continue;
      const q = j.map(([a, b]) => b * 8 + a); if (q.some(i => k.papan[i] === 2)) continue;
      const n = q.filter(i => k.papan[i] === 1).length * 10 + (4 - Math.abs(x + dx * 2 - 3.5)); if (n > nilai && q.some(i => !k.papan[i])) { nilai = n; c = q.find(i => !k.papan[i]); }
    }
    if (c < 0) c = k.papan.indexOf(0);
    if (papanKetik) {
      const l = h.locator('.lm-papan button[tabindex="0"]'); await l.focus();
      const d = await l.evaluate(e => [...e.parentElement.querySelectorAll('button')].indexOf(e));
      for (let i = 0; i < Math.abs((c >> 3) - (d >> 3)); i++) await h.keyboard.press((c >> 3) > (d >> 3) ? 'ArrowDown' : 'ArrowUp');
      for (let i = 0; i < Math.abs(c % 8 - d % 8); i++) await h.keyboard.press(c % 8 > d % 8 ? 'ArrowRight' : 'ArrowLeft');
      await h.keyboard.press('Enter');
    } else await jari.ketukEl(h.locator('.lm-papan button').nth(c));
  },
  async nada({ h, k, salah, papanKetik, jari, no }) {
    const b = await kotak(h.locator('.nd-papan'));
    for (let i = 0; i < k.nada.length; i++) {
      if (k.nada[i] === 5) continue;
      const t = salah ? [0, 3, 4, 1, 2][k.nada[i]] : k.nada[i];
      if (papanKetik) await h.keyboard.press(String(t));
      else if (no % 3 === 0) await jari.ketukEl(h.locator('.nd-tombol button').nth(t - 1));
      else await jari.seret(k.bentuk[t - 1][i].map(([x, y]) => [b.x + x * b.width, b.y + y * b.height]), 2);
    }
  },
  /** `gambar`: menggores petak; `pilih`: cara tanpa menggambar (dipakai keyboard, dan jari di HSK 3) */
  async tulis({ h, k, salah, papanKetik, jari, lv }) {
    if (k.cara === 'gambar' && (papanKetik || lv === 3)) { await tekan(h, h.getByRole('button', { name: 'Main tanpa menggambar' }), papanKetik, jari); return; }
    if (k.cara === 'pilih') {
      if (!k.sisa) return;
      const keliru = salah && !k.jiplak, n = await h.locator('.tl-calon button').count();
      for (const i of keliru ? [...Array(n).keys()].filter(i => i !== k.benar) : [k.benar]) {
        if (await h.locator('.kaki-main').count()) return;
        if (papanKetik) await h.keyboard.press(String(i + 1)); else await jari.ketukEl(h.locator('.tl-calon button').nth(i));
        await h.waitForTimeout(15);
      }
      if (keliru && !await h.locator('.kaki-main').count()) { await h.waitForTimeout(80); if (!await h.locator('.kaki-main').count()) await jari.ketukEl(h.locator('.tl-calon button').nth(k.benar)); }
      return;
    }
    const b = await kotak(h.locator('.tl-papan > span')), p = b.width * .07, sk = (b.width - 2 * p) / 1024;
    if (salah && k.tahap === 'ingat') { for (let i = 0; i < 3; i++) { await jari.seret([[.9, .9], [.8, .1], [.1, .5], [.9, .4]].map(([x, y]) => [b.x + x * b.width, b.y + y * b.height])); await h.waitForTimeout(30); } return; }
    for (const m of k.medians) { const l = Math.max(1, Math.floor(m.length / 6)); await jari.seret(m.filter((_, i) => i % l === 0 || i === m.length - 1).map(([x, y]) => [b.x + p + x * sk, b.y + p + (900 - y) * sk]), 1); await h.waitForTimeout(10); }
  },
  async rakit({ h, k, salah, papanKetik, jari, lv }) {
    const papan = h.locator('.rk-papan'), kep = h.locator('.rk-keping'), usai = () => h.locator('.kaki-main').count();
    const taruh = async (n, i) => {
      if (await usai() || await kep.nth(n).isDisabled()) return;
      const [x, y, w, t] = k.kotak[i], c = [(x + w / 2) / 100, (y + t / 2) / 100];
      if (papanKetik) { await papan.focus(); await h.keyboard.press(String(n + 1)); await h.keyboard.press({ kiri: 'ArrowLeft', kanan: 'ArrowRight', atas: 'ArrowUp', bawah: 'ArrowDown', dalam: 'Space' }[k.sisi[i]]); return; }
      await kep.nth(n).scrollIntoViewIfNeeded(); const b = await kotak(papan), q = await kotak(kep.nth(n)), a = [q.x + q.width / 2, q.y + q.height / 2], z = [b.x + c[0] * b.width, b.y + c[1] * b.height];
      if (lv === 3) { await jari.ketuk(...a); await h.waitForTimeout(20); await jari.ketuk(...z); } else await jari.seret([a, [z[0], z[1] + 44]]);
    };
    if (salah) { await taruh(k.keping.findIndex(x => !k.b.includes(x)), 0); await h.waitForTimeout(30); }
    for (const i of [0, 1]) { await taruh(i && k.b[0] === k.b[1] ? k.keping.lastIndexOf(k.b[1]) : k.keping.indexOf(k.b[i]), i); await h.waitForTimeout(30); }
  },
  async embus({ h, k, salah, papanKetik, jari }) {
    await tekan(h, h.locator('.embus-dua button').nth(salah ? 1 - k.jawab : k.jawab), papanKetik, jari);
  },
  async dikte({ h, k, salah, papanKetik, jari, masalah }) {
    const kisi = h.locator('.dikte-kisi button'), usai = async () => await h.locator('.dikte-kisi').count() === 0;
    if (k.petak.length !== 16 && k.petak.length !== 20) masalah.add(`kisi berisi ${k.petak.length} hanzi`);
    const ketuk = async n => {
      if (await usai()) return;
      if (!papanKetik) return jari.ketukEl(kisi.nth(n));
      const l = h.locator('.dikte-kisi button[tabindex="0"]'); await l.focus(); const d = await l.evaluate(e => [...e.parentElement.querySelectorAll('button')].indexOf(e)), kol = k.kolom, [y, x, y0, x0] = [Math.floor(n / kol), n % kol, Math.floor(d / kol), d % kol];
      for (let i = 0; i < Math.abs(y - y0); i++) await h.keyboard.press(y > y0 ? 'ArrowDown' : 'ArrowUp');
      for (let i = 0; i < Math.abs(x - x0); i++) await h.keyboard.press(x > x0 ? 'ArrowRight' : 'ArrowLeft');
      await h.keyboard.press('Enter');
    };
    for (let i = 0; i < k.huruf.length; i++) {
      const n = k.petak.findIndex(x => x.h === k.huruf[i]);
      const kel = salah && i === 1 ? k.petak.findIndex(x => !k.huruf.includes(x.h)) : -1;
      if (kel >= 0) {
        await ketuk(kel); await h.waitForTimeout(40); if (await h.locator('.bilah .tetes i:not(.habis)').count() === 0) return;     // tinta habis: kisinya akan ditutup
        // tombol suara pembanding: yang diputar harus rekaman suku yang tertulis di tombolnya
        for (const l of await h.locator('.dikte-suku:not(:disabled)').all()) {
          const p = await l.locator('b').textContent(), mau = SUKU[kunciSuku(p)];
          await h.evaluate(() => { window.__uji.putar = null; }); await jari.ketukEl(l);
          const main = await h.waitForFunction(() => window.__uji.putar, null, { timeout: 4000, polling: 20 }).then(x => x.jsonValue(), () => null);
          if (!mau || !main || Math.abs(main[0] - mau[1]) > .001) masalah.add(`tombol suara ${p} memutar ${JSON.stringify(main)}, seharusnya ${JSON.stringify(mau)}`); else masalah.suara = (masalah.suara ?? 0) + 1;
        }
      }
      await ketuk(n); await h.waitForTimeout(10);
    }
  },
});
/** Tekan tombol: dengan keyboard lewat fokus + Enter, selain itu diketuk. */
async function tekan(h, l, papanKetik, jari) { if (papanKetik) { await l.focus(); await h.keyboard.press('Enter'); } else await jari.ketukEl(l); }

/* ── Pemeriksaan tampilan pada setiap soal ── */
const periksaTampilan = () => {
  const o = [], lihat = e => { const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
  if (document.documentElement.scrollWidth - innerWidth > 1) o.push(`halaman melebar ${document.documentElement.scrollWidth - innerWidth} px`);
  for (const e of document.querySelectorAll('main button:not(:disabled), .bilah button')) {
    const r = lihat(e); if (!r || e.matches('.ss-celah') || e.closest('.sr')) continue;       // celah Sisip: ketukan di mana pun jatuh ke celah terdekat
    if (r.width < 43.5 || r.height < 43.5) o.push(`tombol ${Math.round(r.width)}×${Math.round(r.height)}: ${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)}`);
    if (!(e.getAttribute('aria-label') || e.textContent || '').trim()) o.push('tombol tanpa nama');
  }
  return o;
};
/* Kaki menutupi isi: cari isi di balik tombolnya tanpa menggulung. Jalur dan Sisip boleh lebih panjang dari layar, jadi digulung sampai bawah dulu. */
const periksaKaki = gulung => {
  const k = document.querySelector('.kaki-main, main .kaki'); if (!k) return [];
  const y = scrollY; if (gulung) scrollTo(0, 1e6); const r = k.getBoundingClientRect(), o = [];
  for (const e of document.querySelectorAll('main *')) {
    if (k.contains(e) || e.contains(k) || e.children.length || e.closest('svg,.sr')) continue;
    const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue;
    if (Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 6 && Math.min(q.right, r.right) - Math.max(q.left, r.left) > 6) o.push(`tertutup tombol bawah: ${(e.textContent || e.className || e.tagName).toString().trim().slice(0, 24)}`);
  }
  scrollTo(0, y); return o.slice(0, 2);
};

async function satu(b, nama, lv, crMain) {
  const label = `${nama} ${lv ? 'HSK ' + lv : 'semua level'} ${crMain}`, masalah = new Set();
  const c = await b.newContext({ viewport: { width: W, height: T }, hasTouch: true, isMobile: W < 600, reducedMotion: 'reduce', colorScheme: arg.includes('--gelap') ? 'dark' : 'light', deviceScaleFactor: 1, serviceWorkers: 'block' });
  await c.addInitScript(([lv, nama]) => {
    window.__uji = {};
    if (!localStorage.getItem('empatnada:1')) localStorage.setItem('empatnada:1', JSON.stringify({ kartu: {}, bab: {}, jurus: {}, rekor: {}, tes: [], tutor: { [`main:${nama}`]: 1, 'belajar:awal': 1 }, atur: { suara: true, buka: 6, lingkup: lv, pinyin: true } }));   // peragaannya dianggap sudah dilihat; peragaannya sendiri diuji di halaman-layar.mjs
    // waktu tunggu dipercepat 10×, rekaman diputar sekejap
    const t = window.setTimeout; window.setTimeout = (f, ms = 0, ...a) => t(f, ms / 10, ...a);
    const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (w, o, d) { if (d !== undefined) window.__uji.putar = [o, d]; return d === undefined ? s.call(this, w, o) : s.call(this, w, o, Math.min(d, .03)); };
  }, [lv, nama]);
  const h = await c.newPage(), cdp = await c.newCDPSession(h), jari = tangan(h, cdp), papanKetik = crMain === 'keyboard';
  h.on('pageerror', e => masalah.add(`galat JS: ${e.message.split('\n')[0]}`));
  h.on('response', r => { if (r.status() >= 400) masalah.add(`${r.status()} ${r.url().replace(alamat, '')}`); });
  const mulai = Date.now(); let langkah = 0, no = 0, gulung = 0;
  try {
    await h.goto(`${alamat}mandarin/index.html#main-${nama}`);
    await h.waitForFunction(() => window.__uji.kunci, null, { timeout: 15000 });
    for (;; langkah++) {
      if (await h.locator('.hsl').count()) break;
      if (langkah > 400) throw new Error('tidak selesai setelah 400 langkah');
      const u = await h.evaluate(() => window.__uji);
      if (u.no !== no) { no = u.no; await h.waitForTimeout(30); (await h.evaluate(periksaTampilan)).forEach(x => masalah.add(x)); if (folder && no === 2) await h.screenshot({ path: `${folder}/${nama}-${lv}-${crMain}.png` }); }
      const lanjut = h.locator('main .kaki-main .tbl, main .kaki .tbl').first();
      if (await lanjut.count()) {
        (await h.evaluate(periksaTampilan)).forEach(x => masalah.add(x)); (await h.evaluate(periksaKaki, nama === 'jalur' || nama === 'sisip')).forEach(x => masalah.add(x));
        if (folder && !gulung++) await h.screenshot({ path: `${folder}/${nama}-${lv}-${crMain}-kaki.png` });
        // sesekali pemain yakin jawabannya juga benar
        const bantah = h.getByRole('button', { name: 'Jawabanku juga benar' });
        if (crMain === 'salah' && langkah % 7 === 3 && await bantah.count()) { await jari.ketukEl(bantah); await h.getByText('Dicatat di perangkat ini').first().waitFor({ timeout: 1500 }).catch(() => masalah.add('"Jawabanku juga benar" tidak menanggapi')); }
        await tekan(h, lanjut, papanKetik, jari); await h.waitForTimeout(40);
        if (nama !== 'jalur' || !await h.locator('.jl-papan.ulang').count()) { await tunggu(h, no); continue; }
      }
      const y0 = await h.evaluate(() => scrollY);
      const ulang = nama === 'jalur' && await h.locator('.jl-papan.ulang').count();
      await MAIN[nama]({ h, k: u.kunci, salah: crMain === 'salah' && !ulang, papanKetik, jari, langkah, no, lv, masalah });
      if (nama !== 'sisip' && nama !== 'rakit' && nama !== 'dikte' && nama !== 'embus' && nama !== 'lima' && !papanKetik) { const y1 = await h.evaluate(() => scrollY); if (Math.abs(y1 - y0) > 4 && langkah) masalah.add(`halaman ikut bergulir ${Math.round(y1 - y0)} px saat digambari`); }
      await tunggu(h, no);
    }
  } catch (e) {
    masalah.add(`TIDAK SELESAI: ${e.message.split('\n')[0]}`);
    if (folder) await h.screenshot({ path: `${folder}/${nama}-${lv}-${crMain}-macet.png` }).catch(() => {});
  }
  const hasil = await h.locator('.hsl .nilai').textContent({ timeout: 500 }).catch(() => '-');
  await c.close();
  console.log(`${masalah.size ? '✗' : '✓'} ${label.padEnd(30)} ${String(no).padStart(3)} soal, ${masalah.suara ? `${masalah.suara} suara pembanding cocok, ` : ''}${((Date.now() - mulai) / 1000).toFixed(1)} dtk, hasil ${hasil}${[...masalah].map(x => `\n    ${x}`).join('')}`);
  return masalah.size;
}
/** Tunggu soal berganti, tombol lanjut muncul, atau lembar hasil. */
const tunggu = (h, no) => h.waitForFunction(n => window.__uji.no !== n || document.querySelector('.hsl, main .kaki-main, main .kaki, .jl-papan.ulang'), no, { timeout: 6000, polling: 20 });

const b = await chromium.launch({ headless: !arg.includes('--tampak'), args: ['--autoplay-policy=no-user-gesture-required'] });
const antre = pilih.flatMap(n => level.flatMap(l => cara.map(c => [n, l, c]))); let rusak = 0;
await Promise.all(Array.from({ length: 4 }, async () => { for (let x; (x = antre.shift());) { const n = await satu(b, ...x); rusak += n; } }));
await b.close(); await jeda(0);
console.log(rusak ? `${rusak} masalah` : 'Semua permainan selesai tanpa masalah.'); process.exit(rusak ? 1 : 0);
