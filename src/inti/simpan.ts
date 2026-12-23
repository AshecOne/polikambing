import { useEffect, useReducer } from 'preact/hooks';
import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs';
import type { Jurus, Kata, Lingkup } from './tipe';

const KUNCI = 'empatnada:1';
const f = fsrs({ enable_fuzz: true, request_retention: 0.9 });

/** kartu ringkas: [jatuh tempo (menit epoch), stability, difficulty, reps, lapses, state, terakhir (menit), scheduled_days, learning_steps] */
type Kartu = [number, number, number, number, number, number, number, number, number];
export interface HasilTes { w: number; l: Lingkup; m: string; n: number; maks: number; b: [string, number, number][] }
interface Isi {
  kartu: Record<number, Kartu>;
  bab: Record<string, 1>;              // bab, pola, cerita yang tuntas
  jurus: Partial<Record<Jurus, [number, number]>>;
  rekor: Record<string, number>;
  tes: HasilTes[];
  atur: { suara: boolean; lingkup: Lingkup; pinyin: boolean; laju: number };
}
const kosong = (): Isi => ({ kartu: {}, bab: {}, jurus: {}, rekor: {}, tes: [], atur: { suara: true, lingkup: 1, pinyin: true, laju: 1 } });

let isi: Isi = kosong();
try {
  const s = localStorage.getItem(KUNCI);
  if (s) { const o = JSON.parse(s); isi = { ...kosong(), ...o, atur: { ...kosong().atur, ...o.atur } }; }
} catch { /* penyimpanan tidak tersedia: jalan terus tanpa ingatan */ }

const dengar = new Set<() => void>();
let tulisT = 0;
function berubah() {
  dengar.forEach(d => d());
  clearTimeout(tulisT);
  tulisT = window.setTimeout(simpanKini, 250);
}
function simpanKini() { try { localStorage.setItem(KUNCI, JSON.stringify(isi)); } catch { /* abaikan */ } }
addEventListener('pagehide', simpanKini);

/** Render ulang komponen tiap kali progres berubah. */
export function useSimpan(): Readonly<Isi> {
  const [, r] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { const d = () => r(0); dengar.add(d); return () => { dengar.delete(d); }; }, []);
  return isi;
}
export const baca = (): Readonly<Isi> => isi;

const menit = (d: Date | number) => Math.round(+d / 60000);
const ke = (c: Card): Kartu => [menit(c.due), +c.stability.toFixed(3), +c.difficulty.toFixed(3), c.reps, c.lapses, c.state, menit(c.last_review ?? new Date()), c.scheduled_days, c.learning_steps ?? 0];
const dari = (k: Kartu): Card => ({
  ...createEmptyCard(), due: new Date(k[0] * 60000), stability: k[1], difficulty: k[2], reps: k[3], lapses: k[4],
  state: k[5], last_review: new Date(k[6] * 60000), scheduled_days: k[7], learning_steps: k[8] ?? 0,
});

/** 0 = belum dikenal, 1 = sedang dipelajari, 2 = kuat (ingatan bertahan ≥ 14 hari) */
export function tinta(i: number): 0 | 1 | 2 {
  const k = isi.kartu[i];
  return !k ? 0 : k[1] >= 14 ? 2 : 1;
}
export const jatuhTempo = (i: number, kini = Date.now()) => { const k = isi.kartu[i]; return !!k && k[0] * 60000 <= kini; };
export const nomorTempo = (kini = Date.now()) =>
  Object.keys(isi.kartu).map(Number).filter(i => jatuhTempo(i, kini)).sort((a, b) => isi.kartu[a][0] - isi.kartu[b][0]);

/**
 * Catat satu jawaban. Dipanggil oleh semua latihan dan permainan.
 * Benar sebelum jatuh tempo tidak memperpanjang jarak ulang (supaya tidak menggelembung); salah selalu menjadwalkan ulang.
 */
export function catat(kata: Kata | number, benar: boolean, jurus: Jurus, mudah = false) {
  const i = typeof kata === 'number' ? kata : kata.i;
  const j = (isi.jurus[jurus] ??= [0, 0]);
  j[benar ? 0 : 1]++;
  const lama = isi.kartu[i];
  if (!lama || !benar || jatuhTempo(i)) {
    const c = lama ? dari(lama) : createEmptyCard();
    isi.kartu[i] = ke(f.next(c, new Date(), benar ? (mudah ? Rating.Easy : Rating.Good) : Rating.Again).card);
  }
  berubah();
}
/** Catat latihan yang tidak terikat ke satu kata (mis. susunan kalimat). */
export function catatJurus(jurus: Jurus, benar: boolean) { (isi.jurus[jurus] ??= [0, 0])[benar ? 0 : 1]++; berubah(); }
export function tuntas(id: string) { if (!isi.bab[id]) { isi.bab[id] = 1; berubah(); } }
export const sudah = (id: string) => !!isi.bab[id];
/** Simpan rekor; true bila skor ini rekor baru. */
export function rekor(id: string, skor: number): boolean {
  if (skor <= (isi.rekor[id] ?? 0)) return false;
  isi.rekor[id] = skor; berubah(); return true;
}
export function simpanTes(h: HasilTes) { isi.tes = [h, ...isi.tes].slice(0, 60); berubah(); }
export function atur(a: Partial<Isi['atur']>) { isi.atur = { ...isi.atur, ...a }; berubah(); }
export function hapusSemua() { isi = kosong(); berubah(); }
export const eksporTeks = () => JSON.stringify(isi);
export function imporTeks(s: string) { const o = JSON.parse(s); if (!o || typeof o.kartu !== 'object') throw new Error('Bukan data Empat Nada'); isi = { ...kosong(), ...o }; berubah(); }
