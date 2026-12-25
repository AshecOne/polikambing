import { Fragment } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import type { Lesen as L } from '../lib/types'
import { Foot, From, Kaki, Papan, Say, useTry } from '../ui/bits'
import { hush } from '../lib/audio'
import { halus } from '../lib/util'
import { pakaiKata } from './ronde'

/** Baca teks: jawabannya adalah kalimat bukti di dalam teks. Di layar lebar teksnya di kiri dan pertanyaannya di kanan; di HP pertanyaannya menempel di bawah. */
export interface Posisi { q: number; good: number }
export function Lesen({ l, unit, awal, simpan, done }: { l: L; unit: string; awal?: Posisi | null; simpan: (p: Posisi) => void; done: (score: number) => void }) {
  const [q, setQ] = useState(awal?.q ?? -1), [good, setGood] = useState(awal?.good ?? 0), n = l.qs.length
  useEffect(() => { if (q >= 0) scrollTo({ top: 0 }) }, [q])
  if (q < 0) return <div class="duo"><Text l={l} perintah="Baca teksnya dulu" /><Kaki aksi={<button type="button" class="btn" onClick={() => setQ(0)}>Ke pertanyaan</button>}>Baca sampai kira-kira paham. Tidak perlu tahu semua kata.</Kaki></div>
  if (q >= n) return <div class="duo"><Text l={l} perintah="Teks selesai" /><Kaki ph="fit" judul="Semua terjawab" aksi={<button type="button" class="btn" onClick={() => done(good / n)}>Selesai</button>}>{good} dari {n} jawaban ketemu di percobaan pertama.</Kaki></div>
  return <Ask key={q} l={l} n={q} unit={unit} next={f => { hush(); setGood(good + +f); setQ(q + 1); simpan({ q: q + 1, good: good + +f }); if (f && l.qs[q].ev >= 0) void pakaiKata(l.paras.flat()[l.qs[q].ev]) }} />
}
/** Kalimatnya span, bukan tombol: tombol selalu menjadi kotak sendiri, sehingga paragrafnya terpotong-potong. */
function Text({ l, perintah, on, pick, right }: { l: L; perintah: string; on?: number | null; pick?: (i: number) => void; right?: number | null }) {
  let n = 0
  return <Papan perintah={perintah}><article class={`sheet${pick ? ' ketuk' : ''}`}><h3 lang="de">{l.title}</h3>
    {l.paras.map((p, i) => <div class="alinea" key={i} lang="de">{p.map(s => { const k = n++; return <Fragment key={k}>{pick ? <span role="button" tabIndex={0} class={'sent' + (on === k ? ' on' : '') + (right === k ? ' right' : '')} aria-pressed={on === k} onClick={() => pick(k)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k) } }}>{s}</span> : s}{' '}</Fragment> })}</div>)}
    <details open={!pick}><summary>Kamus kecil</summary><dl>{Object.entries(l.gloss).map(([a, b]) => <div key={a}><dt lang="de">{a}</dt><dd>{b}</dd></div>)}</dl></details>
    <p><From src={l.src} />{l.adapted && <small class="from"> Teks dirangkai atau disederhanakan dari sumbernya.</small>}</p>
  </article></Papan>
}
function Ask({ l, n, unit, next }: { l: L; n: number; unit: string; next: (f: boolean) => void }) {
  const q = l.qs[n], [on, set] = useState<number | null>(null), t = useTry(next), all = l.paras.flat()
  useEffect(() => { if (t.over) document.querySelector('.sent.right')?.scrollIntoView({ block: 'nearest', behavior: halus() }) }, [t.over])
  return <div class="duo">
    <Text l={l} perintah="Ketuk kalimat yang menjawab" on={on} pick={i => { if (!t.over) { set(i); t.edit() } }} right={t.over ? q.ev : null} />
    <Foot t={t} lead={<div class="q"><small>Pertanyaan {n + 1} dari {l.qs.length}</small><p><b lang="de">{q.q}</b>{q.id !== q.q && <span>{q.id}</span>}</p>{!t.over && <button type="button" class="none" aria-pressed={on === -1} onClick={() => { set(-1); t.edit() }}>Tidak disebut di teks</button>}</div>} can={on !== null} onCommit={() => t.commit(on === q.ev)} hint="Cari kalimat yang mengatakan hal yang sama dengan kata lain.">{q.why} {q.ev >= 0 && <Say de={all[q.ev]} unit={unit} />}</Foot>
  </div>
}
