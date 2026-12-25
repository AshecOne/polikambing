import type { Bab, Cerita, DataLevel, Kata, Pola } from './tipe';
import { soalArti, soalDengarKata, soalDengarMakna, soalHanzi, type SoalPilih } from './soal';
import { sudah, tinta } from './simpan';
import { acak, jepit } from './util';

/* Jalur Belajar satu level, dan tes lompat untuk yang sudah bisa sebagian. Tanpa tampilan, supaya bisa diperiksa dari node. */
export type Isi = { j: 'bab'; b: Bab } | { j: 'pola'; p: Pola } | { j: 'cerita'; c: Cerita };
/** Selang-seling: beberapa bab kata, lalu satu pola, lalu sesekali bacaan. */
export function jalur(d: DataLevel): Isi[] {
  const o: Isi[] = [], nb = d.bab.length;
  let ip = 0, ic = 0;
  d.bab.forEach((b, i) => {
    o.push({ j: 'bab', b });
    while (ip < Math.round(((i + 1) / nb) * d.pola.length)) o.push({ j: 'pola', p: d.pola[ip++] });
    while (ic < Math.floor(((i + 1) / nb) * d.cerita.length)) o.push({ j: 'cerita', c: d.cerita[ic++] });
  });
  return o;
}
export const idIsi = (x: Isi) => x.j === 'bab' ? x.b.id : x.j === 'pola' ? x.p.id : x.c.id;
export const judulIsi = (x: Isi) => x.j === 'bab' ? x.b.judul : x.j === 'pola' ? x.p.judul : `${x.c.j} ${x.c.ja}`;
/** Sudah tuntas atau dilewati, jadi jalurnya boleh maju. */
export const tuntasIsi = (x: Isi) => sudah(idIsi(x)) || (x.j === 'bab' && x.b.kata.every(i => tinta(i) > 0));
/* Pola yang disisipkan setelah aplikasinya dipakai orang (Desember 2026). Pemain lama bisa saja sudah melewati tempatnya. */
const SUSULAN = /^p25-/;
/** Bagian yang masih ditunggu jalurnya, menurut urutan. Pola susulan tidak ikut menahan kalau sesudahnya sudah ada yang tuntas, jadi pemain lama tidak ditarik mundur. */
export function ditunggu(isi: readonly Isi[]): Isi[] {
  const akhir = isi.reduce((m, x, i) => (tuntasIsi(x) ? i : m), -1);
  return isi.filter((x, i) => !tuntasIsi(x) && !(i < akhir && SUSULAN.test(idIsi(x))));
}
/** Letak bagian yang sedang dikerjakan: yang pertama masih ditunggu. -1 = seluruh level tuntas. */
export const letakKini = (isi: readonly Isi[]) => { const x = ditunggu(isi)[0]; return x ? isi.indexOf(x) : -1; };
/** Boleh dibuka: sampai bagian yang sedang dikerjakan (termasuk pola susulan di belakangnya), yang tuntas, atau yang pernah dimulai (progres lama tidak pernah terkunci). */
export const terbuka = (x: Isi, i: number, kini: number) => kini < 0 || i <= kini || tuntasIsi(x) || (x.j === 'bab' && x.b.kata.some(n => tinta(n) > 0));

/** `ke` = letak babnya di jalur. */
export interface ButirLompat { k: Kata; ke: number }
export interface Rencana { butir: ButirLompat[]; bab: number[] }
const SEDIKIT = 10, BANYAK = 20, AWALAN = 5;
/** Tiga meleset berturut-turut: sisanya sudah jelas belum dipelajari. */
export const BERUNTUN = 3;
const lulus = (benar: number, dari: number) => dari > 0 && benar * 5 >= dari * 4;   // 80%

/** Soalnya tersebar rata di bab yang belum tuntas sebelum tujuan, dari yang paling awal. `bab` = letak bab-bab itu. */
export function susunLompat(isi: readonly Isi[], tujuan: number, peta: ReadonlyMap<number, Kata>): Rencana {
  const bab: number[] = [], kata: Kata[][] = [];
  isi.slice(0, tujuan).forEach((x, i) => {
    if (x.j !== 'bab' || tuntasIsi(x)) return;
    const k = x.b.kata.filter(n => !tinta(n)).map(n => peta.get(n)).filter((y): y is Kata => !!y);
    if (k.length) { bab.push(i); kata.push(acak(k)); }
  });
  const n = Math.min(kata.reduce((a, k) => a + k.length, 0), jepit(bab.length * 2, SEDIKIT, BANYAK)), jatah = bab.map(() => 0);
  for (let q = 0; q < n; q++) {
    let b = Math.floor((q + 0.5) * bab.length / n);
    while (jatah[b] >= kata[b].length) b = (b + 1) % bab.length;   // babnya kehabisan kata: titipkan ke bab berikutnya
    jatah[b]++;
  }
  return { bab, butir: jatah.flatMap((m, b) => kata[b].slice(0, m).map(k => ({ k, ke: bab[b] }))) };
}
/**
 * Letak di jalur tempat pemain sebaiknya mulai. Soal yang tidak sempat dijawab dihitung meleset.
 * 80% dari semua soal = sampai tujuan. Kurang dari itu: awalan terpanjang (minimal lima soal, ditutup jawaban tepat) yang masih 80%.
 * Bab yang soalnya baru sebagian masuk awalan itu belum dianggap lolos. Tanpa awalan seperti itu, tetap di `awal`.
 */
export function nilaiLompat({ butir, bab }: Rencana, ok: readonly boolean[], awal: number, tujuan: number): number {
  const benar = (n: number) => butir.slice(0, n).filter((_, i) => ok[i]).length, n = butir.length;
  if (lulus(benar(n), n)) return tujuan;
  for (let m = n - 1; m >= AWALAN; m--) {
    if (!ok[m - 1] || !lulus(benar(m), m)) continue;
    const b = bab.indexOf(butir[m - 1].ke), utuh = butir[m].ke !== butir[m - 1].ke;
    return utuh ? bab[b + 1] ?? tujuan : b > 0 ? bab[b] : awal;
  }
  return awal;
}
/** Bentuk soalnya bergiliran: arti, hanzi, dan dua macam mendengar. `senyap` = tanpa soal mendengar. */
export function soalLompat(k: Kata, kolam: readonly Kata[], no: number, senyap: boolean): SoalPilih {
  const m = k.au && !senyap ? no % 4 : no % 2;
  return m === 0 ? soalArti(k, kolam) : m === 1 ? soalHanzi(k, kolam) : m === 2 ? soalDengarKata(k, kolam) : soalDengarMakna(k, kolam);
}
