/* Seberapa sering Garis Nada salah mengenali goresan?
   node mandarin/tes/permainan-nada.mjs [berkas nada.ts pembanding]
   1) goresan buatan: bentuk tiap nada digambar dengan goyangan, kait, dan lekukan seperti tangan orang;
   2) garis tinggi suara dari rekaman asli di aplikasi, dibaca seolah-olah pemain menirukannya persis. Perlu ffmpeg; tanpa itu bagian ini dilewati.
   Keluar dengan kode 1 kalau goresan yang wajar dinilai salah lebih sering daripada batas di bawah. */
const BATAS = { wajar: 1, sembrono: 3, rekaman: 5 };      // persen "salah" ("hampir" tidak dihitung)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { akar, benih, muat } from './permainan-muat.mjs';

const M = { kini: (await muat({ N: 'permainan/nada/nada' })).N };
if (process.argv[2]) M.lama = (await muat({ N: process.argv[2] })).N;
const gagal = [], jaga = (nama, persen, batas) => { if (persen > batas) gagal.push(`${nama}: ${persen.toFixed(1)}% dinilai salah, batasnya ${batas}%`); };
const r = benih(11), antara = (a, b) => a + r() * (b - a);

/* ── 1. goresan buatan ── */
function gores(titik, { getar = .07, kait = 0 } = {}) {
  const n = Math.round(antara(14, 55)), w = antara(1.6, 3.4), x0 = antara(.2, 1), o = [], f1 = antara(2, 5), p1 = antara(0, 6), f2 = antara(6, 11), p2 = antara(0, 6);
  for (let i = 0; i <= n; i++) {
    const t = i / n; let k = 1; while (k < titik.length - 1 && titik[k][0] < t) k++;
    const [a, b] = [titik[k - 1], titik[k]], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1))), s = u * u * (3 - 2 * u);
    o.push([x0 + t * w, a[1] + (b[1] - a[1]) * (.5 * u + .5 * s) + getar * (Math.sin(f1 * t * 3 + p1) + .6 * Math.sin(f2 * t * 3 + p2))]);
  }
  if (kait) { const [x, y] = o[o.length - 1]; for (let i = 1; i < 4; i++) o.push([x + i * .04, y + kait * i / 3]); }
  return o.map(([x, y]) => [x, Math.max(.4, Math.min(5.6, y))]);
}
const RAGAM = {
  1: { 'rata tinggi': () => { const y = antara(4.1, 5.2); return gores([[0, y], [1, y + antara(-.4, .4)]]); }, 'rata, agak rendah': () => { const y = antara(3.4, 4.1); return gores([[0, y], [1, y + antara(-.35, .35)]]); }, 'rata berkait ujung': () => { const y = antara(4.2, 5); return gores([[0, y], [1, y]], { kait: antara(-.4, .4) }); } },
  2: { 'naik lurus': () => gores([[0, antara(2.3, 3.4)], [1, antara(4.4, 5.3)]]), 'naik, awalnya turun sedikit': () => { const a = antara(2.8, 3.4), d = antara(.35, .9); return gores([[0, a], [antara(.15, .32), a - d], [1, antara(4.4, 5.3)]]); }, 'naik pendek': () => { const a = antara(2.6, 3.4); return gores([[0, a], [1, a + antara(1.1, 1.6)]]); }, 'rata dulu lalu naik': () => { const a = antara(2.6, 3.3); return gores([[0, a], [antara(.35, .55), a - antara(0, .4)], [1, antara(4.4, 5.3)]]); } },
  3: { 'lembah penuh': () => gores([[0, antara(2, 3)], [antara(.35, .6), antara(.7, 1.4)], [1, antara(3, 4.4)]]), 'lembah landai': () => { const b = antara(.8, 1.5); return gores([[0, b + antara(.6, 1)], [antara(.4, .65), b], [1, b + antara(.6, 1.1)]]); }, 'turun lalu tinggal di bawah': () => gores([[0, antara(2, 2.9)], [antara(.35, .55), antara(.9, 1.4)], [1, antara(.8, 1.4)]]), 'rata rendah': () => { const y = antara(.7, 2); return gores([[0, y], [1, y + antara(-.3, .3)]]); }, 'lembah mulai tinggi': () => gores([[0, antara(3, 3.8)], [antara(.4, .6), antara(.8, 1.4)], [1, antara(2.6, 4)]]), 'lembah, naiknya sampai atas': () => gores([[0, antara(1.9, 2.8)], [antara(.35, .55), antara(.7, 1.3)], [1, antara(4.2, 5)]]) },
  4: { 'jatuh penuh': () => gores([[0, antara(4.4, 5.3)], [1, antara(.7, 1.8)]]), 'jatuh, awalnya naik sedikit': () => { const a = antara(4.2, 4.8); return gores([[0, a], [antara(.1, .2), a + antara(.3, .6)], [1, antara(.7, 1.8)]]); }, 'jatuh pendek': () => { const a = antara(4.2, 5); return gores([[0, a], [1, a - antara(1.3, 2.2)]]); }, 'jatuh berkait ujung': () => gores([[0, antara(4.4, 5.2)], [1, antara(.8, 1.6)]], { kait: antara(.2, .5) }) },
};
const soal = []; for (const t of [1, 2, 3, 4]) for (const [nama, f] of Object.entries(RAGAM[t])) for (let i = 0; i < 400; i++) soal.push({ t, nama, p: f() });
for (const [versi, N] of Object.entries(M)) {
  console.log(`\n== Goresan buatan, ${versi}`);
  for (const t of [1, 2, 3, 4]) { const a = soal.filter(x => x.t === t); let salah = 0; const rinci = Object.keys(RAGAM[t]).map(n => { const b = a.filter(x => x.nama === n), k = {}; b.forEach(x => { const g = N.kenali(x.p); if (g !== t) { k[g] = (k[g] ?? 0) + 1; salah++; } }); const j = Object.values(k).reduce((p, q) => p + q, 0); return `${n} ${(j / b.length * 100).toFixed(0)}%${j ? ` (jadi ${Object.entries(k).map(([g, m]) => `nada ${g}: ${m}`).join(', ')})` : ''}`; }); console.log(`nada ${t}: salah ${(salah / a.length * 100).toFixed(1)}%  | ${rinci.join(' | ')}`); }
}

