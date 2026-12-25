/** Logika Garis Nada: soal, bentuk nada, pengenalan goresan, pelacak tinggi nada. */
import type { Kata, Lingkup, Potong } from '../../inti/tipe';
import { pilihKata } from '../../inti/pilih';
import { acak, ambil, hanSaja, nadaDari, pecahPinyin, satu, tanpaNada } from '../../inti/util';

export interface Soal {
  kata?: Kata;
  au: Potong;
  polos: string[];      // pinyin tanpa nada, per suku
  bertanda: string[];   // pinyin seperti terdengar
  nada: number[];       // nada yang terdengar (1-4, 5 = netral)
  sandhi: boolean[];    // true: nada 3 yang terdengar seperti nada 2
  ket?: string;         // satu baris tentang perubahan nada
  ulang?: boolean;
}

const DASAR = ['ma', 'ba', 'da', 'ta', 'ti', 'li', 'ge', 'he', 'na', 'bi', 'yi', 'wu', 'yu', 'ji', 'qi', 'xi', 'shi', 'zhi', 'fa', 'la'];
const TANDA: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' };
function beriNada(s: string, t: number) {
  const v = s.includes('a') ? 'a' : s.includes('e') ? 'e' : s.includes('ou') ? 'o' : [...s].reverse().find(c => 'iouü'.includes(c));
  if (!v) return s;
  return s.replace(v, TANDA[v][t - 1]);
}

function dariKata(k: Kata): Soal | null {
  if (!k.au || k.sin) return null;   // nadanya dinilai dari rekaman orang, bukan suara sintetis
  const huruf = hanSaja(k.h), suku = pecahPinyin(k.p, huruf.length).map(x => x.toLowerCase());
  if (suku.length < 2 || suku.length > 3 || suku.some(x => !/^\p{L}+$/u.test(x))) return null;
  const asli = suku.map(nadaDari) as number[];
  if (asli.every(t => t === 5)) return null;
  const nada = [...asli], sandhi = asli.map(() => false), bertanda = [...suku];
  let ket: string | undefined;
  for (let i = 0; i + 1 < asli.length; i++) if (asli[i] === 3 && asli[i + 1] === 3) {
    nada[i] = 2; sandhi[i] = true;
    bertanda[i] = beriNada(tanpaNada(suku[i]), 2);
    ket = 'Dua nada 3 berurutan: yang pertama terdengar seperti nada 2.';
  }
  if (huruf.length === suku.length) huruf.forEach((c, i) => {
    if (c === '一' && (asli[i] === 2 || asli[i] === 4)) ket = '一 aslinya yī: jadi yí sebelum nada 4, yì sebelum nada lain.';
    if (c === '不' && asli[i] === 2) ket = '不 aslinya bù: sebelum nada 4 jadi bú.';
  });
  return { kata: k, au: k.au, polos: suku.map(tanpaNada), bertanda, nada, sandhi, ket };
}

export function susun(kata: Kata[], suku: Record<string, Potong>, lingkup: Lingkup): Soal[] {
  const semua = kata.map(dariKata).filter((x): x is Soal => !!x);
  const peta = new Map(semua.map(s => [s.kata!.i, s]));
  const pilih = (len: number, n: number) => pilihKata(semua.filter(s => s.nada.length === len).map(s => s.kata!), n, .4, 'bunyi').map(k => peta.get(k.i)!);
  const tiga = lingkup >= 4 || lingkup === 0 ? pilih(3, 3) : [];
  const tunggal: Soal[] = [];
  if (lingkup === 1) {
    const b = satu(DASAR.filter(d => [1, 2, 3, 4].every(t => suku[d + t])));
    for (const t of ambil([1, 2, 3, 4], 3)) tunggal.push({ au: suku[b + t], polos: [b], bertanda: [beriNada(b, t)], nada: [t], sandhi: [false] });
  }
  const dua = pilih(2, 10 - tunggal.length - tiga.length);
  const kata2 = acak(dua);
  // tiga suku datang belakangan
  return [...tunggal, ...kata2.slice(0, 4), ...acak([...kata2.slice(4), ...tiga])];
}

/* ── bentuk nada dalam tingkat Chao 1..5, x 0..1 ── */
export type Titik = [x: number, y: number];
export function bentuk(t: number, adaLanjutan: boolean): Titik[] {
  if (t === 1) return [[0, 5], [1, 5]];
  if (t === 2) return [[0, 3], [.4, 3.3], [1, 5]];
  if (t === 3) return adaLanjutan ? [[0, 2.2], [.5, 1.2], [1, 1]] : [[0, 2.2], [.45, 1], [.7, 1.6], [1, 4]];
  return [[0, 5], [1, 1]];
}
/** tinggi titik nada netral, tergantung nada sebelumnya */
export const tinggiNetral = (sebelum?: number) => ({ 1: 2.3, 2: 3, 3: 4, 4: 1.3 } as Record<number, number>)[sebelum ?? 0] ?? 2.5;

