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
cek('simpanan lama: kata yang pernah dilatih artinya dianggap sudah dikenalkan, peragaan belum pernah dilihat', Object.keys(p.kenal).join() === '1,2,3' && !Object.keys(p.tutor).length);
{
  const kata = (dari, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [dari + i, lama.kartu[2]])), level = o => s.lengkapi({ ...lama, tes: [], ...o }).atur.buka;
  cek('simpanan lama: level yang sudah dipelajari tetap terbuka, yang belum terkunci', level({}) === 1 && level({ kartu: kata(501, 5) }) === 3 && level({ kartu: kata(501, 4) }) === 1 && level({ kartu: kata(3601, 9) }) === 6, [level({}), level({ kartu: kata(501, 5) }), level({ kartu: kata(3601, 9) })].join());
  cek('simpanan lama: hasil tes ikut membuka level', level({ tes: [{ ...lama.tes[0], s: 4 }] }) === 4 && level({ tes: [{ ...lama.tes[0], l: 2, n: 180, maks: 300 }] }) === 3 && level({ tes: [{ ...lama.tes[0], l: 2, n: 179, maks: 300 }] }) === 1);
}
cek('ringkas dan sah menerima bentuk lama', sah(lama) && ringkas(lama).kata === 3);

/* ── keterampilan ── */
s.catat(1, true, 'nada'); s.catat(1, false, 'tulis'); s.catat(50, true, 'lima');
cek('jurus masuk ke jadwal keterampilannya', !!p.bunyi[1] && !!p.tulisan[1] && !!p.kartu[50] && !p.bunyi[50]);
cek('melatih bunyi atau tulisan tidak menggeser jadwal arti', JSON.stringify(p.kartu[1]) === JSON.stringify(lama.kartu[1]));
cek('mulai melatih keterampilan baru tidak memudarkan kata yang hitam', s.tinta(1) === 2);
cek('halaman depan menghitung kata yang sudah dipelajari saja, bukan yang ditebak di permainan', s.nomorPunya().length === 4 && ringkas(p).kata === 3);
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
for (const [n, o] of Object.entries({ 'laci bunyi rusak': { ...bentukBaru, bunyi: { 1: [1, 2] } }, 'kartu berisi teks': { ...bentukBaru, kartu: { 1: ['x', 2, 3, 4, 5, 2, 7, 8, 0] } }, 'riwayat tes rusak': { ...bentukBaru, tes: 'x' }, 'daftar kenal rusak': { ...bentukBaru, kenal: [1] }, 'daftar peragaan rusak': { ...bentukBaru, tutor: 'x' }, 'level tidak ada': { ...bentukBaru, atur: { lingkup: 9 } }, 'level terbuka tidak ada': { ...bentukBaru, atur: { ...bentukBaru.atur, buka: 7 } }, 'bukan objek': [], kosong: null })) cek(`sah menolak ${n}`, !sah(o));
const pulih = s.lengkapi({ ...bentukBaru, bunyi: { 1: [1, 2], 60: bentukBaru.bunyi[60] }, tes: 'x' });
cek('simpanan rusak sebagian: yang utuh tetap dipakai', !pulih.bunyi[1] && !!pulih.bunyi[60] && pulih.tes.length === 0 && Object.keys(pulih.kartu).length === Object.keys(bentukBaru.kartu).length);

