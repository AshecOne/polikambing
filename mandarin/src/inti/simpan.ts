import { useEffect, useReducer } from 'preact/hooks';
import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs';
import { kartuSah, KUNCI, LACI, sah, tesSah } from '../ringkas';
import type { Jurus, Kata, Level, Lingkup } from './tipe';

/* Arti dijaga di peluang ingat 90%, dengan langkah belajar beberapa menit di awal.
   Bunyi dan tulisan 80% dan paling cepat besok: jaraknya jauh lebih longgar, supaya tiga jadwal tidak berarti tiga kali ulangan. */
const kedua = fsrs({ enable_fuzz: true, request_retention: 0.8, enable_short_term: false });
const f = { arti: fsrs({ enable_fuzz: true, request_retention: 0.9 }), bunyi: kedua, tulisan: kedua };

/** kartu ringkas: [jatuh tempo (menit epoch), stability, difficulty, reps, lapses, state, terakhir (menit), scheduled_days, learning_steps] */
export type Kartu = [number, number, number, number, number, number, number, number, number];
export interface HasilTes { w: number; l: Lingkup; m: string; n: number; maks: number; b: [string, number, number][]; s?: number }

/* ── Tiga keterampilan, tiga jadwal ──
   Mengenali arti, menangkap bunyi, dan menulis menguat sendiri-sendiri, jadi tiap keterampilan punya kartunya sendiri.
   Kartunya baru ada setelah keterampilan itu pernah dilatih, supaya jumlah ulangan tidak membengkak.
   `kartu` adalah laci arti. Simpanan lama (satu kartu per kata) masuk ke sana apa adanya. */
export type Terampil = 'arti' | 'bunyi' | 'tulisan';
export const TERAMPIL: readonly Terampil[] = ['arti', 'bunyi', 'tulisan'];
export const NAMA_TERAMPIL: Record<Terampil, string> = { arti: 'Arti', bunyi: 'Bunyi', tulisan: 'Tulisan' };
export const DARI_JURUS: Record<Jurus, Terampil> = {
  arti: 'arti', baca: 'arti', lima: 'arti', sisip: 'arti', jalur: 'arti',
  dengar: 'bunyi', nada: 'bunyi', embus: 'bunyi', dikte: 'bunyi',
  tulis: 'tulisan', rakit: 'tulisan',
};
type Laci = Record<number, Kartu>;
interface Isi {
  kartu: Laci; bunyi: Laci; tulisan: Laci;
  kenal: Record<number, 1>;            // kata yang artinya sudah dikenalkan di Belajar, atau terbukti dikenal lewat tes lompat
  bab: Record<string, 1 | 2>;          // bab, pola, cerita: 1 = tuntas, 2 = dilewati karena lulus tes lompat
  tutor: Record<string, 1>;            // peragaan yang sudah pernah dilihat
  jurus: Partial<Record<Jurus, [number, number]>>;
  rekor: Record<string, number>;
  tes: HasilTes[];
  /** `buka` = level tertinggi yang boleh dimulai. Naik kalau level sebelumnya selesai atau tesnya lulus. */
  atur: { suara: boolean; lingkup: Lingkup; buka: Level; pinyin: boolean; laju: number; kontras: boolean };
}
const kosong = (): Isi => ({ kartu: {}, bunyi: {}, tulisan: {}, kenal: {}, bab: {}, tutor: {}, jurus: {}, rekor: {}, tes: [], atur: { suara: true, lingkup: 1, buka: 1, pinyin: true, laju: 1, kontras: false } });

