import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { EndItem } from '../lib/types'
import { Foot, Say, useTry } from '../ui/bits'
import { say, sfx } from '../lib/audio'
import { shuffle, halus } from '../lib/util'
import type { PlayProps } from './Rail'

/** Gulungan: gulir vertikal di dalam kalimat, bisa juga dengan panah. Tidak ada tanda benar/salah selama digulir. */
function Reel({ opts, val, set, out, label }: { opts: string[]; val: number; set: (n: number) => void; out: Set<number>; label: string }) {
  const el = useRef<HTMLDivElement>(null), wait = useRef(0), H = 46, w = Math.max(...opts.map(o => o.length), 2)
  useEffect(() => { el.current?.scrollTo({ top: (val + 1) * H, behavior: halus() }) }, [val])
  useEffect(() => () => clearTimeout(wait.current), [])
  const move = (d: number) => { sfx('tap'); set(Math.min(opts.length - 1, Math.max(0, val + d))) }
  return <span class="reel" style={`--n:${w + 1.6}ch`}>
    <button type="button" class="up" aria-label="Sebelumnya" onClick={() => move(-1)} />
    <span class="win" ref={el} role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={val} aria-valuetext={opts[val] ?? 'kosong'}
      onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1) } }}
      onScroll={e => { const n = Math.round(e.currentTarget.scrollTop / H) - 1; clearTimeout(wait.current); wait.current = window.setTimeout(() => { if (n !== val && n >= 0) { sfx('tap'); set(n) } }, 90) }}>
      <i>?</i>{opts.map((o, i) => <i key={o} lang="de" class={out.has(i) ? 'out' : ''}>{o}</i>)}
    </span>
    <button type="button" class="down" aria-label="Berikutnya" onClick={() => move(1)} />
  </span>
}

export function Endung({ item, unit, done }: PlayProps<EndItem>) {
  const mix = useMemo(() => item.slots.map(s => shuffle(s.opts)), [item])
  const [v, set] = useState<number[]>(item.slots.map(() => -1)), [out, setOut] = useState<Set<number>[]>(item.slots.map(() => new Set()))
  const t = useTry(done), right = item.slots.map(s => s.opts[s.a])
  const fullText = item.text.replace(/\{(\d)\}/g, (_, i) => right[+i])
  const commit = () => { const ok = v.map((x, i) => mix[i][x] === right[i]); if (t.commit(ok.every(Boolean))) say(fullText, unit); else setOut(out.map((o, i) => (ok[i] ? o : new Set([...o, v[i]])))) }
  const wrong = item.slots.findIndex((_, i) => out[i].size)
  return <>
    <div class="ask"><p class="say-id">{item.id}</p></div>
    <p class="gapline" lang="de">{item.text.split(/(\{\d\})/).map((x, i) => { const m = x.match(/\{(\d)\}/); if (!m) return <span key={i}>{x}</span>; const n = +m[1]
      return t.over ? <b class="set" key={i}>{right[n]}</b> : <Reel key={i} opts={mix[n]} val={v[n]} out={out[n]} label={`Gulungan ${n + 1}`} set={x => { set(v.map((y, j) => (j === n ? x : y))); t.edit() }} /> })}</p>
    <div class="space" />
    <Foot t={t} can={v.every(x => x >= 0)} label="Kunci" onCommit={commit} src={item.src} hint={item.slots.length > 1 && wrong >= 0 ? `Gulungan ke-${wrong + 1} belum masuk. Pilihan tadi sudah dicoret.` : 'Pilihan tadi sudah dicoret. Lihat kata di sekitarnya: siapa pelakunya, kata depannya apa?'}>
      {item.slots.map(s => s.why).join(' ')} <Say de={fullText} unit={unit} /></Foot>
  </>
}
