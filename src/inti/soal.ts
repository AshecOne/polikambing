import type { Bahan } from './data';
import type { Kalimat, Kata, Token } from './tipe';
import { acak, ambil, HAN, hanSaja, pecahPinyin, satu, tanpaNada } from './util';

export type BagianTes = 'dengar' | 'baca' | 'tulis';
export interface SoalPilih {
  j: 'pilih'; b: BagianTes; perintah: string;
  suara?: { kata?: Kata; kalimat?: Kalimat };   // diputar otomatis
  teks?: Token[];                               // teks Mandarin yang ditampilkan
  kosong?: number;                              // indeks token yang dikosongkan
  tanya?: string;                               // teks Indonesia / pertanyaan
  isi: { h?: string; t?: string }[]; kunci: number; dua?: boolean;
  ref: Kata[]; bahas?: { t: Token[]; a: string };
}
export interface SoalSusun { j: 'susun'; b: BagianTes; perintah: string; tanya: string; potong: string[]; benar: string; ref: Kata[]; bahas: { t: Token[]; a: string } }
export interface SoalTulis { j: 'tulis'; b: BagianTes; perintah: string; kata: Kata; ke: number; aksara: string; pinyin: string; teks: Token[]; kosong: number; ref: Kata[]; bahas: { t: Token[]; a: string } }
export type Soal = SoalPilih | SoalSusun | SoalTulis;

