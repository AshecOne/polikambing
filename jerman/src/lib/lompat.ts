import type { Soal } from '../screens/Cari'
import { isNoun } from './gender'
import { sidik } from './sesi'
import type { LangkahId, Unit, Word } from './types'

/* Tes gedung (satu gedung) dan tes lompat (beberapa gedung). Tanpa tampilan. Soalnya tersebar rata dari gedung yang paling awal,
   jadi berhenti di tengah pun tetap mengatakan sampai mana kemampuannya. */
export type SoalTes = Soal | { j: 'artikel'; unit: string; item: Word }
/** `ke` = letak gedungnya di daftar bahan. */
export interface ButirTes { s: SoalTes; ke: number }

export const SATU = 10
const PER_GEDUNG = 4, SEDIKIT = 12, BANYAK = 24, AWALAN = 5
/** Tiga meleset berturut-turut: sisanya sudah jelas belum dipelajari. Tidak berlaku untuk tes satu gedung. */
export const BERUNTUN = 3
export const jumlahSoal = (gedung: number) => (gedung === 1 ? SATU : Math.min(BANYAK, Math.max(SEDIKIT, gedung * PER_GEDUNG)))
/** Lulus mulai 80%. */
export const syarat = (dari: number) => Math.ceil((dari * 4) / 5)

/** Acak yang bisa diulang, supaya tes yang terpotong kembali ke soal yang sama. */
function pengocok(benih: number, kunci: string) {
  let s = (benih ^ parseInt(sidik(kunci), 36)) >>> 0
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return <T>(a: readonly T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
}

const POLA = ['kata', 'artikel', 'bentuk', 'susun', 'dengar'] as const
/** sunyi = mulai soal ke berapa pemain tidak bisa mendengar; soal mendengar sejak itu diganti soal bentuk kata. */
export function susunTes(us: Unit[], benih: number, sunyi: number | null): ButirTes[] {
  const n = jumlahSoal(us.length), semua = us.flatMap(u => u.words)
  const kolam = us.map(u => {
    const kocok = pengocok(benih, u.id), dulu = <T>(a: readonly T[], cocok: (x: T) => boolean) => { const b = kocok(a); return [...b.filter(cocok), ...b.filter(x => !cocok(x))] }
    // Soal arti menampilkan artikelnya, jadi kata yang ditanya artikelnya tidak boleh ditanya artinya juga
    const artikel = kocok(u.words.filter(w => 'mfn'.includes(w.k))).slice(0, 4)
    return {
      artikel, kata: dulu(u.words.filter(w => !artikel.includes(w)), w => w.k !== 'x'),
      bentuk: dulu(u.endung, x => x.slots.length === 1 && x.slots[0].opts.length > 2),
      susun: dulu(u.satz, x => x.chunks.length > 3 && x.chunks.length < 7),
      dengar: dulu(u.hoeren, x => { const k = x.de.split(' ').length; return k > 3 && k < 9 }),
    }
  })
  const arti = (item: Word): string[] => {
    const inti = (t: string): string[] => t.toLowerCase().match(/\p{L}{3,}/gu) ?? [], kocok = pengocok(benih, item.de)
    const lain = kocok(semua.filter(w => isNoun(w.k) === isNoun(item.k) && w.id !== item.id && !inti(w.id).some(x => inti(item.id).includes(x)))).map(w => w.id)
    return kocok([item.id, ...[...new Set(lain)].slice(0, 3)])
  }
  const ambil = (b: number, j: SoalTes['j']): SoalTes => {
    const k = kolam[b], unit = us[b].id
    if (j === 'artikel' && k.artikel.length) return { j, unit, item: k.artikel.shift()! }
    if (j === 'bentuk' && k.bentuk.length) return { j, unit, item: k.bentuk.shift()! }
    if (j === 'susun' && k.susun.length) return { j, unit, item: k.susun.shift()! }
    if (j === 'dengar' && k.dengar.length) return { j, unit, item: k.dengar.shift()! }
    const item = k.kata.shift() ?? us[b].words[0]; return { j: 'kata', unit, item, opsi: arti(item) }
  }
  const o = Array.from({ length: n }, (_, q): ButirTes => { const ke = Math.floor(((q + 0.5) * us.length) / n); return { ke, s: ambil(ke, POLA[q % POLA.length]) } })
  return sunyi === null ? o : o.map((x, q) => (q >= sunyi && x.s.j === 'dengar' ? { ke: x.ke, s: ambil(x.ke, 'bentuk') } : x))
}

/**
 * Berapa gedung, dihitung dari yang paling awal, yang sudah terbukti dikuasai. Soal yang tidak sempat dijawab dihitung meleset.
 * 80% dari semua soal = semuanya. Kurang dari itu: awalan terpanjang (minimal lima soal, ditutup jawaban tepat) yang masih 80%.
 * Gedung yang soalnya baru sebagian masuk awalan itu belum dihitung.
 */
export function nilaiTes(butir: readonly { ke: number }[], ok: readonly boolean[], gedung: number): number {
  const n = butir.length, cukup = (m: number) => ok.slice(0, m).filter(Boolean).length >= syarat(m)
  if (cukup(n)) return gedung
  for (let m = n - 1; m >= AWALAN; m--) if (ok[m - 1] && cukup(m)) return butir[m].ke !== butir[m - 1].ke ? butir[m].ke : butir[m - 1].ke
  return 0
}

/** Langkah yang melatih jenis soal ini. */
export const LATIH: Record<SoalTes['j'], LangkahId> = { kata: 'kenal', artikel: 'artikel', bentuk: 'endung', susun: 'satz', dengar: 'hoeren' }
/** Langkah yang sebaiknya diulang, dari yang paling banyak meleset. */
export function saranUlang(salah: readonly SoalTes[]): { unit: string; g: LangkahId; n: number }[] {
  const o: { unit: string; g: LangkahId; n: number }[] = []
  for (const x of salah) { const g = LATIH[x.j], ada = o.find(y => y.unit === x.unit && y.g === g); if (ada) ada.n++; else o.push({ unit: x.unit, g, n: 1 }) }
  return o.sort((a, b) => b.n - a.n)
}
