import { useEffect, useState } from 'preact/hooks';
import type { Cakap, Cerita, DataLevel, Kalimat, Kata, Level, Lingkup, Pola, SoalBaca } from './tipe';

const dasar = './';   // relatif terhadap halaman: public/mandarin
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
const urut = new Map<number, number>();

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
      let n = l * 1e4;
      for (const b of d.bab) for (const i of b.kata) urut.set(i, n++);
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
  return gabung(await Promise.all((lingkup ? [lingkup] : LEVEL).map(muatLevel)));
}
const gabung = (d: DataLevel[]): Bahan => ({ kata: d.flatMap(x => x.kata), kalimat: d.flatMap(x => x.kalimat), pola: d.flatMap(x => x.pola), cerita: d.flatMap(x => x.cerita) });
const bahanSiap = (lingkup: Lingkup) => { const d = (lingkup ? [lingkup] : LEVEL).map(l => siap.get(l)); return d.every(Boolean) ? gabung(d as DataLevel[]) : null; };
/** Giliran kata ini di jalur Belajar: kecil = lebih awal. */
export const urutBelajar = (i: number) => urut.get(i) ?? 1e9;
export const kataDari = (i: number) => kataNo.get(i);
export const kataHanzi = (h: string) => kataH.get(h);
export const kalimatDari = (id: string) => kalimatId.get(id);

/** Jalankan pemuat dan simpan hasilnya: null selama memuat, `galat` berisi pesan bila gagal, `ulangi` mencoba lagi. */
function useMuat<T>(kunci: number, siapKini: () => T | null, muat: () => Promise<T>) {
  const [x, setX] = useState<{ k: number; d: T | null; galat: string }>(() => ({ k: kunci, d: siapKini(), galat: '' }));
  const [coba, setC] = useState(0);
  useEffect(() => {
    let hidup = true;
    setX({ k: kunci, d: siapKini(), galat: '' });
    muat().then(d => hidup && setX({ k: kunci, d, galat: '' }), () => hidup && setX({ k: kunci, d: null, galat: 'Halaman ini gagal dimuat.' }));
    return () => { hidup = false; };
  }, [kunci, coba]);
  const kini = x.k === kunci;   // jangan sempat menampilkan isi level sebelumnya
  return { d: kini ? x.d : null, galat: kini ? x.galat : '', ulangi: () => setC(n => n + 1) };
}
export function useBahan(lingkup: Lingkup) {
  const { d, galat, ulangi } = useMuat<Bahan>(lingkup, () => bahanSiap(lingkup), () => muatBahan(lingkup));
  return { bahan: d, galat, ulangi };
}
export const useLevelAman = (l: Level) => useMuat<DataLevel>(l, () => siap.get(l) ?? null, () => muatLevel(l));
/** Bentuk singkat tanpa penanganan galat. Untuk halaman, pakai useLevelAman. */
export const useLevel = (l: Level) => useLevelAman(l).d;

/** Soal pemahaman tiap bacaan. Berkasnya boleh tidak ada: hasilnya kosong, dan bacaan tetap jalan. */
let bacaSoal: Promise<Record<string, SoalBaca[]>> | null = null;
export const muatSoalBaca = () => (bacaSoal ??= json<Record<string, SoalBaca[]>>('soal-bacaan').catch(() => ({})));
/** Soal pemahaman yang utuh untuk satu bacaan: pilihannya lengkap dan kalimat buktinya memang ada. */
export const soalBacaDari = (m: Record<string, SoalBaca[]>, c: Cerita): SoalBaca[] => {
  const a = Array.isArray(m?.[c.id]) ? m[c.id] : [];
  return a.filter(x => x && typeof x.t === 'string' && Array.isArray(x.o) && x.o.length > 1 && x.o.every(o => typeof o === 'string') && Number.isInteger(x.b) && !!x.o[x.b] && Number.isInteger(x.k) && !!c.k[x.k]);
};

/** Dialog dan monolog untuk bagian Mendengar. Berkasnya boleh gagal dimuat: hasilnya kosong, tesnya memakai soal kalimat, dan lain kali dicoba lagi. */
let cakap: Promise<Cakap[]> | null = null;
export const muatCakap = () => (cakap ??= json<Cakap[]>('dialog').catch(() => { cakap = null; return []; }));

/* Glosarium tambahan: kata di kalimat/bacaan yang tidak ada di silabus 1-6 */
let glos: Promise<Record<string, string>> | null = null;
export async function artiKata(h: string): Promise<{ a: string; k?: Kata } | null> {
  const k = kataH.get(h);
  if (k) return { a: k.a, k };
  if (!glos) { glos = json<Record<string, string>>('glosarium'); glos.catch(() => { glos = null; }); }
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
  if (!petaG) { petaG = json<Record<string, number>>('goresan/peta'); petaG.catch(() => { petaG = null; }); }
  const n = (await petaG)[c];
  if (n === undefined) return null;
  let p = paketG.get(n);
  if (!p) { p = json<Record<string, Goresan>>(`goresan/${n}`); p.catch(() => paketG.delete(n)); paketG.set(n, p); }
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
    await muatLevel(l);   // contoh sebagian kata ada di level yang lebih tinggi
  }
  return k.c.map(kalimatDari).find(Boolean) ?? null;
}
