/* Pemeriksaan data ruang Mandarin: tanpa jaringan, tanpa pustaka, beberapa detik.
     node mandarin/tes/data.mjs
   Gagal (kode keluar 1) kalau ada kata tanpa arti, potongan audio yang salah alamat, aksara di luar huruf
   yang dibundel, rujukan putus, atau data yang belum dibangun ulang setelah mandarin/materi disunting. */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

const akar = new URL('../../', import.meta.url).pathname;
const D = akar + 'public/mandarin/data/', A = akar + 'public/mandarin/audio/', M = akar + 'mandarin/materi/', S = akar + 'mandarin/src/';
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const tsv = f => readFileSync(M + f, 'utf8').split('\n').filter(b => b.trim()).map(b => b.split('\t'));
const HAN = /\p{Script=Han}/u;

let lulus = 0; const gagal = [];
function periksa(nama, salah) {   // salah: daftar keterangan; kosong = lulus
  if (salah.length) { gagal.push(nama); console.log(`GAGAL  ${nama}: ${salah.length}\n       ${salah.slice(0, 8).join('\n       ')}`); }
  else { lulus++; console.log(`lulus  ${nama}`); }
}
const ganda = a => a.filter((x, i) => a.indexOf(x) !== i);

const L = [1, 2, 3, 4, 5, 6].map(l => json(`${D}l${l}.json`));
const kata = L.flatMap(d => d.kata), kalimat = L.flatMap(d => d.kalimat), pola = L.flatMap(d => d.pola), cerita = L.flatMap(d => d.cerita);
const dialog = json(D + 'dialog.json');
const glos = json(D + 'glosarium.json'), kal = new Map(kalimat.map(s => [s.i, s])), hanzi = new Set(kata.map(k => k.h));
const teks = t => t.map(x => x.h).join('');

// ── kata dan bab ──
periksa('jumlah kata per level 300/200/500/1000/1600/1800', L.map((d, i) => [d.kata.length, [300, 200, 500, 1000, 1600, 1800][i], i + 1]).filter(([a, b]) => a !== b).map(([a, b, l]) => `HSK ${l}: ${a}, seharusnya ${b}`));
periksa('tiap kata punya hanzi, pinyin, dan arti', kata.filter(k => !HAN.test(k.h) || !k.p?.trim() || !k.a?.trim()).map(k => `${k.i} ${k.h}`));
periksa('nomor kata tidak kembar', [...new Set(kata.map(k => k.i))].length === kata.length ? [] : ganda(kata.map(k => k.i)).map(String));
periksa('tiap kata ada di tepat satu bab levelnya', L.flatMap(d => {
  const isi = d.bab.flatMap(b => b.kata), punya = new Set(d.kata.map(k => k.i)), n = new Set(isi);
  return [...(n.size !== isi.length ? [`HSK ${d.l}: kata kembar di bab`] : []), ...isi.filter(i => !punya.has(i)).map(i => `HSK ${d.l}: bab menunjuk kata ${i}`), ...[...punya].filter(i => !n.has(i)).map(i => `HSK ${d.l}: kata ${i} tanpa bab`)];
}));

// ── kalimat ──
periksa('id kalimat tidak kembar', kal.size === kalimat.length ? [] : ganda(kalimat.map(s => s.i)));
periksa('tiap kalimat punya terjemahan', kalimat.filter(s => !s.a?.trim()).map(s => s.i));
periksa('tiap kalimat contoh ada dan memuat katanya', kata.flatMap(k => (k.c ?? []).flatMap(i => !kal.has(i) ? [`${k.h} -> ${i} tidak ada`] : kal.get(i).t.some(t => t.h === k.h) ? [] : [`${k.h} tidak ada di ${i}`])));
const CONTOH = [300, 200, 499, 992, 1584, 1743];   // batas bawah, supaya cakupan tidak diam-diam turun
periksa('cakupan kalimat contoh', L.map((d, i) => [d.kata.filter(k => k.c?.length).length, CONTOH[i], d.l]).filter(([a, b]) => a < b).map(([a, b, l]) => `HSK ${l}: ${a}, sedikitnya ${b}`));