/* ── 1b. "hampir": goresan yang wajar tidak boleh dinilai salah, tetapi nada yang jelas keliru tetap ketahuan ── */
if (M.kini.mungkin) {
  const nilai = (p, t) => (M.kini.kenali(p) === t ? 'tepat' : M.kini.mungkin(p).includes(t) ? 'hampir' : 'salah'), pr = (a, n) => `${(a / n * 100).toFixed(1)}%`;
  console.log('\n== Penilaian goresan buatan terhadap kunci (baris: yang digambar, kolom: kuncinya) tepat/hampir/salah');
  for (const t of [1, 2, 3, 4]) { const a = soal.filter(x => x.t === t); console.log(`gambar nada ${t}: ` + [1, 2, 3, 4].map(k => { const h = { tepat: 0, hampir: 0, salah: 0 }; a.forEach(x => h[nilai(x.p, k)]++); if (k === t) jaga(`goresan wajar nada ${t}`, h.salah / a.length * 100, BATAS.wajar); return `kunci ${k} ${pr(h.tepat, a.length)}/${pr(h.hampir, a.length)}/${pr(h.salah, a.length)}`; }).join('  ')); }
}

/* ── 1c. goresan sembrono: lebih miring, bergetar, dan bergeser daripada 1a (batas "hampir" untuk nada 2 dipilih dengan melihat set ini) ── */
{
  const g = (...titik) => { const geser = antara(-.5, .5); return gores(titik.map(([x, y]) => [x, y + geser]), { getar: .13, kait: r() < .3 ? antara(-.5, .5) : 0 }); };
  const S = { 1: () => { const y = antara(3.7, 5); return g([0, y], [antara(.3, .7), y + antara(-.3, .3)], [1, y + antara(-.7, .7)]); },
    2: () => { const a = antara(2.1, 3.5); return g([0, a], [antara(.12, .45), a - antara(0, 1)], [1, a + antara(1, 2.4)]); },
    3: () => { const b = antara(.7, 1.7); return g([0, b + antara(.4, 1.9)], [antara(.25, .75), b], [1, b + (r() < .35 ? antara(-.2, .3) : antara(.5, 2.8))]); },
    4: () => { const a = antara(3.9, 5.2); return g([0, a], [antara(.1, .35), a + antara(-.3, .6)], [1, a - antara(1.2, 3.8)]); } };
  console.log('\n== Goresan sembrono, 1000 per nada: tepat/hampir/salah');
  const p = [1, 2, 3, 4].map(t => [t, Array.from({ length: 1000 }, S[t])]);
  for (const [versi, N] of Object.entries(M)) console.log(`${versi.padEnd(5)}` + p.map(([t, a]) => { const h = [0, 0, 0]; a.forEach(q => h[N.kenali(q) === t ? 0 : N.mungkin?.(q).includes(t) ? 1 : 2]++); if (versi === 'kini') jaga(`goresan sembrono nada ${t}`, h[2] / 10, BATAS.sembrono); return `nada ${t} ${h.map(x => (x / 10).toFixed(1) + '%').join('/')}`; }).join('  '));
}

