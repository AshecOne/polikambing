/* Satu cadangan untuk semua bahasa. Isinya diperiksa dulu sebelum menimpa, dan simpanan lama disisihkan supaya bisa dibatalkan. */
import { BAHASA, baca, type Bahasa } from '../bahasa';

const SEBELUM = 'polikambing:sebelum', DIBUAT = 'polikambing:cadangan';
interface Bungkus { app: 'polikambing'; v: 1; dibuat: string; isi: Record<string, unknown> }

/** Teks cadangan semua bahasa yang sudah punya progres. null = belum ada apa-apa. */
export function buatCadangan(): string | null {
  const isi: Bungkus['isi'] = {};
  for (const b of BAHASA) { const o = baca(b.kunci); if (o) isi[b.id] = o; }
  if (!Object.keys(isi).length) return null;
  return JSON.stringify({ app: 'polikambing', v: 1, dibuat: new Date().toISOString(), isi } satisfies Bungkus);
}
/** `dibuat` = tanggal cadangannya, kalau tercatat (cadangan lama per aplikasi tidak mencatatnya). */
export interface Temuan { b: Bahasa; simpanan: unknown; kata: number; kataKini: number; dibuat?: string }
/** Baca teks cadangan. Juga menerima cadangan lama dari Empat Nada dan Baukasten. Melempar pesan yang bisa ditampilkan. */
export function periksa(teks: string): Temuan[] {
  let o: any;
  try { o = JSON.parse(teks.trim()); } catch { throw new Error('Teksnya terpotong atau bukan cadangan Polikambing.'); }
  const utuh = o?.app === 'polikambing' && !!o.isi && typeof o.isi === 'object';
  const isi: [Bahasa, unknown][] = utuh ? BAHASA.filter(b => o.isi[b.id]).map(b => [b, o.isi[b.id]]) : BAHASA.filter(b => b.sah(o)).map(b => [b, o]);
  if (!isi.length) throw new Error('Teks ini bukan cadangan Polikambing.');
  const rusak = isi.find(([b, s]) => !b.sah(s));
  if (rusak) throw new Error(`Bagian ${rusak[0].nama} di cadangan ini rusak, jadi tidak ada yang diubah.`);
  const dibuat = utuh && typeof o.dibuat === 'string' && !isNaN(+new Date(o.dibuat)) ? o.dibuat : undefined;
  return isi.map(([b, simpanan]) => ({ b, simpanan, kata: b.ringkas(simpanan).kata, kataKini: b.ringkas(baca(b.kunci)).kata, dibuat }));
}
const kembalikan = (o: Record<string, string | null>) => { for (const [k, v] of Object.entries(o)) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); };
/** Timpa progres dengan isi cadangan; simpanan lama disisihkan. Kalau penyimpanannya tidak cukup, semuanya kembali seperti semula dan galatnya dilempar. */
export function pulihkan(t: Temuan[]) {
  const lama = Object.fromEntries(t.map(x => [x.b.kunci, localStorage.getItem(x.b.kunci)])), sebelum = localStorage.getItem(SEBELUM);
  try {
    localStorage.setItem(SEBELUM, JSON.stringify(lama));
    for (const x of t) localStorage.setItem(x.b.kunci, JSON.stringify(x.simpanan));
  } catch (e) {
    localStorage.removeItem(SEBELUM); kembalikan(lama);
    try { if (sebelum !== null) localStorage.setItem(SEBELUM, sebelum); } catch { /* yang hilang hanya jejak pemulihan sebelumnya */ }
    throw e;
  }
  catatDibuat();   // isinya baru saja sama dengan cadangan, jadi belum perlu diingatkan
}
export const bisaBatal = () => { try { return !!localStorage.getItem(SEBELUM); } catch { return false; } };
export function batalkan() {
  const o = baca(SEBELUM) as Record<string, string | null> | null;
  if (!o) return;
  kembalikan(o); localStorage.removeItem(SEBELUM);
}
const jumlah = () => BAHASA.reduce((n, b) => n + b.ringkas(baca(b.kunci)).kata, 0);
const tulis = (o: object) => { try { localStorage.setItem(DIBUAT, JSON.stringify(o)); } catch { /* abaikan */ } };
export function catatDibuat() { tulis({ kapan: Date.now(), kata: jumlah() }); }
/** "Nanti": ingatkan lagi setelah seratus kata berikutnya. */
export function tundaCadangan() { tulis({ ...baca(DIBUAT), tunda: jumlah() }); }
/** Perlu diingatkan bila sudah bertambah 100 kata sejak cadangan terakhir, atau sejak pengingatnya ditunda. */
export const perluCadangan = () => { const d = baca(DIBUAT); return jumlah() - Math.max(d?.kata ?? 0, d?.tunda ?? 0) >= 100; };
