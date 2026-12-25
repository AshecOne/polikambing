/* Jalur: pembuat soal dan papan. Murni (tanpa DOM) supaya bisa diperiksa lewat skrip. */
import type { Kalimat, Sumber, Token } from '../../inti/tipe';
import { pecahPinyin } from '../../inti/util';
import { kerja, PEMBILANG, PENGGOLONG, set, setara, TANYA, TUNJUK, UJUNG, urutanSah, waktu, type Kamus } from './urutan';

export interface Soal {
  kal: Kalimat;
  kata: Token[];          // urutan sasaran, tanpa tanda baca
  terima: string[][];     // semua urutan yang dinilai benar (yang pertama = sasaran)
  tekan: Set<string>;     // yang sah tetapi kurang lazim dibanding sasarannya
}
export interface Papan {
  kolom: number; baris: number;
  sel: string[];          // kata tiap petak, urut baris
  jalur: number[];        // petak-petak jalur benar
  jebakan: number[][];    // jalur urutan salah yang juga bisa ditelusuri
}
export type Acak = () => number;
export type { Kamus };

/** Panjang kalimat (dalam kata) yang pas untuk tiap level. Kalau stoknya tipis, batas bawahnya turun sendiri: lihat stokSoal. */
export const RENTANG: Record<number, [number, number]> = { 1: [3, 6], 2: [4, 7], 3: [5, 8], 4: [5, 9], 5: [6, 10], 6: [6, 10] };
const STOK = 150, TERPENDEK: Record<number, number> = { 1: 3, 2: 3, 3: 4, 4: 4, 5: 5, 6: 5 };

/* ── Merapikan pemenggalan: sebagian kalimat datang dengan kata yang menempel ("很小", "一本", "班有") ── */
const DEPAN = set('很 太 最 不 没 想 会 能 要 有 我 你 您 他 她 这 那 哪 每 第'), BELAKANG = set('上 里 中 下 了 着 过 得 的 在 是 有 吗 人');
function penggal(h: string, k: Kamus): string[] | null {
  if (k(h) || PEMBILANG.test(h)) return [h];
  const c = [...h]; if (c.length < 2) return null;
  let n = 0; while (n < c.length && PEMBILANG.test(c[n])) n++;
  // 一本书, 两层楼, 几个
  if (n && n < c.length && (PENGGOLONG.includes(c[n]) || k(c[n]))) { const sisa = c.slice(n + 1).join(''), r = sisa ? penggal(sisa, k) : []; return r && [c.slice(0, n).join(''), c[n], ...r]; }
  if (/^[这那哪每]$/.test(c[0]) && PENGGOLONG.includes(c[1])) { const sisa = c.slice(2).join(''), r = sisa ? penggal(sisa, k) : []; return r && [c[0], c[1], ...r]; }
  if (DEPAN.has(c[0])) { const r = penggal(c.slice(1).join(''), k); if (r) return [c[0], ...r]; }
  const z = c[c.length - 1];
  if (BELAKANG.has(z)) { const r = penggal(c.slice(0, -1).join(''), k); if (r) return [...r, z]; }
  return null;
}
export function rapikan(t: Token[], k: Kamus): Token[] {
  return t.flatMap((x, i) => {
    // 一 | 个人 → 一 | 个 | 人
    const lalu = t[i - 1]?.h ?? '', c0 = [...x.h][0], sesudahAngka = PEMBILANG.test(lalu) || /^[这那哪]$/.test(lalu);
    // 这 | 本书 → 这 | 本 | 书
    const p = sesudahAngka && x.h.length > 1 && PENGGOLONG.includes(c0) && (x.h === '个人' || !k(x.h)) && penggal(x.h.slice(1), k) ? [c0, ...penggal(x.h.slice(1), k)!] : x.p && !k(x.h) ? penggal(x.h, k) : null;
    if (!p || p.length < 2) return [x];
    const n = [...x.h].length, s = pecahPinyin(x.p, n);
    if (s.length !== n) return [x];
    let a = 0;
    return p.map(h => { const m = [...h].length, y = s.slice(a, a + m).join(''); a += m; return { h, p: y }; });
  });
}

