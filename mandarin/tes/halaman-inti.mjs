/* Uji inti tanpa browser: jadwal tiga keterampilan, simpanan lama, cadangan, mutu soal, tes penempatan.
   Jalankan:  node mandarin/tes/halaman-inti.mjs */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// kode aplikasinya TypeScript: tanpa pemuatnya, skrip ini memanggil dirinya sendiri sekali lagi dengan pemuat itu
if (!process.execArgv.includes('--experimental-strip-types')) process.exit(spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', new URL('./muat-ts.mjs', import.meta.url).href, fileURLToPath(import.meta.url)], { stdio: 'inherit' }).status ?? 1);
const akar = new URL('../../', import.meta.url), I = n => import(new URL(`mandarin/src/inti/${n}.ts`, akar));
let gagal = 0; const cek = (nama, ok, ket = '') => { if (!ok) gagal++; console.log(`${ok ? 'ok   ' : 'GAGAL'} ${nama}${ket === '' ? '' : `  [${ket}]`}`); };
const m = Math.round(Date.now() / 60000), data = [1, 2, 3, 4, 5, 6].map(l => JSON.parse(readFileSync(new URL(`public/mandarin/data/l${l}.json`, akar))));

/* ── simpanan lama dari versi satu jadwal ── */
const lama = { kartu: { 1: [m - 60, 20.5, 5.1, 6, 1, 2, m - 30000, 21, 0], 2: [m + 5000, 3.2, 6, 2, 0, 2, m - 100, 3, 0], 3: [m - 5, 1.1, 5, 1, 0, 1, m - 15, 0, 1] }, bab: { cn1: 1 }, jurus: { arti: [9, 2] }, rekor: { 'nada:1': 8 }, tes: [{ w: 1, l: 1, m: 'kilat', n: 150, maks: 200, b: [['dengar', 5, 7]] }], atur: { suara: false, lingkup: 2, pinyin: false, laju: 1 } };
localStorage.setItem('empatnada:1', JSON.stringify(lama));
const s = await I('simpan'), { ringkas, sah } = await import(new URL('mandarin/src/ringkas.ts', akar));
const p = s.baca();
cek('simpanan lama: kartu masuk laci arti tanpa berubah', JSON.stringify(p.kartu) === JSON.stringify(lama.kartu));
cek('simpanan lama: bab, jurus, rekor, tes, pengaturan utuh', ['bab', 'jurus', 'rekor', 'tes'].every(k => JSON.stringify(p[k]) === JSON.stringify(lama[k])) && p.atur.lingkup === 2 && p.atur.suara === false && p.atur.kontras === false);
cek('tinta dan jatuh tempo sama seperti dulu', s.tinta(1) === 2 && s.tinta(2) === 1 && s.tinta(9) === 0 && s.jatuhTempo(1) && !s.jatuhTempo(2) && s.nomorTempo().join() === '1,3');
cek('ringkas dan sah menerima bentuk lama', sah(lama) && ringkas(lama).kata === 3 && ringkas(lama).tempo === 2);

/* ── keterampilan ── */
s.catat(1, true, 'nada'); s.catat(1, false, 'tulis'); s.catat(50, true, 'lima');
cek('jurus masuk ke jadwal keterampilannya', !!p.bunyi[1] && !!p.tulisan[1] && !!p.kartu[50] && !p.bunyi[50]);
cek('melatih bunyi atau tulisan tidak menggeser jadwal arti', JSON.stringify(p.kartu[1]) === JSON.stringify(lama.kartu[1]));
cek('mulai melatih keterampilan baru tidak memudarkan kata yang hitam', s.tinta(1) === 2);
cek('satu kata dihitung sekali', s.nomorPunya().length === 4 && ringkas(p).kata === 4);
p.tulisan[1] = [m - 10, 2, 5, 2, 0, 2, m - 4000, 2, 0];
cek('Ulang menanyakan keterampilan yang paling mungkin terlupa', s.terlemah(1) === 'arti' || s.terlemah(1) === 'tulisan', s.terlemah(1));
s.catat(1, true, 'tulis');
cek('menulis benar melunasi ulangan arti yang jatuh tempo', !s.jatuhTempo(1, Date.now(), 'arti') && !s.jatuhTempo(1, Date.now(), 'tulisan'));
p.kartu[60] = [m - 10, 5, 5, 2, 0, 2, m - 8000, 5, 0]; p.bunyi[60] = [m - 5, 3, 5, 2, 0, 2, m - 4000, 3, 0];
s.catat(60, true, 'arti'); s.geser(60, 'arti');
cek('keterampilan lain digeser ke besok, bukan hari ini juga', !s.jatuhTempo(60) && s.jatuhTempo(60, Date.now() + 2 * 864e5, 'bunyi') && p.bunyi[60][1] === 3);
const sblm = JSON.stringify(p.kartu[50]); s.catat(50, true, 'arti');
cek('benar sebelum jatuh tempo tidak memperpanjang jarak', JSON.stringify(p.kartu[50]) === sblm);
const bentukBaru = JSON.parse(JSON.stringify(p));
cek('sah menerima bentuk baru', sah(bentukBaru));
for (const [n, o] of Object.entries({ 'laci bunyi rusak': { ...bentukBaru, bunyi: { 1: [1, 2] } }, 'kartu berisi teks': { ...bentukBaru, kartu: { 1: ['x', 2, 3, 4, 5, 2, 7, 8, 0] } }, 'riwayat tes rusak': { ...bentukBaru, tes: 'x' }, 'level tidak ada': { ...bentukBaru, atur: { lingkup: 9 } }, 'bukan objek': [], kosong: null })) cek(`sah menolak ${n}`, !sah(o));
const pulih = s.lengkapi({ ...bentukBaru, bunyi: { 1: [1, 2], 60: bentukBaru.bunyi[60] }, tes: 'x' });
cek('simpanan rusak sebagian: yang utuh tetap dipakai', !pulih.bunyi[1] && !!pulih.bunyi[60] && pulih.tes.length === 0 && Object.keys(pulih.kartu).length === Object.keys(bentukBaru.kartu).length);

/* ── sesi Ulang ── */
const { susunSesi } = await I('sesi'), kata = data[0].kata;
s.hapusSemua(); const q = s.baca();
kata.slice(0, 20).forEach((k, i) => { q.kartu[k.i] = i < 8 ? [m - 5, 1, 5, 1, 0, 1, m - 20, 0, 1] : [m - 50, 12, 5, 4, 0, 2, m - 18000, 12, 0]; });
kata.slice(18, 20).forEach(k => { delete q.kartu[k.i]; q.tulisan[k.i] = [m - 50, 2, 5, 1, 0, 2, m - 9000, 2, 0]; });
const sesi = susunSesi(kata.slice(0, 20)), n = j => sesi.filter(x => x.j === j).length, semua = sesi.flatMap(x => x.kata ?? [x.k]);
cek('sesi: tiap kata tepat sekali', semua.length === 20 && new Set(semua).size === 20);
cek('sesi: ada menjodohkan, mengingat, mendengar, dan menulis', n('jodoh') > 0 && n('ingat') > 0 && n('dengar') > 0 && n('tulis') === 2, sesi.map(x => x.j).join(' '));
cek('sesi: paling banyak 5 kata mulai dikenalkan bunyinya', sesi.filter(x => x.titip).length <= 5);

/* ── mutu soal ── */
const { soalRumpang, buatPeta, semakna, susunanSah, pengecoh } = await I('soal'), { rakitTes, UJIAN, TULIS } = await I('tes'), { dialogDari } = await I('dialog');
let r = 0, r0 = 0, buruk = 0, kembar = 0;
for (const d of data) {
  const b = { kata: d.kata, kalimat: d.kalimat, pola: d.pola, cerita: d.cerita }, peta = buatPeta(b), h = new Map(d.kata.map(k => [k.h, k]));
  for (const k of d.kalimat) { r0++; const x = soalRumpang(k, b, peta, d.l >= 4 ? 4 : 3); if (!x) continue; r++; const kunci = x.ref[0]; if (x.isi.some((o, i) => i !== x.kunci && semakna(h.get(o.h), kunci))) buruk++; if (new Set(x.isi.map(o => o.h)).size !== x.isi.length) kembar++; }
  cek(`HSK ${d.l}: pengecoh tidak pernah semakna dengan kuncinya`, d.kata.every(k => { const o = pengecoh(k, d.kata, 3); return o.length === 3 && !o.some(x => semakna(x, k)); }));
}
cek('soal rumpang: tidak ada pengecoh semakna atau kembar', !buruk && !kembar, `${r} soal dari ${r0} kalimat`);
cek('susunan: keterangan waktu boleh di depan atau sesudah subjek', susunanSah(['我', '今天', '去', '学校']).includes('今天我去学校') && susunanSah(['他', '是', '老师']).length === 1);
const dialog = dialogDari(data.slice(0, 3).flatMap(d => d.cerita));
cek('dialog dua giliran ditemukan di bacaan', dialog.length >= 6, `${dialog.length} pasang`);
for (const d of data) for (const u of [{ ...UJIAN[d.l], tulis: TULIS(d.l) }, { dengar: 6, baca: 6, tulis: 3 }]) {
  let ok = true, jumlah = 0;
  for (let i = 0; i < 25; i++) { const t = rakitTes({ kata: d.kata, kalimat: d.kalimat, pola: d.pola, cerita: d.cerita }, d.l, u, { dialog: d.l <= 3 ? dialog : [] }); jumlah = t.length; ok &&= t.length === u.dengar + u.baca + u.tulis && t.every(({ s: x }) => x.j !== 'pilih' || (x.kunci >= 0 && x.isi.length >= 3 && x.isi.every(o => o.h || o.t))); }
  cek(`HSK ${d.l}: tes ${jumlah} soal selalu lengkap (25 kali rakit)`, ok);
}

/* ── tes penempatan pada orang tiruan ── */
const { dugaAwal, jelas, levelBerikut, perbarui, saranLevel } = await I('penempatan');
let tepat = 0, dekat = 0, soal = 0; const N = 4000;
for (let i = 0; i < N; i++) {
  const k = i % 7; let d = dugaAwal(), c = 0;
  while (!jelas(d, c)) { const x = levelBerikut(d); d = perbarui(d, x, Math.random() < 0.25 + 0.69 / (1 + Math.exp(-1.8 * (k - x + 0.5)))); c++; }
  const a = Math.abs(saranLevel(d).level - Math.min(6, k + 1)); tepat += a === 0; dekat += a <= 1; soal += c;
}
cek('penempatan: minimal 75% tepat dan 97% meleset paling jauh satu level', tepat / N > 0.75 && dekat / N > 0.97, `${(tepat / N * 100).toFixed(0)}% tepat, ${(dekat / N * 100).toFixed(1)}% dalam satu level, rata-rata ${(soal / N).toFixed(1)} soal`);

/* ── cadangan bersama ── */
const c = await import(new URL('src/bersama/cadangan.ts', akar));
localStorage.clear(); localStorage.setItem('empatnada:1', JSON.stringify(lama));
const teks = c.buatCadangan(); localStorage.setItem('empatnada:1', JSON.stringify({ kartu: { 7: lama.kartu[1] } }));
const lempar = t => { try { c.periksa(t); return ''; } catch (e) { return e.message; } };
cek('cadangan terpotong ditolak', !!lempar(teks.slice(0, 200)), lempar(teks.slice(0, 200)));
cek('cadangan rusak sebagian ditolak', !!lempar(teks.replace('"empatnada', '"x').replace(/\[\d+,20\.5/, '["x",20.5')), lempar(teks.replace(/\[\d+,20\.5/, '["x",20.5')));
cek('cadangan lama per aplikasi diterima', c.periksa(JSON.stringify(lama))[0].kata === 3);
c.pulihkan(c.periksa(teks)); cek('memulihkan mengganti progres', localStorage.getItem('empatnada:1') === JSON.stringify(lama));
c.batalkan(); cek('membatalkan mengembalikan progres sebelumnya', JSON.parse(localStorage.getItem('empatnada:1')).kartu[7] && !c.bisaBatal());
const asli = localStorage.setItem; let nn = 0; localStorage.setItem = (k, v) => { if (++nn === 2) throw new Error('penuh'); asli(k, v); };
let galat = false; try { c.pulihkan(c.periksa(teks)); } catch { galat = true; } localStorage.setItem = asli;
cek('penyimpanan penuh di tengah pemulihan: progres tidak berubah', galat && !!JSON.parse(localStorage.getItem('empatnada:1')).kartu[7]);
const banyak = { kartu: Object.fromEntries(Array.from({ length: 120 }, (_, i) => [i + 1, lama.kartu[1]])) };
localStorage.setItem('empatnada:1', JSON.stringify(banyak)); localStorage.removeItem('polikambing:cadangan');
const a1 = c.perluCadangan(); c.tundaCadangan(); const a2 = c.perluCadangan(); c.catatDibuat(); const a3 = c.perluCadangan();
cek('pengingat muncul setelah 100 kata, hilang setelah ditunda atau dicadangkan', a1 && !a2 && !a3);
console.log(gagal ? `\n${gagal} GAGAL` : '\nSemua lolos'); process.exit(gagal ? 1 : 0);