const artiPendek = (k: Kata) => k.a;
/** Pengecoh yang masuk akal: panjang hanzi sama, tema/kelas dekat, arti berbeda. */
export function pengecoh(k: Kata, kolam: readonly Kata[], n: number, dekatBunyi = false): Kata[] {
  const dasar = tanpaNada(k.p), awal = k.a.split(/[;(]/)[0].trim();
  const nilai = (x: Kata) => (x.h.length === k.h.length ? 3 : 0) + (x.t === k.t ? 2 : 0) + (x.k.split(',')[0] === k.k.split(',')[0] ? 1.5 : 0)
    + (dekatBunyi && tanpaNada(x.p)[0] === dasar[0] ? 2 : 0) + ([...x.h].some(c => k.h.includes(c)) ? 1.5 : 0) + Math.random() * 3;
  const calon = kolam.filter(x => x.h !== k.h && x.a.split(/[;(]/)[0].trim() !== awal && x.p !== k.p);
  const u = calon.map(x => [nilai(x), x] as const).sort((a, b) => b[0] - a[0]);
  const o: Kata[] = [];
  for (const [, x] of u) { if (o.length === n) break; if (!o.some(y => y.h === x.h || y.a === x.a)) o.push(x); }
  return o;
}
const susunPilih = <T,>(benar: T, salah: T[]) => { const isi = acak([benar, ...salah]); return { isi, kunci: isi.indexOf(benar) }; };

export function soalArti(k: Kata, kolam: readonly Kata[], n = 4): SoalPilih {
  const { isi, kunci } = susunPilih(k, pengecoh(k, kolam, n - 1));
  return { j: 'pilih', b: 'baca', perintah: 'Apa artinya?', teks: [{ h: k.h, p: k.p }], isi: isi.map(x => ({ t: artiPendek(x) })), kunci, ref: [k] };
}
export function soalHanzi(k: Kata, kolam: readonly Kata[], n = 4): SoalPilih {
  const { isi, kunci } = susunPilih(k, pengecoh(k, kolam, n - 1));
  return { j: 'pilih', b: 'baca', perintah: 'Yang mana hanzinya?', tanya: k.a, isi: isi.map(x => ({ h: x.h })), kunci, dua: true, ref: [k] };
}
export function soalDengarKata(k: Kata, kolam: readonly Kata[], n = 4): SoalPilih {
  const { isi, kunci } = susunPilih(k, pengecoh(k, kolam, n - 1, true));
  return { j: 'pilih', b: 'dengar', perintah: 'Dengar, lalu pilih hanzinya', suara: { kata: k }, isi: isi.map(x => ({ h: x.h })), kunci, dua: true, ref: [k] };
}

const acuan = (s: Kalimat, peta: Map<string, Kata>) => s.t.map(t => peta.get(t.h)).filter((k): k is Kata => !!k);
const miripPanjang = (s: Kalimat, k: readonly Kalimat[], n: number) => {
  const p = s.t.length;
  return ambil(k.filter(x => x.i !== s.i && x.a !== s.a && Math.abs(x.t.length - p) <= 4), n * 6)
    .sort((a, b) => sama(b, s) - sama(a, s)).slice(0, n);
};
const sama = (a: Kalimat, b: Kalimat) => a.t.filter(t => t.p && b.t.some(u => u.h === t.h)).length;

export function buatPeta(b: Bahan) { const m = new Map<string, Kata>(); for (const k of b.kata) if (!m.has(k.h)) m.set(k.h, k); return m; }

/** dengar kalimat → pilih artinya */
export function soalDengarArti(s: Kalimat, k: readonly Kalimat[], peta: Map<string, Kata>, n: number): SoalPilih {
  const { isi, kunci } = susunPilih(s, miripPanjang(s, k, n - 1));
  return { j: 'pilih', b: 'dengar', perintah: 'Dengar kalimatnya, lalu pilih artinya', suara: { kalimat: s }, isi: isi.map(x => ({ t: x.a })), kunci, ref: acuan(s, peta), bahas: { t: s.t, a: s.a } };
}
/** dengar kalimat → pilih teksnya */
export function soalDengarTeks(s: Kalimat, k: readonly Kalimat[], peta: Map<string, Kata>, n: number): SoalPilih {
  const { isi, kunci } = susunPilih(s, miripPanjang(s, k, n - 1));
  return { j: 'pilih', b: 'dengar', perintah: 'Dengar, lalu pilih kalimat yang diucapkan', suara: { kalimat: s }, isi: isi.map(x => ({ h: x.t.map(t => t.h).join('') })), kunci, ref: acuan(s, peta), bahas: { t: s.t, a: s.a } };
}
/** baca kalimat → pilih artinya */
export function soalBacaArti(s: Kalimat, k: readonly Kalimat[], peta: Map<string, Kata>, n: number): SoalPilih {
  const { isi, kunci } = susunPilih(s, miripPanjang(s, k, n - 1));
  return { j: 'pilih', b: 'baca', perintah: 'Pilih arti yang tepat', teks: s.t, isi: isi.map(x => ({ t: x.a })), kunci, ref: acuan(s, peta), bahas: { t: s.t, a: s.a } };
}
/** isi rumpang: null bila tidak ada kata yang cocok */
export function soalRumpang(s: Kalimat, kolam: readonly Kata[], peta: Map<string, Kata>, n: number): SoalPilih | null {
  const calon = s.t.map((t, i) => [peta.get(t.h), i] as const).filter(([k]) => k && k.h.length > 0 && !k.k.includes('ganti'));
  if (!calon.length || s.t.filter(t => t.p).length < 4) return null;
  const mx = Math.max(...calon.map(([k]) => k!.l));
  const [k, i] = satu(calon.filter(([x]) => x!.l === mx)) as readonly [Kata, number];
  const ada = new Set(s.t.map(t => t.h));
  const { isi, kunci } = susunPilih(k, pengecoh(k, kolam.filter(x => !ada.has(x.h) && (x.t !== k.t || x.k !== k.k)), n - 1));
  return { j: 'pilih', b: 'baca', perintah: 'Kata mana yang mengisi kotak kosong?', teks: s.t, kosong: i, tanya: s.a, isi: isi.map(x => ({ h: x.h })), kunci, dua: n === 4, ref: [k], bahas: { t: s.t, a: s.a } };
}
/** susun potongan menjadi kalimat */
export function soalSusun(s: Kalimat, peta: Map<string, Kata>): SoalSusun {
  const p = s.t.filter(t => HAN.test(t.h) || t.p).map(t => t.h);
  let potong = acak(p); for (let i = 0; i < 6 && potong.join('') === p.join(''); i++) potong = acak(p);
  return { j: 'susun', b: 'tulis', perintah: 'Susun menjadi kalimat', tanya: s.a, potong, benar: p.join(''), ref: acuan(s, peta), bahas: { t: s.t, a: s.a } };
}
/** tulis tangan satu aksara yang hilang; pinyinnya diberikan (seperti bagian menulis HSK 2-3) */
export function soalTulis(s: Kalimat, peta: Map<string, Kata>, maksL: number): SoalTulis | null {
  const c = s.t.map((t, i) => [peta.get(t.h), i] as const).filter(([k]) => k && k.l <= maksL && hanSaja(k.h).length === k.h.length);
  if (!c.length) return null;
  const [k, i] = satu(c) as readonly [Kata, number]; const ke = Math.floor(Math.random() * k.h.length);
  return { j: 'tulis', b: 'tulis', perintah: 'Tulis aksara yang hilang', kata: k, ke, aksara: k.h[ke], pinyin: pecahPinyin(k.p, k.h.length)[ke] ?? k.p, teks: s.t, kosong: i, ref: [k], bahas: { t: s.t, a: s.a } };
}
