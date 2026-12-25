import { loadIndex, useLoad } from '../lib/content'
import { GEDUNG, idOf, jalanTerbuka, lolos } from '../lib/jalur'
import { LULUS, useSave } from '../lib/store'
import { LEVELS, type Level } from '../lib/types'
import { sfx } from '../lib/audio'
import { go } from '../lib/util'
import { Building } from '../ui/Building'
import { planOf } from '../buildings'
import { Gagal } from '../ui/bits'
import { Centang, Gembok } from '../ui/icons'
import { Kambing } from '../ui/Kambing'
import { Kepala } from '../ui/Kepala'
import { PilihLevel } from '../ui/PilihLevel'
import { slotsOf } from './Stadt'

const NAMA: Record<Level, string> = { a1: 'Pemula', a2: 'Dasar', b1: 'Menengah', b2: 'Menengah atas', c1: 'Mahir', c2: 'Sangat mahir' }
const NOMOR = Array.from({ length: GEDUNG }, (_, i) => i + 1)
/** Enam level sekaligus: mana yang terbuka, sudah sampai mana, dan mana yang masih terkunci. Semuanya bisa diketuk untuk dilihat. */
export function Kota() {
  const s = useSave(), [ix, err, ulangi] = useLoad(loadIndex, 0)
  const baris = (l: Level) => {
    const L = l.toUpperCase(), buka = jalanTerbuka(s, l), n = NOMOR.filter(i => lolos(s, idOf(l, i))).length, tot = NOMOR.reduce((a, i) => a + planOf(l, i).w + 2, 0), ket = !buka ? 'Terkunci' : n === GEDUNG ? 'Selesai' : l === s.buka ? `${n} dari ${GEDUNG} gedung selesai` : 'Terbuka semua'
    return <button class={`row${buka ? '' : ' kunci'}`} data-sky={l} key={l} aria-label={`${L}, ${NAMA[l]}. ${ket}`} onClick={() => { sfx('tap'); go(l) }}>
      <b>{L}<small>{NAMA[l]}</small></b><em>{!buka ? <Gembok /> : n === GEDUNG && <Centang />}{ket}</em>
      <span class="mini" style={`--tot:${tot}`}>{NOMOR.map(i => { const u = ix?.find(x => x.id === idOf(l, i)); return <Building key={i} plan={planOf(l, i)} slots={u && slotsOf(u, s)} lit={(s.exam[l]?.score ?? 0) >= LULUS} /> })}</span>
      {l === s.buka && <Kambing lebar={40} />}</button>
  }
  return <main class="hal all ber-nav"><Kepala kini="belajar" />
    <div class="hal-isi"><PilihLevel kini="semua" pilih={l => go(l)} semua={() => {}} />
      <div class="all-j"><h1>Semua level</h1><p>Ketuk untuk melihat isinya. Levelnya terbuka berurutan, atau langsung kalau kamu lulus tesnya.</p>{s.buka !== 'a1' && <button class="btn alt" onClick={() => go('campur')}>Campuran semua level</button>}</div>
      {err && <Gagal apa="Warna gedungnya" ulang={ulangi} />}
      <div class="rows">{LEVELS.map(baris)}</div></div>
  </main>
}