// ── potongan kata yang bisa diketuk ──
const semuaT = [...kalimat.map(s => [s.i, s.t]), ...pola.flatMap(p => [...p.contoh.map(c => c.t), ...(p.kasus ? [p.kasus.b] : [])].map(t => [p.id, t])), ...cerita.flatMap(c => c.k.map(k => [c.id, k.t])), ...dialog.flatMap(d => [...d.k, d.q].map(x => [d.i, x.t]))];
periksa('tiap potongan kata punya arti sendiri', semuaT.flatMap(([i, T]) => T.filter(t => HAN.test(t.h) && !hanzi.has(t.h) && !glos[t.h]?.trim()).map(t => `${t.h} di ${i}`)));
periksa('tiap potongan kata punya pinyin', semuaT.flatMap(([i, T]) => T.filter(t => HAN.test(t.h) && !t.p?.trim()).map(t => `${t.h} di ${i}`)));

// ── percakapan dan monolog di Tes ──
{
  const lv = new Map(); for (const k of kata) lv.set(k.h, Math.min(k.l, lv.get(k.h) ?? 9));
  // di luar daftar silabus tetapi bentuk lain dari kata HSK 1: 没(有), 一点儿, 玩, 说话. Selain itu hanya bilangan, nama orang dan kota, dan rangkaian kata yang semuanya di level itu
  const boleh = new Set(['没', '点儿', '早点儿', '快点儿', '玩儿', '话', '没用', '没想到', '一眼']), nama = /\((marga|nama|kota|ibu kota)/;
  const wajar = (h, l) => lv.get(h) <= l || boleh.has(h) || /^[零一二两三四五六七八九十百千万]+$/.test(h) || (!lv.has(h) && nama.test(glos[h] ?? ''));
  const terurai = (s, l) => { const ok = [true]; for (let i = 1; i <= s.length; i++) ok[i] = ok.some((x, j) => x && j < i && wajar(s.slice(j, i), l)); return ok[s.length]; };
  const potongan = s => s.split(/[^\p{Script=Han}]+/u).filter(Boolean), id = d => d.i[0] === 'd';
  periksa(`dialog: tepat satu jawaban yang benar, pilihannya lengkap dan berbeda (${dialog.length})`, dialog.filter(d => d.o.length !== (d.l <= 3 ? 3 : 4) || !Number.isInteger(d.b) || !d.o[d.b] || new Set(d.o.map(o => o.h)).size !== d.o.length || new Set(d.o.map(o => o.a.toLowerCase())).size !== d.o.length || d.o.some(o => !HAN.test(o.h) || !o.a.trim())).map(d => d.i));
  periksa('dialog: 2 sampai 4 giliran bergantian antara perempuan dan laki-laki; monolog hanya di HSK 5 dan 6, satu tokoh', dialog.filter(d => !/^[dm][1-6]-\d\d$/.test(d.i) || +d.i[1] !== d.l || d.k.some(x => x.s !== 'p' && x.s !== 'l') || (id(d) ? d.k.length < 2 || d.k.length > 4 || d.k.some((x, n) => n && x.s === d.k[n - 1].s) : d.l < 5 || d.k.length < 2 || new Set(d.k.map(x => x.s)).size !== 1)).map(d => d.i));
  periksa('dialog: nomornya tidak kembar, dan tidak ada percakapan yang sama', [...ganda(dialog.map(d => d.i)), ...ganda(dialog.map(d => d.k.map(x => teks(x.t)).join('')))]);
  periksa('dialog: semua baris, pertanyaan, dan pilihan punya terjemahan', dialog.filter(d => [...d.k, d.q].some(x => !x.a?.trim() || !x.t.length)).map(d => d.i));
  periksa('dialog: kosakatanya dari level itu atau di bawahnya', dialog.flatMap(d => [...[...d.k, d.q].flatMap(x => x.t.filter(t => HAN.test(t.h) && !(lv.has(t.h) ? wajar(t.h, d.l) : terurai(t.h, d.l))).map(t => t.h)), ...d.o.flatMap(o => potongan(o.h).filter(h => !terurai(h, d.l)))].map(h => `${d.i}: ${h}${lv.has(h) ? ` kata HSK ${lv.get(h)}` : ''}`)));
  // jawabannya tidak boleh bisa ditebak dari letaknya, dan tidak selalu yang terakhir terdengar
  periksa('dialog: letak kuncinya tersebar rata', [1, 2, 3, 4, 5, 6].flatMap(l => ['d', 'm'].flatMap(j => { const g = dialog.filter(d => d.l === l && d.i[0] === j), n = l <= 3 ? 3 : 4, isi = Array.from({ length: n }, (_, k) => g.filter(d => d.b === k).length); return g.length && Math.max(...isi) - Math.min(...isi) > Math.max(2, g.length * .2) ? [`HSK ${l} ${j}: ${isi.join('/')}`] : []; })));
  const akhir = dialog.filter(d => { const s = d.k.map(x => teks(x.t)).join(''), letak = d.o.map(o => s.lastIndexOf(o.h)); return letak.filter(x => x >= 0).length > 1 && letak[d.b] === Math.max(...letak); });
  periksa(`dialog: jawabannya jarang pilihan yang terakhir disebut (${akhir.length} dari ${dialog.length})`, akhir.length <= dialog.length * .2 ? [] : akhir.map(d => d.i));
  periksa(`dialog: semua baris dan pertanyaan bersuara (${dialog.filter(d => [...d.k, d.q].every(x => x.au)).length} dari ${dialog.length})`, dialog.flatMap(d => [...d.k.map((x, n) => [x, n]), [d.q, 't']].filter(([x]) => !x.au || !x.sin).map(([, n]) => `dialog:${d.i}:${n}`)));
  const naskah = new Map(json(M + 'dialog.json').map(d => [d.id, d])), rapat = s => s.replace(/\P{Script=Han}/gu, '');
  periksa('dialog di data sama dengan dialog.json', [...dialog.filter(d => { const n = naskah.get(d.i); return !n || n.b !== d.b || n.level !== d.l || [...n.baris, n.tanya].map(x => rapat(x.zh) + x.id.trim()).join('|') !== [...d.k, d.q].map(x => rapat(teks(x.t)) + x.a).join('|') || n.baris.map(x => x.s).join() !== d.k.map(x => x.s).join() || n.o.map(o => o.zh + o.id.trim()).join('|') !== d.o.map(o => o.h + o.a).join('|'); }).map(d => d.i), ...(naskah.size === dialog.length ? [] : [`${dialog.length} dari ${naskah.size}`])]);
}

// ── audio ──
const lamaMp3 = f => {   // jumlah bingkai x lama bingkai (MPEG-1/2/2.5 Layer III)
  const b = readFileSync(f); let p = 0, detik = 0;
  if (b.toString('latin1', 0, 3) === 'ID3') p = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]);
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff || (b[p + 1] & 0xe0) !== 0xe0) { p++; continue; }
    const v = b[p + 1] >> 3 & 3, br = b[p + 2] >> 4, sr = b[p + 2] >> 2 & 3;
    if (v === 1 || (b[p + 1] >> 1 & 3) !== 1 || !br || br === 15 || sr === 3) { p++; continue; }
    const kbps = (v === 3 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[br];
    const hz = [44100, 48000, 32000][sr] / (v === 3 ? 1 : v === 2 ? 2 : 4), n = v === 3 ? 1152 : 576;
    detik += n / hz; p += Math.floor(n / 8 * kbps * 1000 / hz) + (b[p + 2] >> 1 & 1);
  }
  return detik;
};
const berkas = readdirSync(A).filter(f => f.endsWith('.mp3')), lama = new Map(berkas.map(f => [f.slice(0, -4), lamaMp3(A + f)]));
/* Suara sintetis (paket x*) diperiksa dari petanya, karena yang kalah oleh rekaman tidak ikut ke data. Petanya boleh belum ada. */
const bersuara = new Map([...kata.map(k => ['kata:' + k.i, k]), ...kalimat.map(s => ['kal:' + s.i, s]), ...cerita.flatMap(c => c.k.map((k, n) => [`cerita:${c.id}:${n}`, k])), ...pola.flatMap(p => [...p.contoh.map((c, n) => [`pola:${p.id}:${n}`, c]), ...(p.kasus ? [[`pola:${p.id}:kasus`, p.kasus]] : [])]), ...dialog.flatMap(d => [...d.k.map((x, n) => [`dialog:${d.i}:${n}`, x]), [`dialog:${d.i}:t`, d.q]])]);
const sin = Object.entries(existsSync(M + 'suara-sintetis.json') ? json(M + 'suara-sintetis.json') : {}).map(([k, v]) => [k.replace(/^pola:p?/, "pola:p"), v.slice(0, 3)]), petaSin = new Map(sin);
const potong = [...[...bersuara].filter(([k, x]) => x.au && !x.sin && !k.startsWith('pola:')), ...sin, ...Object.entries(json(D + 'suku.json')).map(([n, p]) => ['suku ' + n, p])].map(([n, x]) => [n, x.au ?? x]);
periksa('tiap potongan audio menunjuk berkas yang ada', potong.filter(([, p]) => !lama.has(p[0])).map(([n, p]) => `${n} -> ${p[0]}`));
periksa('tiap potongan audio di dalam durasi berkasnya', potong.filter(([, [f, m, d]]) => lama.has(f) && !(m >= 0 && d > .05 && m + d <= lama.get(f) + .05)).map(([n, [f, m, d]]) => `${n}: ${f} ${m}+${d}, berkas ${lama.get(f).toFixed(2)} detik`));
const suku = json(D + 'suku.json');
periksa('suku kata ber-ü punya rekaman pembanding di keempat nada', ['lü', 'nü', 'lüe', 'nüe'].flatMap(b => [1, 2, 3, 4].map(n => b + n)).filter(k => !suku[k]));
const per = new Map(); for (const [n, [f, m, d]] of potong) per.set(f, [...per.get(f) ?? [], [m, m + d, n]]);
periksa('potongan audio tidak saling tindih', [...per].flatMap(([f, x]) => x.sort((a, b) => a[0] - b[0]).flatMap((y, i) => i && y[0] < x[i - 1][1] - .001 ? [`${f}: ${x[i - 1][2]} dan ${y[2]}`] : [])));
periksa('tidak ada berkas audio yang tidak terpakai', [...lama.keys()].filter(f => !per.has(f)));
periksa(`suara sintetis menunjuk isi yang masih ada (${sin.length})`, sin.filter(([k, p]) => !bersuara.has(k) || p[0][0] !== 'x').map(([k, p]) => `${k} -> ${p[0]}`));
periksa('suara sintetis terpasang hanya pada yang tanpa rekaman', [...sin.filter(([k]) => bersuara.has(k) && !bersuara.get(k).au).map(([k]) => k + ' belum dipasang'), ...[...bersuara].filter(([k, x]) => x.au && (!!x.sin !== (x.au[0][0] === 'x') || (x.sin && x.au.join() !== petaSin.get(k)?.join()))).map(([k, x]) => `${k}: ${x.au} sin ${x.sin}`)]);
const auKal = new Map(kalimat.filter(s => s.au && !s.sin).map(s => [teks(s.t), s.au.join()]));
periksa('contoh pola yang bersuara memakai audio kalimat yang sama', pola.flatMap(p => p.contoh.filter(c => c.au && !c.sin && auKal.get(teks(c.t)) !== c.au.join()).map(c => `${p.id}: ${teks(c.t)}`)));
periksa('kalimat benar di Hati-hati semuanya bersuara', pola.filter(p => p.kasus && !p.kasus.au && !p.contoh.some(c => c.au && teks(c.t) === teks(p.kasus.b))).map(p => p.id));
periksa('kalimat hsk-sentences-audio semuanya bersuara', kalimat.filter(s => s.s === 'hsa' && (!s.au || s.sin)).map(s => s.i));
for (const [nama, x, batas] of [['rekaman', false, 55], ['suara sintetis', true, 35]]) {
  const mb = berkas.filter(f => (f[0] === 'x') === x).reduce((n, f) => n + statSync(A + f).size, 0) / 1e6;
  periksa(`ukuran ${nama} di bawah ${batas} MB (${mb.toFixed(1)})`, mb < batas ? [] : [mb.toFixed(1)]);
}

