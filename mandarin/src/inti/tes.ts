import type { Bahan } from './data';
import type { Cakap, Cerita, Kalimat, Kata, Level, SoalBaca } from './tipe';
import { soalDialog, type Dialog } from './dialog';
import { bisaDigambar, kataBergambar, soalGambarKalimat, soalGambarKata } from './gambar';
import { buatPeta, soalArti, soalBacaArti, soalCakap, soalDengarArti, soalDengarKata, soalDengarTeks, soalHanzi, soalRumpang, soalSusun, soalTulis, type BagianTes, type Soal } from './soal';
import { acak, ambil, satu } from './util';

/** Ukuran ujian HSK 3.0 menurut halaman resmi chinesetest.cn (dibaca Desember 2026). */
export const UJIAN: Record<Level, { dengar: number; baca: number; tulis: number; menit: number; maks: number; lulus: number | null }> = {
  1: { dengar: 20, baca: 20, tulis: 0, menit: 35, maks: 200, lulus: 120 },
  2: { dengar: 25, baca: 25, tulis: 10, menit: 55, maks: 300, lulus: 180 },
  3: { dengar: 30, baca: 30, tulis: 10, menit: 78, maks: 300, lulus: 180 },
  4: { dengar: 32, baca: 32, tulis: 6, menit: 80, maks: 300, lulus: 180 },
  5: { dengar: 35, baca: 35, tulis: 2, menit: 105, maks: 300, lulus: null },
  6: { dengar: 40, baca: 40, tulis: 2, menit: 120, maks: 300, lulus: null },
};
/**
 * Berapa kali rekaman boleh diputar. Silabus HSK 3.0 dan halaman resminya tidak menuliskan aturannya, tetapi rekaman contoh ujian resminya
 * (HSK3.0.zip dari chinesetest.cn, Juli 2026) menunjukkannya: HSK 1 sampai 3 membacakan tiap soal dua kali, HSK 4 sampai 6 sekali.
 */
export const PUTAR = (l: Level) => (l <= 3 ? 2 : 1);
/** Soal menulis dalam ukuran ujian. Di HSK 4 sampai 6 sebagian aslinya karangan; di sini semuanya menyusun kalimat. */
export const TULIS = (l: Level) => (l >= 5 ? 6 : UJIAN[l].tulis);
/** Soal bergambar dalam ukuran ujian, menurut contoh ujian resmi HSK 3.0. Mendengar: kata atau frasa, lalu kalimat (aslinya sebagian dialog); Membaca: kalimat. Mulai HSK 4 tidak ada. */
export const GAMBAR: Partial<Record<Level, { kata: number; kalimat: number; baca: number }>> = { 1: { kata: 5, kalimat: 5, baca: 5 }, 2: { kata: 5, kalimat: 10, baca: 5 }, 3: { kata: 0, kalimat: 10, baca: 0 } };
/**
 * Soal mendengar berbentuk percakapan atau monolog dalam ukuran ujian; sisanya kata, gambar, dan kalimat. Menurut contoh ujian resmi HSK 3.0, dialog dengan
 * pilihan teks ada 10 di HSK 2 dan 3, 14 di HSK 4, dan 19 di HSK 5, sedangkan di HSK 6 soalnya paragraf pendek dan wawancara. HSK 1 aslinya hanya memakai dialog
 * di soal bergambar. Di sini HSK 2 sampai 4 sama; HSK 5 dan 6 lebih sedikit, karena kolamnya harus sedikitnya dua kali jumlah ini.
 */
export const CAKAP: Record<Level, { dialog: number; monolog: number }> = { 1: { dialog: 5, monolog: 0 }, 2: { dialog: 10, monolog: 0 }, 3: { dialog: 10, monolog: 0 }, 4: { dialog: 14, monolog: 0 }, 5: { dialog: 14, monolog: 6 }, 6: { dialog: 12, monolog: 8 } };
export const NAMA_BAGIAN: Record<BagianTes, string> = { dengar: 'Mendengar', baca: 'Membaca', tulis: 'Menulis' };
export const HANZI_BAGIAN: Record<BagianTes, string> = { dengar: '听', baca: '读', tulis: '写' };
export interface Butir { s: Soal; l: Level }

