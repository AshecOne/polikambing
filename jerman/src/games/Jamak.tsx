import { useState } from 'preact/hooks'
import type { Word } from '../lib/types'
import { sfx } from '../lib/audio'
import { AKHIR, jamakOf, polaJamak, rakitJamak, umlaut, type Akhir } from '../lib/kata'
import { mark } from '../lib/store'
import { Foot, Papan, Piece, Say, useTry } from '../ui/bits'
import type { PlayProps } from './Rail'
import { full } from './Artikel'

const NAMA: Record<Akhir, string> = { '': 'tanpa akhiran', e: '-e', en: '-en / -n', er: '-er', s: '-s' }
/** Dari satu menjadi banyak: pasang akhiran jamak, dan titik dua di atas vokalnya bila perlu. Kata jamaknya selalu ungu, karena artikelnya selalu die. */
export function Jamak({ item, unit, done }: PlayProps<Word>) {
  const [a, setA] = useState<Akhir | null>(null), [titik, setTitik] = useState(false), t = useTry(first => { mark(`${unit}/${item.de}`, first, 'p'); done(first) })
  const benar = jamakOf(item)!, jadi = rakitJamak(item, { titik, a: a ?? '' }), bisa = umlaut(item.de) !== null, pola = polaJamak(item)
  const commit = () => { if (!t.commit(jadi.ok, 'die ' + item.pl, unit) && t.missed >= 2) { setA(benar.a); setTitik(benar.titik) } }
  const kena = a === benar.a, vokal = titik === benar.titik
  return <>
    <Papan perintah="Pilih akhiran jamaknya" usai={t.over}>
      <div class="ask center"><p class="say-id">{item.id}</p>
        <div class="ganda"><div><small>satu</small><Piece paint k={item.k}>{full(item)}</Piece></div>
          <div><small>banyak</small><Piece big paint k="p" bad={t.ph === 'miss'} kata={'die ' + item.pl}>{t.over ? 'die ' + item.pl : a === null && !titik ? <>die {item.de}<i class="lubang">?</i></> : <>die {jadi.teks}</>}</Piece></div></div></div>
      <div class="akhiran"><div role="group" aria-label="Akhiran jamak">{AKHIR.map(x => <button type="button" key={x} class="pick" aria-pressed={a === x} disabled={t.over} onClick={() => { sfx('tap'); setA(x); t.edit() }}>{NAMA[x]}</button>)}</div>
        {bisa && <button type="button" class="pick titik" aria-pressed={titik} disabled={t.over} onClick={() => { sfx('tap'); setTitik(!titik); t.edit() }}>Vokalnya berubah: <span lang="de">ä ö ü</span></button>}</div>
    </Papan>
    <Foot t={t} can={a !== null} onCommit={commit} src={item.src}
      hint={kena ? 'Akhirannya sudah pas. Periksa vokalnya: perlu titik dua atau tidak?' : vokal ? 'Vokalnya sudah pas, akhirannya belum.' : 'Akhiran dan vokalnya belum pas.'}>
      {t.ph === 'fit' && jadi.lain && <><span lang="de">die {jadi.teks}</span> juga benar. Yang lebih lazim: </>}<span lang="de">die {item.pl}</span> <Say de={'die ' + item.pl} unit={unit} /> {pola ?? 'Tidak ada pola pasti di sini, jadi hafalkan bersama katanya.'}</Foot>
  </>
}
