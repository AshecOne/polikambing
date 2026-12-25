import { useState } from 'preact/hooks'
import { jalanTerbuka, urut } from '../lib/jalur'
import { sfx } from '../lib/audio'
import { ambil } from '../lib/sesi'
import { LULUS, useSave } from '../lib/store'
import { LEVELS, type Level } from '../lib/types'
import { go } from '../lib/util'
import { LembarKunci, syaratLevel } from '../ui/Gerbang'
import { Centang, Gembok, Kanan } from '../ui/icons'
import { Kambing } from '../ui/Kambing'
import { Kepala } from '../ui/Kepala'

/** Menu Tes: tes penempatan untuk mencari tempat mulai, dan tes tiap level untuk membuka level berikutnya. */
export function DaftarTes() {
  const s = useSave(), [kunci, setK] = useState<Level | null>(null), [sela] = useState(() => LEVELS.filter(l => ambil(`tes-${l}`))), [cari] = useState(() => !!ambil('cari')), m = s.mulai
  const baris = (l: Level) => {
    const L = l.toUpperCase(), e = s.exam[l], buka = jalanTerbuka(s, l), naik = LEVELS[urut(l) + 1], n = e && Math.round(e.score * 100), lulus = !!e && e.score >= LULUS, pintu = l === s.buka && !!naik
    const membuka = pintu ? `Lulus tes ini membuka ${naik.toUpperCase()}.` : ''
    return <li key={l}><button class={buka ? '' : 'kunci'} aria-haspopup={buka ? undefined : 'dialog'} onClick={() => { sfx('tap'); buka ? go(`tes-${l}`) : setK(l) }}><b>{L}</b>
      <span>{!buka ? <small>Terbuka setelah {LEVELS[urut(l) - 1].toUpperCase()} selesai</small>
        : sela.includes(l) ? <><mark>Lanjutkan</mark><small>Jawabanmu masih tersimpan</small></>
          : lulus ? <><i class="ya"><Centang />Lulus</i><small>Nilai terbaik {n} dari 100</small></>
            : <>{e ? `Nilai terbaik ${n} dari 100` : 'Belum dicoba'}<small>{membuka || (e ? 'Lulus mulai dari 60' : 'Boleh dicoba kapan saja')}</small></>}</span>
      {buka ? <Kanan /> : <Gembok />}</button></li>
  }
  const x = kunci && syaratLevel(kunci, s.buka)
  return <main class="hal ber-nav" data-sky={s.level}><Kepala kini="tes" />
    <div class="hal-isi dua">
      <section class="kartu hal-utama"><div class="hal-judul"><Kambing lebar={72} /><h1>Cek levelku</h1></div>
        <p>{cari ? 'Tesmu belum selesai. Jawaban yang tadi masih tersimpan.' : 'Sekitar 15 soal untuk mencari tempat mulai yang pas. Tesnya berhenti sendiri begitu levelmu ketemu.'}</p>
        {!cari && !!m?.n && <p class="hal-ket">Hasil terakhir: {m.l.toUpperCase()}, {new Date(m.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>}
        <button class="btn" onClick={() => go('cari')}>{cari ? 'Lanjutkan' : m?.n ? 'Cek lagi' : 'Mulai cek level'}</button></section>
      <section class="kartu"><h2>Tes level</h2><p class="hal-ket">Seperti ujian Goethe versi pendek, lengkap dengan nilainya.</p><ul class="dts">{LEVELS.map(baris)}</ul></section>
    </div>
    {kunci && x && <LembarKunci judul={x.judul} teks={x.teks} tutup={() => setK(null)}><button class="btn penuh" onClick={() => go(x.ke)}>{x.tes}</button><button class="btn alt penuh" onClick={() => setK(null)}>Tutup</button></LembarKunci>}
  </main>
}