/** Bacaan pendek: beberapa kalimat berurutan, lalu pernyataan mana yang benar menurut teks. */
function soalBacaan(c: Cerita, semua: readonly Cerita[], n: number): Soal {
  const p = Math.min(5, c.k.length), m = Math.floor(Math.random() * (c.k.length - p + 1)), k = c.k.slice(m, m + p), panjang = k.filter(x => x.t.length > 3), b = satu(panjang.length ? panjang : k);
  const lain = ambil(semua.filter(x => x.id !== c.id && x.ja !== c.ja).flatMap(x => x.k).filter(x => x.t.length > 5 && !c.k.some(y => y.a === x.a)), n - 1);
  const isi = acak([b, ...lain]);
  return { j: 'pilih', b: 'baca', perintah: 'Baca teksnya. Pernyataan mana yang benar?', teks: k.flatMap(x => x.t), isi: isi.map(x => ({ t: x.a })), kunci: isi.indexOf(b), ref: [], bahas: { t: b.t, a: b.a } };
}
const adaHan = (s: string) => /[\u4e00-\u9fff]/.test(s);
/** Soal pemahaman yang sudah disiapkan untuk sebuah bacaan. Teks ditampilkan utuh hanya di tes; di halaman bacaan, pembacanya baru saja selesai membaca. */
export function soalPaham(c: Cerita, q: SoalBaca, denganTeks: boolean): Soal {
  const o = acak(q.o.map((x, i) => ({ x, i })));
  return { j: 'pilih', b: 'baca', perintah: denganTeks ? 'Baca teksnya, lalu jawab.' : 'Menurut bacaan', teks: denganTeks ? c.k.flatMap(x => x.t) : undefined, tanya: q.t,
    isi: o.map(({ x }) => (adaHan(x) ? { h: x } : { t: x })), kunci: o.findIndex(x => x.i === q.b), ref: [], bukti: true, bahas: { t: c.k[q.k].t, a: c.k[q.k].a } };
}

