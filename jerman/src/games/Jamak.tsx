import { useState } from 'preact/hooks'
import type { Word } from '../lib/types'
import { say } from '../lib/audio'
import { AKHIR, jamakOf, polaJamak, rakitJamak, umlaut, type Akhir } from '../lib/kata'
import { mark } from '../lib/store'
import { Foot, Piece, Say, useTry } from '../ui/bits'
import { sfx } from '../lib/audio'
import type { PlayProps } from './Rail'
import { full } from './Artikel'

const NAMA: Record<Akhir, string> = { '': 'tanpa akhiran', e: '-e', en: '-en / -n', er: '-er', s: '-s' }
/** Gandakan balok: pasang akhiran jamak, dan titik dua di atas vokalnya bila perlu. */
export function Jamak({ item, unit, done }: PlayProps<Word>) {
  const [a, setA] = useState<Akhir | null>(null), [titik, setTitik] = useState(false), t = useTry(first => { mark(`${unit}/${item.de}`, first, 'p'); done(first) })
  const benar = jamakOf(item)!, jadi = rakitJamak(item, { titik, a: a ?? '' }), bisa = umlaut(item.de) !== null, pola = polaJamak(item)
  const commit = () => { if (t.commit(jadi.ok)) say('die ' + item.pl, unit); else if (t.missed >= 2) { setA(benar.a); setTitik(benar.titik) } }
  const kena = a === benar.a, vokal = titik === benar.titik
  return <>
    <div class="ask center"><p class="say-id">{item.id}</p>
      <div class="ganda"><Piece paint k={item.k}>{full(item)}</Piece><span class="kali" aria-hidden="true">×2</span>
        <Piece big paint={t.over} k="p" bad={t.ph === 'miss'}>{t.over ? 'die ' + item.pl : a === null && !titik ? <>die {item.de}<i class="lubang">?</i></> : <>die {jadi.teks}</>}</Piece></div></div>
    {!t.over && <div class="akhiran"><div role="group" aria-label="Akhiran jamak">{AKHIR.map(x => <button type="button" key={x} class="pick" aria-pressed={a === x} onClick={() => { sfx('tap'); setA(x); t.edit() }}>{NAMA[x]}</button>)}</div>
      {bisa && <button type="button" class="pick titik" aria-pressed={titik} onClick={() => { sfx('tap'); setTitik(!titik); t.edit() }}><span lang="de">a o u</span> jadi <span lang="de">ä ö ü</span></button>}</div>}
    <Foot t={t} can={a !== null} label="Gandakan" onCommit={commit} src={item.src}
      hint={kena ? 'Akhirannya sudah pas. Periksa vokalnya: perlu titik dua atau tidak?' : vokal ? 'Vokalnya sudah pas, akhirannya belum.' : 'Akhiran dan vokalnya belum pas.'}>
      {t.ph === 'fit' && jadi.lain && <><span lang="de">die {jadi.teks}</span> juga benar. Yang lebih lazim: </>}<span lang="de">die {item.pl}</span> <Say de={'die ' + item.pl} unit={unit} /> {pola ?? 'Tidak ada pola pasti di sini, jadi hafalkan bersama katanya.'}</Foot>
  </>
}
