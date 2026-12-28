import type { Bahan } from './data';
import type { Cakap, Kalimat, Kata, Token } from './tipe';
import { acak, ambil, HAN, hanSaja, pecahPinyin, satu, tanpaNada } from './util';

export type BagianTes = 'dengar' | 'baca' | 'tulis';
export interface SoalPilih {
  j: 'pilih'; b: BagianTes; perintah: string;
  suara?: { kata?: Kata; kalimat?: Kalimat; cakap?: Cakap };   // diputar otomatis
  teks?: Token[];                               // teks Mandarin yang ditampilkan
  kosong?: number;                              // indeks token yang dikosongkan
  tanya?: string;                               // teks Indonesia / pertanyaan
  isi: { h?: string; t?: string; g?: string }[]; kunci: number; dua?: boolean;   // h = hanzi, t = teks Indonesia, g = kode gambar
  ref: Kata[]; bahas?: { t: Token[]; a: string };
  bukti?: boolean;                              // `bahas` adalah kalimat bukti di bacaan: selalu ditunjukkan setelah menjawab
}
/** `juga` = susunan lain yang sama benarnya (mis. 今天我去 dan 我今天去). */
export interface SoalSusun { j: 'susun'; b: BagianTes; perintah: string; tanya: string; potong: string[]; benar: string; juga?: string[]; ref: Kata[]; bahas: { t: Token[]; a: string } }
export interface SoalTulis { j: 'tulis'; b: BagianTes; perintah: string; kata: Kata; ke: number; aksara: string; pinyin: string; lain: string[]; teks: Token[]; kosong: number; ref: Kata[]; bahas: { t: Token[]; a: string } }
export type Soal = SoalPilih | SoalSusun | SoalTulis;

