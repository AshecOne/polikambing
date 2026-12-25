import { useMemo, useState } from 'preact/hooks'
import { loadIndex, useLoad } from '../lib/content'
import { useSave } from '../lib/store'
import { LEVELS, type Kind } from '../lib/types'
import { isNoun } from '../lib/gender'
import { norm } from '../lib/util'
import { full } from '../games/Artikel'
import { Centang } from '../ui/icons'
import { Gagal, Say } from '../ui/bits'
import { Kepala } from '../ui/Kepala'
const F: [Kind | '', string][] = [['', 'Semua'], ['m', 'der'], ['f', 'die'], ['n', 'das'], ['p', 'jamak'], ['v', 'kata kerja'], ['x', 'lainnya']]
/** Daftar semua kata: cari dua arah, saring menurut gender dan level. Warnanya hanya untuk kata benda. */
export function Kata() {
  const s = useSave(), [ix, err, ulangi] = useLoad(loadIndex, 0), [q, setQ] = useState(''), [k, setK] = useState<Kind | ''>(''), [l, setL] = useState(''), [n, setN] = useState(80)
  const all = useMemo(() => (ix ?? []).flatMap(u => u.words.map(w => ({ w, u: u.id, n: u.n, l: u.level, t: norm(full(w) + ' ' + w.id) }))).sort((a, b) => a.w.de.localeCompare(b.w.de, 'de')), [ix])
  const hit = all.filter(x => (!k || x.w.k === k) && (!l || x.l === l) && (!q || x.t.includes(norm(q)))), kenal = (x: (typeof all)[number]) => !!s.bricks[`${x.u}/${x.w.de}`]?.b, sudah = all.filter(kenal).length
  return <main class="kt ber-nav"><Kepala kini={null} /><div class="page">
    <div class="kt-j"><h1>Kata</h1>{ix && <p>{all.length} kata.{sudah > 0 && <> {sudah} sudah kamu kenal, bertanda <Centang />.</>}</p>}</div>
    <div class="find"><input id="cari" class="line" type="search" placeholder="Cari kata Jerman atau Indonesia" aria-label="Cari kata" value={q} onInput={e => setQ(e.currentTarget.value)} />
      <div class="chips" role="group" aria-label="Jenis kata">{F.map(([a, b]) => <button key={a} class={a ? `k-${a}` : ''} aria-pressed={k === a} onClick={() => setK(a)}>{b}</button>)}</div>
      <div class="chips" role="group" aria-label="Level">{['', ...LEVELS].map(x => <button key={x} aria-pressed={l === x} onClick={() => setL(x)}>{x ? x.toUpperCase() : 'Semua level'}</button>)}</div></div>
    {err && <Gagal apa="Daftar katanya" ulang={ulangi} />}
    <ul class="words">{hit.slice(0, n).map(x => <li key={x.u + x.w.de}>{isNoun(x.w.k) ? <i class={`k-${x.w.k}`} /> : <i />}<b lang="de">{full(x.w)}{kenal(x) && <><Centang /><span class="sr" lang="id">sudah kamu kenal</span></>}</b><span>{x.w.id}</span><Say de={full(x.w)} unit={x.u} /><a href={'#' + x.u} aria-label={`Buka ${x.l.toUpperCase()} gedung ${x.n}`}>{x.l.toUpperCase()}<small>gedung {x.n}</small></a></li>)}</ul>
    {ix && !hit.length && <p class="soft">{q ? `Tidak ada kata yang cocok dengan “${q}”.` : 'Tidak ada kata jenis ini di level itu.'}</p>}{hit.length > n && <button class="btn alt" onClick={() => setN(n + 150)}>Tampilkan lebih banyak</button>}
    <p class="soft"><a class="kt-sumber" href="#sumber">Dari mana semua materi ini?</a></p></div></main>
}
