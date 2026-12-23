/* Jalur: pembuat soal dan papan. Murni (tanpa DOM) supaya bisa diperiksa lewat skrip. */
import type { Kalimat, Kata, Token } from '../../inti/tipe';

export interface Soal {
  kal: Kalimat;
  kata: Token[];          // urutan sasaran, tanpa tanda baca
  terima: string[][];     // semua urutan yang dinilai benar (yang pertama = sasaran)
}
export interface Papan {
  kolom: number; baris: number;
  sel: string[];          // kata tiap petak, urut baris
  jalur: number[];        // petak-petak jalur benar
  jebakan: number[][];    // jalur urutan salah yang juga bisa ditelusuri
}
export type Kamus = (h: string) => Kata | undefined;
export type Acak = () => number;

export const RENTANG: Record<number, [number, number]> = { 1: [3, 5], 2: [4, 6], 3: [5, 7], 4: [6, 8], 5: [7, 10], 6: [7, 10] };

/* ── Golongan kata ── */
const set = (s: string) => new Set(s.split(' '));
const WAKTU = set('今天 明天 昨天 后天 前天 现在 早上 早晨 上午 中午 下午 晚上 夜里 每天 天天 今年 明年 去年 前年 每年 周末 上周 下周 本周 上个月 下个月 这个月 刚才 今晚 明早 昨晚 星期一 星期二 星期三 星期四 星期五 星期六 星期天 星期日 周一 周二 周三 周四 周五 周六 周日 几点 什么时候');
/** keterangan yang boleh di depan atau di belakang subjek */
const LUWES = set('也许 大概 可能 其实 原来 突然 忽然 后来 当时 这时 平时 一般 最近 目前 从前 有时 有时候 通常 本来 难道 到底 终于');
const BANTU = set('想 要 打算 准备 可以 能 会 得 应该 必须 愿意 希望 也 都 还 就 再 正在');
const TANYA = set('吗 吧 呢');
const TUNJUK = set('这 那 哪 这个 那个 这些 那些 几 一 两 三 每');
const PEMBILANG = /^[几一二三四五六七八九十两半]+$/;
const kelas = (h: string, k: Kamus) => k(h)?.k ?? '';
const waktu = (w: string[], i: number): boolean =>
  WAKTU.has(w[i]) || /^[几一二三四五六七八九十两]+点(钟|半)?$/.test(w[i])
  || (w[i] === '点' && i > 0 && PEMBILANG.test(w[i - 1])) || (PEMBILANG.test(w[i]) && w[i + 1] === '点');
const kerja = (h: string, k: Kamus) => /^kata kerja/.test(kelas(h, k));
const benda = (t: Token, k: Kamus) => {
  const c = kelas(t.h, k);
  return /^(kata benda|kata ganti|bilangan|kata bantu bilangan)/.test(c) || t.h === '的' || TUNJUK.has(t.h) || /^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(c ? '' : t.p) || /[们]$/.test(t.h);
};

/* ── Urutan lain yang juga benar: keterangan waktu boleh pindah di sekitar subjek dan kata bantu ── */
export function urutanSah(t: Token[], k: Kamus): string[][] {
  const w = t.map(x => x.h), hasil = new Map<string, string[]>([[w.join('|'), w]]);
  const gerak = (i: number) => waktu(w, i) || LUWES.has(w[i]);
  for (let i = 0; i < w.length; i++) {
    if (!gerak(i)) continue;
    let j = i + 1; while (j < w.length && gerak(j)) j++;
    const grup = w.slice(i, j), sisa = [...w.slice(0, i), ...w.slice(j)], tok = [...t.slice(0, i), ...t.slice(j)];
    let s = 0; while (s < tok.length && benda(tok[s], k) && !BANTU.has(tok[s].h) && !kerja(tok[s].h, k)) s++;
    const posisi = [0, s];
    for (let p = s; p < sisa.length && BANTU.has(sisa[p]); p++) posisi.push(p + 1);
    if (posisi.includes(i)) for (const p of posisi) {
      const u = [...sisa.slice(0, p), ...grup, ...sisa.slice(p)];
      hasil.set(u.join('|'), u);
    }
    i = j - 1;
  }
  return [...hasil.values()];
}

