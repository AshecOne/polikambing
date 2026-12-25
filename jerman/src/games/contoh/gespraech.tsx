import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Piece } from '../../ui/bits'
import { benar, Nilai, salah, ucap, useSuara } from './alat'

/* Frau Weber bertanya nama. Balasan pertama membuatnya bingung, yang kedua membuatnya senang. */
const PILIH = ['Ich komme Sari Dewi.', 'Mein Name ist Sari Dewi.']
type Raut = 'biasa' | 'bingung' | 'senang'

export default function Contoh() {
  const [tanya, setT] = useState(false), [raut, setR] = useState<Raut>('biasa'), usai = raut === 'senang'
  useSuara()
  return <Panggung naskah={async p => {
    setT(false); setR('biasa'); await p.tunggu(500); setT(true); p.bunyi(ucap('Wie ist Ihr Name?')); await p.tunggu(1700)
    await p.ketuk('b0'); setR('bingung'); p.bunyi(salah); await p.tunggu(1200)
    await p.ketuk('b1'); setR('senang'); p.bunyi(benar(PILIH[1])); p.sembunyi(); await p.tunggu(2500)
  }}>
    <div class="pg-orang"><Muka key={raut} raut={raut} /><span><b>Frau Weber</b><small>Meja pendaftaran</small></span></div>
    <div class="pg-obrol"><p class={tanya ? 'pg-naik' : 'samar'}><b lang="de">Wie ist Ihr Name?</b><small>Siapa nama Anda?</small></p>{usai && <p class="aku pg-naik"><b lang="de">{PILIH[1]}</b><small>Nama saya Sari Dewi.</small></p>}</div>
    {usai ? <div class="pg-bawah"><p class="pg-hasil"><Nilai /><span>Balasannya pas.</span></p></div>
      : <div class="pg-balas"><p>Kamu ingin bilang: <b>Nama saya Sari Dewi.</b></p>{PILIH.map((t, i) => <span key={t} data-p={`b${i}`} class={raut === 'bingung' && !i ? 'pg-goyang out' : ''}><Piece>{t}</Piece></span>)}</div>}
  </Panggung>
}
const Muka = ({ raut }: { raut: Raut }) => <svg class={{ biasa: '', bingung: 'pg-goyang', senang: 'pg-senang' }[raut]} viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#c0966a" /><path d="M30 2A28 28 0 0 1 30 58A23 28 0 0 0 30 2Z" fill="#0002" /><circle cx="21" cy="26" r="3.2" fill="#17181c" /><circle cx="39" cy={raut === 'bingung' ? 22 : 26} r="3.2" fill="#17181c" /><path d={{ biasa: 'M22 40H38', bingung: 'M21 42Q26 35 30 40T39 39', senang: 'M20 37Q30 48 40 37' }[raut]} fill="none" stroke="#17181c" stroke-width="3.4" stroke-linecap="round" /></svg>