/** Jalur halus lewat titik-titik (kurva lewat titik tengah). */
export function jalur(p: Titik[]): string {
  if (!p.length) return '';
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  if (p.length === 2) return `${d}L${f(p[1][0])} ${f(p[1][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1], akhir = i === p.length - 2;
    d += `Q${f(a[0])} ${f(a[1])} ${f(akhir ? b[0] : (a[0] + b[0]) / 2)} ${f(akhir ? b[1] : (a[1] + b[1]) / 2)}`;
  }
  return d;
}
export const panjang = (p: Titik[]) => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);

interface Ciri { awal: number; akhir: number; lembah: number; di: number; puncak: number; dp: number; m: number }
/** Ciri goresan. `p` dalam satuan [kotak mendatar, tingkat Chao]. */
function ciri(p: Titik[]): Ciri {
  let q = p;
  if (q[q.length - 1][0] < q[0][0] - .5) q = [...q].reverse();
  // sampel ulang merata sepanjang garis (tingkat dihitung dalam kotak ±1 per tingkat)
  const L = panjang(q) || 1, N = 40, y: number[] = [];
  let i = 1, lewat = 0;
  for (let n = 0; n < N; n++) {
    const s = L * n / (N - 1);
    while (i < q.length - 1 && lewat + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) < s) { lewat += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); i++; }
    const a = q[i - 1], b = q[i] ?? a, seg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    y.push(a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (s - lewat) / seg)));
  }
  const rata = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const lembah = Math.min(...y), puncak = Math.max(...y);
  return { awal: rata(y.slice(0, 4)), akhir: rata(y.slice(-4)), lembah, di: y.indexOf(lembah) / (N - 1), puncak, dp: y.indexOf(puncak) / (N - 1), m: rata(y) };
}
function putuskan({ awal, akhir, lembah, di, m }: Ciri): number {
  const d = akhir - awal, turun = awal - lembah;
  /* Nada 2 dan 3 sama-sama bisa berlekuk. Di rekaman asli, titik terendah nada 2 ada di sepertiga awal dan turunnya sedikit (9 dari 10 di bawah 0,7 tingkat);
     nada 3 turun sampai dasar dan baru berbalik di tengah. Batas ini diperiksa dengan mandarin/tes/permainan-nada.mjs. */
  if (di > .12 && di < .88 && turun >= .5 && akhir - lembah >= .5) {
    const menunduk = d >= .9 && di < .36 && (di < .2 || (turun < 1.1 && lembah >= 1.75));
    if (!menunduk && (turun >= .7 || (lembah <= 1.5 && awal <= 2.6))) return 3;
  }
  if (d >= .9) return 2;
  if (d <= -.9) return awal <= 3.2 && akhir <= 1.9 ? 3 : 4;
  return m >= 3 ? 1 : 3;
}
/**
 * Kenali nada dari arah goresan.
 * Arah yang utama; tinggi hanya untuk membedakan rata tinggi/rendah dan jatuh tinggi/rendah.
 */
export const kenali = (p: Titik[]): number => putuskan(ciri(p));

/**
 * Nada lain yang juga masuk akal untuk goresan di dekat batas. Kalau kuncinya termasuk di sini, jawabannya "hampir": bentuknya dibetulkan tanpa dihitung salah.
 * Goresan yang jelas (mis. garis turun panjang untuk nada 2) tidak pernah masuk.
 */
export function mungkin(p: Titik[]): number[] {
  const c = ciri(p), { awal, akhir, lembah, di, puncak, dp, m } = c, d = akhir - awal, turun = awal - lembah, naik = akhir - lembah, utama = putuskan(c), o = new Set<number>();
  // jatuh pendek, atau naik sebentar sebelum jatuh: antara rata (1) dan jatuh (4)
  if (puncak - akhir >= .6 && dp < .7 && puncak >= 3.4) o.add(4);
  if (Math.abs(d) < 1.5 && Math.min(awal, akhir) >= 3.2 && lembah >= 2.9) o.add(1);
  // rata di tengah: antara nada 1 dan nada 3
  if (Math.abs(d) < .9 && m >= 2.5 && m <= 3.4) { o.add(1); o.add(3); }
  // naik pendek: antara rata dan naik
  if (d >= .55 && turun < .5) o.add(2);
  // berlekuk: antara nada 2 dan nada 3
  if (di > .1 && di < .9 && naik >= .35) {
    if (turun >= .4 && lembah <= 2.3) o.add(3);
    if (d >= .3 && di < .5 && turun < 1.6 && lembah >= 1.1) o.add(2);
  }
  // turun sampai dasar dari tengah: antara nada 3 dan nada 4
  if (d <= -.7 && akhir <= 2.4 && awal <= 3.7) { o.add(3); if (awal >= 2.6) o.add(4); }
  o.delete(utama);
  return [...o];
}

/**
 * Tinggi nada asli (semitone) dari rekaman, algoritma YIN sederhana.
 * Hasil: per suku, daftar [posisi 0..1, semitone]. null bila pelacakannya tidak meyakinkan.
 */
export function lacak(data: Float32Array, laju: number, nSuku: number): Titik[][] | null {
  const d = Math.max(1, Math.floor(laju / 11025)), sr = laju / d, x = new Float32Array(Math.floor(data.length / d));
  for (let i = 0; i < x.length; i++) { let s = 0; for (let j = 0; j < d; j++) s += data[i * d + j]; x[i] = s / d; }
  const W = Math.round(sr * .03), tMin = Math.floor(sr / 450), tMax = Math.ceil(sr / 70), hop = Math.round(sr * .01);
  const F: { t: number; st: number; e: number }[] = [], cm = new Float32Array(tMax + 2);
  let lalu = 0, puncakE = 0;      // jeda getar dan tenaga bingkai sebelumnya
  for (let a = 0, n = 0; a + W + tMax < x.length + tMax * .6; a += hop, n++) {
    let e = 0; for (let i = 0; i < W; i++) e += (x[a + i] ?? 0) ** 2;
    let jumlah = 0; cm[0] = 1;
    for (let tau = 1; tau <= tMax; tau++) {
      let s = 0; for (let i = 0; i < W; i++) { const v = (x[a + i] ?? 0) - (x[a + i + tau] ?? 0); s += v * v; }
      jumlah += s; cm[tau] = jumlah ? s * tau / jumlah : 1;
    }
    let tau = -1;
    for (let t = tMin; t < tMax; t++) if (cm[t] < .15) { while (t + 1 < tMax && cm[t + 1] < cm[t]) t++; tau = t; break; }
    if (tau < 0) { let m = tMin; for (let t = tMin; t < tMax; t++) if (cm[t] < cm[m]) m = t; if (cm[m] < .3) tau = m; }
    /* nada yang jatuh cepat (terutama nada 4) kehilangan keteraturannya di dalam satu bingkai: ikuti terus selama menyambung dengan bingkai sebelumnya */
    const kuat = Math.sqrt(e / W); puncakE = Math.max(puncakE, kuat);
    if (tau < 0 && lalu && kuat > puncakE * .12) { let m = Math.max(tMin, Math.floor(lalu * .88)); for (let t = m; t < Math.min(tMax, lalu * 1.2); t++) if (cm[t] < cm[m]) m = t; if (cm[m] < .65) tau = m; }
    lalu = Math.max(0, tau);
    if (tau < 0) continue;
    const l = cm[tau - 1], c = cm[tau], r = cm[tau + 1], g = l + r - 2 * c, halus = tau + (g > 0 ? Math.max(-1, Math.min(1, (l - r) / (2 * g))) : 0);
    F.push({ t: n, st: 12 * Math.log2(sr / halus), e: Math.sqrt(e / W) });
  }
  const eMax = Math.max(0, ...F.map(f => f.e));
  let v = F.filter(f => f.e > eMax * .12);
  if (v.length < 5 * nSuku) return null;
  const med = (a: number[]) => [...a].sort((p, q) => p - q)[a.length >> 1];
  const pusat = med(v.map(f => f.st));
  v = v.filter(f => Math.abs(f.st - pusat) < 11);
  // buang loncatan oktaf, lalu haluskan
  v = v.filter((f, i) => Math.abs(f.st - med(v.slice(Math.max(0, i - 3), i + 4).map(g => g.st))) < 3.5);
  v = v.map((f, i) => ({ ...f, st: med(v.slice(Math.max(0, i - 1), i + 2).map(g => g.st)) }));
  if (v.length < 5 * nSuku) return null;
  // batas suku: jeda atau lembah tenaga di sekitar pembagian rata
  const t0 = v[0].t, t1 = v[v.length - 1].t, batas = [t0 - 1];
  for (let k = 1; k < nSuku; k++) {
    const tengah = t0 + (t1 - t0) * k / nSuku, jangkau = (t1 - t0) * .3 / nSuku * 1.3;
    let baik = tengah, nilai = Infinity;
    for (let t = Math.ceil(tengah - jangkau); t <= tengah + jangkau; t++) {
      const f = v.find(g => g.t === t), n = (f ? f.e / eMax : -1) + Math.abs(t - tengah) / jangkau * .15;
      if (n < nilai) { nilai = n; baik = t; }
    }
    batas.push(baik);
  }
  batas.push(t1);
  const hasil: Titik[][] = [];
  for (let k = 0; k < nSuku; k++) {
    const s = v.filter(f => f.t > batas[k] && f.t <= batas[k + 1]);
    // ujung suku yang meloncat hampir selalu desis atau gema, bukan nada
    for (let n = 0; n < 3 && s.length > 4 && Math.abs(s[s.length - 1].st - s[s.length - 2].st) > 2; n++) s.pop();
    for (let n = 0; n < 3 && s.length > 4 && Math.abs(s[0].st - s[1].st) > 2; n++) s.shift();
    if (s.length < 4) return null;
    const a = s[0].t, b = s[s.length - 1].t;
    hasil.push(s.map(f => [(f.t - a) / Math.max(1, b - a), f.st]));
  }
  return hasil;
}
