import { useEffect, useState } from 'preact/hooks';
import type { Cerita, DataLevel, Kalimat, Kata, Level, Lingkup, Pola } from './tipe';

const dasar = import.meta.env.BASE_URL;
async function json<T>(nama: string): Promise<T> {
  const r = await fetch(`${dasar}data/${nama}.json`);
  if (!r.ok) throw new Error(`Gagal memuat ${nama} (${r.status})`);
  return r.json();
}

const LEVEL: Level[] = [1, 2, 3, 4, 5, 6];
const janji = new Map<Level, Promise<DataLevel>>();
const siap = new Map<Level, DataLevel>();
const kataNo = new Map<number, Kata>();
const kataH = new Map<string, Kata>();
const kalimatId = new Map<string, Kalimat>();

export function muatLevel(l: Level): Promise<DataLevel> {
  let p = janji.get(l);
  if (!p) {
    p = json<DataLevel>(`l${l}`).then(d => {
      siap.set(l, d);
      for (const k of d.kata) {
        kataNo.set(k.i, k);
        const lama = kataH.get(k.h);
        if (!lama || lama.l > k.l) kataH.set(k.h, k);
      }
      for (const s of d.kalimat) kalimatId.set(s.i, s);
      return d;
    });
    p.catch(() => janji.delete(l));
    janji.set(l, p);
  }
  return p;
}
export interface Bahan { kata: Kata[]; kalimat: Kalimat[]; pola: Pola[]; cerita: Cerita[] }
/** Semua bahan untuk satu lingkup (satu level, atau 0 = semua level). */
export async function muatBahan(lingkup: Lingkup): Promise<Bahan> {
  const d = await Promise.all((lingkup ? [lingkup] : LEVEL).map(muatLevel));
  return {
    kata: d.flatMap(x => x.kata), kalimat: d.flatMap(x => x.kalimat),
    pola: d.flatMap(x => x.pola), cerita: d.flatMap(x => x.cerita),
  };
}
export const kataDari = (i: number) => kataNo.get(i);
export const kataHanzi = (h: string) => kataH.get(h);
export const kalimatDari = (id: string) => kalimatId.get(id);

/** Hook pemuat: null selama memuat, melempar pesan ke `galat`. */
export function useBahan(lingkup: Lingkup) {
  const [b, setB] = useState<Bahan | null>(null);
  const [galat, setG] = useState('');
  useEffect(() => {
    let hidup = true;
    setB(null); setG('');
    muatBahan(lingkup).then(x => hidup && setB(x), e => hidup && setG(String(e.message ?? e)));
    return () => { hidup = false; };
  }, [lingkup]);
  return { bahan: b, galat };
}
export function useLevel(l: Level) {
  const [d, setD] = useState<DataLevel | null>(siap.get(l) ?? null);
  useEffect(() => {
    let hidup = true;
    setD(siap.get(l) ?? null);
    muatLevel(l).then(x => hidup && setD(x));
    return () => { hidup = false; };
  }, [l]);
  return d;
}

/* Glosarium tambahan: kata di kalimat/bacaan yang tidak ada di silabus 1-6 */
let glos: Promise<Record<string, string>> | null = null;
export async function artiKata(h: string): Promise<{ a: string; k?: Kata } | null> {
  const k = kataH.get(h);
  if (k) return { a: k.a, k };
  glos ??= json<Record<string, string>>('glosarium');
  const g = await glos;
  if (g[h]) return { a: g[h] };
  await Promise.all(LEVEL.map(muatLevel));
  const k2 = kataH.get(h);
  if (k2) return { a: k2.a, k: k2 };
  const bagian = [...h].map(c => kataH.get(c)?.a.split(';')[0]).filter(Boolean);
  return bagian.length === [...h].length ? { a: bagian.join(' + ') } : null;
}

/* Data goresan (Make Me a Hanzi), dipaket per 100 aksara */
export interface Goresan { strokes: string[]; medians: number[][][]; radStrokes?: number[] }
let petaG: Promise<Record<string, number>> | null = null;
const paketG = new Map<number, Promise<Record<string, Goresan>>>();
export async function goresan(c: string): Promise<Goresan | null> {
  petaG ??= json<Record<string, number>>('goresan/peta');
  const n = (await petaG)[c];
  if (n === undefined) return null;
  let p = paketG.get(n);
  if (!p) { p = json<Record<string, Goresan>>(`goresan/${n}`); paketG.set(n, p); }
  return (await p)[c] ?? null;
}

/* Komponen aksara: [struktur ⿰⿱…, bagian, petunjuk asal-usul?] */
export interface Komponen { s: string; b: string[] }
let komp: Promise<Record<string, Komponen>> | null = null;
export const muatKomponen = () => (komp ??= json<Record<string, Komponen>>('komponen'));

/* Rekaman suku kata tunggal (ma1, ma2, …) */
export const muatSuku = () => (sk ??= json<Record<string, import('./tipe').Potong>>('suku'));
let sk: Promise<Record<string, import('./tipe').Potong>> | null = null;

/** Kalimat contoh pertama untuk sebuah kata (memuat level lain bila perlu). */
export async function contohKata(k: Kata): Promise<Kalimat | null> {
  if (!k.c?.length) return null;
  for (const l of LEVEL) {
    const s = k.c.map(kalimatDari).find(Boolean);
    if (s) return s;
    if (l <= Math.max(k.l, 2)) await muatLevel(l);
  }
  return k.c.map(kalimatDari).find(Boolean) ?? null;
}