// ── huruf ──
function aksaraWoff2(f) {   // baca tabel cmap dari woff2
  const b = readFileSync(f), n = b.readUInt16BE(12), kompres = b.readUInt32BE(20); let p = 48, geser = 0, cm = null;
  const b128 = () => { let x = 0; for (;;) { const c = b[p++]; x = x * 128 + (c & 127); if (!(c & 128)) return x; } };
  for (let i = 0; i < n; i++) {
    const bendera = b[p++], jenis = bendera & 63, tag = jenis === 63 ? b.toString('latin1', p, p += 4) : jenis === 0 ? 'cmap' : jenis === 10 ? 'glyf' : jenis === 11 ? 'loca' : '';
    const asli = b128(), ubah = /glyf|loca/.test(tag) ? bendera >> 6 !== 3 : bendera >> 6 !== 0, besar = ubah ? b128() : asli;
    if (tag === 'cmap') cm = [geser, besar];
    geser += besar;
  }
  const isi = brotliDecompressSync(b.subarray(p, p + kompres)).subarray(cm[0], cm[0] + cm[1]), ada = new Set();
  for (let i = 0; i < isi.readUInt16BE(2); i++) {
    const o = isi.readUInt32BE(4 + i * 8 + 4), fmt = isi.readUInt16BE(o);
    if (fmt === 12) for (let j = 0; j < isi.readUInt32BE(o + 12); j++) { const q = o + 16 + j * 12; for (let c = isi.readUInt32BE(q); c <= isi.readUInt32BE(q + 4); c++) ada.add(c); }
    else if (fmt === 4) { const s = isi.readUInt16BE(o + 6) / 2; for (let j = 0; j < s; j++) { const akhir = isi.readUInt16BE(o + 14 + j * 2), awal = isi.readUInt16BE(o + 16 + s * 2 + j * 2); for (let c = awal; c <= akhir && c < 0xffff; c++) ada.add(c); } }
  }
  return ada;
}
const huruf = readFileSync(S + 'huruf.css', 'utf8'), muka = [...huruf.matchAll(/url\([^)]*\/(wenkai-\d\.woff2)\)[^}]*unicode-range:([^}]+)\}/g)];
const janji = new Set(), hilang = [];
for (const [, f, u] of muka) {
  const ada = aksaraWoff2(akar + 'public/mandarin/font/' + f);
  for (const r of u.split(',')) { const [a, z] = r.trim().slice(2).split('-').map(x => parseInt(x, 16)); for (let c = a; c <= (z ?? a); c++) { janji.add(c); if (!ada.has(c) && HAN.test(String.fromCodePoint(c))) hilang.push(`${String.fromCodePoint(c)} dijanjikan ${f}`); } }
}
periksa('tiap hanzi di huruf.css sungguh ada di berkas hurufnya', muka.length === 3 ? hilang : [`${muka.length} berkas huruf, seharusnya 3`]);
const tampil = new Map(), catat = (dari, s) => { for (const c of s ?? '') if ((HAN.test(c) || /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü，。！？；：、“”《》（）…]/u.test(c)) && !tampil.has(c)) tampil.set(c, dari); };
for (const f of readdirSync(D).filter(f => f.endsWith('.json') && f !== 'kontributor.json')) catat(f, readFileSync(D + f, 'utf8'));
const sumberKode = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? sumberKode(d + e.name + '/') : /\.(tsx?|css)$/.test(e.name) ? [d + e.name] : []);
const TAK_TAMPIL = /㢟/g;   // hanya ada di daftar saringan Rakit (GORES), tidak pernah digambar
for (const f of sumberKode(S)) if (!f.endsWith('huruf.css')) catat(f.slice(akar.length), readFileSync(f, 'utf8').replace(TAK_TAMPIL, ''));
periksa(`tiap aksara yang tampil ada di huruf WenKai (${tampil.size})`, [...tampil].filter(([c]) => !janji.has(c.codePointAt(0))).map(([c, d]) => `${c} di ${d}`));