/* ── 2. rekaman asli ── */
let adaFfmpeg = true; try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { adaFfmpeg = false; console.log('\nffmpeg tidak ada: bagian rekaman asli tidak dijalankan.'); }
const paket = new Map(), LAJU = 22050;
const pcm = n => { if (!paket.has(n)) { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', join(akar, `public/mandarin/audio/${n}.mp3`), '-f', 'f32le', '-ac', '1', '-ar', String(LAJU), '-'], { maxBuffer: 1 << 30 }); paket.set(n, new Float32Array(b.buffer, b.byteOffset, b.length >> 2)); } return paket.get(n); };
const potong = ([n, a, l]) => pcm(n).slice(Math.floor(a * LAJU), Math.floor((a + l) * LAJU));
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const sampel = [];
for (const [k, au] of Object.entries(JSON.parse(readFileSync(join(akar, 'public/mandarin/data/suku.json'))))) { const t = +k.slice(-1); if (t >= 1 && t <= 4) sampel.push({ k, t: [t], au, jenis: 'suku tunggal' }); }
const util = (await muat({ U: 'inti/util' })).U;
for (const l of [1, 2, 3]) for (const w of JSON.parse(readFileSync(join(akar, `public/mandarin/data/l${l}.json`))).kata) {
  if (!w.au || [...w.h].length !== 2) continue; const s = util.pecahPinyin(w.p, 2); if (s.length !== 2) continue;
  const t = s.map(util.nadaDari); if (t.includes(5)) continue; if (t[0] === 3 && t[1] === 3) t[0] = 2; sampel.push({ k: w.h, t, au: w.au, jenis: 'kata dua suku' });
}
if (adaFfmpeg) for (const s of sampel) { try { s.g = M.kini.lacak(potong(s.au), LAJU, s.t.length); } catch { s.g = null; } }
for (const jenis of adaFfmpeg ? ['suku tunggal', 'kata dua suku'] : []) {
  const a = sampel.filter(s => s.jenis === jenis && s.g), semua = a.flatMap(s => s.g.flat().map(q => q[1])).sort((x, y) => x - y);
  // jangkauan suara pembicara: persentil 5 = tingkat 1, persentil 95 = tingkat 5
  const lo = semua[Math.floor(semua.length * .05)], hi = semua[Math.floor(semua.length * .95)];
  for (const [versi, N] of Object.entries(M)) {
    const K = {}; let n = 0, salah = 0, hampir = 0; const per = {}, sisa = {};
    for (const s of a) s.g.forEach((q, i) => { const v = q.slice(1, -1).map(([x, st], j, z) => [x * 3, 1 + 4 * (med(z.slice(Math.max(0, j - 2), j + 3).map(y => y[1])) - lo) / (hi - lo)]); if (v.length < 4) return; const g = N.kenali(v), t = s.t[i]; n++; (per[t] ??= [0, 0])[1]++; if (g !== t && N.mungkin?.(v).includes(t)) hampir++; else if (g !== t) sisa[t] = (sisa[t] ?? 0) + 1; if (g !== t) { salah++; per[t][0]++; K[`${t}→${g}`] = (K[`${t}→${g}`] ?? 0) + 1; } });
    if (versi === 'kini' && jenis === 'suku tunggal') jaga('rekaman satu suku', (salah - hampir) / n * 100, BATAS.rekaman);
    console.log(`\n== Rekaman ${jenis}, ${versi}: ${a.length} rekaman terlacak dari ${sampel.filter(s => s.jenis === jenis).length}, salah ${salah}/${n} (${(salah / n * 100).toFixed(1)}%)${N.mungkin ? `; ${hampir} di antaranya "hampir", jadi yang benar-benar dinilai salah ${n ? ((salah - hampir) / n * 100).toFixed(1) : 0}% (${Object.entries(sisa).map(([t, x]) => `nada ${t}: ${x}`).join(', ')})` : ''}`);
    console.log('  ', Object.entries(per).map(([t, [x, y]]) => `nada ${t}: ${(x / y * 100).toFixed(0)}% dari ${y}`).join(', '), '|', Object.entries(K).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  }
}
console.log(gagal.length ? `\nGAGAL\n${gagal.join('\n')}` : `\nGoresan yang wajar jarang dinilai salah (batas ${BATAS.wajar}%, sembrono ${BATAS.sembrono}%${adaFfmpeg ? `, rekaman satu suku ${BATAS.rekaman}%` : '; rekaman tidak diperiksa'}).`);
process.exit(gagal.length ? 1 : 0);