/** Bahan tambahan yang boleh kosong: dialog dua giliran untuk Membaca, soal pemahaman per bacaan, dan percakapan untuk Mendengar (`cakap`). */
export interface Tambahan { dialog?: Dialog[]; cakap?: readonly Cakap[]; paham?: (c: Cerita) => SoalBaca[]; pilihan?: number; gambar?: ReadonlyMap<string, Kata> }   // `gambar` = kata sampai level ini; tanpa itu tidak ada soal bergambar
export function rakitTes(b: Bahan, l: Level, jumlah: { dengar: number; baca: number; tulis: number }, x: Tambahan = {}): Butir[] {
  const peta = buatPeta(b), n = x.pilihan ?? (l >= 4 ? 4 : 3), o: Soal[] = [];
  const panjang = (s: Kalimat) => s.t.filter(t => t.p).length;
  const suara = acak(b.kalimat.filter(s => s.au && panjang(s) >= 3)), teks = acak(b.kalimat.filter(s => panjang(s) >= 4 && panjang(s) <= 16));
  const kataAu: Kata[] = acak(b.kata.filter(k => k.au && k.h.length > 1)), kata = acak(b.kata);
  // soal bergambar, porsinya sama dengan contoh ujian resmi; satu gambar hanya sekali menjadi jawaban
  const g = x.gambar && GAMBAR[l], porsi = (k: number, b: 'dengar' | 'baca') => Math.round((k * jumlah[b]) / UJIAN[l][b]), jawab = new Set<string>(), bacaG: Soal[] = [];
  const tambah = (ke: Soal[], h: string, s: Soal | null) => { if (s) { ke.push(s); jawab.add(kataBergambar.get(h)!.kode); } return !!s; };
  const kalimatG = (ke: Soal[], kolam: Kalimat[], jenis: 'dengar' | 'baca', k: number) => {
    for (let i = kolam.length - 1; i >= 0 && k > 0; i--) { const h = acak(bisaDigambar(kolam[i])).find(y => !jawab.has(kataBergambar.get(y)!.kode)); if (h && tambah(ke, h, soalGambarKalimat(kolam[i], h, jenis, n, x.gambar!))) { kolam.splice(i, 1); k--; } }
  };
  if (g) {
    let k = porsi(g.kata, 'dengar');
    for (const y of kata) if (k > 0 && y.au && kataBergambar.has(y.h) && !jawab.has(kataBergambar.get(y.h)!.kode) && tambah(o, y.h, soalGambarKata(y, n))) k--;
    kalimatG(o, suara, 'dengar', porsi(g.kalimat, 'dengar')); kalimatG(bacaG, teks, 'baca', porsi(g.baca, 'baca'));
  }
  // percakapan menggantikan sebagian soal kalimat. Yang salah satu barisnya belum bersuara dilewati: suara perangkat tidak membedakan laki-laki dan perempuan
  const kolam = acak((x.cakap ?? []).filter(d => d.l === l && [...d.k, d.q].every(y => y.au))), jenis = (j: 'd' | 'm', k: number) => kolam.filter(d => d.i[0] === j).slice(0, porsi(k, 'dengar')).map(soalCakap);
  const cakap = [...jenis('d', CAKAP[l].dialog), ...jenis('m', CAKAP[l].monolog)];
  const mulai = o.length, sisa = jumlah.dengar - mulai - cakap.length, kDengar = l <= 3 && !g ? Math.round(jumlah.dengar * 0.25) : 0, kArti = Math.round((sisa - kDengar) * 0.6);
  for (let i = 0; i < sisa; i++) o.push(i < kDengar ? soalDengarKata(kataAu.pop()!, b.kata, n) : i < kDengar + kArti ? soalDengarArti(suara.pop()!, b.kalimat, peta, n) : soalDengarTeks(suara.pop()!, b.kalimat, peta, n));
  o.push(...cakap);
  const c = acak(b.cerita), kBaca = bacaG.length ? 0 : l <= 3 ? Math.round(jumlah.baca * 0.2) : Math.round(jumlah.baca * 0.1), kTeks = Math.min(c.length, Math.round(jumlah.baca * 0.25)), kRumpang = Math.round(jumlah.baca * 0.35);
  let r = 0;
  const baca: Soal[] = [...bacaG];
  for (let i = 0; i < kBaca; i++) baca.push(soalArti(kata.pop()!, b.kata, n));
  const dialog = acak(x.dialog ?? []);
  for (const d of dialog.slice(0, Math.round(jumlah.baca * 0.15))) { const s = soalDialog(d, dialog, n); if (s) baca.push(s); }
  while (r < kRumpang && teks.length) { const s = soalRumpang(teks.pop()!, b, peta, n); if (s) { baca.push(s); r++; } }
  while (baca.length < jumlah.baca - kTeks && teks.length) baca.push(soalBacaArti(teks.pop()!, b.kalimat, peta, n));
  for (let i = 0; i < kTeks; i++) { const q = x.paham?.(c[i]) ?? []; baca.push(q.length ? soalPaham(c[i], satu(q), true) : soalBacaan(c[i], b.cerita, n)); }
  o.push(...baca);
  const pendek = teks.filter(s => panjang(s) <= (l <= 2 ? 7 : 10) && !s.t.some((t, i) => t.p === '' && i < s.t.length - 1));
  /* Bentuk menulis menurut contoh ujian resmi. HSK 2: lima soal memilih aksara (aslinya dari gambar, di sini dari arti), lalu lima soal menulis
     aksara dari pinyin. HSK 3: lima soal menulis aksara, lalu lima soal membuat kalimat (di sini: menyusun kalimat). */
  const satuan = kata.filter(k => k.h.length === 1 && !/partikel|kata bantu|akhiran/.test(k.k + k.a)), paruh = Math.ceil(jumlah.tulis / 2);
  for (let i = 0; i < jumlah.tulis; i++) {
    if (l === 2 && i < paruh && satuan.length) { o.push({ ...soalHanzi(satuan.pop()!, b.kata.filter(k => k.h.length === 1), n), b: 'tulis', perintah: 'Pilih aksaranya' }); continue; }
    const s = pendek.pop(); if (!s) break;
    o.push(((l === 2 || (l === 3 && i < paruh)) && soalTulis(s, peta, l)) || soalSusun(s, peta));
  }
  return o.map(s => ({ s, l }));
}
