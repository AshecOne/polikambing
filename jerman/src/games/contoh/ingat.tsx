import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Piece } from '../../ui/bits'
import { Bawah, benar, ketik, tap, useSuara } from './alat'

/* nomor → die Nummer: artikelnya ditulis dulu, baru katanya. */
export default function Contoh() {
  const [t, setT] = useState(''), [aktif, setA] = useState(false), [usai, setU] = useState(false)
  useSuara()
  return <Panggung naskah={async p => {
    setT(''); setA(false); setU(false); await p.tunggu(900)
    await p.ketuk('isian'); setA(true); p.bunyi(tap); await p.tunggu(250)
    await ketik(p, 'die', setT, 130); await p.tunggu(450); await ketik(p, ' Nummer', x => setT('die' + x), 130); await p.tunggu(250)
    await p.ketuk('cek'); setU(true); p.bunyi(benar('die Nummer')); p.sembunyi(); await p.tunggu(2000)
  }}>
    <p class="pg-perintah">Tulis kata Jermannya</p>
    <p class="pg-arti besar">nomor</p>
    {usai ? <div class="pg-tengah"><span class="pg-senang"><Piece big k="f" paint>die Nummer</Piece></span></div>
      : <div class={`pg-isian${aktif ? ' aktif' : ''}`} data-p="isian"><small>Artikel dan katanya</small><b lang="de">{t}</b></div>}
    <Bawah siap={!!t} hasil={usai && <><b lang="de">die Nummer</b>: nomor</>} />
  </Panggung>
}
