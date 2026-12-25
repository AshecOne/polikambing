import type { Kata } from './tipe';
import { jatuhTempo, tinta, type Terampil } from './simpan';
import { acak } from './util';

/**
 * Pilih n kata untuk satu putaran: yang jatuh tempo dulu, lalu yang sedang dihafal, lalu kata baru.
 * `baru` = porsi maksimum kata yang belum pernah dipelajari (0..1) selama kata lama masih cukup.
 * `t` = keterampilan yang dilatih (opsional): yang didahulukan kata yang jatuh tempo untuk keterampilan itu, baru yang lain.
 */
export function pilihKata(kolam: readonly Kata[], n: number, baru = 0.4, t?: Terampil): Kata[] {
  const a = acak(kolam), perlu = (k: Kata) => jatuhTempo(k.i, Date.now(), t), kenal = a.filter(k => tinta(k.i) > 0 && !perlu(k)), asing = a.filter(k => !tinta(k.i)), tempo = a.filter(perlu);
  const o = tempo.slice(0, n), jatah = Math.min(Math.ceil(n * baru), n - o.length);
  o.push(...kenal.slice(0, Math.max(0, n - o.length - jatah)));
  o.push(...asing.slice(0, n - o.length));
  for (const k of [...kenal, ...tempo]) { if (o.length >= n) break; if (!o.includes(k)) o.push(k); }
  return acak(o);
}
