import type { Level } from './tipe';

/* Tes penempatan yang menyesuaikan diri. Yang disimpan: peluang tiap kemungkinan "menguasai sampai HSK k" (k = 0 sampai 6).
   Tiap jawaban menggeser peluangnya; soal berikutnya diambil dari level yang paling banyak memperjelas, dan tes berhenti saat hasilnya jelas. */
export const PALING_SEDIKIT = 12, PALING_BANYAK = 32;
const K = [0, 1, 2, 3, 4, 5, 6], PILIHAN = 4;
/** Peluang orang yang menguasai sampai HSK k menjawab benar soal HSK x: menebak 1 dari 4, sesekali terpeleset. */
const benar = (k: number, x: number) => { const g = 1 / PILIHAN; return g + (0.96 - g) / (1 + Math.exp(-2.2 * (k - x + 0.5))); };

export type Duga = number[];
export const dugaAwal = (): Duga => K.map(() => 1 / K.length);
export function perbarui(d: Duga, x: Level, ok: boolean): Duga {
  const p = d.map((v, k) => v * (ok ? benar(k, x) : 1 - benar(k, x))), j = p.reduce((a, b) => a + b, 0);
  return p.map(v => v / j);
}
const kabur = (d: Duga) => -d.reduce((a, v) => a + (v > 0 ? v * Math.log(v) : 0), 0);
/** Level yang jawabannya paling memperjelas hasil, apa pun jawabannya nanti. */
export function levelBerikut(d: Duga): Level {
  let pilih: Level = 1, kecil = Infinity;
  for (const x of [1, 2, 3, 4, 5, 6] as Level[]) {
    const p = d.reduce((a, v, k) => a + v * benar(k, x), 0), h = p * kabur(perbarui(d, x, true)) + (1 - p) * kabur(perbarui(d, x, false));
    if (h < kecil - 1e-9) { kecil = h; pilih = x; }
  }
  return pilih;
}
const puncak = (d: Duga) => d.indexOf(Math.max(...d));
export const jelas = (d: Duga, n: number) => n >= PALING_BANYAK || (n >= PALING_SEDIKIT && Math.max(...d) >= 0.85);
/** Level untuk mulai belajar: satu di atas yang sudah dikuasai. `lain` = level lain yang masih mungkin, kalau hasilnya belum tegas. */
export function saranLevel(d: Duga): { level: Level; lain?: Level } {
  const k = puncak(d), mulai = (x: number) => Math.min(6, x + 1) as Level, u = d.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0])[1];
  const lain = mulai(u[1]);
  return d[k] < 0.7 && lain !== mulai(k) ? { level: mulai(k), lain } : { level: mulai(k) };
}