/* ── Saringan kalimat ── */
const JANGGAL = set('唯一一 租辆 汤尝 包开 包被 比水 人住 光看 用花 只见 顺道去');
export function saring(kal: Kalimat, lv: number, k: Kamus, rentang = RENTANG[lv]): Soal | null {
  const semua = kal.t.map(x => x.h).join('');
  if (/[A-Za-z0-9０-９]/.test(semua) || /[，、；：,;:“”"《》（）()…—·「」]/.test(semua)) return null;
  if (/[。？！?!.]/.test(semua.slice(0, -1))) return null;
  const kata = rapikan(kal.t.filter(x => x.p), k), w = kata.map(x => x.h), n = w.length;
  if (n < rentang[0] || n > rentang[1]) return null;
  // 眼镜 memakai 副; kalimat korpus dengan 个 jangan diajarkan
  if (w.some((h, i) => h === '眼镜' && w[i - 1] === '个')) return null;
  // kata kecil boleh muncul dua kali (我 的 … 的), selebihnya tidak
  const ganda = w.filter((h, i) => w.indexOf(h) !== i);
  if (ganda.length > 1 || ganda.some(h => !/^[的一个了不我你他她人很有]$/.test(h)) || w.some((h, i) => h === w[i + 1])) return null;
  for (let i = 0; i < n; i++) {
    const h = w[i];
    if (h.length > 4) return null;
    // pemenggalan yang janggal di data ("人不知", "全部都是", "由美有")
    if (h.length > 1 && !k(h) && (/^[我你他她][^们]/.test(h) || /[有是个的在了]$/.test(h) || /[不没很]/.test(h) || /^[想会能太最要第]/.test(h) || PEMBILANG.test(h[0]) || JANGGAL.has(h) || h.length === 4)) return null;
    // A 和 B hanya bila kedua sisinya jelas: urutan terbaliknya ikut diterima
    if (/^(和|与|或|或者|还是)$/.test(h) && !setara(kata, i, k)) return null;
    if (h === '跟' || (h === '日' && /^本/.test(w[i + 1] ?? ''))) return null;
  }
  const sah = urutanSah(kata, k);
  return { kal, kata, terima: sah.map(x => x.u), tekan: new Set(sah.filter(x => !x.lazim).map(x => x.u.join(''))) };
}

/** Semua soal satu level. Kalimat pendek baru ikut kalau yang panjang belum cukup. */
export function stokSoal(kalimat: readonly Kalimat[], lv: number, k: Kamus): Soal[] {
  const [a, b] = RENTANG[lv], unik = new Map<string, Soal>();
  for (const x of kalimat) {
    const q = saring(x, lv, k, [TERPENDEK[lv], b]); if (!q) continue;
    const u = q.terima[0].join(''); if (!unik.has(u) || (x.au && !unik.get(u)!.kal.au)) unik.set(u, q);
  }
  const semua = [...unik.values()];
  let bawah = a, s = semua.filter(x => x.kata.length >= bawah);
  while (s.length < STOK && bawah > TERPENDEK[lv]) { bawah--; s = semua.filter(x => x.kata.length >= bawah); }
  return s;
}

/* ── Urutan "gaya Indonesia" (dan salah letak yang lazim) untuk jebakan ── */
const kelas = (h: string, k: Kamus) => k(h)?.k ?? '';
/** Urutan yang tidak dikenali sebagai sah, tetapi juga tidak pasti salah. Tidak ditanam sebagai jebakan: lebih baik jebakannya berkurang daripada menjebak dengan kalimat yang benar. */
function meragukan(w: string[], u: string[], k: Kamus): boolean {
  const n = w.length; let a = 0, z = n; while (a < n && w[a] === u[a]) a++; while (z > a && w[z - 1] === u[z - 1]) z--;
  if (z <= a) return true;
  const ujung = (x: string[]) => { let e = x.length; while (e && UJUNG.has(x[e - 1])) e--; return x[e - 1]; };
  // 做 了 报告 → 做 报告 了
  if (ujung(u) === '了' && ujung(w) !== '了') return true;
  const isi = (h: string | undefined) => !!h && (k(h) ? /^kata (benda|ganti|sifat|kerja)/.test(kelas(h, k)) : h.length > 1) && !/^(很|最|太|在|是|有|不|没|会|能|想|要)$/.test(h), benda = (h: string | undefined) => !!h && (k(h) ? /^kata (benda|ganti|sifat)/.test(kelas(h, k)) : h.length > 1);
  const daerah = u.slice(a, z), i = u.indexOf('的', Math.max(0, a - 1));
  // 重要 的 社会 话题 → 社会 的 重要 话题; 孩子 的 心理 健康 → 孩子 心理 的 健康: bendanya tetap di belakang, hanya penerangnya bertukar
  if (daerah.includes('的') && daerah.every(h => h === '的' || isi(h)) && benda(u[i - 1]) && isi(u[i + 1]) && !/^kata ganti/.test(kelas(u[i + 1], k))
    && (u[z - 1] === w[z - 1] || (z < n && w[z].length > 1 && (/^kata benda/.test(kelas(w[z], k)) || (z === n - 1 && w.slice(0, a).some(h => kerja(h, k))))))) return true;
  // 的 心理 健康 → 的 健康 心理: kata sifat pindah ke depan kata benda
  return z - a === 2 && w.slice(0, a).some(h => kerja(h, k)) && /^kata sifat/.test(kelas(u[a], k)) && /^kata benda/.test(kelas(u[a + 1], k)) && u[a - 1] === '的';
}
export function jebakanUrutan(s: Soal, k: Kamus): string[][] {
  const w = s.kata.map(x => x.h), n = w.length, sah = new Set(s.terima.map(u => u.join('')));
  const out: string[][] = [];
  // memindahkan 不 di sekitar 了 bisa menghasilkan kalimat sah (再也来不了)
  const rawan = w.includes('了') && w.includes('不');
  const tambah = (u: string[]) => { if (!(rawan && u.indexOf('不') !== w.indexOf('不')) && u.length === n && !sah.has(u.join('')) && !meragukan(w, u, k) && !out.some(o => o.join('') === u.join(''))) out.push(u); };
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

/* Aturan singkat. Tiap aturan menyebut halaman yang memang menyatakannya; yang tidak punya rujukan ditandai catatan penyusun. */
export type Aturan = 'waktu' | 'tempat' | 'depan' | 'tanya' | 'partikel' | 'golong' | 'juga' | 'semua' | 'tidak' | 'sangat';
const CGW = (nama: string, alamat: string): Sumber => ({ nama: `Chinese Grammar Wiki: ${nama}`, url: `https://resources.allsetlearning.com/chinese/grammar/${alamat}` });
export const ATURAN: Record<Aturan, { t: string; dari: Sumber | 'penyusun' }> = {
  waktu: { t: 'Waktu di depan kata kerja.', dari: CGW('Time words and word order', 'Time_words_and_word_order') },
  tempat: { t: 'Tempat di depan kata kerja.', dari: CGW('Indicating location with "zai" before verbs', 'Indicating_location_with_%22zai%22_before_verbs') },
  depan: { t: 'Keterangan di depan bendanya.', dari: CGW('Modifying nouns with adjective + "de"', 'Modifying_nouns_with_adjective_%2B_%22de%22') },
  tanya: { t: '吗 di ujung kalimat.', dari: CGW('Yes-no questions with "ma"', 'Yes-no_questions_with_%22ma%22') },
  partikel: { t: 'Partikel seperti 吧 dan 呢 di ujung kalimat.', dari: 'penyusun' },
  golong: { t: 'Angka, penggolong, lalu bendanya.', dari: CGW('Measure words for counting', 'Measure_words_for_counting') },
  juga: { t: '也 sesudah subjek, sebelum kata kerja.', dari: CGW('The "also" adverb "ye"', 'The_%22also%22_adverb_%22ye%22') },
  semua: { t: '都 sesudah subjek, sebelum kata kerja.', dari: CGW('The "all" adverb "dou"', 'The_%22all%22_adverb_%22dou%22') },
  tidak: { t: '不 di depan yang disangkal.', dari: CGW('Standard negation with "bu"', 'Standard_negation_with_%22bu%22') },
  sangat: { t: '很 di depan kata sifat.', dari: CGW('Simple "noun + adjective" sentences', 'Simple_%22noun_%2B_adjective%22_sentences') },
};
const KECIL: Record<string, Aturan> = { 也: 'juga', 都: 'semua', 不: 'tidak', 很: 'sangat' };
/** Aturan singkat hanya bila kesalahannya memang tentang itu. */
export function aturan(s: Soal, jawab: string[], k: Kamus): Aturan | null {
  const { urut: u, ke: i } = meleset(s, jawab), n = u.length, mau = u[i], dapat = jawab[i];
  if (UJUNG.has(u[n - 1]) && (dapat === u[n - 1] || mau === u[n - 1])) return u[n - 1] === '吗' ? 'tanya' : 'partikel';
  // kata yang muncul dua kali (我 … 我 的 …) tidak bisa ditunjuk letaknya: -1
  const posisi = (h: string) => (u.indexOf(h) === u.lastIndexOf(h) ? jawab.indexOf(h) : -1);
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
  for (let a = 1; a < n; a++) {
    // 两 个 孩子: penggolongnya keluar dari antara angka dan benda
    if (!PENGGOLONG.includes(u[a]) || !PEMBILANG.test(u[a - 1])) continue;
    const p = posisi(u[a]), q = posisi(u[a - 1]), r = u[a + 1] ? posisi(u[a + 1]) : -1;
    if (p >= 0 && q >= 0 && (mau === u[a] || dapat === u[a]) && (p < q || (r >= 0 && r < p))) return 'golong';
  }
  for (let a = 0; a + 1 < n; a++) {
    // X 的 benda, atau sifat + benda, yang dibalik
    const inti = u[a] === '的' ? u[a + 1] : /^kata benda/.test(kelas(u[a + 1], k)) && /^kata sifat/.test(kelas(u[a], k)) ? u[a + 1] : null;
    const ket = u[a] === '的' ? u[a - 1] : u[a];
    if (inti && ket && /kata benda/.test(kelas(inti, k)) && posisi(inti) >= 0 && posisi(ket) >= 0 && posisi(inti) < posisi(ket) && (dapat === inti || mau === ket || mau === '的')) return 'depan';
  }
  for (let a = 0; a + 1 < n; a++) {
    const q = KECIL[u[a]], p = posisi(u[a]), r = posisi(u[a + 1]);
    if (q && p >= 0 && r >= 0 && p > r && (dapat === u[a + 1] || mau === u[a])) return q;
  }
  return null;
}

/** Kumpulan kata pengecoh: kata yang benar-benar muncul di kalimat level itu. */
export function kolamKata(kalimat: Kalimat[], k: Kamus): string[] {
  const s = new Set<string>();
  for (const x of kalimat) for (const t of x.t) if (t.p && t.h.length <= 3 && /^[\u4e00-\u9fff]+$/.test(t.h) && k(t.h)) s.add(t.h);
  return [...s];
}
