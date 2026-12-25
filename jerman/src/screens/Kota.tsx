import { loadIndex, useLoad } from '../lib/content'
import { useSave } from '../lib/store'
import { LEVELS } from '../lib/types'
import { go } from '../lib/util'
import { Building } from '../ui/Building'
import { planOf } from '../buildings'
import { Gagal } from '../ui/bits'
import { Back } from '../ui/icons'
import { JAM, slotsOf } from './Stadt'
/** Seluruh kota sekaligus: enam jalan, dari subuh sampai malam. */
export function Kota() {
  const s = useSave(), [ix, err, ulangi] = useLoad(loadIndex, 0)
  const n = Object.values(s.bricks).filter(b => b.b).length
  return <main class="all"><header class="plain"><button class="icon" aria-label="Kembali" onClick={() => go(s.level)}><Back /></button><h1>Seluruh kota</h1><p>{n ? `${n} dari ${(ix?.length ?? 48) * 16} balok sudah dicat.` : 'Semua gedung bisa dimasuki kapan saja, tidak ada yang terkunci.'}</p><button class="btn alt" onClick={() => go('campur')}>Keliling kota</button>{err && <Gagal ulang={ulangi} />}</header>
    {LEVELS.map(l => { const us = ix?.filter(u => u.level === l) ?? [], tot = us.reduce((a, u) => a + planOf(l, u.n).w + 2, 0); return <button class="row" data-sky={l} key={l} aria-label={`Jalan ${l.toUpperCase()}, ${us.reduce((a, u) => a + slotsOf(u, s).filter(x => x.b).length, 0)} balok dicat`} onClick={() => go(l)}><b>{l.toUpperCase()}<small>{JAM[l]}</small></b><span class="mini" style={`--tot:${tot || 1}`}>{us.map(u => <Building key={u.id} plan={planOf(l, u.n)} slots={slotsOf(u, s)} lit={(s.exam[l]?.score ?? 0) >= 0.6} />)}</span></button> })}
  </main>
}
