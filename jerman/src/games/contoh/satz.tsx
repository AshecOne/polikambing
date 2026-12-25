import { useState } from 'preact/hooks'
import type { Kind } from '../../lib/types'
import { cap } from '../../lib/util'
import { Panggung } from '../../ui/Peraga'
import { Piece } from '../../ui/bits'
import { Bawah, benar, tap, useSuara } from './alat'

/* Ich bin Lehrer: kata pertama diseret, sisanya cukup diketuk. Kata kerjanya jatuh di tempat kedua. */
const KATA: { t: string; k: Kind }[] = [{ t: 'Lehrer', k: 'm' }, { t: 'ich', k: 'x' }, { t: 'bin', k: 'v' }], TEMPAT = ['1', '2: kata kerja', '3']

export default function Contoh() {
  const [isi, setI] = useState<number[]>([]), [bawa, setB] = useState<readonly [number, number] | null>(null), [usai, setU] = useState(false)
  useSuara()
  return <Panggung naskah={async p => {
    setI([]); setB(null); setU(false); await p.tunggu(600)
    await p.seret(['k1', 's0'], { ms: 850, saat: () => setB(p.ujung) }); setB(null); setI([1]); p.bunyi(tap); await p.tunggu(250)
    await p.ketuk('k2'); setI([1, 2]); p.bunyi(tap); await p.tunggu(350)
    await p.ketuk('k0'); setI([1, 2, 0]); p.bunyi(tap); await p.tunggu(200)
    await p.ketuk('cek'); setU(true); p.bunyi(benar('Ich bin Lehrer.')); p.sembunyi(); await p.tunggu(2100)
  }}>
    <p class="pg-perintah">Susun dalam bahasa Jerman</p>
    <p class="pg-arti">Saya guru.</p>
    <div class="pg-alas">{TEMPAT.map((t, i) => { const n = isi[i]; return <span key={t} class={i === 1 ? 'dua' : ''}><span class="pg-slot" data-p={`s${i}`}>{n !== undefined && <span class={i ? 'pg-naik' : ''}><Piece k={KATA[n].k} paint={usai}>{i ? KATA[n].t : cap(KATA[n].t)}</Piece></span>}</span><small>{t}</small></span> })}</div>
    <div class="pg-baki">{KATA.map((x, i) => <span key={x.t} data-p={`k${i}`}><Piece ghost={isi.includes(i) || (i === 1 && !!bawa)}>{x.t}</Piece></span>)}</div>
    <Bawah siap={isi.length === 3} hasil={usai && <>Benar. <b lang="de">bin</b> ada di tempat kedua.</>} />
    {bawa && <span class="pg-bawa" style={{ transform: `translate(${bawa[0]}px,${bawa[1]}px)` }}><Piece>ich</Piece></span>}
  </Panggung>
}
