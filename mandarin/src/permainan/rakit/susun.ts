import { goresan, kataHanzi, type Komponen } from '../../inti/data';
import { jatuhTempo, pernah } from '../../inti/simpan';
import { pilihKata } from '../../inti/pilih';
import { acak, HAN } from '../../inti/util';
import type { Kata, Lingkup } from '../../inti/tipe';

export type Kotak = [x: number, y: number, w: number, h: number];
export type Arah = 'kiri' | 'kanan' | 'atas' | 'bawah' | 'dalam';
export interface Soal { c: string; s: string; b: string[]; kata: Kata; kata3: Kata[]; keping: string[]; tampakGaris: boolean }

export const NAMA_ARAH: Record<Arah, string> = { kiri: 'kiri', kanan: 'kanan', atas: 'atas', bawah: 'bawah', dalam: 'dalam' };
/* sisi yang diterima untuk [bingkai luar, isi dalam]. Bingkai boleh dijatuhkan di tengah: 囗 atau 疒 memang mengisi seluruh petak. */
const SISI: Record<string, [Arah[], Arah[]]> = {
  '⿰': [['kiri'], ['kanan']], '⿱': [['atas'], ['bawah']],
  '⿸': [['kiri', 'atas', 'dalam'], ['dalam', 'bawah', 'kanan']], '⿺': [['kiri', 'bawah', 'dalam'], ['dalam', 'atas', 'kanan']],
  '⿹': [['atas', 'kanan', 'dalam'], ['dalam', 'kiri', 'bawah']], '⿵': [['atas', 'kiri', 'kanan', 'dalam'], ['dalam', 'bawah']],
  '⿶': [['bawah', 'kiri', 'kanan', 'dalam'], ['dalam', 'atas']], '⿷': [['kiri', 'atas', 'bawah', 'dalam'], ['dalam', 'kanan']],
  '⿴': [['kiri', 'kanan', 'atas', 'bawah', 'dalam'], ['dalam']],
};
export const sisiUtama = (s: string, i: number) => SISI[s][i][0];
export const muatSisi = (s: string, i: number, a: Arah) => SISI[s][i].includes(a);

/* Bagian satu goresan: bukan komponen yang berarti. */
const GORES = new Set([...'一丨丿丶乛亅乚丄丅', '㢟']);
/* Aksara yang pecahannya di data menyesatkan, hasil membaca seluruh daftar (cetak ulang: node mandarin/tes/permainan-soal.mjs rakit). */
const LEWATI = new Set([
  ...'我月再师帅真延',
  // jumlah goresan bagiannya tidak sama dengan aksaranya: bentuk tradisional (昜 柬 矦) atau goresan yang menyatu
  ...'候场扬汤肠畅练炼桌舞修载豪周弄首益',
  // jumlahnya kebetulan sama, tetapi bagian itu tidak terlihat di aksaranya
  ...'是定走',        // bawahnya bukan 疋 atau 止
  ...'典丢举勇舍',    // 八 di bawah kotak, 王 miring, 扌 tanpa kait, 田 bukan 用, 干 bukan 千
  ...'留贸',          // kiri atasnya bukan 卯 utuh
  ...'在存反石',      // atasnya bukan 才 atau 厂
  ...'命局成赖骨',    // 卩 di bawah 亼, 尸 bukan 尺, 戊 bukan 戈, 负 bukan 贝
  ...'同田目',        // satu gambar utuh, bukan rakitan
]);
/* Tulisan sekarang memakai bentuk ini; data asalnya menyimpan bentuk kamus lama yang tampak berbeda. */
const BENTUK_KINI: Record<string, string> = { '⺼': '月', '匸': '匚' };
export const rapikan = (K: Record<string, Komponen>): Record<string, Komponen> => Object.fromEntries(Object.entries(K).map(([c, k]) => [c, k.b.some(p => BENTUK_KINI[p]) ? { ...k, b: k.b.map(p => BENTUK_KINI[p] ?? p) } : k]));
const JML: Record<string, number> = { 扌: 3, 氵: 3, 亻: 2, 讠: 2, 辶: 3, 宀: 3, 纟: 3, 阝: 2, 忄: 3, 艹: 3, 禾: 5, '⺮': 6, 刂: 2, 钅: 5, 攵: 4, 冫: 2, 囗: 3, 犭: 3, 疒: 5, 灬: 4, 彳: 3, 饣: 3, 衤: 5, 礻: 4, 尸: 3 };
/* kelompok bagian yang mirip, untuk pengecoh */
const MIRIP = ['日目白田曰由', '人入八亼', '氵冫讠', '亻彳', '礻衤', '女子好', '土士工干', '木禾米本', '口囗回', '广疒厂户尸', '宀冖穴', '艮良', '贝见页', '刂卩阝', '力刀方', '又叉夂攵', '大太天犬夫', '牛午生', '忄心', '扌手', '火灬', '讠言', '饣钅纟', '辶廴走', '门冂', '王玉主', '青请', '己已巳', '乍作', '丁宁', '巾币', '勹匕', '月用舟', '也他', '马鸟乌', '艹⺮'];

