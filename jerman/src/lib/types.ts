/** Skema materi. Satu file JSON per unit di content/<level>-<n>.json */
export type Level = 'a1' | 'a2' | 'b1' | 'b2' | 'c1' | 'c2'
export const LEVELS: Level[] = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']

/** m=der f=die n=das p=jamak v=kata kerja (bagian berkonjugasi/verba) x=lainnya */
export type Kind = 'm' | 'f' | 'n' | 'p' | 'v' | 'x'

/** Rujukan sumber: "tatoeba:123", "wikt:Haus", "enwikt:Alleskönner", atau kunci di sources.json ("ref:klexikon-brot") */
export type Src = string

export interface Word { de: string; k: Kind; id: string; pl?: string; note?: string; src: Src }

export interface Chunk { t: string; k: Kind }

export interface Rule {
  title: string            // judul Jerman singkat
  say: string[]            // 2–4 kalimat Indonesia, tiap string satu langkah
  show: { de: string; id: string; hi: string[]; src: Src }[] // contoh; hi = potongan yang disorot
  table?: { head: string[]; rows: string[][] }
  trap: string             // jebakan khas penutur Indonesia
  refs: Src[]              // rujukan tata bahasa (min. 1)
  pasang?: (number | 'tabel')[][] // dari materi/aturan: untuk tiap langkah `say`, contoh `show` atau tabel yang ditunjukkan bersamanya
  kasus?: { salah: string; benar: string; id: string; kenapa: string; tanda: [salah: string, benar: string] } // `trap` sebagai pasangan salah dan benar
}

/** Rakit kalimat di rel. orders = semua urutan yang benar (indeks chunks); yang pertama = urutan sumber.
 * rail: v2 pernyataan & pertanyaan W, v1 ja/nein & perintah, vend = ada anak kalimat dengan verba di akhir */
export interface SatzItem { chunks: Chunk[]; end: string; orders: number[][]; id: string; rail: 'v2' | 'v1' | 'vend'; src: Src }
/** Gulungan di dalam kalimat. text memakai {0},{1}; opts[a] = jawaban */
export interface EndItem { text: string; slots: { opts: string[]; a: number; why: string }[]; id: string; src: Src }
/** Dengar lalu susun. extra = kata pengecoh yang mirip bunyi */
export interface HoerItem { de: string; id: string; extra: string[]; src: Src }
/** Percakapan. Giliran 'du' = pemain merakit jawaban */
export interface Turn { who: string; de: string; id: string; pick?: { de: string; why: string }[]; alt?: string[]; src?: Src } // who 'du' = pemain. pick = 2 jawaban keliru + reaksinya; tanpa pick = rakit kata demi kata; alt = urutan lain yang juga benar, ditulis sebagai kalimat lengkap
export interface Gespraech { title: string; place: string; with: string; formal: boolean; duAb?: number; turns: Turn[]; src: Src } // duAb = mulai giliran berindeks ini sapaannya berganti dari Sie ke du
/** Cari yang salah. wrong null = kalimat sudah benar */
export interface FehlerItem { de: string; wrong: string | null; right: string; why: string; id: string; src: Src }
/** Rangkai kata majemuk / awalan */
export interface WerkItem { parts: string[]; de: string; k: Kind; lit: string; id: string; extra: string[]; src: Src }
/** Baca: jawab dengan menunjuk kalimat bukti. ev = indeks kalimat (urut dari 0), -1 = tidak ada di teks */
export interface Lesen { title: string; paras: string[][]; gloss: Record<string, string>; qs: { q: string; id: string; ev: number; why: string }[]; src: Src; adapted?: boolean }
/** Tulis bebas, dibandingkan dengan daftar cek + contoh */
export interface Schreiben { task: string; points: string[]; model: string; src: Src }

export interface Unit {
  id: string; level: Level; n: number
  de: string; idn: string; goal: string
  words: Word[]            // tepat 16 = 16 balok gedung
  rule: Rule
  satz: SatzItem[]         // minimal 7. Kolam boleh lebih besar: tiap ronde mengambil sebagian (games/ronde.ts)
  endung: EndItem[]        // minimal 7
  hoeren: HoerItem[]       // minimal 5
  gespraech: Gespraech
  fehler: FehlerItem[]     // minimal 6
  werk: WerkItem[]         // minimal 6
  lesen: Lesen
  schreiben: Schreiben
}

/** Langkah di satu gedung selain permainannya: kenal = kenalan 16 kata, regel = aturan. Penutupnya tes gedung (lib/jalur.ts). */
export type LangkahId = GameId | 'regel' | 'kenal'
export type GameId = 'artikel' | 'jamak' | 'satz' | 'endung' | 'hoeren' | 'gespraech' | 'fehler' | 'werk' | 'lesen' | 'schreiben'

/** Tes level, mengikuti bentuk Goethe-Zertifikat */
export interface ExamItem { q: string; opts: string[]; a: number; unit?: string; why?: string }
export interface ExamPart { skill: 'lesen' | 'hoeren' | 'sprache'; title: string; instr: string; text?: string; audio?: { who?: string; de: string }[]; items: ExamItem[]; src: Src; asal?: 'utuh' | 'ringkas' | 'rangkai' } // asal = teksnya disalin utuh, dipersingkat, atau dirangkai dari sumbernya
export interface ExamOut { skill: 'schreiben' | 'sprechen'; title: string; task: string; points: string[]; model: string; src: Src }
export interface Exam { level: Level; minutes: number; pass: number; format: string; parts: ExamPart[]; out: ExamOut[]; refs: Src[] }

export interface Source { title: string; url: string; lic: string; by?: string }