/* ── Saringan kalimat ── */
const KERABAT = set('爸爸 妈妈 哥哥 姐姐 弟弟 妹妹 爷爷 奶奶 父亲 母亲');
export function saring(kal: Kalimat, lv: number, k: Kamus, rentang = RENTANG[lv]): Soal | null {
  const semua = kal.t.map(x => x.h).join('');
  if (/[A-Za-z0-9０-９]/.test(semua) || /[，、；：,;:“”"《》（）()…—·]/.test(semua)) return null;
  if (/[。？！?!.]/.test(semua.slice(0, -1))) return null;
  const kata = kal.t.filter(x => x.p), w = kata.map(x => x.h), n = w.length;
  if (n < rentang[0] || n > rentang[1] || new Set(w).size !== n) return null;
  for (let i = 0; i < n; i++) {
    const h = w[i];
    if (h.length > 4) return null;
    // pemenggalan yang janggal di data ("我会", "全部都是", "由美有")
    if (h.length > 1 && !k(h) && (/^[我你他她][^们]/.test(h) || /[有是]$/.test(h) || h.length === 4)) return null;
    // A 和 B: kedua sisi sering bisa ditukar (大哥和大姐, 跳高和跳远, 我和你)
    if (/^(和|与|跟|或|或者|还是)$/.test(h)) return null;
    if (KERABAT.has(h) && KERABAT.has(w[i + 1])) return null;
  }
  return { kal, kata, terima: urutanSah(kata, k) };
}

/* ── Urutan "gaya Indonesia" (dan salah letak yang lazim) untuk jebakan ── */
export function jebakanUrutan(s: Soal, k: Kamus): string[][] {
  const w = s.kata.map(x => x.h), n = w.length, sah = new Set(s.terima.map(u => u.join('')));
  const out: string[][] = [];
  // memindahkan 不 di sekitar 了 bisa menghasilkan kalimat sah (再也来不了)
  const rawan = w.includes('了') && w.includes('不');
  const tambah = (u: string[]) => { if (!(rawan && u.indexOf('不') !== w.indexOf('不')) && u.length === n && !sah.has(u.join('')) && !out.some(o => o.join('') === u.join(''))) out.push(u); };
  const pindah = (i: number, len: number, ke: number) => { const sisa = [...w.slice(0, i), ...w.slice(i + len)], g = w.slice(i, i + len); tambah([...sisa.slice(0, ke), ...g, ...sisa.slice(ke)]); };
  const ekor = n - (TANYA.has(w[n - 1]) ? 1 : 0);          // ujung sebelum partikel

  for (let i = 0; i < ekor; i++) {
    if (waktu(w, i)) { let j = i + 1; while (j < ekor && waktu(w, j)) j++; if (j < ekor) pindah(i, j - i, ekor - (j - i)); i = j - 1; }
  }
  const z = w.indexOf('在');
  if (z >= 0) {
    let v = z + 2; while (v < ekor && !kerja(w[v], k)) v++;
    if (v < ekor) pindah(z, v - z, ekor - (v - z));
  }
  for (let i = 0; i < ekor; i++) {
    // 什么 + benda → benda + 什么
    if (/^(什么|哪|哪个|怎么|几|多少)$/.test(w[i]) && i + 1 < ekor) pindah(i, 1, i + 1);
    if (w[i] === '的' && i > 0 && i + 1 < ekor) tambah([...w.slice(0, i - 1), w[i + 1], '的', w[i - 1], ...w.slice(i + 2)]);
  }
  for (let i = 0; i + 1 < ekor; i++) {
    const a = w[i], b = w[i + 1];
    if ((/kata sifat/.test(kelas(a, k)) || TUNJUK.has(a) || /^kata ganti/.test(kelas(a, k))) && /^kata benda/.test(kelas(b, k))) pindah(i, 1, i + 1);
    if (/^(很|也|都|太|真|最|还|就|不|没)$/.test(a)) pindah(i, 1, i + 1);
  }
  if (TANYA.has(w[n - 1])) pindah(n - 1, 1, 0);
  // cadangan: tukar dua kata bertetangga
  const utama = out.length;
  for (let i = n - 2; i >= 0; i--) pindah(i, 1, i + 1);
  return [...out.slice(0, utama).sort(() => Math.random() - 0.5), ...out.slice(utama)];
}

/* ── Papan ── */
export function tetangga(i: number, kolom: number, baris: number): number[] {
  const x = i % kolom, y = Math.floor(i / kolom), t: number[] = [];
  if (y > 0) t.push(i - kolom);
  if (x > 0) t.push(i - 1);
  if (x < kolom - 1) t.push(i + 1);
  if (y < baris - 1) t.push(i + kolom);
  return t;
}
const kocok = <T,>(a: T[], r: Acak) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Jalan acak tanpa memotong diri; tiap langkah menyisakan minimal dua arah. */
function jalanAcak(n: number, c: number, b: number, r: Acak): number[] | null {
  const p = [Math.floor(r() * c * b)];
  let lurus = 0;
  while (p.length < n) {
    const u = p[p.length - 1], bebas = tetangga(u, c, b).filter(x => !p.includes(x));
    if (bebas.length < 2) return null;
    const v = bebas[Math.floor(r() * bebas.length)];
    if (p.length > 1 && v - u === u - p[p.length - 2]) lurus++;
    p.push(v);
  }
  return lurus <= (n - 2) * 0.6 ? p : null;
}

/** Cari jalur yang mengeja `u`: pakai petak berkata sama atau isi petak kosong. */
function sisipkan(sel: (string | null)[], u: string[], c: number, b: number, r: Acak, mulai: number | null): number[] | null {
  const jalan: number[] = [], isi = sel.slice();
  let langkah = 0, terbaik: { j: number[]; isi: (string | null)[]; baru: number } | null = null;
  const dfs = (baru: number) => {
    if (++langkah > 1500 || (terbaik && baru >= terbaik.baru)) return;
    const k = jalan.length;
    if (k === u.length) { terbaik = { j: jalan.slice(), isi: isi.slice(), baru }; return; }
    const calon = k ? tetangga(jalan[k - 1], c, b) : mulai !== null ? [mulai] : sel.map((_, i) => i);
    const cocok = kocok(calon.filter(x => !jalan.includes(x) && (isi[x] === u[k] || isi[x] === null)), r).sort((x, y) => +(isi[x] === null) - +(isi[y] === null));
    for (const x of cocok) {
      const lama = isi[x];
      isi[x] = u[k]; jalan.push(x);
      dfs(baru + (lama === null ? 1 : 0));
      jalan.pop(); isi[x] = lama;
    }
  };
  dfs(0);
  const t = terbaik as { j: number[]; isi: (string | null)[] } | null;
  if (!t) return null;
  t.isi.forEach((v, i) => { sel[i] = v; });
  return t.j;
}

/* Pasangan yang di terjemahan Indonesia sering tak terbedakan: jangan jadi pengecoh */
const KEMBAR = ['他她它', '你您', '的地得', '二两', '不没', '这这儿', '那那儿'].map(s => new Set(s));
const arti = (h: string, k: Kamus) => (k(h)?.a ?? '').toLowerCase().replace(/\([^)]*\)/g, '').split(/[;,/]/).map(x => x.trim()).filter(Boolean);
export function semakna(a: string, b: string, k: Kamus) {
  if (a === b || a.includes(b) || b.includes(a)) return true;
  if (KEMBAR.some(s => s.has(a) && s.has(b))) return true;
  const x = arti(a, k);
  return arti(b, k).some(y => x.includes(y));
}

export function buatPapan(s: Soal, kolom: number, baris: number, kolam: string[], k: Kamus, r: Acak = Math.random): Papan {
  const w = s.kata.map(x => x.h), n = w.length, total = kolom * baris, awal = s.kal.l <= 2;
  const urutan = jebakanUrutan(s, k);
  const sah = new Set(s.terima.map(u => u.join('')));
  // kata kecil yang menggoda, hanya yang memang sudah muncul di level ini
  const kecil = kocok(['很', '也', '都', '不', '在', '的', '了', '吗', '是', '有', '今天', '现在', '明天', '个'].filter(h => kolam.includes(h)), r);
  const lain = kocok(kolam.slice(), r);

  for (let coba = 0; ; coba++) {
    const jalur = jalanAcak(n, kolom, baris, r);
    if (!jalur) continue;
    const sel: (string | null)[] = Array(total).fill(null);
    jalur.forEach((x, i) => { sel[x] = w[i]; });
    const jebakan: number[][] = [];
    for (const u of urutan) {
      if (jebakan.length >= (n > 6 ? 1 : 2)) break;
      // di HSK 1-2 titik awal terlihat, jadi jebakan sebaiknya berangkat dari sana
      if (awal && u[0] !== w[0] && coba < 40) continue;
      const salinan = sel.slice();
      const j = sisipkan(salinan, u, kolom, baris, r, awal && u[0] === w[0] ? jalur[0] : null);
      if (!j) continue;
      // sisakan ruang untuk kata lain
      if (salinan.filter(x => x === null).length < 2) continue;
      salinan.forEach((v, i) => { sel[i] = v; });
      jebakan.push(j);
    }
    if (!jebakan.length && coba < 200) continue;

    const dipakai = new Set(sel.filter(Boolean) as string[]);
    const calon = [...kecil.slice(0, 2), ...lain, ...kecil.slice(2)];
    let p = 0;
    for (let i = 0; i < total; i++) {
      if (sel[i] !== null) continue;
      while (p < calon.length && (dipakai.has(calon[p]) || w.some(x => semakna(x, calon[p], k)))) p++;
      const h = calon[p] ?? w[Math.floor(r() * n)];
      sel[i] = h; dipakai.add(h);
    }
    const penuh = sel as string[];
    // tiap langkah jalur benar harus punya pilihan lain yang berbeda katanya
    const ragu = jalur.slice(0, -1).every((u, i) => tetangga(u, kolom, baris).some(x => !jalur.slice(0, i + 1).includes(x) && penuh[x] !== w[i + 1]));
    // petak tidak boleh sudah terbaca lurus sebagai jawaban
    if (ragu && sah.has(w.join(''))) return { kolom, baris, sel: penuh, jalur, jebakan };
  }
}

export const ukuranPapan = (n: number, lebar: boolean): [number, number] =>
  lebar ? (n <= 7 ? [5, 4] : [6, n > 8 ? 5 : 4]) : [4, n >= 8 ? 5 : 4];

/* ── Penilaian ── */
export const benarkah = (s: Soal, kata: string[]) => kata.length === s.kata.length && s.terima.some(u => u.join('') === kata.join(''));

/** Urutan sah yang paling mirip dengan jawaban, dan posisi pertama yang menyimpang. */
export function meleset(s: Soal, kata: string[]): { urut: string[]; ke: number } {
  let urut = s.terima[0], ke = -1;
  for (const u of s.terima) {
    let i = 0; while (i < u.length && u[i] === kata[i]) i++;
    if (i > ke) { ke = i; urut = u; }
  }
  return { urut, ke };
}

export type Aturan = 'waktu' | 'tempat' | 'depan' | 'tanya';
export const ATURAN: Record<Aturan, string> = {
  waktu: 'Waktu di depan kata kerja.',
  tempat: 'Tempat di depan kata kerja.',
  depan: 'Keterangan di depan bendanya.',
  tanya: 'Partikel tanya di ujung kalimat.',
};
/** Aturan singkat hanya bila kesalahannya memang tentang itu. */
export function aturan(s: Soal, jawab: string[], k: Kamus): Aturan | null {
  const { urut: u, ke: i } = meleset(s, jawab), n = u.length, mau = u[i], dapat = jawab[i];
  if (TANYA.has(u[n - 1]) && (dapat === u[n - 1] || mau === u[n - 1])) return 'tanya';
  const posisi = (h: string) => jawab.indexOf(h);
  const kerjaSesudah = (a: number) => u.findIndex((h, j) => j > a && kerja(h, k) && h !== '在' && h !== '是');
  for (let a = 0; a < n; a++) {
    if (!waktu(u, a)) continue;
    const v = kerjaSesudah(a);
    if (v >= 0 && posisi(u[a]) >= 0 && posisi(u[v]) >= 0 && posisi(u[a]) > posisi(u[v])) return 'waktu';
    if (v >= 0 && mau === u[a] && kerja(dapat, k)) return 'waktu';
  }
  const z = u.indexOf('在');
  if (z >= 0) {
    const v = kerjaSesudah(z + 1);
    if (v >= 0 && ((posisi('在') > posisi(u[v]) && posisi(u[v]) >= 0) || (mau === '在' && dapat === u[v]))) return 'tempat';
  }
  for (let a = 0; a + 1 < n; a++) {
    // X 的 benda, atau sifat/penunjuk + benda, yang dibalik
    const inti = u[a] === '的' ? u[a + 1] : /^kata benda/.test(kelas(u[a + 1], k)) && (/^kata sifat/.test(kelas(u[a], k)) || /^(这|那|这个|那个|我的|你的|他的)$/.test(u[a])) ? u[a + 1] : null;
    const ket = u[a] === '的' ? u[a - 1] : u[a];
    if (inti && ket && /kata benda/.test(kelas(inti, k)) && posisi(inti) >= 0 && (posisi(ket) < 0 || posisi(inti) < posisi(ket)) && (dapat === inti || mau === ket || mau === '的')) return 'depan';
  }
  return null;
}

/** Kumpulan kata pengecoh: kata yang benar-benar muncul di kalimat level itu. */
export function kolamKata(kalimat: Kalimat[], k: Kamus): string[] {
  const s = new Set<string>();
  for (const x of kalimat) for (const t of x.t) if (t.p && t.h.length <= 3 && /^[\u4e00-\u9fff]+$/.test(t.h) && k(t.h)) s.add(t.h);
  return [...s];
}