async function jumlah(p: string) { return JML[p] ?? (await goresan(p))?.strokes.length; }

export async function sah(c: string, k: Komponen | undefined) {
  if (!k || !SISI[k.s] || k.b.length !== 2 || LEWATI.has(c) || k.b.some(p => GORES.has(p))) return false;
  const [n, a, b] = await Promise.all([jumlah(c), jumlah(k.b[0]), jumlah(k.b[1])]);
  if (!n || n < 4) return false;
  return !(a && b) || a + b === n;
}

const mudah = (a: Kata, b: Kata) => [...a.h].length - [...b.h].length || a.l - b.l || +!a.au - +!b.au || a.i - b.i;

export async function susunPutaran(kata: Kata[], K: Record<string, Komponen>, lingkup: Lingkup, n: number): Promise<Soal[]> {
  const milik = new Map<string, Kata[]>();
  for (const k of kata) for (const c of new Set(k.h)) if (HAN.test(c) && K[c]) (milik.get(c) ?? milik.set(c, []).get(c)!).push(k);
  milik.forEach(v => v.sort(mudah));
  const utama = (c: string) => milik.get(c)![0];
  const nilai = new Map<string, boolean>();
  const lolos = async (c: string) => nilai.get(c) ?? nilai.set(c, await sah(c, K[c])).get(c)!;
  const pilih: string[] = [];
  const tambah = async (c: string) => { if (pilih.length < n && !pilih.includes(c) && await lolos(c)) pilih.push(c); };

  if (lingkup === 1 || lingkup === 2) {
    /* satu keluarga berurutan: aksara yang berbagi satu bagian */
    const kel = new Map<string, string[]>();
    for (const c of milik.keys()) for (const p of new Set(K[c].b)) if (!GORES.has(p)) (kel.get(p) ?? kel.set(p, []).get(p)!).push(c);
    const skor = (c: string) => (jatuhTempo(utama(c).i) ? 0 : pernah(utama(c).i) ? 2 : 1) + Math.random() * 1.5;
    for (const anggota of acak([...kel.values()].filter(v => v.length >= 3))) {
      if (pilih.length >= n) break;
      let ambil = 0;
      for (const c of anggota.map(c => [skor(c), c] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])) {
        const lama = pilih.length;
        if (ambil < 3) await tambah(c);
        ambil += pilih.length - lama;
      }
    }
  }
  const wakil = new Map<number, string>();
  for (const c of acak([...milik.keys()])) if (!wakil.has(utama(c).i)) wakil.set(utama(c).i, c);
  const kolam = [...wakil.values()].map(utama);
  for (const k of [...pilihKata(kolam, n * 2, .4, 'tulisan'), ...acak(kolam)]) { if (pilih.length >= n) break; await tambah(wakil.get(k.i)!); }

  const lain = [...new Set(acak([...milik.keys()]).slice(0, 80).flatMap(c => K[c].b))].filter(p => !GORES.has(p));
  return pilih.map(c => {
    const { s, b } = K[c], kt = utama(c);
    const lv = lingkup || kt.l, banyak = lv === 1 ? 4 : lv === 2 ? 5 : 6;
    const mirip = acak(b.flatMap(p => MIRIP.filter(g => g.includes(p)).flatMap(g => [...g]))).slice(0, banyak - 3);
    const babak = acak(pilih.flatMap(x => K[x].b));
    const pengecoh = [...new Set([...mirip, ...babak, ...acak(lain)])].filter(p => !b.includes(p) && !GORES.has(p)).slice(0, banyak - 2);
    return { c, s, b, kata: kt, kata3: [kt, ...milik.get(c)!.filter(x => x !== kt).sort((x, y) => x.l - y.l || x.i - y.i)].slice(0, 3), keping: acak([...b, ...pengecoh]), tampakGaris: lv <= 2 };
  });
}