// ── goresan ──
const petaG = json(D + 'goresan/peta.json'), paket = new Map([...new Set(Object.values(petaG))].map(n => [n, json(`${D}goresan/${n}.json`)]));
periksa('tiap aksara di peta goresan ada di paketnya', Object.entries(petaG).filter(([c, n]) => !paket.get(n)?.[c]?.strokes?.length).map(([c]) => c));

// ── pola, bacaan, kontributor ──
const tautan = x => x === 'penyusun' || (x?.nama && /^https?:\/\//.test(x.url));
periksa('tiap pola punya contoh dan sumber, dan tiap catatannya punya asal', pola.filter(p => !p.contoh?.length || !p.sumber?.length || !p.sumber.every(tautan) || (p.awas && !tautan(p.awasDari))).map(p => p.id));
periksa('contoh pola punya terjemahan', pola.flatMap(p => p.contoh.filter(c => !c.a?.trim() || !c.t.length).map(() => p.id)));
periksa('tiap baris bacaan punya terjemahan', cerita.filter(c => !c.j || !c.jp || !c.ja?.trim() || c.k.some(k => !k.a?.trim())).map(c => c.id));
const soal = json(D + 'soal-bacaan.json'), cId = new Map(cerita.map(c => [c.id, c]));
periksa('tiap bacaan punya soal yang utuh', [...cerita.filter(c => !soal[c.id]?.length).map(c => c.id + ' tanpa soal'), ...Object.entries(soal).flatMap(([i, q]) => q.filter(x => !cId.get(i)?.k[x.k] || new Set(x.o).size !== 4 || !x.o[x.b] || !x.t).map(x => `${i}: ${x.t}`))]);
const orang = json(D + 'kontributor.json'), tat = kalimat.filter(s => s.s === 'tat').map(s => +s.i.slice(1)), disebut = new Set(orang.zh.flatMap(o => o.slice(1)));
periksa('penulis tiap kalimat Tatoeba tercatat', [...tat.filter(i => !disebut.has(i)).map(String), ...(orang.kalimat === tat.length ? [] : [`jumlah ${orang.kalimat}, seharusnya ${tat.length}`]), ...(orang.zh.concat(orang.id).every(o => o[0]) ? [] : ['ada nama kosong'])]);

const susun = kalimat.filter(s => s.s === 'sus'), naskah = new Map(tsv('kalimat-susun.tsv').filter(r => r[0] !== '#').map(r => [`s${r[0]}`, r]));
periksa('tiap kata punya kalimat contoh', kata.filter(k => !k.c?.length).map(k => `${k.i} ${k.h}`));
periksa('kalimat susunan sama dengan kalimat-susun.tsv, dan hanya menjadi contoh untuk katanya sendiri', [...susun.filter(s => naskah.get(s.i)?.[2].trim() !== s.a || naskah.get(s.i)[1].split('/').map(x => x.split(':')[0]).join('') !== teks(s.t)).map(s => s.i), ...kata.filter(k => k.c?.some(i => naskah.has(i)) && k.c.join() !== `s${k.i}`).map(k => k.h), ...(susun.length === naskah.size ? [] : [`${susun.length} dari ${naskah.size}`])]);
const ribu = n => n.toLocaleString('id-ID'), hal = [['Sumber.tsx', readFileSync(S + 'halaman/Sumber.tsx', 'utf8')], ['SUMBER.md', readFileSync(akar + 'mandarin/SUMBER.md', 'utf8')]];
const tatAI = json(M + 'tatoeba.json').filter(r => !r.buang && !r.ind_id);
periksa('terjemahan Tatoeba tanpa pasangan Indonesia ditandai buatan AI', tatAI.filter(r => r.kind !== 'ai' || r.ind_user).map(r => r.cmn_id));
const manusia = kata.filter(k => k.au && !k.sin && !k.au[0].startsWith('ll-')).length, relawan = kata.filter(k => k.au?.[0].startsWith('ll-')).length;
const angka = [['pola', pola.length], ['kalimat Tatoeba', tat.length], ['terjemahan AI untuk kalimat Tatoeba', tatAI.length], ['kalimat hsk-sentences-audio', kalimat.filter(s => s.s === 'hsa').length], ['kalimat yang disusun untuk aplikasi ini', susun.length], ['rekaman Audio-cmn', manusia], ['percakapan', dialog.filter(d => d.i[0] === 'd').length], ['monolog', dialog.filter(d => d.i[0] === 'm').length], ...(relawan ? [['rekaman Lingua Libre', relawan]] : [])];
periksa('angka di halaman Sumber dan SUMBER.md sesuai data', hal.flatMap(([f, isi]) => angka.filter(([x, n]) => !isi.includes(/^(pola|percakapan|monolog)$/.test(x) ? `${n} ${x}` : ribu(n))).map(([x, n]) => `${f}: ${x} seharusnya ${ribu(n)}`)));

// ── data sudah dibangun ulang dari materi ──
const arti = new Map(tsv('arti.tsv').map(r => [+r[0], r[1].trim()])), pilihan = new Map(json(M + 'kalimat-pilihan.json').map(([l, i]) => [i, l]));
periksa('arti di data sama dengan arti.tsv', kata.filter(k => arti.get(k.i) !== k.a).map(k => `${k.i} ${k.h}: ${k.a} | ${arti.get(k.i)}`));
const jadi = new Map(); for (const r of tsv('kalimat.tsv')) if (!r[2]?.trim() && !jadi.has(r[0])) jadi.set(r[0], r[1].trim());
periksa('kalimat di data sama dengan kalimat.tsv', [...[...jadi].filter(([i, a]) => kal.get(i)?.a !== a).map(([i]) => i), ...kalimat.filter(s => s.s === 'hsa' && !jadi.has(s.i)).map(s => s.i + ' tidak ada di kalimat.tsv'), ...[...jadi.keys()].filter(i => !pilihan.has(i)).map(i => i + ' tanpa level')]);
const tato = new Map(json(M + 'tatoeba.json').filter(r => !r.buang).map(r => ['t' + r.cmn_id, r]));
periksa('kalimat Tatoeba di data sama dengan tatoeba.json, hanzinya tidak disunting', [...[...tato].filter(([i, r]) => kal.get(i)?.a !== r.id.trim() || teks(kal.get(i)?.t ?? []).replace(/\p{P}|\s/gu, '') !== r.zh.replace(/\p{P}|\s/gu, '')).map(([i]) => i), ...kalimat.filter(s => s.s === 'tat' && !tato.has(s.i)).map(s => s.i)]);
const mp = new Map(['pola-1.json', 'pola-2.json'].flatMap(f => existsSync(M + f) ? json(M + f) : []).map(g => ['p' + g.id, g]));
periksa('pola di data sama dengan materi', [...mp].filter(([i, g]) => { const p = pola.find(x => x.id === i); return !p || p.inti !== g.inti || (p.awas ?? '') !== (g.awas ?? '') || JSON.stringify(p.awasDari ?? null) !== JSON.stringify(g.awasDari ?? null) || (p.catatanLevel ?? '') !== (g.catatanLevel ?? '') || p.contoh.length !== g.contoh.length; }).map(([i]) => i));
const U = Object.assign({}, ...[1, 2, 3, 4, 5, 6].map(l => json(`${M}urai-pola/${l}.json`))), polos = t => t.replace(/\P{L}/gu, '');
periksa('tiap pola punya halaman urai, catatan contoh, dan sorotannya', pola.filter(p => { const b = p.urai?.b, c = p.contoh[p.urai?.ke]; return !b || !c || polos(b.map(x => teks(x.t)).join('')) !== polos(teks(c.t)) || p.contoh.some((x, i) => !x.s?.length || x.s.some(h => !teks(x.t).includes(h)) || (i !== p.urai.ke && !x.c)); }).map(p => p.id));
periksa('tiap kata di kasus salah dan benar punya arti', pola.flatMap(p => p.kasus ? [...p.kasus.s, ...p.kasus.b].filter(t => HAN.test(t.h) && !hanzi.has(t.h) && !glos[t.h]?.trim()).map(t => `${t.h} di ${p.id}`) : []));
periksa('halaman pola di data sama dengan urai-pola', [...pola.filter(p => { const u = U[p.id.slice(1)], k = u?.kasus; return !u || u.contoh !== p.urai?.ke || u.bagian.some((b, i) => p.urai.b[i]?.n !== b.nama || p.urai.b[i].g !== b.guna) || u.catat.some((c, i) => (p.contoh[i].c ?? '') !== c) || (k?.kenapa ?? '') !== (p.kasus?.k ?? '') || polos(k?.salah ?? '') !== polos(teks(p.kasus?.s ?? [])) || polos(k?.benar ?? '') !== polos(teks(p.kasus?.b ?? [])); }).map(p => p.id), ...Object.keys(U).filter(i => !mp.has('p' + i)).map(i => i + ' bukan pola')]);

console.log(`\n${lulus} lulus, ${gagal.length} gagal. Contoh per level: ${L.map(d => d.kata.filter(k => k.c?.length).length + '/' + d.kata.length).join(', ')}`);
process.exit(gagal.length ? 1 : 0);
