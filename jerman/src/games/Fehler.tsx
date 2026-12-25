import { useState } from 'preact/hooks'
import type { FehlerItem } from '../lib/types'
import { Foot, Papan, Piece, Say, Umlaut, useTry } from '../ui/bits'
import { sfx } from '../lib/audio'
import { norm } from '../lib/util'
import type { PlayProps } from './Rail'

/** Tunjuk bagian yang salah, lalu tulis gantinya. Ada juga kalimat yang sudah benar. */
export function Fehler({ item, unit, done }: PlayProps<FehlerItem>) {
  const [spot, setSpot] = useState(false), [v, set] = useState(''), [bad, setBad] = useState<number | null>(null)
  const t = useTry(done), at = item.wrong ? item.de.indexOf(item.wrong) : -1, end = at + (item.wrong?.length ?? 0)
  const fixed = item.wrong ? item.de.replace(item.wrong, item.right) : item.de
  let c = 0; const toks = item.de.split(' ').map(w => { const s = c; c += w.length + 1; return { w, s, hit: at >= 0 && s < end && s + w.length > at } })
  const tap = (i: number) => { if (t.over || spot) return; if (toks[i].hit) { sfx('fit'); setSpot(true); setBad(null); t.edit() } else { setBad(i); t.commit(false, fixed, unit) } }
  const fix = () => t.commit(norm(v) === norm(item.right), fixed, unit)
  return <>
    <Papan perintah={spot && !t.over ? 'Tulis gantinya' : 'Ketuk kata yang salah'} usai={t.over}>
      <div class="ask"><p class="say-id">{item.id}</p></div>
      {/* Sebelum ketemu: tiap kata bisa diketuk. Sesudahnya: kalimat biasa dengan bagian yang salah ditandai, lalu diganti. */}
      {!t.over && !spot ? <div class="crack">{toks.map((x, i) => <Piece key={i} bad={bad === i && t.ph === 'miss'} onClick={() => tap(i)}>{x.w}</Piece>)}</div>
        : <p class="kalimat" lang="de">{item.wrong ? <>{item.de.slice(0, at)}<s>{item.wrong}</s>{t.over && <> <mark>{item.right}</mark></>}{item.de.slice(end)}</> : item.de}</p>}
      {!t.over && (spot ? <form class="write" onSubmit={e => { e.preventDefault(); if (v.trim()) fix() }}><label for="fix">Seharusnya:</label><input id="fix" class="line" lang="de" value={v} autocomplete="off" autocapitalize="off" spellcheck={false} onInput={e => { set(e.currentTarget.value); t.edit() }} ref={e => { if (e && !v) e.focus() }} /><Umlaut on={x => { set(v + x); t.edit() }} /></form>
        : <div class="sudah"><p>Tidak menemukan yang salah?</p><button type="button" class="btn alt ok" onClick={() => t.commit(item.wrong === null, fixed, unit)}>Kalimatnya sudah benar</button></div>)}
    </Papan>
    <Foot t={t} can={spot && !!v.trim()} onCommit={spot ? fix : undefined} src={item.src} hint={spot ? <>Mulai dengan <span lang="de">{item.right.slice(0, 2)}…</span></> : item.wrong ? 'Yang itu sudah benar. Cari di kata lain.' : 'Baca sekali lagi seluruh kalimatnya.'}>{item.why} <Say de={fixed} unit={unit} /></Foot>
  </>
}
