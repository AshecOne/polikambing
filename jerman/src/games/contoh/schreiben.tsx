import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Bawah, benar, ketik, Nilai, tap } from './alat'

/* Tulis dulu, buka contohnya, lalu centang sendiri yang sudah ada di tulisanmu. */
const TULIS = 'Mein Name ist Budi Hartono.', MODEL = 'Mein Name ist Sari Dewi.'

export default function Contoh() {
  const [t, setT] = useState(''), [aktif, setA] = useState(false), [buka, setB] = useState(false), [cek, setC] = useState(false)
  return <Panggung naskah={async p => {
    setT(''); setA(false); setB(false); setC(false); await p.tunggu(600)
    await p.ketuk('kertas'); setA(true); p.bunyi(tap); await ketik(p, TULIS, setT, 55); await p.tunggu(200)
    await p.ketuk('cek'); setA(false); setB(true); p.bunyi(tap); await p.tunggu(900)
    await p.ketuk('poin'); setC(true); p.bunyi(benar()); p.sembunyi(); await p.tunggu(2000)
  }}>
    <p class="pg-perintah">Perkenalkan dirimu</p>
    <p class="pg-poin"><span class="pg-kotak" data-p="poin">{cek && <Nilai />}</span>Siapa namamu?</p>
    <div class={`pg-buku${aktif ? ' aktif' : ''}`} data-p="kertas" lang="de"><span>{t}</span></div>
    <div class={`pg-model${buka ? ' pg-naik' : ' samar'}`}><small>Contoh</small><b lang="de">{MODEL}</b></div>
    <Bawah label="Bandingkan" siap={!!t && !buka} hasil={cek ? 'Sudah ada di tulisanmu.' : undefined} />
  </Panggung>
}
