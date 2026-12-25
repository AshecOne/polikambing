import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Piece } from '../../ui/bits'
import { Bawah, benar, tap, useSuara } from './alat'

/* Haus + nummer = die Hausnummer. Artikelnya ikut kata yang paling belakang. */
const KATA = ['nummer', 'zahl', 'Haus'], KUNCI = [2, 0]

export default function Contoh() {
  const [isi, setI] = useState<number[]>([]), [usai, setU] = useState(false)
  useSuara()
  return <Panggung naskah={async p => {
    setI([]); setU(false); await p.tunggu(900)
    for (const [n, k] of KUNCI.entries()) { await p.ketuk(`k${k}`); setI(KUNCI.slice(0, n + 1)); p.bunyi(tap); await p.tunggu(350) }
    await p.ketuk('cek'); setU(true); p.bunyi(benar('die Hausnummer')); p.sembunyi(); await p.tunggu(2300)
  }}>
    <p class="pg-perintah">Gabung jadi satu kata</p>
    <p class="pg-arti">nomor rumah</p>
    <div class="pg-rel rapat">{usai ? <span class="pg-senang"><Piece k="f" paint>die Hausnummer</Piece></span> : isi.map(k => <span key={k} class="pg-naik"><Piece>{KATA[k]}</Piece></span>)}</div>
    <div class="pg-baki besar">{KATA.map((t, k) => <span key={t} data-p={`k${k}`}><Piece ghost={isi.includes(k)}>{t}</Piece></span>)}</div>
    <Bawah siap={isi.length > 1} hasil={usai && <><b lang="de">die Nummer</b>, jadi <b lang="de">die Hausnummer</b>.</>} />
  </Panggung>
}