/** Nomor kata berurutan menurut level: 1 sampai 300 = HSK 1, dan seterusnya. */
const UJUNG = [300, 500, 1000, 2000, 3600, 5400];
export const LULUS = 0.6;
/** Simpanan dari sebelum level dikunci: yang sudah dipelajari, disarankan tes penempatan, atau lulus tesnya tetap terbuka. */
function bukaLama(h: Isi): Level {
  const n = UJUNG.map((u, i) => Object.keys(h.kenal).filter(k => +k <= u && +k > (UJUNG[i - 1] ?? 0)).length);
  return Math.min(6, Math.max(1, n.map(x => x >= 5).lastIndexOf(true) + 1, ...h.tes.map(t => t.s ?? (t.l && t.n >= LULUS * t.maks ? t.l + 1 : 1)))) as Level;
}
/** Simpanan apa pun (lama, baru, atau rusak sebagian) menjadi bentuk sekarang. Yang utuh dipertahankan, yang rusak dilewati. */
export function lengkapi(o: any): Isi {
  const k = kosong(), obj = (x: any) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  if (!o || typeof o !== 'object') return k;
  const h: Isi = { ...k, ...o, bab: { ...obj(o.bab) }, tutor: { ...obj(o.tutor) }, atur: { ...k.atur, ...obj(o.atur) } };
  for (const l of LACI) h[l] = Object.fromEntries(Object.entries(obj(o[l])).filter(([i, x]) => kartuSah(i, x))) as Laci;
  h.kenal = o.kenal ? { ...obj(o.kenal) } : Object.fromEntries(Object.keys(h.kartu).map(i => [i, 1])) as Isi['kenal'];   // simpanan lama belum membedakannya: semua yang pernah dilatih artinya dianggap sudah dikenalkan
  h.jurus = Object.fromEntries(Object.entries(obj(o.jurus)).filter(([, x]) => Array.isArray(x) && x.length === 2 && x.every(n => typeof n === 'number' && isFinite(n))));
  h.rekor = Object.fromEntries(Object.entries(obj(o.rekor)).filter(([, x]) => typeof x === 'number')) as Isi['rekor'];
  h.tes = Array.isArray(o.tes) ? o.tes.filter(tesSah) : [];
  if (![0, 1, 2, 3, 4, 5, 6].includes(h.atur.lingkup)) h.atur.lingkup = 1;
  if (![1, 2, 3, 4, 5, 6].includes(obj(o.atur).buka)) h.atur.buka = bukaLama(h);
  return h;
}

let isi: Isi = kosong();
try {
  const s = localStorage.getItem(KUNCI);
  if (s) {
    let o: unknown = null; try { o = JSON.parse(s); } catch { /* dicatat di bawah */ }
    if (!sah(o)) localStorage.setItem(`${KUNCI}:rusak`, s);   // sisihkan aslinya sebelum tertimpa
    isi = lengkapi(o);
  }
} catch { /* penyimpanan tidak tersedia: jalan terus tanpa ingatan */ }

const dengar = new Set<() => void>();
let tulisT = 0, beku = false;
function berubah() {
  dengar.forEach(d => d());
  clearTimeout(tulisT);
  tulisT = window.setTimeout(simpanKini, 250);
}
/** Tulis sekarang juga. Panggil sebelum membaca simpanan langsung dari penyimpanan (mis. membuat cadangan). */
export function simpanKini() { if (beku) return; clearTimeout(tulisT); try { localStorage.setItem(KUNCI, JSON.stringify(isi)); } catch { /* abaikan */ } }
/** Simpanan di penyimpanan baru diganti dari luar (cadangan dipulihkan): berhenti menulis yang di ingatan, lalu buka ulang halaman. */
export function muatUlang() { beku = true; clearTimeout(tulisT); location.reload(); }
addEventListener('pagehide', simpanKini);
document.addEventListener('visibilitychange', () => { if (document.hidden) simpanKini(); });   // aplikasi HP bisa ditutup tanpa pagehide
/* Tab lain menulis (mis. cadangan dipulihkan di halaman depan): ikuti yang terbaru, jangan menimpanya. */
addEventListener('storage', e => {
  if (e.key !== KUNCI || beku) return;
  try { isi = lengkapi(JSON.parse(e.newValue ?? 'null')); clearTimeout(tulisT); dengar.forEach(d => d()); } catch { /* abaikan */ }
});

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
const laci = (t: Terampil): Laci => (t === 'arti' ? isi.kartu : isi[t]);
/** Kartu satu keterampilan; tanpa `t` = arti. */
export const kartuDari = (i: number, t: Terampil = 'arti'): Kartu | undefined => laci(t)[i];
/** Keterampilan kata ini yang sudah pernah dilatih. */
export const terlatih = (i: number): Terampil[] => TERAMPIL.filter(t => laci(t)[i]);

/** Pernah dilatih dalam keterampilan apa pun, termasuk ditebak di permainan. Untuk memilih soal, bukan untuk mengukur kemajuan. */
export const pernah = (i: number) => TERAMPIL.some(t => laci(t)[i]);

