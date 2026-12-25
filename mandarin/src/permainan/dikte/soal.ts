/** Logika Dikte: baris yang didiktekan, kisi pengecoh yang bunyinya dekat, dan beda bunyi. */
import type { Kalimat, Kata, Level, Lingkup, Potong } from '../../inti/tipe';
import { acak, HAN, hanSaja, pecahPinyin, tanpaNada, nadaDari } from '../../inti/util';
import { pilihKata } from '../../inti/pilih';

export interface Huruf { h: string; p: string }     // satu hanzi dan bunyinya
export interface Baris {
  l: Level; au: Potong; huruf: Huruf[]; arti: string; pinyin: string;
  kata?: Kata;            // baris berupa satu kata
  token?: string[];       // kata-kata dalam kalimat
  milik?: number[];       // huruf ke-i milik token ke berapa
}

const kecil = (p: string) => p.toLowerCase().normalize('NFC');

function dariKata(k: Kata): Baris | null {
  if (!k.au || k.sin) return null;
  const h = [...k.h], s = pecahPinyin(k.p, h.length).map(kecil);
  if (h.length !== 2 || s.length !== 2 || !h.every(c => HAN.test(c))) return null;
  return { l: k.l, au: k.au, huruf: h.map((c, i) => ({ h: c, p: s[i] })), arti: k.a, pinyin: k.p, kata: k };
}
function dariKalimat(k: Kalimat): Baris | null {
  if (!k.au || k.sin) return null;
  const huruf: Huruf[] = [], token: string[] = [], milik: number[] = [], py: string[] = [];
  for (const t of k.t) {
    if (!t.p) { if (/[0-9A-Za-z０-９]/.test(t.h)) return null; continue; }
    const h = [...t.h];
    if (!h.every(c => HAN.test(c))) return null;
    const s = pecahPinyin(t.p, h.length).map(kecil);
    if (s.length !== h.length) return null;          // mis. 哪儿 (nǎr)
    h.forEach((c, i) => { huruf.push({ h: c, p: s[i] }); milik.push(token.length); });
    token.push(t.h); py.push(t.p);
  }
  // dua hanzi berbeda berbunyi persis sama tidak bisa dibedakan lewat telinga
  const bunyi = new Map<string, string>();
  for (const x of huruf) { if ((bunyi.get(x.p) ?? x.h) !== x.h) return null; bunyi.set(x.p, x.h); }
  return { l: k.l, au: k.au, huruf, arti: k.a, pinyin: py.join(' '), token, milik };
}

/** Rentang panjang (jumlah hanzi) tiap baris; null = baris berupa kata. */
function rencana(l: Lingkup): ([number, number] | null)[] {
  if (l === 1) return [null, null, null, [3, 4], [4, 5], [4, 5], [5, 6], [5, 6]];
  if (l === 2 || l === 3) return [null, null, [4, 6], [5, 6], [6, 7], [6, 8], [7, 9], [7, 9]];
  if (l === 0) return [null, null, [3, 5], [4, 6], [5, 7], [6, 8], [7, 9], [8, 10]];
  return [null, [6, 8], [7, 9], [8, 10], [8, 10], [9, 11], [9, 12], [10, 12]];
}

export function susun(kata: Kata[], kalimat: Kalimat[], lingkup: Lingkup): Baris[] {
  const r = rencana(lingkup);
  const calon = kata.map(dariKata).filter((x): x is Baris => !!x), peta = new Map(calon.map(b => [b.kata!.i, b]));
  const kataB = pilihKata(calon.map(b => b.kata!), r.filter(x => !x).length, .4, 'bunyi').map(k => peta.get(k.i)!);
  const kal = acak(kalimat).map(dariKalimat).filter((x): x is Baris => !!x), pakai = new Set<Baris>();
  return r.map(x => {
    if (!x) return kataB.pop()!;
    let b: Baris | undefined;
    for (let lebar = 0; !b && lebar < 6; lebar++) b = kal.find(k => !pakai.has(k) && k.huruf.length >= x[0] - lebar && k.huruf.length <= x[1] + lebar);
    if (b) pakai.add(b);
    return b!;
  }).filter(Boolean);
}

