import { loadIndex, useLoad } from '../lib/content'
import { gedungKini, nomorOf } from '../lib/jalur'
import { ambil } from '../lib/sesi'
import { dueKeys, useSave } from '../lib/store'
import { go } from '../lib/util'
import { Kambing } from '../ui/Kambing'
import { Kepala } from '../ui/Kepala'
import { BATAS_PERBAIKI } from './Mix'
import { tujuanOf } from './Stadt'

const HARI = 864e5, NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
/** "3 hari", "5 jam", atau "beberapa menit". */
const lama = (ms: number) => (ms >= 2 * HARI ? `${Math.round(ms / HARI)} hari` : ms >= HARI ? 'sehari' : ms >= 36e5 ? `${Math.round(ms / 36e5)} jam` : 'beberapa menit')

/** Ulang: hanya kata yang sudah waktunya ditanya lagi. Kalau belum ada, diarahkan ke pelajaran berikutnya. */
export function Ulang() {
  const s = useSave(), [ix] = useLoad(loadIndex, 0), tempo = dueKeys(s), n = tempo.length, sekali = Math.min(n, BATAS_PERBAIKI)
  const semua = Object.values(s.bricks).filter(b => b.b), dekat = Math.min(...semua.map(b => b.due)) - Date.now(), sela = ambil('perbaiki'), lanjut = !!sela && Date.now() - sela.at < HARI / 2
  // Pelajaran berikutnya: gedung yang sedang dikerjakan di level tertinggi yang terbuka
  const kini = gedungKini(s, s.buka), u = ix?.find(x => x.id === kini), t = u && tujuanOf(s, u), belajar = <button class="btn" onClick={() => go(t?.ke ?? s.buka)}>{!t || !kini ? 'Lanjut belajar' : t.label === 'Mulai' ? `Mulai gedung ${nomorOf(kini)}` : t.label}</button>
  // Hari ini dan enam hari berikutnya. Yang sudah lewat waktunya masuk hari ini
  const pagi = new Date(); pagi.setHours(0, 0, 0, 0)
  const jadwal = Array.from({ length: 7 }, () => 0); semua.forEach(b => { const d = Math.max(0, Math.floor((b.due - +pagi) / HARI)); if (d < 7) jadwal[d]++ })
  const puncak = Math.max(1, ...jadwal), hari = (d: number) => (d === 0 ? 'hari ini' : d === 1 ? 'besok' : NAMA_HARI[(pagi.getDay() + d) % 7])
  return <main class="hal ber-nav" data-sky={s.level}><Kepala kini="ulang" />
    <div class={`hal-isi${semua.length ? ' dua' : ''}`}>
      <section class="kartu hal-utama"><div class="hal-judul"><Kambing lebar={72} senang={!!semua.length && !n} /><h1>{!semua.length ? 'Belum ada yang diulang' : n ? `${n} kata perlu diulang` : 'Semua masih segar'}</h1></div>
        {!semua.length ? <><p>Pelajari beberapa kata dulu. Nanti muncul di sini sebelum sempat terlupa.</p>{belajar}</>
          : !n ? <><p>Kata berikutnya ditanya {lama(dekat)} lagi. Sekarang waktunya belajar yang baru.</p>{belajar}</>
            : <><p>{n > BATAS_PERBAIKI ? `Sekali jalan ${BATAS_PERBAIKI} kata saja. Sisanya boleh nanti atau besok.` : 'Sebelum sempat terlupa.'}</p>
              <ul class="ulg-kata" aria-label="Kata yang ditanyakan">{tempo.slice(0, sekali).map(k => <li key={k} lang="de">{k.slice(k.indexOf('/') + 1)}</li>)}{n > sekali && <li class="sisa">dan {n - sekali} lagi</li>}</ul>
              <button class="btn" onClick={() => go('perbaiki')}>{lanjut ? 'Lanjutkan ulangan tadi' : `Ulang ${sekali} kata`}</button></>}
      </section>
      {!!semua.length && <section class="kartu"><h2>Kapan ditanya lagi</h2><p class="hal-ket">{semua.length} kata sudah kamu kenal. Makin sering tepat, makin jarang ditanya.</p>
        <ol class="jdw">{jadwal.map((x, d) => <li key={d} class={x ? (d ? '' : 'kini') : 'nol'} style={`--t:${x / puncak}`} aria-label={`${hari(d)}: ${x} kata`}><b aria-hidden="true">{x}</b><i aria-hidden="true" /><small aria-hidden="true">{hari(d)}</small></li>)}</ol></section>}
    </div>
  </main>
}