/** Kuat = 14 hari sesudah ulangan terakhir, peluang masih ingat diperkirakan 90% atau lebih (`stability` di FSRS). Dari nol dan selalu tepat waktu: hari ke-13, pada jawaban tepat keempat. */
export const KUAT = 14;
/** Kelipatan `stability` sampai peluang ingatnya turun ke 80%. Lewat dari itu kata yang dulu kuat tidak lagi dihitung kuat, sampai diulang. */
const LUNTUR = kedua.interval_modifier;
export const kuatKah = (k: Kartu | undefined, kini = Date.now()) => !!k && k[1] >= KUAT && kini / 60000 - k[6] <= k[1] * 1440 * LUNTUR;
/**
 * 0 = belum dikenal, 1 = sedang dihafal, 2 = kuat. Hanya mengikuti ARTI.
 * Menebak nada, menulis, atau sekali menjawab di permainan belum berarti kenal: katanya harus dikenalkan di Belajar, atau artinya sudah lulus langkah hafalan pertama (state 2).
 */
export function tinta(i: number): 0 | 1 | 2 {
  const a = isi.kartu[i];
  if (!a || !(isi.kenal[i] || a[5] >= 2)) return 0;
  return kuatKah(a) ? 2 : 1;
}
const tempo = (k: Kartu | undefined, kini: number) => !!k && k[0] * 60000 <= kini;
/** Ada keterampilan yang perlu diulang; dengan `t`, hanya keterampilan itu. */
export const jatuhTempo = (i: number, kini = Date.now(), t?: Terampil) => t ? tempo(laci(t)[i], kini) : TERAMPIL.some(x => tempo(laci(x)[i], kini));
/** Kapan kata ini perlu ditanya lagi (menit epoch): yang paling awal dari semua keterampilannya. */
export const tempoAwal = (i: number) => Math.min(...TERAMPIL.map(t => laci(t)[i]?.[0] ?? Infinity));
/** Semua kata yang pernah dilatih, keterampilan apa pun. */
export const nomorPunya = () => [...new Set(TERAMPIL.flatMap(t => Object.keys(laci(t))))].map(Number);
export const nomorTempo = (kini = Date.now()) => nomorPunya().filter(i => jatuhTempo(i, kini)).sort((a, b) => tempoAwal(a) - tempoAwal(b));
/** Keterampilan yang paling mungkin sudah terlupa di antara yang jatuh tempo; tanpa yang jatuh tempo, yang paling rapuh. */
export function terlemah(i: number, kini = Date.now()): Terampil {
  const ada = terlatih(i), t = ada.filter(x => jatuhTempo(i, kini, x)), m = kini / 60000;
  const lupa = (x: Terampil) => { const k = laci(x)[i]; return (m - k[6]) / Math.max(k[1], 0.01); };
  return t.length ? t.reduce((a, b) => (lupa(b) > lupa(a) ? b : a)) : ada.length ? ada.reduce((a, b) => (laci(b)[i][1] < laci(a)[i][1] ? b : a)) : 'arti';
}

/** `awal` = boleh dihitung walau belum jatuh tempo (FSRS memberi tambahan yang lebih kecil untuk ulangan yang terlalu cepat). */
function jadwalkan(t: Terampil, i: number, benar: boolean, mudah = false, awal = false) {
  const l = laci(t), lama = l[i];
  if (lama && benar && !awal && !jatuhTempo(i, Date.now(), t)) return;
  l[i] = ke(f[t].next(lama ? dari(lama) : createEmptyCard(), new Date(), benar ? (mudah ? Rating.Easy : Rating.Good) : Rating.Again).card);
}
const hitung = (j: Jurus, benar: boolean) => { (isi.jurus[j] ??= [0, 0])[benar ? 0 : 1]++; };
/** Sudah lewat 70% jarak ulangnya: jawaban benar dari keterampilan lain boleh melunasinya. */
const hampir = (k: Kartu | undefined) => !!k && Date.now() / 60000 >= k[6] + (k[0] - k[6]) * 0.7;
/**
 * Catat satu jawaban. Dipanggil oleh semua latihan dan permainan; jurusnya menentukan keterampilan mana yang dijadwalkan.
 * Benar sebelum jatuh tempo tidak memperpanjang jarak ulang (supaya tidak menggelembung); salah selalu menjadwalkan ulang.
 */
