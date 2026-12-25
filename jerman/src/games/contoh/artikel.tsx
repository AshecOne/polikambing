import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Piece } from '../../ui/bits'
import { benar, Nilai, salah, ucap, useSuara } from './alat'

/* Name: dikira die, ternyata der. Yang salah dicoret dan boleh dicoba lagi, yang benar memberi katanya warna. */
const KALENG = [['m', 'der', 'biru'], ['f', 'die', 'merah'], ['n', 'das', 'hijau']] as const

export default function Contoh() {
  const [coba, setC] = useState(false), [usai, setU] = useState(false)
  useSuara()
  return <Panggung naskah={async p => {
    setC(false); setU(false); await p.tunggu(600); p.bunyi(ucap('Name')); await p.tunggu(500)
    await p.ketuk('f'); setC(true); p.bunyi(salah); await p.tunggu(1300)
    await p.ketuk('m'); setU(true); p.bunyi(benar('der Name')); p.sembunyi(); await p.tunggu(2000)
  }}>
    <p class="pg-perintah">der, die, atau das?</p>
    <div class="pg-tengah"><span key={usai ? 'u' : coba ? 'c' : 'a'} class={usai ? 'pg-senang' : coba ? 'pg-goyang' : ''}><Piece big k="m" paint={usai}>{usai ? 'der Name' : 'Name'}</Piece></span></div>
    <p class="pg-status">{usai ? <><Nilai /><span><b lang="de">der Name</b>: nama</span></> : coba && <><Nilai ok={false} /><span>Bukan die. Coba lagi.</span></>}</p>
    <div class="pg-kaleng">{KALENG.map(([k, a, w]) => <span key={k} data-p={k} class={`k-${k}${coba && k === 'f' ? ' out' : ''}${usai && k === 'm' ? ' on' : ''}`}><b lang="de">{a}</b><small>{w}</small></span>)}</div>
  </Panggung>
}
