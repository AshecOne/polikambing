import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Piece } from '../../ui/bits'
import { Bawah, benar, ketik, tap, useSuara } from './alat'

/* Ich wohnen hier → wohne: tunjuk dulu yang salah, lalu tulis gantinya. */
const KATA = ['Ich', 'wohnen', 'hier.'], GANTI = 'wohne'

export default function Contoh() {
  const [ketemu, setK] = useState(false), [tulis, setT] = useState(''), [usai, setU] = useState(false)
  useSuara()
  return <Panggung naskah={async p => {
    setK(false); setT(''); setU(false); await p.tunggu(900)
    await p.ketuk('salah'); setK(true); p.bunyi(benar()); await p.tunggu(500)
    await p.ketuk('isian'); p.bunyi(tap); await ketik(p, GANTI, setT, 130); await p.tunggu(250)
    await p.ketuk('cek'); setU(true); p.bunyi(benar('Ich wohne hier.')); p.sembunyi(); await p.tunggu(2100)
  }}>
    <p class="pg-perintah">{ketemu ? 'Tulis gantinya' : 'Ketuk kata yang salah'}</p>
    <p class="pg-arti">Aku tinggal di sini.</p>
    <div class="pg-baki besar">{KATA.map((t, i) => <span key={t} data-p={i === 1 ? 'salah' : undefined} class={i !== 1 ? '' : usai ? 'pg-senang' : ketemu ? 'pg-kena' : ''}><Piece k="v" paint={i === 1 && usai}>{i === 1 && usai ? GANTI : t}</Piece></span>)}</div>
    <div class={`pg-isian${ketemu ? '' : ' samar'}${ketemu && !usai ? ' aktif' : ''}`} data-p="isian"><small>{ketemu && 'Ganti dengan apa?'}</small><b lang="de">{tulis}</b></div>
    {ketemu ? <Bawah siap={!!tulis} hasil={usai && <>Benar. Untuk <b lang="de">ich</b>, ekornya <b lang="de">-e</b>.</>} /> : <div class="pg-bawah"><span class="pg-cek lain">Tidak ada yang salah</span></div>}
  </Panggung>
}