export function catat(kata: Kata | number, benar: boolean, jurus: Jurus, mudah = false) {
  const i = typeof kata === 'number' ? kata : kata.i;
  hitung(jurus, benar); jadwalkan(DARI_JURUS[jurus], i, benar, mudah);
  // Menulis dari ingatan ikut menguatkan arti (bukan bunyi).
  if (benar && jurus === 'tulis' && hampir(isi.kartu[i])) jadwalkan('arti', i, true, false, true);
  berubah();
}
/**
 * Dengar lalu pilih artinya: benar membuktikan bunyi dan arti sekaligus, jadi satu soal melunasi dua jadwal.
 * `ulangan` = ditanya oleh sesi Ulang (bukan latihan bebas), jadi bunyinya boleh maju walau belum jatuh tempo.
 */
export function catatDengarArti(i: number, benar: boolean, ulangan = false) {
  if (benar && (!isi.kartu[i] || hampir(isi.kartu[i]))) jadwalkan('arti', i, true, false, true);
  hitung('dengar', benar); jadwalkan('bunyi', i, benar, false, ulangan);
  berubah();
}
/** Jawaban di pelajaran kata baru: katanya baru saja diperlihatkan, jadi yang dijadwalkan artinya dulu, apa pun bentuk soalnya. */
export function catatPelajaran(i: number, benar: boolean, jurus: Jurus) { isi.kenal[i] = 1; hitung(jurus, benar); jadwalkan('arti', i, benar); berubah(); }
/** Jawaban di tes lompat. Tepat tanpa pernah belajar di sini = memang sudah dikenal, jadi jarak ulang pertamanya langsung panjang. Yang meleset tidak dicatat: nanti dikenalkan di Belajar. */
export function catatLompat(i: number, benar: boolean) { if (!benar) return; isi.kenal[i] = 1; hitung('arti', true); jadwalkan('arti', i, true, !isi.kartu[i]); berubah(); }
/** Satu kata cukup ditanya sekali sehari: keterampilan lain yang juga jatuh tempo pindah ke besok pagi. Kekuatan ingatannya tidak diubah. */
export function geser(i: number, sudah: Terampil) {
  const b = new Date(); b.setDate(b.getDate() + 1); b.setHours(4, 0, 0, 0);
  let ada = false;
  for (const t of TERAMPIL) if (t !== sudah && jatuhTempo(i, Date.now(), t)) { laci(t)[i][0] = menit(b); ada = true; }
  if (ada) berubah();
}
/** Catat latihan yang tidak terikat ke satu kata (mis. susunan kalimat). */
export function catatJurus(jurus: Jurus, benar: boolean) { hitung(jurus, benar); berubah(); }
export function tuntas(id: string) { if (isi.bab[id] !== 1) { isi.bab[id] = 1; berubah(); } }
/** Lulus tes lompat: bagian-bagian ini boleh dilewati. Yang sudah tuntas tidak berubah. */
export function lewati(ids: readonly string[]) { for (const id of ids) isi.bab[id] ??= 2; berubah(); }
/** Tuntas atau dilewati: jalurnya boleh maju melewati bagian ini. */
export const sudah = (id: string) => !!isi.bab[id];
export const dilewati = (id: string) => isi.bab[id] === 2;
/** Peragaan: ditampilkan sendiri sekali, sesudah itu hanya kalau diminta. */
export const sudahTutor = (id: string) => !!isi.tutor[id];
export function tandaiTutor(id: string) { if (!isi.tutor[id]) { isi.tutor[id] = 1; berubah(); } }
/** Simpan rekor; true bila skor ini rekor baru. */
export function rekor(id: string, skor: number): boolean {
  if (skor <= (isi.rekor[id] ?? 0)) return false;
  isi.rekor[id] = skor; berubah(); return true;
}
export function simpanTes(h: HasilTes) { isi.tes = [h, ...isi.tes].slice(0, 60); berubah(); }
export function atur(a: Partial<Isi['atur']>) { isi.atur = { ...isi.atur, ...a }; berubah(); }
/** Level ini, dan semua di bawahnya, boleh dimulai. true = baru saja terbuka. */
export function bukaLevel(l: number): boolean { const x = Math.min(6, l) as Level; if (x <= isi.atur.buka) return false; atur({ buka: x }); return true; }
/** Kosongkan progres. Pilihan tampilan (kontras, bunyi) dibiarkan. */
export function hapusSemua() { const a = isi.atur; isi = { ...kosong(), atur: { ...a, lingkup: 1, buka: 1 } }; berubah(); }