/** Daftar bunyi tiap hanzi yang dikenal (bacaan pertama = yang paling biasa). */
export function bacaan(kata: Kata[], kalimat: Kalimat[]) {
  const hitung = new Map<string, Map<string, number>>(), level = new Map<string, number>();
  const tambah = (h: string, p: string, l: number) => {
    const c = [...h]; if (!c.every(x => HAN.test(x))) return;
    const s = pecahPinyin(p, c.length); if (s.length !== c.length) return;
    c.forEach((x, i) => {
      let m = hitung.get(x); if (!m) hitung.set(x, m = new Map());
      const y = kecil(s[i]); m.set(y, (m.get(y) ?? 0) + (l ? 3 : 1));
      if (l) level.set(x, Math.min(l, level.get(x) ?? 9));
    });
  };
  kata.forEach(k => tambah(k.h, k.p, k.l));
  kalimat.forEach(k => k.t.forEach(t => t.p && tambah(t.h, t.p, 0)));
  return [...level].map(([h, l]) => ({ h, l, semua: [...hitung.get(h)!].sort((a, b) => b[1] - a[1]).map(x => x[0]) }));
}
export type Bacaan = ReturnType<typeof bacaan>;

export function pecah(p: string): { awal: string; akhir: string; nada: number } {
  const t = tanpaNada(p);
  const awal = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/.exec(t)?.[0] ?? '';
  return { awal, akhir: t.slice(awal.length), nada: nadaDari(p) };
}
export function beda(a: string, b: string): string[] {
  const x = pecah(a), y = pecah(b);
  return [x.awal !== y.awal && 'awal', x.akhir !== y.akhir && 'akhir', x.nada !== y.nada && 'nada'].filter(Boolean) as string[];
}

const DEKAT = ['bp', 'dt', 'gk', 'jq', 'z c', 'zh ch', 'z zh', 'c ch', 's sh', 'j zh', 'q ch', 'x sh'].map(s => s.includes(' ') ? s.split(' ') : [...s]);
function nilaiDekat(a: string, b: string) {
  const x = pecah(a), y = pecah(b);
  if (x.awal === y.awal && x.akhir === y.akhir) return 6;
  const pasangan = DEKAT.some(([p, q]) => (x.awal === p && y.awal === q) || (x.awal === q && y.awal === p));
  if (pasangan && x.akhir === y.akhir) return x.nada === y.nada ? 5 : 4;
  if (x.akhir === y.akhir) return x.nada === y.nada ? 3 : 2;
  if (x.awal === y.awal) return 1;
  return 0;
}

export interface Petak { h: string; p: string }
/** Kisi: semua hanzi sasaran + pengecoh; tidak ada dua petak dengan suku dan nada yang sama. */
export function kisi(b: Baris, semua: Bacaan): Petak[] {
  const sasaran = [...new Map(b.huruf.map(x => [x.h, x])).values()];
  const n = sasaran.length <= (b.kata ? 14 : 12) ? 16 : 20;
  const terpakai = new Set(b.huruf.map(x => x.p)), ada = new Set(hanSaja(b.huruf.map(x => x.h).join('')));
  const kolam = acak(semua.filter(x => x.l <= b.l && !ada.has(x.h)));
  const hasil: Petak[] = sasaran.slice();
  const ambil = (target?: string) => {
    let baik: (typeof kolam)[number] | undefined, nilai = -1;
    for (const x of kolam) {
      if (ada.has(x.h) || x.semua.some(p => terpakai.has(p))) continue;
      const v = target ? nilaiDekat(target, x.semua[0]) : 0;
      if (v > nilai) { nilai = v; baik = x; if (v === 6 || !target) break; }
    }
    if (!baik) return false;
    ada.add(baik.h); terpakai.add(baik.semua[0]); hasil.push({ h: baik.h, p: baik.semua[0] });
    return true;
  };
  const urut = acak(sasaran);
  for (let i = 0; hasil.length < n; i++) if (!ambil(i < urut.length * 2 ? urut[i % urut.length].p : undefined)) break;
  return acak(hasil);
}
