import { useEffect, useState } from 'preact/hooks'
import type { Exam, Level, Source, Unit } from './types'

const mem = new Map<string, Promise<any>>(), siap = new Map<string, any>()
function load<T>(f: string): Promise<T> {
  let p = mem.get(f)
  if (!p) {
    p = fetch(`./pack/${f}.json`).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json() })
    p.then(v => siap.set(f, v), () => mem.delete(f))
    mem.set(f, p)
  }
  return p
}
const part = <T>(id: string) => load<Record<string, T>>(id.slice(0, 2)).then(p => { if (!p[id]) throw new Error('belum ada'); return p[id] })
export const loadUnit = (id: string) => part<Unit>(id)
export const loadExam = (l: Level) => part<Exam>(`${l}-tes`)
/** Semua unit satu level yang sudah terunduh, tanpa menunggu. Kosong bila belum. */
export const unitsReady = (l: string): Unit[] => Object.entries((siap.get(l) ?? {}) as Record<string, Unit>).filter(([k]) => !k.endsWith('tes')).map(([, u]) => u)
/** Peta waktu suara per level: unit → kalimat → [mulai, lama] */
export const loadVoice = (l: string) => load<Record<string, Record<string, [number, number]>>>('suara-' + l)
export const loadSources = () => load<Record<string, Source>>('sources')
/** Ringkasan semua unit (judul + 16 kata) untuk kota & gudang kata. Semua berkas pack/ dibuat oleh alat/index.mjs */
export type Brief = Pick<Unit, 'id' | 'level' | 'n' | 'de' | 'idn' | 'goal' | 'words'>
export const loadIndex = () => load<Brief[]>('index')

/** [isi, galat, coba lagi] */
export function useLoad<T>(fn: () => Promise<T>, dep: unknown): [T | null, string | null, () => void] {
  const [s, set] = useState<[T | null, string | null]>([null, null]), [n, again] = useState(0)
  useEffect(() => { let on = true; set([null, null]); fn().then(v => on && set([v, null]), e => on && set([null, String(e.message || e)])); return () => { on = false } }, [dep, n])
  return [...s, () => again(n + 1)]
}

const LINK: [string, (k: string) => Source][] = [
  ['tatoeba:', k => ({ title: `Tatoeba #${k}`, url: `https://tatoeba.org/de/sentences/show/${k}`, lic: 'CC BY 2.0 FR' })],
  ['wikt:', k => ({ title: `Wiktionary: ${k}`, url: `https://de.wiktionary.org/wiki/${encodeURIComponent(k)}`, lic: 'CC BY-SA 4.0' })],
  ['enwikt:', k => ({ title: `Wiktionary (Inggris): ${k}`, url: `https://en.wiktionary.org/wiki/${encodeURIComponent(k)}#German`, lic: 'CC BY-SA 4.0' })],   // kata yang tidak punya halaman di Wiktionary Jerman
]
export function srcOf(s: string, table: Record<string, Source> | null): Source | null {
  for (const [p, fn] of LINK) if (s.startsWith(p)) return fn(s.slice(p.length))
  return table?.[s.replace(/^ref:/, '')] ?? null
}
