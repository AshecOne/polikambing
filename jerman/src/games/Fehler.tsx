import { useState } from 'preact/hooks'
import type { FehlerItem } from '../lib/types'
import { Foot, Piece, Say, Umlaut, useTry } from '../ui/bits'
import { say, sfx } from '../lib/audio'
import { norm } from '../lib/util'
import type { PlayProps } from './Rail'

/** Inspeksi: tunjuk bagian yang retak, lalu tulis gantinya. Ada juga kalimat yang sudah benar. */
export function Fehler({ item, unit, done }: PlayProps<FehlerItem>) {
  const [spot, setSpot] = useState(false), [v, set] = useState(''), [bad, setBad] = useState<number | null>(null)
  const t = useTry(done), at = item.wrong ? item.de.indexOf(item.wrong) : -1, end = at + (item.wrong?.length ?? 0)
  const fixed = item.wrong ? item.de.replace(item.wrong, item.right) : item.de
  let c = 0; const toks = item.de.split(' ').map(w => { const s = c; c += w.length + 1; return { w, s, hit: at >= 0 && s < end && s + w.length > at } })
  const tap = (i: number) => { if (t.over || spot) return; if (toks[i].hit) { sfx('fit'); setSpot(true); setBad(null); t.edit() } else { setBad(i); t.commit(false) } }
  const fix = () => { if (t.commit(norm(v) === norm(item.right))) say(fixed, unit) }
  return <>
    <div class="ask"><p class="say-id">{item.id}</p>{!t.over && !spot && <p>Ketuk bagian yang salah. Hati-hati, bisa jadi kalimatnya sudah benar.</p>}</div>
    <div class="crack">{toks.map((x, i) => t.over && item.wrong ? null : <Piece key={i} bad={bad === i && t.ph === 'miss'} paint={spot && x.hit} k="v" onClick={spot || t.over ? undefined : () => tap(i)}>{x.w}</Piece>)}
      {t.over && item.wrong && <><Piece>{item.de.slice(0, at).trim()}</Piece><Piece paint k="v">{item.right}</Piece><Piece>{item.de.slice(end).trim()}</Piece></>}</div>
    {!t.over && (spot ? <form class="write" onSubmit={e => { e.preventDefault(); if (v.trim()) fix() }}><label for="fix">Ganti dengan apa?</label><input id="fix" class="line" lang="de" value={v} autocomplete="off" autocapitalize="off" spellcheck={false} onInput={e => { set(e.currentTarget.value); t.edit() }} ref={e => { if (e && !v) e.focus() }} /><Umlaut on={x => { set(v + x); t.edit() }} /></form>
      : <button class="btn alt ok" onClick={() => { if (t.commit(item.wrong === null)) say(fixed, unit) }}>Tidak ada yang salah</button>)}
    <div class="space" />
    <Foot t={t} can={spot && !!v.trim()} label="Ganti" onCommit={spot ? fix : undefined} src={item.src} hint={spot ? <>Mulai dengan <span lang="de">{item.right.slice(0, 2)}…</span></> : item.wrong ? 'Bukan di situ retaknya.' : 'Baca sekali lagi seluruh kalimatnya.'}>{item.why} <Say de={fixed} unit={unit} /></Foot>
  </>
}
