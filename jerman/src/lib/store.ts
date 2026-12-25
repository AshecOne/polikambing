import { useSyncExternalStore } from 'preact/compat'
import type { GameId, Level } from './types'

/** Cara sebuah kata diingat: a cat balok · i tulis dari ingatan · p bentuk jamak · k dipakai di dalam kalimat */
export type Cara = 'a' | 'i' | 'p' | 'k'
/** Balok: 0 belum dicat · 1 dicat (pernah benar) · 2..5 kuat (kotak Leitner naik di hari lain). g = cara-cara kata ini pernah diingat. */
export interface Brick { b: number; due: number; seen: string; g?: string }
export interface Save {
  v: 1
  bricks: Record<string, Brick>                 // "a1-1/Haus"
  done: Record<string, Partial<Record<GameId | 'regel', number>>> // unit → permainan → nilai terbaik 0..1
  exam: Partial<Record<Level, { score: number; at: number; by: Record<string, number>; todo: string[] }>>
  notes: Record<string, string>                 // tulisan bebas per unit
  last: string | null
  mulai?: { l: Level; at: number; n: number }    // tes penempatan: level saran dan jumlah soalnya (0 = dilewati)
  level: Level
  mute: boolean; quiet: boolean; slow: boolean  // bunyi balok, mode tanpa suara, audio lambat
}
const KEY = 'baukasten.v1'
const fresh = (): Save => ({ v: 1, bricks: {}, done: {}, exam: {}, notes: {}, last: null, level: 'a1', mute: false, quiet: false, slow: false })

let s: Save = fresh()
try { const r = localStorage.getItem(KEY); if (r) s = { ...s, ...JSON.parse(r) } } catch { /* penyimpanan diblokir: jalan tanpa simpan */ }

const subs = new Set<() => void>()
export const get = () => s
export function patch(fn: (d: Save) => void) {
  const d = structuredClone(s); fn(d); s = d
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* idem */ }
  subs.forEach(f => f())
}
export const useSave = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), get)

const DAY = 864e5, STEP = [0, 1, 3, 7, 16, 40]
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` }
/** Simpanan lama belum mencatat cara mengingat, tetapi bisa disimpulkan: tingkat 3 ke atas hanya tercapai lewat tulis dari ingatan. */
export const caraOf = (b?: Brick) => b?.g ?? (!b?.b ? '' : b.b >= 3 ? 'ai' : 'a')
export const KOKOH = 4
export const kuatOf = (b?: Brick) => ['belum dicat', 'baru dicat', 'mulai kering', 'kering', 'kokoh', 'sangat kokoh'][b?.b ?? 0]
/** Naik satu tingkat paling banyak sekali per hari. Kokoh perlu dua cara mengingat yang berbeda. Kalimat hanya menguatkan balok
 * yang sudah tercat, sampai "kering": menyusun kalimat belum membuktikan gendernya diingat. Begitu juga bentuk jamak. */
function naik(d: Save, key: string, g: Cara) {
  const old = d.bricks[key]
  if (!old?.b && (g === 'k' || g === 'p')) return
  const b = old ?? { b: 0, due: 0, seen: '' }, cara = caraOf(b), semua = cara.includes(g) ? cara : cara + g
  const top = g !== 'k' && semua.length > 1 ? 5 : KOKOH - 1, giliran = !b.b || (b.seen !== today() && b.due <= Date.now())
  b.g = semua
  if (giliran && b.b < top) b.b++
  else if (g === 'k' || (g === 'p' && !giliran)) { d.bricks[key] = b; return }
  b.due = Date.now() + STEP[b.b] * DAY; b.seen = today(); d.bricks[key] = b
}
/** Salah hanya menggeser jadwal, cat tidak pernah hilang. Lupa bentuk jamak tidak berarti lupa katanya. */
export function mark(key: string, ok: boolean, g: Cara = 'a') {
  patch(d => {
    const b = d.bricks[key]
    if (ok) naik(d, key, g); else if (b?.b && g !== 'p') { b.b = Math.max(1, b.b - 1); b.due = Date.now() }
  })
}
/** Kata-kata yang ikut dipakai di soal yang dijawab benar. */
export function kuatkan(unit: string, kata: string[]) {
  const s0 = kata.map(w => `${unit}/${w}`).filter(k => s.bricks[k]?.b)
  if (s0.length) patch(d => s0.forEach(k => naik(d, k, 'k')))
}
export const dueKeys = (v: Save, scope = '') => Object.entries(v.bricks).filter(([k, b]) => k.startsWith(scope) && b.due <= Date.now()).sort((a, b) => a[1].b - b[1].b || a[1].due - b[1].due).map(([k]) => k)
export function finish(unit: string, g: GameId | 'regel', score: number) {
  patch(d => { const u = (d.done[unit] ??= {}); u[g] = Math.max(u[g] ?? 0, score); d.last = unit })
}
