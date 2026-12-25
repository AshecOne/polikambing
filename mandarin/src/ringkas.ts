/* Ringkasan progres untuk halaman depan. Tanpa impor lain: halaman depan tidak boleh ikut memuat aplikasinya. */
export const KUNCI = 'empatnada:1';
/** Tempat kartu tiap keterampilan: arti, bunyi, tulisan. Simpanan lama hanya punya `kartu`. */
export const LACI = ['kartu', 'bunyi', 'tulisan'] as const;

/** `kata` = yang artinya sudah dipelajari, dihitung sama seperti `tinta` di aplikasinya: tebakan di permainan tidak ikut. `tempo` = yang perlu diulang; satu kata dihitung sekali, berapa pun keterampilannya. */
export function ringkas(o: any, kini = Date.now()) {
  const t = new Map<string, number>();
  for (const l of LACI) for (const [i, k] of Object.entries((o?.[l] ?? {}) as Record<string, number[]>)) t.set(i, Math.min(t.get(i) ?? Infinity, k[0] * 60000));
  const kata = Object.entries((o?.kartu ?? {}) as Record<string, number[]>).filter(([i, k]) => !o.kenal || o.kenal[i] || k[5] >= 2).length;
  return { kata, tempo: [...t.values()].filter(x => x <= kini).length };
}

const objek = (o: any) => !!o && typeof o === 'object' && !Array.isArray(o);
const bilangan = (n: any) => typeof n === 'number' && isFinite(n);
export const kartuSah = (i: string, k: any) => /^\d+$/.test(i) && Array.isArray(k) && k.length >= 8 && k.every(bilangan) && k[0] > 0 && k[1] >= 0 && k[5] >= 0 && k[5] <= 3;
export const tesSah = (t: any) => objek(t) && bilangan(t.w) && bilangan(t.n) && bilangan(t.maks) && Array.isArray(t.b) && t.b.every((x: any) => Array.isArray(x) && x.length >= 3 && bilangan(x[1]) && bilangan(x[2]));
/** Benar bila objek ini memang simpanan Empat Nada yang utuh, bentuk lama maupun baru. */
export const sah = (o: any) => objek(o) && objek(o.kartu)
  && LACI.every(l => o[l] === undefined || (objek(o[l]) && Object.entries(o[l]).every(([i, k]) => kartuSah(i, k))))
  && ['bab', 'jurus', 'rekor', 'atur', 'kenal', 'tutor'].every(x => o[x] === undefined || objek(o[x]))
  && Object.values(o.jurus ?? {}).every((x: any) => Array.isArray(x) && x.length === 2 && x.every(bilangan))
  && Object.values(o.rekor ?? {}).every(bilangan)
  && (o.tes === undefined || (Array.isArray(o.tes) && o.tes.every(tesSah)))
  && (o.atur?.lingkup === undefined || [0, 1, 2, 3, 4, 5, 6].includes(o.atur.lingkup))
  && (o.atur?.buka === undefined || [1, 2, 3, 4, 5, 6].includes(o.atur.buka));
