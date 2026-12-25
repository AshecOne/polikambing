import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Piece } from '../../ui/bits'
import { Bawah, benar, tap, useSuara } from './alat'

/* das Kind → die Kinder. Yang jamak berwarna ungu dan selalu die. */
const AKHIR = ['tanpa akhiran', '-e', '-en / -n', '-er', '-s'], KUNCI = 3

export default function Contoh() {
  const [pilih, setP] = useState(false), [usai, setU] = useState(false)
  useSuara()
  return <Panggung naskah={async p => {
    setP(false); setU(false); await p.tunggu(1100)
    await p.ketuk('kunci'); setP(true); p.bunyi(tap); await p.tunggu(700)
    await p.ketuk('cek'); setU(true); p.bunyi(benar('die Kinder')); p.sembunyi(); await p.tunggu(2200)
  }}>
    <p class="pg-perintah">Pilih akhiran jamaknya</p>
    <div class="pg-ganda">
      <div><small>satu anak</small><Piece k="n" paint>das Kind</Piece></div>
      <div><small>banyak anak</small><span key={usai ? 'u' : pilih ? 'p' : 'a'} class={usai ? 'pg-senang' : ''}><Piece k="p" paint={usai}>die {pilih ? 'Kinder' : <>Kind<i class="pg-tanya">?</i></>}</Piece></span></div>
    </div>
    <div class="pg-pilih">{AKHIR.map((a, i) => <span key={a} data-p={i === KUNCI ? 'kunci' : undefined} class={pilih && i === KUNCI ? 'on' : usai ? 'out' : ''}>{a}</span>)}</div>
    <Bawah siap={pilih} hasil={usai && <><b lang="de">das Kind</b>, <b lang="de">die Kinder</b>. Jamak selalu <b lang="de">die</b>.</>} />
  </Panggung>
}
