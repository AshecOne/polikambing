import { loadIndex, loadUnit } from '../lib/content'
import { kataDi, jamakOf } from '../lib/kata'
import { ambil, buang, catatSoal, riwayat, sidik, simpan } from '../lib/sesi'
import { get, kuatkan } from '../lib/store'
import type { EndItem, FehlerItem, GameId, HoerItem, SatzItem, Unit, WerkItem, Word } from '../lib/types'
import { shuffle } from '../lib/util'

export type Task = { unit: string } & ({ g: 'artikel'; item: Word; pool: Word[] } | { g: 'ingat'; item: Word } | { g: 'jamak'; item: Word } | { g: 'satz'; item: SatzItem } | { g: 'endung'; item: EndItem } | { g: 'hoeren'; item: HoerItem } | { g: 'werk'; item: WerkItem } | { g: 'fehler'; item: FehlerItem })

/** Jumlah soal per ronde. Kolamnya boleh lebih besar; artikel selalu 16 kata, satu gedung penuh. */
export const PER_RONDE = { artikel: 16, jamak: 8, satz: 7, endung: 7, hoeren: 5, werk: 6, fehler: 6 }
type Kolam = keyof typeof PER_RONDE
const berkolam = (g: string): g is Kolam => g in PER_RONDE
export const kolamOf = (u: Unit, g: Kolam): Task['item'][] => (g === 'artikel' ? u.words : g === 'jamak' ? u.words.filter(jamakOf) : u[g])

const teksSoal = (t: Pick<Task, 'g' | 'item'>) => { const x = t.item as any; return t.g === 'satz' ? x.chunks.map((c: { t: string }) => c.t).join(' ') : t.g === 'endung' ? x.text : x.de as string }
const tugas = (u: Unit, g: Task['g'], item: Task['item']) => ({ unit: u.id, g, item, ...(g === 'artikel' ? { pool: u.words } : {}) }) as Task

/** Yang terakhir kali meleset dulu (paling banyak separuh ronde), lalu yang belum pernah muncul, lalu yang paling lama tidak muncul. */
export function pilih<T>(kolam: T[], n: number, kapan: (x: T) => number | undefined): T[] {
  if (kolam.length <= n) return [...kolam]
  const acak = shuffle(kolam), salah = acak.filter(x => (kapan(x) ?? 0) < 0), baru = acak.filter(x => kapan(x) === undefined)
  const lama = acak.filter(x => (kapan(x) ?? -1) >= 0).sort((a, b) => kapan(a)! - kapan(b)!), dulu = salah.splice(0, Math.max(1, Math.floor(n / 2)))
  return [...dulu, ...baru, ...salah, ...lama].slice(0, n)
}
/** Soal satu ronde. Rel kalimat dan radio tetap memakai urutan materi, dari yang mudah; yang lain diacak. */
export function tasksOf(u: Unit, g: GameId, n?: number): Task[] {
  if (!berkolam(g)) return []
  const kolam = kolamOf(u, g), r = riwayat(`${u.id}-${g}`), ambilan = pilih(kolam, n ?? PER_RONDE[g], item => r[sidik(teksSoal({ g, item }))])
  return (g === 'satz' || g === 'hoeren' ? ambilan.sort((a, b) => kolam.indexOf(a) - kolam.indexOf(b)) : shuffle(ambilan)).map(item => tugas(u, g, item))
}

/** Kalimat lengkap di balik sebuah soal, untuk mencari kata unit yang ikut dipakai. */
function kalimatOf(t: Task): string {
  switch (t.g) {
    case 'satz': return t.item.chunks.map(c => c.t).join(' ')
    case 'endung': return t.item.text.replace(/\{(\d)\}/g, (_, i) => t.item.slots[+i].opts[t.item.slots[+i].a])
    case 'fehler': return t.item.wrong ? t.item.de.replace(t.item.wrong, t.item.right) : t.item.de
    case 'hoeren': case 'werk': return t.item.de
    default: return ''
  }
}
/** Balok yang sudah tercat ikut menguat bila katanya dipakai di kalimat yang dijawab benar, dari gedung mana pun katanya berasal. */
export async function pakaiKata(teks: string) {
  if (!teks) return
  const ix = await loadIndex().catch(() => []), cat = get().bricks
  for (const u of ix) { const w = u.words.filter(x => cat[`${u.id}/${x.de}`]?.b); if (w.length) kuatkan(u.id, kataDi(teks, w).map(x => x.de)) }
}
/** Dicatat pada kemunculan pertama: ulangan di ronde yang sama tidak menghapus bahwa soal ini tadi meleset. */
export function catat(t: Task, first: boolean) {
  if (berkolam(t.g)) catatSoal(`${t.unit}-${t.g}`, sidik(teksSoal(t)), first)
  if (first) void pakaiKata(kalimatOf(t))
}

/* ---- ronde yang terpotong ---- */
/** q = antrean [nomor soal, sedang diulang]; cat = jumlah balok tercat saat ronde dimulai. */
export interface Awal { q: [number, number][]; miss: number[]; cat: number }
const refOf = (t: Task) => `${t.unit}|${t.g}|${sidik(teksSoal(t))}`
export const simpanRonde = (id: string, tasks: Task[], a: Awal) => simpan(id, { t: tasks.map(refOf), ...a })
/** Kembalikan ronde dengan soal dan urutan yang sama. null bila tidak ada, atau materinya sudah berubah. */
export async function lanjutkan(id: string, umur = 14): Promise<{ tasks: Task[]; awal: Awal } | null> {
  const s = ambil<Awal & { t: string[] }>(id)
  if (!s?.t?.length || !s.q?.length || Date.now() - s.at > umur * 864e5) return null
  const us = new Map(await Promise.all([...new Set(s.t.map(x => x.split('|')[0]))].map(async x => [x, await loadUnit(x)] as const)))
  const tasks = s.t.map(ref => { const [unit, g, k] = ref.split('|') as [string, Task['g'], string], u = us.get(unit)!, item = (g === 'ingat' ? u.words : berkolam(g) ? kolamOf(u, g) : []).find(x => sidik(teksSoal({ g, item: x })) === k); return item && tugas(u, g, item) })
  if (tasks.some(t => !t) || s.q.some(([i]) => !tasks[i])) { buang(id); return null }
  return { tasks: tasks as Task[], awal: { q: s.q, miss: s.miss ?? [], cat: s.cat ?? 0 } }
}
/** Permainan mana di unit ini yang masih terpotong. */
export const terpotong = (id: string) => !!ambil(id)