const artiPendek = (k: Kata) => k.a;
/** Makna-makna sebuah kata, tanpa keterangan dalam kurung. */
export const makna = (a: string): readonly string[] => { let m = ingatMakna.get(a); if (!m) ingatMakna.set(a, m = a.toLowerCase().replace(/\([^)]*\)?/g, ' ').split(/[;,/]/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean)); return m; };
const ingatMakna = new Map<string, readonly string[]>();   // satu soal membandingkan ribuan kata, jadi hasilnya diingat
/** Dua kata yang berbagi satu makna tidak boleh jadi pilihan di soal yang sama. */
export const semakna = (a: Kata, b: Kata) => { const m = makna(a.a); return makna(b.a).some(x => m.includes(x)); };
/** Pengecoh yang masuk akal: panjang hanzi sama, tema/kelas dekat, arti berbeda. */
export function pengecoh(k: Kata, kolam: readonly Kata[], n: number, dekatBunyi = false): Kata[] {
  const dasar = tanpaNada(k.p);
  const nilai = (x: Kata) => (x.h.length === k.h.length ? 3 : 0) + (x.t === k.t ? 2 : 0) + (x.k.split(',')[0] === k.k.split(',')[0] ? 1.5 : 0)
    + (dekatBunyi && tanpaNada(x.p)[0] === dasar[0] ? 2 : 0) + ([...x.h].some(c => k.h.includes(c)) ? 1.5 : 0) + Math.random() * 3;
  const calon = kolam.filter(x => x.h !== k.h && !semakna(x, k) && x.p !== k.p);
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
/** dengar kata → pilih artinya */
export function soalDengarMakna(k: Kata, kolam: readonly Kata[], n = 4): SoalPilih {
  const { isi, kunci } = susunPilih(k, pengecoh(k, kolam, n - 1, true));
  return { j: 'pilih', b: 'dengar', perintah: 'Dengar, lalu pilih artinya', suara: { kata: k }, isi: isi.map(x => ({ t: artiPendek(x) })), kunci, ref: [k] };
}

const acuan = (s: Pick<Kalimat, 't'>, peta: Map<string, Kata>) => s.t.map(t => peta.get(t.h)).filter((k): k is Kata => !!k);
const miripPanjang = (s: Kalimat, k: readonly Kalimat[], n: number) => {
  const beda = (x: Kalimat) => Math.abs(x.t.length - s.t.length), lain = k.filter(x => x.i !== s.i && x.a !== s.a), dekat = lain.filter(x => beda(x) <= 4);
  // Kalimat yang jauh lebih panjang dari yang lain tidak punya kawan sepanjang itu: ambil yang paling mendekati, supaya pilihannya tetap lengkap
  return ambil(dekat.length >= n ? dekat : lain.sort((a, b) => beda(a) - beda(b)).slice(0, n * 2), n * 6)
    .filter((x, i, o) => o.findIndex(y => y.a === x.a) === i).sort((a, b) => sama(b, s) - sama(a, s)).slice(0, n);   // dua kalimat bisa berterjemahan sama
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
/** dengar dialog atau monolog, lalu pertanyaannya → pilih jawabannya. Pertanyaannya tidak ditulis di layar, seperti di ujian resminya. */
export function soalCakap(d: Cakap): SoalPilih {
  const { isi, kunci } = susunPilih(d.o[d.b], d.o.filter((_, i) => i !== d.b));
  return { j: 'pilih', b: 'dengar', perintah: 'Dengar, lalu jawab', suara: { cakap: d }, isi: isi.map(x => ({ h: x.h })), kunci, ref: [] };
}
/** baca kalimat → pilih artinya */
export function soalBacaArti(s: Kalimat, k: readonly Kalimat[], peta: Map<string, Kata>, n: number): SoalPilih {
  const { isi, kunci } = susunPilih(s, miripPanjang(s, k, n - 1));
  return { j: 'pilih', b: 'baca', perintah: 'Pilih arti yang tepat', teks: s.t, isi: isi.map(x => ({ t: x.a })), kunci, ref: acuan(s, peta), bahas: { t: s.t, a: s.a } };
}
/** Pasangan kata bersebelahan yang pernah muncul di materi: pengecoh yang cocok dengan tetangganya berarti mungkin sah juga. */
const tetangga = new WeakMap<Bahan, Set<string>>();
function sebelahan(b: Bahan) {
  let m = tetangga.get(b);
  if (!m) {
    m = new Set();
    for (const t of [...b.kalimat.map(x => x.t), ...b.cerita.flatMap(c => c.k.map(x => x.t)), ...b.pola.flatMap(p => p.contoh.map(x => x.t))]) for (let i = 1; i < t.length; i++) if (t[i].p && t[i - 1].p) m.add(`${t[i - 1].h}|${t[i].h}`);
    tetangga.set(b, m);
  }
  return m;
}
const kataTugas = (k: Kata) => /partikel|kata bantu bilangan|kata depan|kata sambung/.test(k.k);
/**
 * Isi rumpang: null bila tidak ada kata yang cocok atau pengecohnya tidak cukup aman.
 * Arti kalimatnya selalu ditampilkan, jadi hanya kata yang sesuai arti itu yang benar. Pengecoh dibuang bila semakna dengan kuncinya,
 * maknanya disebut di arti kalimat, pernah muncul di sebelah kata yang sama, atau sama-sama kata tugas (artinya tidak terlihat di terjemahan).
 */
export function soalRumpang(s: Kalimat, b: Bahan, peta: Map<string, Kata>, n: number): SoalPilih | null {
  const calon = s.t.map((t, i) => [peta.get(t.h), i] as const).filter(([k]) => k && !k.k.includes('ganti'));
  if (!calon.length || s.t.filter(t => t.p).length < 4) return null;
  const mx = Math.max(...calon.map(([k]) => k!.l));
  const [k, i] = satu(calon.filter(([x]) => x!.l === mx)) as readonly [Kata, number];
  const ada = new Set(s.t.map(t => t.h)), m = sebelahan(b), arti = ` ${s.a.toLowerCase().replace(/[^\p{L}\s-]/gu, ' ')} `;
  const kiri = s.t[i - 1]?.p ? s.t[i - 1].h : '', kanan = s.t[i + 1]?.p ? s.t[i + 1].h : '';
  const aman = b.kata.filter(x => !ada.has(x.h) && !(kataTugas(k) && kataTugas(x))
    && !(kiri && m.has(`${kiri}|${x.h}`)) && !(kanan && m.has(`${x.h}|${kanan}`))
    && !makna(x.a).some(y => y.length > 2 && arti.includes(` ${y} `)));
  const lain = pengecoh(k, aman, n - 1);
  if (lain.length < n - 1) return null;
  const { isi, kunci } = susunPilih(k, lain);
  return { j: 'pilih', b: 'baca', perintah: 'Kata mana yang mengisi kotak kosong?', teks: s.t, kosong: i, tanya: s.a, isi: isi.map(x => ({ h: x.h })), kunci, dua: n === 4, ref: [k], bahas: { t: s.t, a: s.a } };
}
/** Keterangan waktu dan kemungkinan boleh di depan atau sesudah subjek. */
const WAKTU = new Set(['今天', '明天', '昨天', '后天', '前天', '现在', '每天', '早上', '晚上', '上午', '下午', '中午', '今年', '去年', '明年', '周末', '最近', '平时', '以前', '以后', '刚才', '有时候', '可能', '也许', '其实']);
const SUBJEK = new Set(['我', '你', '您', '他', '她', '它', '我们', '你们', '他们', '她们', '它们', '咱们', '大家', '自己']);
export function susunanSah(p: readonly string[]): string[] {
  const [a, b, ...sisa] = p, geser = sisa.length > 0 && ((WAKTU.has(a) && SUBJEK.has(b)) || (SUBJEK.has(a) && WAKTU.has(b)));
  return geser ? [p.join(''), [b, a, ...sisa].join('')] : [p.join('')];
}
/** susun potongan menjadi kalimat */
export function soalSusun(s: Pick<Kalimat, 't' | 'a'>, peta: Map<string, Kata>): SoalSusun {
  const p = s.t.filter(t => HAN.test(t.h) || t.p).map(t => t.h);
  let potong = acak(p); for (let i = 0; i < 6 && potong.join('') === p.join(''); i++) potong = acak(p);
  return { j: 'susun', b: 'tulis', perintah: 'Susun menjadi kalimat', tanya: s.a, potong, benar: p.join(''), juga: susunanSah(p).slice(1), ref: acuan(s, peta), bahas: { t: s.t, a: s.a } };
}
/** tulis tangan satu aksara yang hilang; pinyinnya diberikan (seperti bagian menulis HSK 2-3) */
export function soalTulis(s: Kalimat, peta: Map<string, Kata>, maksL: number): SoalTulis | null {
  const c = s.t.map((t, i) => [peta.get(t.h), i] as const).filter(([k]) => k && k.l <= maksL && hanSaja(k.h).length === k.h.length);
  if (!c.length) return null;
  const [k, i] = satu(c) as readonly [Kata, number]; const ke = Math.floor(Math.random() * k.h.length), aksara = k.h[ke];
  const bunyi = (x: Kata, j: number) => tanpaNada(pecahPinyin(x.p, x.h.length)[j] ?? '');
  // pilihan untuk yang tidak bisa menggambar: aksara lain yang bunyinya berbeda, supaya pinyinnya tetap menentukan
  const lain = [...new Set(ambil([...peta.values()].filter(x => x.l <= maksL && !x.h.includes(aksara)), 24).flatMap(x => hanSaja(x.h).filter((_, j) => bunyi(x, j) !== bunyi(k, ke))))].slice(0, 3);
  return { j: 'tulis', b: 'tulis', perintah: 'Tulis aksara yang hilang', kata: k, ke, aksara, pinyin: pecahPinyin(k.p, k.h.length)[ke] ?? k.p, lain, teks: s.t, kosong: i, ref: [k], bahas: { t: s.t, a: s.a } };
}
