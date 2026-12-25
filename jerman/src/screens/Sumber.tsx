import { loadSources, useLoad } from '../lib/content'
import { useSave } from '../lib/store'
import { go } from '../lib/util'
import { Gagal } from '../ui/bits'
import { Back } from '../ui/icons'
const BASE: [string, string, string, string][] = [
  ['Tatoeba', 'https://tatoeba.org', 'CC BY 2.0 FR', 'Hampir semua kalimat latihan. Hanya kalimat dari penutur asli Jerman yang dipakai; nomor kalimatnya tertera di tiap soal.'],
  ['DWDS, daftar kata Goethe-Zertifikat A1–B1', 'https://www.dwds.de/lemma/wortschatz-goethe-zertifikat', 'rujukan', 'Dasar pemilihan kosakata A1 sampai B1 beserta artikelnya.'],
  ['Wiktionary bahasa Jerman', 'https://de.wiktionary.org', 'CC BY-SA 4.0', 'Gender, bentuk jamak, dan kosakata B2 ke atas, lewat data kaikki.org.'],
  ['Goethe-Institut', 'https://www.goethe.de/de/spr/prf.html', 'rujukan', 'Bentuk dan bobot ujian tiap level. Tidak ada soal asli yang disalin.'],
  ['DW Learn German, Nicos Weg', 'https://learngerman.dw.com', 'rujukan', 'Urutan tema dan tata bahasa A1 sampai B1.'],
  ['Erkundungen B2, C1, C2 (Schubert-Verlag)', 'https://www.schubert-verlag.de', 'rujukan', 'Urutan tema dan tata bahasa B2 sampai C2.'],
  ['Thorsten-Voice dan Kerstin, lewat Piper', 'https://github.com/thorstenMueller/Thorsten-Voice', 'CC0', 'Suara Jerman di aplikasi ini sintetis, dilatih dari rekaman penutur asli.'],
]
export function Sumber() {
  const s = useSave(), [t, err, ulangi] = useLoad(loadSources, 0), list = Object.values(t ?? {}).sort((a, b) => a.title.localeCompare(b.title))
  return <main class="page"><header class="plain"><button class="icon" aria-label="Kembali" onClick={() => go(s.level)}><Back /></button><h1>Sumber materi</h1><p>Kalimat dan teks diambil dari sumber terbuka lalu dicocokkan otomatis dengan aslinya. Terjemahan Indonesia, penjelasan, dan soal pemahaman disusun untuk aplikasi ini.</p></header>
    <ul class="srcs">{BASE.map(([a, u, l, d]) => <li key={a}><a href={u} target="_blank" rel="noreferrer">{a}</a><em>{l}</em><p>{d}</p></li>)}</ul>
    {err && <Gagal apa="Daftar sumber" ulang={ulangi} />}
    {!!list.length && <><h2>Teks dan rujukan tata bahasa</h2><ul class="srcs small">{list.map(x => <li key={x.url + x.title}><a href={x.url} target="_blank" rel="noreferrer">{x.title}</a><em>{x.lic}</em>{x.by && <p>{x.by}</p>}</li>)}</ul></>}</main>
}
