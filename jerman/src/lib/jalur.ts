import { workOf } from '../games/meta'
import { get, LULUS, patch, type Save } from './store'
import { LEVELS, type LangkahId, type Level, type Word } from './types'

/* Aturan kunci, sama dengan ruang Mandarin. Semua boleh dilihat, tetapi hanya yang terbuka yang boleh dikerjakan.
   - Jalan (level) di bawah `buka` terbuka semua: sudah terbukti dikuasai.
   - Di jalan `buka`, gedung terbuka satu per satu, dan langkah di dalam gedung juga satu per satu.
   - Jalan di atas `buka` terkunci.
   Yang membuka: lulus tes gedung (gedung berikutnya), lulus tes lompat (sampai gedung tujuannya), delapan gedung lolos atau tes level lulus (jalan berikutnya), dan tes penempatan.
   Yang sudah pernah dikerjakan tidak pernah terkunci lagi. */
type Isi = { id: string; words: Word[] }
export const GEDUNG = 8
export const urut = (l: Level) => LEVELS.indexOf(l)
export const levelOf = (unit: string) => unit.slice(0, 2) as Level
export const nomorOf = (unit: string) => +unit.slice(3)
export const idOf = (l: Level, n: number) => `${l}-${n}`
export const NAMA_TES = 'Tes gedung'

export const jalanTerbuka = (s: Save, l: Level) => urut(l) <= urut(s.buka)
const pernah = (s: Save, unit: string) => !!s.done[unit] || Object.keys(s.bricks).some(k => k.startsWith(unit + '/'))
export const lolos = (s: Save, unit: string) => !!s.lolos[unit]
/** Bebas = levelnya sudah lewat, atau gedungnya sudah lolos: semua langkahnya boleh dibuka sesukanya. */
export const bebas = (s: Save, unit: string) => urut(levelOf(unit)) < urut(s.buka) || lolos(s, unit)
export function gedungTerbuka(s: Save, unit: string): boolean {
  const l = levelOf(unit), n = nomorOf(unit)
  if (bebas(s, unit) || pernah(s, unit)) return true
  return l === s.buka && (n === 1 || lolos(s, idOf(l, n - 1)))
}
/** Gedung yang sedang dikerjakan di jalan ini: yang pertama belum lolos. null = semuanya lolos, atau jalannya terkunci. */
export function gedungKini(s: Save, l: Level): string | null {
  if (!jalanTerbuka(s, l)) return null
  for (let n = 1; n <= GEDUNG; n++) if (!lolos(s, idOf(l, n))) return idOf(l, n)
  return null
}

/** Simpanan lama belum mengenal langkah "kenal": gedung yang sudah dikerjakan dianggap sudah kenalan. */
export const langkahSelesai = (s: Save, unit: string, g: LangkahId) => { const d = s.done[unit] ?? {}; return d[g] !== undefined || (g === 'kenal' && Object.keys(d).length > 0) }
/** Semua langkah selain "Tulis sendiri" selesai: tes gedungnya boleh diambil. */
export const siapTes = (s: Save, u: Isi) => workOf(u).every(w => w.id === 'schreiben' || langkahSelesai(s, u.id, w.id))
export function langkahTerbuka(s: Save, u: Isi, g: LangkahId): boolean {
  if (!gedungTerbuka(s, u.id)) return false
  if (bebas(s, u.id) || langkahSelesai(s, u.id, g)) return true
  const w = workOf(u), i = w.findIndex(x => x.id === g)
  return i >= 0 && w.slice(0, i).every(x => langkahSelesai(s, u.id, x.id))
}
export type Tujuan = { j: 'langkah'; id: LangkahId; name: string } | { j: 'tes' } | { j: 'beres' }
/** Satu hal yang sebaiknya dikerjakan sekarang di gedung ini: langkah pertama yang belum, lalu tes gedungnya. */
export function berikutnya(s: Save, u: Isi): Tujuan {
  const w = workOf(u).find(x => x.id !== 'schreiben' && !langkahSelesai(s, u.id, x.id))
  if (w && !lolos(s, u.id)) return { j: 'langkah', id: w.id, name: w.name }
  if (!lolos(s, u.id)) return { j: 'tes' }
  return w ? { j: 'langkah', id: w.id, name: w.name } : { j: 'beres' }
}
export const kemajuan = (s: Save, u: Isi) => { const w = workOf(u).filter(x => x.id !== 'schreiben'); return { n: w.filter(x => langkahSelesai(s, u.id, x.id)).length, dari: w.length } }

/** Buka jalan sampai level ini. Hanya naik, tidak pernah turun. true = memang ada yang baru terbuka. */
export function bukaJalan(l: Level): boolean {
  if (urut(l) <= urut(get().buka)) return false
  patch(d => { d.buka = l }); return true
}
/** Tandai gedung-gedung ini lolos. cara 1 = tes gedungnya sendiri, 2 = dilompati. Mengembalikan jalan yang ikut terbuka, kalau ada. */
export function loloskan(units: string[], cara: 1 | 2): Level | null {
  patch(d => units.forEach(u => { d.lolos[u] = cara === 1 ? 1 : d.lolos[u] ?? 2 }))
  const s = get(), i = urut(s.buka), penuh = Array.from({ length: GEDUNG }, (_, n) => idOf(s.buka, n + 1)).every(u => lolos(s, u))
  return penuh && LEVELS[i + 1] && bukaJalan(LEVELS[i + 1]) ? LEVELS[i + 1] : null
}
/** Panggil setelah nilai tes level disimpan. */
export function setelahTesLevel(l: Level, score: number): Level | null {
  const b = LEVELS[urut(l) + 1]
  return score >= LULUS && l === get().buka && b && bukaJalan(b) ? b : null
}
/** Tes lompat ke sebuah gedung: gedung mana saja yang harus dibuktikan dulu. Kosong = tidak perlu tes, atau terlalu jauh (pakai tes penempatan). */
export function bahanLompat(s: Save, tujuan: string): string[] {
  const l = levelOf(tujuan), n = nomorOf(tujuan), dari = l === s.buka ? l : urut(l) === urut(s.buka) + 1 && n === 1 ? s.buka : null
  if (!dari || lolos(s, tujuan)) return []
  return Array.from({ length: dari === l ? n - 1 : GEDUNG }, (_, i) => idOf(dari, i + 1)).filter(u => !lolos(s, u))
}
/** Pengguna baru: belum memilih mulai dari mana dan belum mengerjakan apa pun. */
export const masihBaru = (s: Save) => !s.mulai && !Object.keys(s.bricks).length && !Object.keys(s.done).length
