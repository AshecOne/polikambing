import { useEffect, useMemo, useState } from 'preact/hooks'
import type { Kind, Word } from '../lib/types'
import { hint, isNoun } from '../lib/gender'
import { Foot, Piece, Say, Umlaut, useTry } from '../ui/bits'
import { mark } from '../lib/store'
import { say } from '../lib/audio'
import { norm, shuffle } from '../lib/util'
import type { PlayProps } from './Rail'

const POT: { k: Kind; a: string; id: string }[] = [{ k: 'm', a: 'der', id: 'biru' }, { k: 'f', a: 'die', id: 'merah' }, { k: 'n', a: 'das', id: 'hijau' }]
export const full = (w: Word) => ({ m: 'der ', f: 'die ', n: 'das ', p: 'die ', v: '', x: '' })[w.k] + w.de

/** Cat balok: kata benda masuk kaleng der/die/das; kata lain dicocokkan artinya. */
export function Artikel({ item, unit, done, pool }: PlayProps<Word> & { pool: Word[] }) {
  const noun = isNoun(item.k) && item.k !== 'p', t = useTry(first => { mark(`${unit}/${item.de}`, first); done(first) })
  const [ans, setAns] = useState<string | null>(null)
  const opts = useMemo(() => shuffle([item.id, ...shuffle(pool.filter(w => w.id !== item.id && isNoun(w.k) === isNoun(item.k))).slice(0, 2).map(w => w.id)]), [item])
  useEffect(() => { say(item.de, unit) }, [item])
  const dip = (a: string, ok: boolean) => { if (t.over) return; setAns(a); if (t.commit(ok)) say(full(item), unit) }
  const why = hint(item.de, item.k)
  return <>
    <div class="ask center"><div class={'drop' + (t.over ? ' down' : t.ph === 'miss' ? ' shake' : '')} key={t.ph === 'miss' ? 'm' : 'o'}><Piece big k={item.k} paint={t.over}>{t.over ? full(item) : item.de}</Piece></div><Say de={item.de} unit={unit} />
      <p class="soft-on">{noun ? (t.over ? item.id : 'Cat apa yang cocok?') : t.over ? item.id : 'Apa artinya?'}</p></div>
    {noun ? <div class="pots">{POT.map(p => <button key={p.k} class={`pot k-${p.k}`} disabled={t.over || (t.ph === 'miss' && ans === p.a)} onClick={() => dip(p.a, p.k === item.k)}><span lang="de">{p.a}</span><small>{p.id}</small></button>)}</div>
      : <div class="picks">{opts.map(o => <button key={o} class="pick" disabled={t.over || (t.ph === 'miss' && ans === o)} onClick={() => dip(o, o === item.id)}>{o}</button>)}</div>}
    <Foot t={t} can={false} hint={noun ? why ?? 'Cat ini tidak menempel di balok itu. Coba kaleng lain.' : 'Bukan itu artinya.'} src={item.src}>
      {item.pl && item.pl !== '—' && item.pl !== '-' && <>Jamak: <span lang="de">die {item.pl}</span>. </>}{noun && (why ?? 'Tidak ada pola akhiran di sini, hafalkan bersama artikelnya.')} {item.note}</Foot>
  </>
}

/** Ulangan: dari arti Indonesia ke tulisan Jerman lengkap dengan artikelnya. */
export function Ingat({ item, unit, done }: PlayProps<Word>) {
  const [v, set] = useState(''), t = useTry(first => { mark(`${unit}/${item.de}`, first, 'i'); done(first) }), goal = full(item)
  return <>
    <div class="ask center"><p class="say-id">{item.id}</p><p class="soft-on">{isNoun(item.k) ? 'Tulis kata Jermannya beserta artikel.' : 'Tulis kata Jermannya.'}</p></div>
    <form class="write" onSubmit={e => { e.preventDefault(); if (v.trim() && !t.over && t.commit(norm(v) === norm(goal))) say(goal, unit) }}>
      {t.over ? <Piece big paint k={item.k}>{goal}</Piece> : <><input id="ingat" class="line" value={v} lang="de" autocomplete="off" autocapitalize="off" spellcheck={false} aria-label="Jawaban" onInput={e => { set(e.currentTarget.value); t.edit() }} ref={e => { if (e && !v) e.focus() }} /><Umlaut on={c => { set(v + c); t.edit() }} /></>}
    </form>
    <Foot t={t} can={!!v.trim()} onCommit={() => { if (t.commit(norm(v) === norm(goal))) say(goal, unit) }} hint={<>Mulai dengan <span lang="de">{goal.slice(0, isNoun(item.k) ? 5 : 2)}…</span></>} src={item.src}><Say de={goal} unit={unit} />{hint(item.de, item.k)}</Foot>
  </>
}
