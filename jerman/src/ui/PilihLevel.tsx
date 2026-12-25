import { LEVELS, type Level } from '../lib/types'
import { sfx } from '../lib/audio'
import { jalanTerbuka } from '../lib/jalur'
import { useSave } from '../lib/store'
import { Gembok } from './icons'

/** Deretan A1 sampai C2. Yang bergembok tetap bisa dipilih untuk dilihat. `semua`: tombol tambahan ke enam jalan sekaligus. */
export function PilihLevel({ kini, pilih, semua }: { kini: Level | 'semua'; pilih: (l: Level) => void; semua?: () => void }) {
  const s = useSave()
  return <div class="plv" role="group" aria-label="Pilih level">{LEVELS.map(l => <button key={l} aria-pressed={l === kini} onClick={() => { sfx('tap'); pilih(l) }}>{l.toUpperCase()}{!jalanTerbuka(s, l) && <Gembok />}</button>)}
    {semua && <button class="smua" aria-pressed={kini === 'semua'} onClick={() => { sfx('tap'); semua() }}>Semua</button>}</div>
}
