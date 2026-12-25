import { useMemo, useState } from 'preact/hooks'
import { loadIndex, useLoad } from '../lib/content'
import { useSave } from '../lib/store'
import { LEVELS, type Kind } from '../lib/types'
import { go, norm } from '../lib/util'
import { full } from '../games/Artikel'
import { Back } from '../ui/icons'
import { Gagal, Say } from '../ui/bits'
const F: [Kind | '', string][] = [['', 'Semua'], ['m', 'der'], ['f', 'die'], ['n', 'das'], ['p', 'jamak'], ['v', 'kata kerja'], ['x', 'lainnya']]
/** Gudang kata: cari dua arah, saring menurut gender dan level. */
export function Kata() {
  const s = useSave(), [ix, err, ulangi] = useLoad(loadIndex, 0), [q, setQ] = useState(''), [k, setK] = useState<Kind | ''>(''), [l, setL] = useState(''), [n, setN] = useState(80)
  const all = useMemo(() => (ix ?? []).flatMap(u => u.words.map(w => ({ w, u: u.id, l: u.level, t: norm(full(w) + ' ' + w.id) }))), [ix])
  const hit = all.filter(x => (!k || x.w.k === k) && (!l || x.l === l) && (!q || x.t.includes(norm(q)))).sort((a, b) => a.w.de.localeCompare(b.w.de, 'de'))
  return <main class="page"><header class="plain"><button class="icon" aria-label="Kembali" onClick={() => go(s.level)}><Back /></button><h1>Gudang kata</h1></header>
    <div class="find"><input id="cari" class="line" type="search" placeholder="Cari Jerman atau Indonesia" aria-label="Cari kata" value={q} onInput={e => setQ(e.currentTarget.value)} />
      <div class="chips" role="group" aria-label="Jenis kata">{F.map(([a, b]) => <button key={a} class={a ? `k-${a}` : ''} aria-pressed={k === a} onClick={() => setK(a)}>{b}</button>)}</div>
      <div class="chips" role="group" aria-label="Level">{['', ...LEVELS].map(x => <button key={x} aria-pressed={l === x} onClick={() => setL(x)}>{x ? x.toUpperCase() : 'A1–C2'}</button>)}</div></div>
    {err && <Gagal apa="Gudang kata" ulang={ulangi} />}
    <ul class="words">{hit.slice(0, n).map(x => <li key={x.u + x.w.de}><i class={`k-${s.bricks[`${x.u}/${x.w.de}`]?.b ? x.w.k : 'raw'}`} /><b lang="de">{full(x.w)}</b><span>{x.w.id}</span><Say de={full(x.w)} unit={x.u} /><a href={'#' + x.u}>{x.l.toUpperCase()}</a></li>)}</ul>
    {ix && !hit.length && <p class="soft">Tidak ada kata yang cocok dengan “{q}”.</p>}{hit.length > n && <button class="btn alt" onClick={() => setN(n + 150)}>Tampilkan lebih banyak</button>}
    <p class="soft"><a href="#sumber">Dari mana semua materi ini?</a></p></main>
}
