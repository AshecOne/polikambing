import { useState } from 'preact/hooks'
import { Panggung } from '../../ui/Peraga'
import { Bawah, benar, salah, tap, useSuara } from './alat'

/* Er lernt Deutsch: pilihan yang terketuk mengisi bagian kosong. Yang pertama meleset, dicoret, lalu diganti. */
const PILIH = ['lernst', 'lernt', 'lerne']

export default function Contoh() {
  const [v, setV] = useState(-1), [coret, setC] = useState(false), [nilai, setN] = useState<boolean | null>(null)
  useSuara()
  return <Panggung naskah={async p => {
    setV(-1); setC(false); setN(null); await p.tunggu(700)
    await p.ketuk('o0'); setV(0); p.bunyi(tap); await p.tunggu(200)
    await p.ketuk('cek'); setC(true); setN(false); p.bunyi(salah); await p.tunggu(1100)
    await p.ketuk('o1'); setV(1); setN(null); p.bunyi(tap); await p.tunggu(200)
    await p.ketuk('cek'); setN(true); p.bunyi(benar('Er lernt Deutsch.')); p.sembunyi(); await p.tunggu(2000)
  }}>
    <p class="pg-perintah">Pilih bentuk yang cocok</p>
    <p class="pg-arti">Dia belajar bahasa Jerman.</p>
    <p class="pg-kalimat" lang="de">Er <span class={`pg-celah${v >= 0 ? ' isi' : ''}${nilai ? ' jadi' : nilai === false ? ' pg-goyang' : ''}`}>{PILIH[v] ?? ''}</span> Deutsch.</p>
    <div class="pg-pilih tiga" lang="de">{PILIH.map((o, i) => <span key={o} data-p={`o${i}`} class={coret && !i ? 'coret' : v === i ? 'on' : nilai ? 'out' : ''}>{o}</span>)}</div>
    <Bawah siap={v >= 0} ok={!!nilai} hasil={nilai ? <>Untuk <b lang="de">er</b>, ekornya <b lang="de">-t</b>.</> : nilai === false && 'Belum pas. Ganti yang lain.'} />
  </Panggung>
}
