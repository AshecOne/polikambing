import type { Kata } from './tipe';
import { jatuhTempo, kartuDari, terlemah, type Terampil } from './simpan';
import { acak, HAN } from './util';

export type Sisi = 'h' | 'a' | 's';
/** Satu langkah di sesi Ulang. `t` = keterampilan yang sedang ditanya. */
export type Langkah =
  | { j: 'jodoh'; t: Terampil; kata: Kata[]; pola: [Sisi, Sisi] }   // mengenali: jodohkan, dua sampai lima kata sehalaman
  | { j: 'ingat'; t: 'arti'; k: Kata; susul?: boolean }             // mengingat: lihat arti, ingat hanzinya, baru dibuka. `susul` = tadi meleset, ditanya sekali lagi
  | { j: 'dengar'; t: 'bunyi'; k: Kata; titip?: boolean }           // dengar, lalu pilih artinya
  | { j: 'tulis'; t: 'tulisan'; k: Kata; ke: number };              // tulis satu aksaranya

/** Kata yang sudah pernah lolos dan bertahan beberapa hari ditanya dengan cara yang lebih berat: mengingat, bukan menjodohkan. */
const MATANG = 4;
/** Paling banyak sekian kata per sesi yang mulai dikenalkan bunyinya. */
const TITIP = 5;
const hal = (a: Kata[], n = 5) => { const m = Math.max(1, Math.ceil(a.length / n)); return Array.from({ length: m }, (_, i) => a.filter((_, j) => j % m === i)); };

/** Ulangan bunyinya akan jatuh sebelum ulangan arti berikutnya: tanya lewat suara sekarang, supaya satu soal melunasi dua-duanya. */
const menumpang = (i: number) => { const a = kartuDari(i), b = kartuDari(i, 'bunyi'), m = Date.now() / 60000; return !!a && !!b && b[0] <= m + (m - a[6]) * 2.5; };

/**
 * Susun satu sesi. Tiap kata muncul sekali saja, pada keterampilannya yang paling lemah.
 * Bunyi menumpang pada ulangan arti: kata yang artinya sudah matang ditanya lewat suara, tanpa soal tambahan.
 * Tulisan tidak pernah muncul sebelum pernah dilatih di Main, karena tidak semua orang ingin menulis tangan.
 */
export function susunSesi(kata: readonly Kata[]): Langkah[] {
  const muda: Kata[] = [], bunyi: Kata[] = [], lain: Langkah[] = [];
  let titip = 0;
  for (const k of acak(kata)) {
    const t = terlemah(k.i), c = kartuDari(k.i, t), matang = !!c && c[5] === 2 && c[1] >= MATANG;
    if (t === 'tulisan') { const h = [...k.h].map((x, i) => (HAN.test(x) ? i : -1)).filter(i => i >= 0); lain.push({ j: 'tulis', t, k, ke: h[Math.floor(Math.random() * h.length)] ?? 0 }); }
    else if (t === 'bunyi') matang || !k.au ? lain.push({ j: 'dengar', t, k }) : bunyi.push(k);
    else if (matang && k.au && jatuhTempo(k.i, Date.now(), 'arti') && (menumpang(k.i) || (!kartuDari(k.i, 'bunyi') && titip++ < TITIP))) lain.push({ j: 'dengar', t: 'bunyi', k, titip: true });
    else if (matang) lain.push({ j: 'ingat', t, k });
    else muda.push(k);
  }
  const jodoh: Langkah[] = [];
  if (muda.length < 3) lain.push(...muda.map((k): Langkah => ({ j: 'ingat', t: 'arti', k })));
  else hal(muda).forEach((h, i) => jodoh.push({ j: 'jodoh', t: 'arti', kata: h, pola: i % 2 ? ['a', 'h'] : ['h', 'a'] }));
  if (bunyi.length < 3) lain.push(...bunyi.map((k): Langkah => ({ j: 'dengar', t: 'bunyi', k })));
  else hal(bunyi).forEach(h => jodoh.push({ j: 'jodoh', t: 'bunyi', kata: h, pola: ['s', 'h'] }));
  return [...jodoh, ...acak(lain)];
}
