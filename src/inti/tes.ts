import type { Bahan } from './data';
import type { Cerita, Kalimat, Kata, Level } from './tipe';
import { buatPeta, soalArti, soalBacaArti, soalDengarArti, soalDengarKata, soalDengarTeks, soalRumpang, soalSusun, soalTulis, type BagianTes, type Soal } from './soal';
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
export const NAMA_BAGIAN: Record<BagianTes, string> = { dengar: 'Mendengar', baca: 'Membaca', tulis: 'Menulis' };
export const HANZI_BAGIAN: Record<BagianTes, string> = { dengar: '听', baca: '读', tulis: '写' };
export interface Butir { s: Soal; l: Level }

/** Bacaan pendek: beberapa kalimat berurutan, lalu pernyataan mana yang benar menurut teks. */
function soalBacaan(c: Cerita, semua: readonly Cerita[], n: number): Soal {
  const p = Math.min(5, c.k.length), m = Math.floor(Math.random() * (c.k.length - p + 1)), k = c.k.slice(m, m + p), b = satu(k.filter(x => x.t.length > 3).length ? k.filter(x => x.t.length > 3) : k);
  const lain = ambil(semua.filter(x => x.id !== c.id && x.ja !== c.ja).flatMap(x => x.k).filter(x => x.t.length > 3 && x.a !== b.a), n - 1);
  const isi = acak([b, ...lain]);
  return { j: 'pilih', b: 'baca', perintah: 'Baca teksnya. Pernyataan mana yang benar?', teks: k.flatMap(x => x.t), isi: isi.map(x => ({ t: x.a })), kunci: isi.indexOf(b), ref: [], bahas: { t: b.t, a: b.a } };
}

export function rakitTes(b: Bahan, l: Level, jumlah: { dengar: number; baca: number; tulis: number }): Butir[] {
  const peta = buatPeta(b), n = l >= 4 ? 4 : 3, o: Soal[] = [];
  const panjang = (s: Kalimat) => s.t.filter(t => t.p).length;
  const suara = acak(b.kalimat.filter(s => s.au && panjang(s) >= 3)), teks = acak(b.kalimat.filter(s => panjang(s) >= 4 && panjang(s) <= 16));
  const kataAu: Kata[] = acak(b.kata.filter(k => k.au && k.h.length > 1)), kata = acak(b.kata);
  const kDengar = l <= 3 ? Math.round(jumlah.dengar * 0.25) : 0, kArti = Math.round((jumlah.dengar - kDengar) * 0.6);
  for (let i = 0; i < jumlah.dengar; i++) o.push(i < kDengar ? soalDengarKata(kataAu.pop()!, b.kata, n) : i < kDengar + kArti ? soalDengarArti(suara.pop()!, b.kalimat, peta, n) : soalDengarTeks(suara.pop()!, b.kalimat, peta, n));
  const c = acak(b.cerita), kBaca = l <= 3 ? Math.round(jumlah.baca * 0.2) : Math.round(jumlah.baca * 0.1), kTeks = Math.min(c.length, Math.round(jumlah.baca * 0.25)), kRumpang = Math.round(jumlah.baca * 0.35);
  let r = 0, a = 0;
  const baca: Soal[] = [];
  for (let i = 0; i < kBaca; i++) baca.push(soalArti(kata.pop()!, b.kata, n));
  while (r < kRumpang && teks.length) { const s = soalRumpang(teks.pop()!, b.kata, peta, n); if (s) { baca.push(s); r++; } }
  while (a < jumlah.baca - kBaca - kTeks - r && teks.length) { baca.push(soalBacaArti(teks.pop()!, b.kalimat, peta, n)); a++; }
  for (let i = 0; i < kTeks; i++) baca.push(soalBacaan(c[i], b.cerita, n));
  o.push(...baca);
  const pendek = teks.filter(s => panjang(s) <= (l <= 2 ? 7 : 10) && !s.t.some((t, i) => t.p === '' && i < s.t.length - 1));
  for (let i = 0; i < jumlah.tulis; i++) {
    const s = pendek.pop(); if (!s) break;
    const t = l <= 3 && i < jumlah.tulis / 2 ? soalTulis(s, peta, l) : null;
    o.push(t ?? soalSusun(s, peta));
  }
  return o.map(s => ({ s, l }));
}
