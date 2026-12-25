import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Bawah, benar, tap } from './alat'

/* Tina dari negara mana? Jawabannya bukan ditulis, melainkan ditunjuk: kalimat yang menyebut Polen. */
export default function Contoh() {
  const [kena, setK] = useState(false), [usai, setU] = useState(false)
  return <Panggung naskah={async p => {
    setK(false); setU(false); await p.tunggu(700)
    await p.ke('tanya', 700); await p.tunggu(1100)
    await p.ketuk('bukti'); setK(true); p.bunyi(tap); await p.tunggu(600)
    await p.ketuk('cek'); setU(true); p.bunyi(benar()); p.sembunyi(); await p.tunggu(2300)
  }}>
    <p class="pg-teks" lang="de"><u>Guten Tag! Ich heiße Tina.</u> <u class={kena ? 'on' : ''}>Ich bin neunzehn Jahre <i data-p="bukti" />alt und komme aus Polen.</u> <u>Jetzt wohne ich in Deutschland.</u></p>
    <p class="pg-tanyakan" data-p="tanya"><b lang="de">Aus welchem Land ist Tina?</b><span>Tina dari negara mana?</span></p>
    <Bawah siap={kena} hasil={usai && <>Ketemu. <b lang="de">komme aus Polen</b>: berasal dari Polandia.</>} />
  </Panggung>
}