/** Aksara nyata di data yang terbentuk bila `salah` ditaruh di posisi i. */
export function rakitanLain(K: Record<string, Komponen>, q: Soal, salah: string): { c: string; a: string; b: string[] } | null {
  for (const i of [0, 1]) {
    const b = i ? [q.b[0], salah] : [salah, q.b[1]];
    for (const c in K) {
      const x = K[c];
      if (c === q.c || x.s !== q.s || x.b[0] !== b[0] || x.b[1] !== b[1]) continue;
      const k = kataHanzi(c);
      if (k) return { c, a: k.a.split(';')[0], b };
    }
  }
  return null;
}

/* ── Bentuk: ukur tinta tiap bagian supaya pas mengisi separuh petak ── */
export interface Ink { x: number; y: number; w: number; h: number }
const cache = new Map<string, Ink>();
let kanvas: CanvasRenderingContext2D | null = null;
export const fon = '500 100px WenKai, "Kaiti SC", KaiTi, serif';
export function ukurTinta(ch: string): Ink {
  let r = cache.get(ch);
  if (r) return r;
  kanvas ??= document.createElement('canvas').getContext('2d')!;
  kanvas.font = fon;
  const m = kanvas.measureText(ch);
  r = { x: -m.actualBoundingBoxLeft, y: -m.actualBoundingBoxAscent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 100, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 100 };
  cache.set(ch, r);
  return r;
}
const jepit = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const DALAM: Record<string, Kotak> = {
  '⿴': [27, 27, 46, 46], '⿵': [28, 37, 44, 49], '⿸': [39, 39, 51, 53], '⿺': [41, 10, 51, 65],
  '⿹': [22, 38, 46, 50], '⿷': [34, 28, 55, 44], '⿶': [28, 10, 44, 55],
};
/** Kotak tempat [bagian 1, bagian 2], dalam persen petak. */
export function kotakBagian(s: string, b: string[]): [Kotak, Kotak] {
  const [a, z] = b.map(ukurTinta);
  if (s === '⿰') { const w = 84 * jepit(a.w / (a.w + z.w), .32, .6); return [[7, 9, w, 82], [9 + w, 9, 84 - w, 82]]; }
  if (s === '⿱') { const h = 84 * jepit(a.h / (a.h + z.h), .32, .62); return [[9, 7, 82, h], [9, 9 + h, 82, 84 - h]]; }
  return [[7, 7, 86, 86], DALAM[s]];
}
/** transform SVG (viewBox 100×100) yang memuat tinta `ch` di dalam kotak. */
export function pas(ch: string, [x, y, w, h]: Kotak) {
  const t = ukurTinta(ch);
  let sx = w / t.w, sy = h / t.h;
  sx = Math.min(sx, sy * 1.5); sy = Math.min(sy, sx * 1.5);
  return `translate(${x + (w - t.w * sx) / 2 - t.x * sx} ${y + (h - t.h * sy) / 2 - t.y * sy}) scale(${sx} ${sy})`;
}

/** Di titik (fx, fy) 0..1 sebuah keping akan dianggap masuk sisi mana. */
export function arahDari(q: Soal, fx: number, fy: number): Arah {
  if (q.tampakGaris) {
    const [a, z] = kotakBagian(q.s, q.b);
    if (q.s === '⿰') return fx * 100 < a[0] + a[2] + 1 ? 'kiri' : 'kanan';
    if (q.s === '⿱') return fy * 100 < a[1] + a[3] + 1 ? 'atas' : 'bawah';
    const [x, y, w, h] = z;
    return fx * 100 >= x && fx * 100 <= x + w && fy * 100 >= y && fy * 100 <= y + h ? 'dalam' : SISI[q.s][0][0];
  }
  const dx = fx - .5, dy = fy - .5;
  if (Math.abs(dx) < .17 && Math.abs(dy) < .17) return 'dalam';
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'kiri' : 'kanan') : (dy < 0 ? 'atas' : 'bawah');
}
export function sorotArah(q: Soal, a: Arah): Kotak {
  if (q.tampakGaris) {
    const [x, z] = kotakBagian(q.s, q.b);
    if (q.s === '⿰') { const g = x[0] + x[2] + 1; return a === 'kiri' ? [0, 0, g, 100] : [g, 0, 100 - g, 100]; }
    if (q.s === '⿱') { const g = x[1] + x[3] + 1; return a === 'atas' ? [0, 0, 100, g] : [0, g, 100, 100 - g]; }
    return a === 'dalam' ? z : [0, 0, 100, 100];
  }
  return ({ kiri: [0, 0, 50, 100], kanan: [50, 0, 50, 100], atas: [0, 0, 100, 50], bawah: [0, 50, 100, 50], dalam: [33, 33, 34, 34] } as Record<Arah, Kotak>)[a];
}
