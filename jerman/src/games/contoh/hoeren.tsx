import { useState } from 'preact/hooks'
import { cap } from '../../lib/util'
import { Ear } from '../../ui/icons'
import { Panggung } from '../../ui/Peraga'
import { Piece } from '../../ui/bits'
import { Bawah, benar, tap, ucap, useSuara } from './alat'

/* Ich lerne Deutsch, dengan satu kata pengecoh yang bunyinya mirip: lernt tetap tinggal di bawah. */
const KATA = ['Deutsch', 'lernt', 'ich', 'lerne'], KUNCI = [2, 3, 0]

export default function Contoh() {
  const [isi, setI] = useState<number[]>([]), [bunyi, setB] = useState(false), [usai, setU] = useState(false)
  useSuara()
  return <Panggung naskah={async p => {
    setI([]); setB(false); setU(false); await p.tunggu(400)
    await p.ketuk('dengar'); setB(true); p.bunyi(ucap('Ich lerne Deutsch.')); await p.tunggu(1150); setB(false)
    for (const [n, k] of KUNCI.entries()) { await p.ketuk(`k${k}`); setI(KUNCI.slice(0, n + 1)); p.bunyi(tap); await p.tunggu(80) }
    await p.ketuk('cek'); setU(true); p.bunyi(benar()); p.sembunyi(); await p.tunggu(1700)
  }}>
    <p class="pg-perintah">Susun yang kamu dengar</p>
    <div class="pg-tengah"><span class={`pg-spk${bunyi ? ' on' : ''}`} data-p="dengar"><Ear /></span></div>
    <div class="pg-rel">{isi.map((k, i) => <span key={k} class="pg-naik"><Piece>{i ? KATA[k] : cap(KATA[k])}</Piece></span>)}</div>
    <div class="pg-baki">{KATA.map((t, k) => <span key={t} data-p={`k${k}`}><Piece ghost={isi.includes(k)}>{t}</Piece></span>)}</div>
    <Bawah siap={isi.length > 0} hasil={usai && <><b lang="de">Ich lerne Deutsch.</b> Aku belajar bahasa Jerman.</>} />
  </Panggung>
}
