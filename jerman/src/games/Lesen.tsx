import { useState } from 'preact/hooks'
import type { Lesen as L } from '../lib/types'
import { Foot, From, useTry } from '../ui/bits'
import { say } from '../lib/audio'
import { Ear } from '../ui/icons'
import { pakaiKata } from './ronde'

/** Baca: jawabannya adalah kalimat bukti di dalam teks. */
export interface Posisi { q: number; good: number }
export function Lesen({ l, unit, awal, simpan, done }: { l: L; unit: string; awal?: Posisi | null; simpan: (p: Posisi) => void; done: (score: number) => void }) {
  const [q, setQ] = useState(awal?.q ?? -1), [good, setGood] = useState(awal?.good ?? 0)
  if (q < 0) return <><Text l={l} /><footer class="foot"><div class="note">Baca dulu sampai kira-kira paham. Tidak perlu tahu semua kata.</div><button class="btn inv" onClick={() => setQ(0)}>Ke pertanyaan</button></footer></>
  if (q >= l.qs.length) return <><Text l={l} /><footer class="foot fit"><div class="note"><b>Teks selesai.</b> {good} dari {l.qs.length} bukti ketemu di percobaan pertama.</div><button class="btn inv" onClick={() => done(good / l.qs.length)}>Selesai</button></footer></>
  return <Ask key={q} l={l} n={q} unit={unit} next={f => { setGood(good + +f); setQ(q + 1); simpan({ q: q + 1, good: good + +f }); if (f && l.qs[q].ev >= 0) void pakaiKata(l.paras.flat()[l.qs[q].ev]) }} />
}
function Text({ l, on, pick, right }: { l: L; on?: number | null; pick?: (i: number) => void; right?: number | null }) {
  let n = 0
  return <article class="sheet"><h2 lang="de">{l.title}</h2>
    {l.paras.map((p, i) => <p key={i} lang="de">{p.map(s => { const k = n++; return pick ? <><button type="button" key={k} class={'sent' + (on === k ? ' on' : '') + (right === k ? ' right' : '')} aria-pressed={on === k} onClick={() => pick(k)}>{s}</button>{' '}</> : <span key={k}>{s} </span> })}</p>)}
    <details open={!pick}><summary>Kamus kecil</summary><dl>{Object.entries(l.gloss).map(([a, b]) => <div key={a}><dt lang="de">{a}</dt><dd>{b}</dd></div>)}</dl></details>
    <From src={l.src} />{l.adapted && <small class="from"> Teks dirangkai atau disederhanakan dari sumbernya.</small>}
  </article>
}
function Ask({ l, n, unit, next }: { l: L; n: number; unit: string; next: (f: boolean) => void }) {
  const q = l.qs[n], [on, set] = useState<number | null>(null), t = useTry(next), all = l.paras.flat()
  return <>
    <Text l={l} on={on} pick={i => { if (!t.over) { set(i); t.edit() } }} right={t.over ? q.ev : null} />
    <Foot t={t} lead={<div class="q"><p><b lang="de">{q.q}</b>{q.id !== q.q && <span>{q.id}</span>}</p>{!t.over && <button class="none" aria-pressed={on === -1} onClick={() => { set(-1); t.edit() }}>Tidak disebut di teks</button>}</div>} can={on !== null} label="Ini buktinya" onCommit={() => t.commit(on === q.ev)} hint="Cari kalimat yang mengatakan hal yang sama dengan kata lain.">{q.why} {q.ev >= 0 && <button class="icon inline" aria-label="Dengarkan kalimat bukti" onClick={() => say(all[q.ev], unit)}><Ear /></button>}</Foot>
  </>
}
