import { useEffect, useMemo, useState } from 'preact/hooks'
import type { Kind, Word } from '../lib/types'
import { hint, isNoun } from '../lib/gender'
import { Foot, Papan, Piece, Say, Umlaut, useTry } from '../ui/bits'
import { mark } from '../lib/store'
import { say } from '../lib/audio'
import { norm, shuffle } from '../lib/util'
import type { PlayProps } from './Rail'

const POT: { k: Kind; a: string; id: string }[] = [{ k: 'm', a: 'der', id: 'biru' }, { k: 'f', a: 'die', id: 'merah' }, { k: 'n', a: 'das', id: 'hijau' }]
export const full = (w: Word) => ({ m: 'der ', f: 'die ', n: 'das ', p: 'die ', v: '', x: '' })[w.k] + w.de
/** Kaleng cat: badannya kertas, cat yang meleleh memakai warna tombolnya. */
const Kaleng = () => <svg class="kaleng" viewBox="0 0 48 44" aria-hidden="true"><path class="gagang" d="M8 13C9 0 39 0 40 13" /><path class="badan" d="M7 13H41V38Q41 42 37 42H11Q7 42 7 38Z" /><path class="lelehan" d="M7 13H41V22Q38 28 35 22T29 23V29Q26.5 34 24 29V23Q19 17 16 24T7 22Z" /><rect class="bibir" x="4" y="9" width="40" height="7" rx="3.5" /></svg>

/** Tiap kata benda dicat dengan warna artikelnya. Artinya sudah tertulis: yang ditanya hanya der, die, atau das. Kata lain dicocokkan artinya. */
export function Artikel({ item, unit, done, pool }: PlayProps<Word> & { pool: Word[] }) {
  const noun = isNoun(item.k) && item.k !== 'p', t = useTry(first => { mark(`${unit}/${item.de}`, first); done(first) })
  const [ans, setAns] = useState<string | null>(null)
  const opts = useMemo(() => shuffle([item.id, ...shuffle(pool.filter(w => w.id !== item.id && isNoun(w.k) === isNoun(item.k))).slice(0, 2).map(w => w.id)]), [item])
  useEffect(() => { say(item.de, unit) }, [item])
  const dip = (a: string, ok: boolean) => { if (t.over) return; setAns(a); t.commit(ok, full(item), unit) }
  const why = hint(item.de, item.k), salah = (a: string) => t.ph === 'miss' && ans === a
  return <>
    <Papan perintah={noun ? 'der, die, atau das?' : 'Pilih artinya'} usai={t.over}>
      <div class="ask center"><div class={'drop' + (t.over ? ' down' : '')}><Piece big k={item.k} paint={t.over} kata={full(item)}>{t.over ? full(item) : item.de}</Piece></div>
        <p class="arti">{noun || t.over ? item.id : 'Dengarkan, lalu pilih'} <Say de={t.over ? full(item) : item.de} unit={unit} /></p></div>
      {noun ? <div class="pots" role="group" aria-label="Pilihan artikel">{POT.map(p => <button type="button" key={p.k} class={`pot k-${p.k}${salah(p.a) ? ' salah' : ''}${t.over && p.k === item.k ? ' tepat' : ''}`} disabled={t.over || salah(p.a)} onClick={() => dip(p.a, p.k === item.k)}><Kaleng /><span lang="de">{p.a}</span><small>{p.id}</small></button>)}</div>
        : <div class="picks" role="group" aria-label="Pilihan arti">{opts.map(o => <button type="button" key={o} class={`pick${salah(o) ? ' salah' : ''}${t.over && o === item.id ? ' tepat' : ''}`} disabled={t.over || salah(o)} onClick={() => dip(o, o === item.id)}>{o}</button>)}</div>}
    </Papan>
    <Foot t={t} can={false} hint={noun ? why ?? `Bukan ${ans}. Pilih warna yang lain.` : 'Bukan itu artinya. Pilih yang lain.'} src={item.src}>
      {item.pl && item.pl !== '—' && item.pl !== '-' && <>Jamak: <span lang="de">die {item.pl}</span>. </>}{noun && (why ?? 'Tidak ada pola akhiran di sini, hafalkan bersama artikelnya.')} {item.note}</Foot>
  </>
}

/** Ulangan: dari arti Indonesia ke tulisan Jerman lengkap dengan artikelnya. */
export function Ingat({ item, unit, done }: PlayProps<Word>) {
  const [v, set] = useState(''), t = useTry(first => { mark(`${unit}/${item.de}`, first, 'i'); done(first) }), goal = full(item), noun = isNoun(item.k)
  return <>
    <Papan perintah="Tulis kata Jermannya">
      <div class="ask center"><p class="say-id">{item.id}</p>{noun && <p class="soft">Lengkap dengan der, die, atau das</p>}</div>
      <form class="write" onSubmit={e => { e.preventDefault(); if (v.trim() && !t.over) t.commit(norm(v) === norm(goal), goal, unit) }}>
        {t.over ? <div class="drop down"><Piece big paint k={item.k}>{goal}</Piece></div> : <><input id="ingat" class="line" value={v} lang="de" autocomplete="off" autocapitalize="off" spellcheck={false} aria-label="Jawaban" onInput={e => { set(e.currentTarget.value); t.edit() }} ref={e => { if (e && !v) e.focus() }} /><Umlaut on={c => { set(v + c); t.edit() }} /></>}
      </form>
    </Papan>
    <Foot t={t} can={!!v.trim()} onCommit={() => t.commit(norm(v) === norm(goal), goal, unit)} hint={<>Mulai dengan <span lang="de">{goal.slice(0, noun ? 5 : 2)}…</span></>} src={item.src}><Say de={goal} unit={unit} /> {hint(item.de, item.k)}</Foot>
  </>
}