/* ── pekat = kuat: hanya arti yang dihitung, dan warnanya turun kalau terlalu lama dibiarkan ── */
{
  s.hapusSemua(); const w = s.baca(), hari = 1440, { fsrs } = await import('ts-fsrs');
  s.catat(300, false, 'lima'); s.catat(301, true, 'nada'); s.catat(302, true, 'lima'); s.catat(303, true, 'tulis');
  cek('menebak di permainan, benar atau salah, belum membuat kata bertinta', [300, 301, 302, 303].every(i => s.tinta(i) === 0 && s.pernah(i)), [300, 301, 302, 303].map(i => s.tinta(i)).join());
  s.catatPelajaran(300, true, 'arti'); s.catatPelajaran(304, false, 'arti');
  cek('kata yang dikenalkan di Belajar bertinta, walau jawaban pertamanya meleset', s.tinta(300) === 1 && s.tinta(304) === 1);
  s.catatLompat(305, true); s.catatLompat(306, false);
  cek('tes lompat: yang tepat langsung dikenal dengan jarak panjang, yang meleset tidak dicatat', s.tinta(305) === 1 && w.kartu[305][0] > m + 5 * hari && s.tinta(306) === 0 && !s.pernah(306), `${((w.kartu[305][0] - m) / hari).toFixed(1)} hari`);
  w.kartu[307] = [m + 2 * hari, 2.3, 5, 2, 0, 2, m, 2, 0]; w.kartu[308] = [m + 2 * hari, 0.3, 5, 1, 0, 1, m, 0, 0];
  cek('tanpa Belajar: bertinta setelah lulus langkah hafalan pertama, bukan sebelumnya', s.tinta(307) === 1 && s.tinta(308) === 0);
  const k = (kuat, lalu) => [m, kuat, 5, 5, 0, 2, m - Math.round(lalu * hari), 14, 0];
  cek('kuat mulai 14 hari', s.kuatKah(k(14, 1)) && !s.kuatKah(k(13.9, 1)) && !s.kuatKah(undefined));
  cek('kata kuat yang lama dibiarkan turun, dan naik lagi hanya lewat ulangan', s.kuatKah(k(14, 14)) && s.kuatKah(k(14, 45)) && !s.kuatKah(k(14, 48)) && s.kuatKah(k(46, 150)) && !s.kuatKah(k(46, 156)));
  const kartuF = x => ({ due: new Date(), stability: x[1], difficulty: 5, elapsed_days: 0, scheduled_days: 0, learning_steps: 0, reps: 5, lapses: 0, state: 2, last_review: new Date(x[6] * 60000) }), R = x => fsrs().get_retrievability(kartuF(x), new Date(m * 60000), false);
  cek('batas turunnya memang peluang ingat 80%', Math.abs(R(k(46, 46 * 3.316)) - 0.8) < 0.01, R(k(46, 46 * 3.316)).toFixed(3));
  w.bunyi[309] = k(60, 1); w.kenal[310] = 1; w.kartu[310] = k(3, 1); w.bunyi[310] = k(60, 1);
  cek('bunyi yang kuat tidak membuat katanya pekat', s.tinta(309) === 0 && s.tinta(310) === 1);
  // orang yang selalu ingat dan mengulang tepat waktu: kapan pertama kali pekat?
  const asliNow = Date.now, D = globalThis.Date; let kini = asliNow(), n = 0; const awal = kini;
  globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [kini])); } static now() { return kini; } };
  try { s.catatPelajaran(311, true, 'arti'); n = 1; while (s.tinta(311) < 2 && n < 12) { kini = Math.max(kini, w.kartu[311][0] * 60000) + 6e4; s.catat(311, true, 'arti'); n++; } } finally { globalThis.Date = D; }
  cek('dari nol sampai pekat: sekitar dua minggu, bukan sehari dua hari', s.tinta(311) !== 0 && n >= 4 && (kini - awal) / 864e5 >= 9 && (kini - awal) / 864e5 <= 18, `${n} jawaban, ${((kini - awal) / 864e5).toFixed(1)} hari`);

  cek('level terbuka satu per satu, tidak pernah turun, dan berhenti di HSK 6', w.atur.buka === 1 && s.bukaLevel(2) && !s.bukaLevel(2) && !s.bukaLevel(1) && s.baca().atur.buka === 2 && s.bukaLevel(7) && s.baca().atur.buka === 6 && !s.bukaLevel(7));
  s.tuntas('x1'); s.lewati(['x1', 'x2']);
  cek('bagian yang dilewati lewat tes bukan bagian yang tuntas', s.sudah('x1') && s.sudah('x2') && !s.dilewati('x1') && s.dilewati('x2')); s.tuntas('x2'); cek('bagian yang dilewati lalu dikerjakan menjadi tuntas', !s.dilewati('x2') && s.sudah('x2'));
  s.tandaiTutor('main:nada'); cek('peragaan ditandai per layar', s.sudahTutor('main:nada') && !s.sudahTutor('main:jalur'));
  const bolakBalik = s.lengkapi(JSON.parse(JSON.stringify(w))); cek('kenal, bagian, dan peragaan utuh setelah disimpan dan dibaca lagi', ['kenal', 'bab', 'tutor'].every(x => JSON.stringify(bolakBalik[x]) === JSON.stringify(w[x])));
}
/* ── kata baru di permainan diambil dari yang terdekat di jalur Belajar ── */
{
  s.hapusSemua(); globalThis.fetch = async u => new Response(readFileSync(new URL('public/mandarin/' + String(u).replace(/^\.\//, ''), akar)));
  const { muatLevel, urutBelajar } = await I('data'), { pilihKata } = await I('pilih'), d = await muatLevel(1), dekat = new Set(d.bab.flatMap(b => b.kata).slice(0, 20)), putaran = Array.from({ length: 20 }, () => pilihKata(d.kata, 10));
  cek('urutan Belajar mengikuti bab', urutBelajar(d.bab[0].kata[0]) < urutBelajar(d.bab[1].kata[0]) && urutBelajar(999999) > urutBelajar(d.bab.at(-1).kata.at(-1)));
  cek('pemain baru: katanya dari 20 yang pertama', putaran.every(a => a.length === 10 && new Set(a).size === 10 && a.every(k => dekat.has(k.i))));
}

/* ── pola susulan: pemain lama yang sudah melewati tempatnya tidak ditarik mundur ── */
{
  const { jalur, idIsi, ditunggu, letakKini, terbuka } = await I('lompat'), beda = [];
  for (const d of data) {
    s.hapusSemua(); const isi = jalur(d), id = isi.map(idIsi), susulan = id.filter(x => x.startsWith('p25-')), lama = id.filter(x => !x.startsWith('p25-'));
    if (isi.some((_, i) => terbuka(isi[i], i, letakKini(isi)) !== (i === 0))) beda.push(`HSK ${d.l}: pemain baru tidak mulai dari satu bagian`);
    if (!susulan.length) continue;
    // di setiap titik jalur lama, bagian yang waktu itu sedang dikerjakan tetap terbuka
    lama.forEach((x, n) => { const i = id.indexOf(x), k = letakKini(isi); if (!terbuka(isi[i], i, k) && !(susulan.includes(id[k]) && k < i && k > (n ? id.indexOf(lama[n - 1]) : -1))) beda.push(`HSK ${d.l}: ${x} terkunci`); s.tuntas(x); });
    if (letakKini(isi) >= 0) beda.push(`HSK ${d.l}: level yang sudah selesai terbuka lagi di ${id[letakKini(isi)]}`);
    if (!susulan.every(x => terbuka(isi[id.indexOf(x)], id.indexOf(x), -1))) beda.push(`HSK ${d.l}: pola susulan tidak bisa dibuka`);
    // pemain baru tetap melewatinya berurutan
    s.hapusSemua(); id.slice(0, id.indexOf(susulan[0])).forEach(x => s.tuntas(x)); if (id[letakKini(isi)] !== susulan[0] || ditunggu(isi).length !== id.length - id.indexOf(susulan[0])) beda.push(`HSK ${d.l}: pemain baru melompati ${susulan[0]}`);
  }
  cek('pola susulan tidak mengunci atau menarik mundur pemain lama, dan tetap berurutan untuk pemain baru', !beda.length, beda.slice(0, 5).join(' | ')); s.hapusSemua();
}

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
const { soalRumpang, buatPeta, semakna, susunanSah, pengecoh, soalDengarArti } = await I('soal'), { rakitTes, UJIAN, TULIS } = await I('tes'), { dialogDari } = await I('dialog');
let r = 0, r0 = 0, buruk = 0, kembar = 0;
for (const d of data) {
  const b = { kata: d.kata, kalimat: d.kalimat, pola: d.pola, cerita: d.cerita }, peta = buatPeta(b), h = new Map(d.kata.map(k => [k.h, k]));
  for (const k of d.kalimat) { r0++; const x = soalRumpang(k, b, peta, d.l >= 4 ? 4 : 3); if (!x) continue; r++; const kunci = x.ref[0]; if (x.isi.some((o, i) => i !== x.kunci && semakna(h.get(o.h), kunci))) buruk++; if (new Set(x.isi.map(o => o.h)).size !== x.isi.length) kembar++; }
  cek(`HSK ${d.l}: tiap kalimat punya pilihan lengkap dan berbeda`, d.kalimat.every(k => { const x = soalDengarArti(k, d.kalimat, peta, 4).isi; return x.length === 4 && new Set(x.map(o => o.t)).size === 4; }));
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

/* ── percakapan di bagian Mendengar. Suaranya di sini tiruan: ada tidaknya suara sungguhan diperiksa data.mjs ── */
{
  const { CAKAP, GAMBAR } = await I('tes'), { kataBergambar } = await I('gambar'), { soalCakap } = await I('soal'), kolam = JSON.parse(readFileSync(new URL('public/mandarin/data/dialog.json', akar))).map(d => ({ ...d, k: d.k.map(x => ({ ...x, au: ['x0', 0, 1] })), q: { ...d.q, au: ['x0', 0, 1] } }));
  const jenis = (l, j) => kolam.filter(d => d.l === l && d.i[0] === j).length, kurang = data.filter(d => jenis(d.l, 'd') < 2 * CAKAP[d.l].dialog || jenis(d.l, 'm') < 2 * CAKAP[d.l].monolog);
  cek('percakapan: kolamnya sedikitnya dua kali yang keluar di satu tes', !kurang.length, data.map(d => `HSK ${d.l}: ${jenis(d.l, 'd')}/${CAKAP[d.l].dialog}${CAKAP[d.l].monolog ? ` + ${jenis(d.l, 'm')}/${CAKAP[d.l].monolog}` : ''}`).join(', '));
  cek('percakapan: kuncinya menunjuk jawaban yang benar, dan pertanyaannya tidak ikut tertulis di soalnya', kolam.every(d => { const x = soalCakap(d); return x.isi.length === d.o.length && x.isi[x.kunci].h === d.o[d.b].h && !x.tanya && !x.teks && !x.ref.length && !/[\u4e00-\u9fff]/.test(x.perintah); }));
  const kenal = new Map(); for (const k of data.slice(0, 3).flatMap(d => d.kata)) if (!kenal.has(k.h)) kenal.set(k.h, k);
  for (const d of data) for (const [nama, u] of [['ukuran ujian', { ...UJIAN[d.l], tulis: TULIS(d.l) }], ['kilat', d.l === 1 ? { dengar: 7, baca: 8, tulis: 0 } : { dengar: 6, baca: 6, tulis: 3 }]]) {
    const gambar = d.l <= 3 ? new Map([...kenal].filter(([, k]) => k.l <= d.l)) : undefined, b = { kata: d.kata, kalimat: d.kalimat, pola: d.pola, cerita: d.cerita }, p = k => Math.round(k * u.dengar / UJIAN[d.l].dengar), G = gambar ? p(GAMBAR[d.l].kata) + p(GAMBAR[d.l].kalimat) : 0, mau = [p(CAKAP[d.l].dialog), p(CAKAP[d.l].monolog)]; let ok = true, luput = new Set(kolam.filter(x => x.l === d.l).map(x => x.i));
    for (let i = 0; i < 40 && ok; i++) {
      const t = rakitTes(b, d.l, u, { dialog, cakap: kolam, gambar }), c = t.flatMap(x => x.s.suara?.cakap ?? []), id = c.map(x => x.i), dengar = t.slice(0, u.dengar), g = dengar.filter(x => x.s.isi[0].g).length; id.forEach(x => luput.delete(x));
      ok = t.length === u.dengar + u.baca + u.tulis && dengar.every(x => x.s.b === 'dengar') && !t.slice(u.dengar).some(x => x.s.b === 'dengar') && id.filter(x => x[0] === 'd').length === mau[0] && id.filter(x => x[0] === 'm').length === mau[1] && new Set(id).size === id.length && c.every(x => x.l === d.l) && g === G && dengar.slice(-c.length).every(x => x.s.suara.cakap);
    }
    cek(`HSK ${d.l} ${nama}: porsi percakapan pas, tidak berulang, dan soal bergambar tidak berkurang`, ok && (nama === 'kilat' || luput.size < 3), `${mau[0]} percakapan${mau[1] ? ` + ${mau[1]} monolog` : ''} dan ${G} gambar dari ${u.dengar} soal`);
  }
  const d = data[3], b = { kata: d.kata, kalimat: d.kalimat, pola: d.pola, cerita: d.cerita }, cacat = kolam.map((x, i) => (x.l !== 4 || i % 2 ? x : { ...x, q: { ...x.q, au: undefined } })), sah = new Set(cacat.filter(x => x.q.au).map(x => x.i)); let ok = true;
  for (let i = 0; i < 30; i++) { const t = rakitTes(b, 4, { ...UJIAN[4] }, { cakap: cacat }); ok &&= t.length === 70 && t.every(x => !x.s.suara?.cakap || sah.has(x.s.suara.cakap.i)); }
  const tanpa = rakitTes(b, 4, { ...UJIAN[4] }, { cakap: kolam.map(x => ({ ...x, k: x.k.map(({ au, ...y }) => y) })) });
  cek('percakapan yang salah satu barisnya belum bersuara diganti soal kalimat', ok && tanpa.length === 70 && !tanpa.some(x => x.s.suara?.cakap));
}

/* ── suara sintetis: boleh untuk menyimak, tidak untuk menilai nada dan dikte ── */
{
  const P = n => import(new URL(`mandarin/src/permainan/${n}.ts`, akar)), nada = await P('nada/nada'), dikte = await P('dikte/soal'), suku = JSON.parse(readFileSync(new URL('public/mandarin/data/suku.json', akar)));
  // separuh isi level ini dijadikan sintetis: tidak satu pun boleh terpilih
  const sin = x => x.map((k, i) => (k.au && i % 2 ? { ...k, sin: 1 } : k)), kata = sin(data[2].kata), kal = sin(data[2].kalimat), palsu = new Set([...kata, ...kal].filter(x => x.sin).map(x => x.au.join())); let n = 0, bocor = 0;
  for (let i = 0; i < 40; i++) for (const x of [...nada.susun(kata, suku, 3), ...dikte.susun(kata, kal, 3)]) { n++; if (palsu.has(x.au.join())) bocor++; }
  cek('suara sintetis tidak masuk Garis Nada dan Dikte', n > 300 && !bocor, `${bocor} dari ${n} soal`);
}

/* ── soal bergambar ── */
{
  const { existsSync, readdirSync } = await import('node:fs'), { kataBergambar, bisaDigambar, soalGambarKata, soalGambarKalimat, bentrok, namaGambar } = await I('gambar'), { GAMBAR } = await I('tes');
  const tiga = data.slice(0, 3), kenal = new Map(); for (const k of tiga.flatMap(d => d.kata)) if (!kenal.has(k.h)) kenal.set(k.h, k);
  const berkas = readdirSync(new URL('public/mandarin/gambar/', akar)).sort(), dipakai = [...new Set([...kataBergambar.values()].map(g => g.kode + '.svg'))].sort();
  cek('gambar: semua kata ada di HSK 1 sampai 3, dan berkasnya persis yang dipakai', [...kataBergambar.keys()].every(h => kenal.has(h)) && berkas.join() === dipakai.join(), `${kataBergambar.size} kata, ${berkas.length} gambar`);
  const isi = berkas.map(f => [f, readFileSync(new URL('public/mandarin/gambar/' + f, akar), 'utf8')]);
  cek('gambar: kecil, satu warna, tanpa skrip atau rujukan keluar', isi.every(([, x]) => x.length < 6000 && !/<script|<style|href|url\(|#[0-9a-f]{3}|<image|<text/i.test(x)), `${Math.round(isi.reduce((n, [, x]) => n + x.length, 0) / 1024)} kB`);
  cek('gambar: uraiannya tidak membocorkan hanzi atau pinyin', [...kataBergambar].every(([h, g]) => !/[\u4e00-\u9fff]/.test(g.nama) && !new RegExp(`\\b${kenal.get(h).p.normalize('NFD').replace(/[\u0300-\u036f\s]/g, '')}\\b`, 'i').test(g.nama)));
  const kode = new Map(); for (const [h, g] of kataBergambar) kode.set(g.kode, [...(kode.get(g.kode) ?? []), h]);
  cek('gambar: kata yang berbagi gambar memang searti', [...kode.values()].every(w => w.length === 1 || w.every(x => w.every(y => bentrok(x, y)))), [...kode.values()].filter(w => w.length > 1).map(w => w.join('/')).join(' '));
  let salah = [], jumlah = 0;
  const periksa = (x, h, ada, nama) => { jumlah++; const g = x?.isi.map(o => o.g) ?? []; if (g.length !== 3 || new Set(g).size !== 3 || g[x.kunci] !== kataBergambar.get(h).kode || g.some((k, i) => i !== x.kunci && (!namaGambar(k) || ada.some(a => kode.get(k).every(w => bentrok(a, w)))))) salah.push(nama); };
  for (const [h] of kataBergambar) for (let i = 0; i < 30; i++) periksa(soalGambarKata(kenal.get(h), 3), h, [h], h);
  const kal = tiga.flatMap(d => d.kalimat).flatMap(s => bisaDigambar(s).map(h => [s, h]));
  for (const [s, h] of kal) for (let i = 0; i < 10; i++) periksa(soalGambarKalimat(s, h, 'dengar', 3, kenal), h, s.t.map(t => t.h), `${h}: ${s.t.map(t => t.h).join('')}`);
  cek('gambar: tiga pilihan berbeda, satu yang benar, pengecohnya tidak pernah bisa dianggap benar', !salah.length, salah.length ? salah.slice(0, 5).join(' | ') : `${jumlah} soal, ${kal.length} pasang kalimat dan gambar`);
  cek('gambar: arti lain dan yang diingkari tidak ditanyakan', !kal.some(([s, h]) => /他信道教|这间房子很大/.test(s.t.map(t => t.h).join('')) && /信|房子/.test(h)) && !kal.some(([s, h]) => /不是(一只|我家的)?猫/.test(s.t.map(t => t.h).join('')) && h === '猫'));
  for (const d of tiga) for (const [nama, u] of [['ukuran ujian', UJIAN[d.l]], ['kilat', d.l === 1 ? { dengar: 7, baca: 8, tulis: 0 } : { dengar: 6, baca: 6, tulis: 3 }]]) {
    const gambar = new Map([...kenal].filter(([, k]) => k.l <= d.l)), G = GAMBAR[d.l], mau = [Math.round(G.kata * u.dengar / UJIAN[d.l].dengar) + Math.round(G.kalimat * u.dengar / UJIAN[d.l].dengar), Math.round(G.baca * u.baca / UJIAN[d.l].baca)]; let ok = true;
    for (let i = 0; i < 25 && ok; i++) {
      const t = rakitTes({ kata: d.kata, kalimat: d.kalimat, pola: d.pola, cerita: d.cerita }, d.l, u, { dialog, gambar }), g = b => t.filter(x => x.s.b === b && x.s.isi?.[0].g), kunci = [...g('dengar'), ...g('baca')].map(x => x.s.isi[x.s.kunci].g), kalimat = t.filter(x => x.s.suara?.kalimat || x.s.teks).map(x => x.s.suara?.kalimat?.i).filter(Boolean);
      ok = t.length === u.dengar + u.baca + u.tulis && g('dengar').length === mau[0] && g('baca').length === mau[1] && new Set(kunci).size === kunci.length && new Set(kalimat).size === kalimat.length && t.slice(0, u.dengar).every(x => x.s.b === 'dengar' && (x.s.suara.kata ?? x.s.suara.kalimat).au);
    }
    cek(`HSK ${d.l} ${nama}: porsi gambar seperti ujian resmi, tidak ada jawaban atau kalimat berulang`, ok, `${mau[0]} dari ${u.dengar} mendengar, ${mau[1]} dari ${u.baca} membaca`);
  }
}

/* ── latihan karangan ── */
{
  const { tugasLevel, periksaKarangan, teksContoh, MIN_AKSARA, bacaDraf, simpanDraf, hapusDraf } = await I('karangan'), kata = new Map(); for (const k of data.flatMap(d => d.kata)) if (!kata.has(k.h)) kata.set(k.h, k);
  const semua = data.slice(3).map(d => [d, tugasLevel(d, kata)]), buruk = semua.flatMap(([d, t]) => t.filter(x => { const p = periksaKarangan(teksContoh(x.contoh), x); return p.belum.length || p.aksara < MIN_AKSARA[d.l] || !p.tanda || x.kata.length < 4 || x.kata.some(k => !k.a || !(kata.get(k.h).l <= d.l)); }).map(x => x.id));
  cek('karangan: tiap contoh memenuhi tugasnya sendiri (kata wajib, panjang, tanda baca)', !buruk.length && semua.every(([, t]) => t.length >= 7), `${semua.map(([d, t]) => `HSK ${d.l}: ${t.length}`).join(', ')} ${buruk.join()}`);
  const t = semua[0][1][0], p = periksaKarangan(`${t.kata[0].h}很好, ok.`, t); cek('karangan: yang kurang disebut apa adanya', p.belum.length === t.kata.length - 1 && !p.tanda && p.aksara === t.kata[0].h.length + 2);
  const sebelum = localStorage.getItem('empatnada:1'); simpanDraf('cc2', '大熊猫'); simpanDraf('cc3', ' '); cek('karangan: draf tersimpan terpisah dari progres', JSON.stringify(bacaDraf()) === '{"cc2":"大熊猫"}' && localStorage.getItem('empatnada:1') === sebelum);
  localStorage.setItem('empatnada:karangan', '[1'); cek('karangan: draf rusak dianggap kosong', JSON.stringify(bacaDraf()) === '{}'); hapusDraf();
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
