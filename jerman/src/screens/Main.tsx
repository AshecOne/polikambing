import { useState } from 'preact/hooks'
import type { GameId, Level } from '../lib/types'
import { loadIndex, loadUnit, useLoad } from '../lib/content'
import { get, patch, useSave } from '../lib/store'
import { sfx } from '../lib/audio'
import { buang } from '../lib/sesi'
import { cap, go, shuffle } from '../lib/util'
import { bebas, gedungTerbuka, jalanTerbuka, langkahSelesai, nomorOf } from '../lib/jalur'
import { WORK } from '../games/meta'
import { lanjutkan, PER_RONDE, tasksOf, type Awal, type Task } from '../games/ronde'
import { Meja, Round } from '../games/Round'
import { Glyph } from '../ui/Glyph'
import { Gagal } from '../ui/bits'
import { Gembok } from '../ui/icons'
import { Gerbang, LembarKunci } from '../ui/Gerbang'
import { Kambing } from '../ui/Kambing'
import { Kepala } from '../ui/Kepala'
import { PilihLevel } from '../ui/PilihLevel'

const BEBAS: GameId[] = ['gespraech', 'lesen', 'schreiben']   // satu gedung sekali jalan, tidak dicampur
/** Gedung yang bahannya boleh dipakai sebuah permainan: langkah itu sudah pernah selesai di sana, atau gedungnya bebas. */
const bahan = (l: Level, g: GameId, ada: string[]) => { const s = get(); return ada.filter(u => u.startsWith(l) && gedungTerbuka(s, u) && (bebas(s, u) || langkahSelesai(s, u, g))) }

/** Menu Main: tiap permainan sekali jalan dari semua gedung yang sudah dikerjakan. Permainannya terbuka setelah pertama kali ditemui di Belajar. */
export function Main() {
  const s = useSave(), l = s.level, [ix, err, ulang] = useLoad(loadIndex, 0), [kunci, setK] = useState<(typeof WORK)[number] | null>(null), ada = ix?.map(u => u.id) ?? []
  const main = WORK.filter(w => w.id !== 'kenal' && w.id !== 'regel') as { id: GameId; name: string; fn: string }[], isi = main.map(w => ({ w, us: bahan(l, w.id, ada) })), terbuka = isi.filter(x => x.us.length)
  const buka = (g: GameId, us: string[]) => go(BEBAS.includes(g) ? `${shuffle(us)[0]}-${g}` : `main-${l}-${g}`)
  return <main class="mn ber-nav" data-sky={l}><Kepala kini="main" />
    <div class="mn-isi"><PilihLevel kini={l} pilih={x => patch(d => { d.level = x })} />
      {!jalanTerbuka(s, l) ? <Gerbang l={l} kembali={() => patch(d => { d.level = d.buka })} /> : err ? <Gagal apa="Daftar permainannya" ulang={ulang} /> : !ix ? <p role="status">Memuat</p> : <>
        {terbuka.length > 1 ? <a class="kartu mn-campur" href={`#campur-${l}`}><Kambing lebar={56} /><span><b>Campuran {l.toUpperCase()}</b><small>Soal dari semua permainan yang sudah kamu kenal</small></span><span class="btn">Main</span></a>
          : !terbuka.length && <div class="kartu mn-campur"><Kambing lebar={56} /><span><b>Kenalan dulu lewat Belajar</b><small>Setiap permainan terbuka setelah kamu mencobanya sekali di sana.</small></span><a class="btn" href={'#' + l}>Ke Belajar</a></div>}
        <ul class="mn-daftar">{isi.map(({ w, us }) => <li key={w.id}><button class={`kartu${us.length ? '' : ' kunci'}`} onClick={() => { sfx('tap'); us.length ? buka(w.id, us) : setK(w) }}>
          <Glyph g={w.id} on={!!us.length} /><span><b>{w.name}</b><small>{cap(w.fn)}</small></span>{us.length ? null : <Gembok />}</button></li>)}</ul></>}
    </div>
    {kunci && <LembarKunci judul={kunci.name} teks="Terbuka setelah kamu mencobanya sekali di Belajar." tutup={() => setK(null)}>
      <button class="btn penuh" onClick={() => go(l)}>Ke Belajar</button><button class="btn alt penuh" onClick={() => setK(null)}>Tutup</button></LembarKunci>}
  </main>
}

/** Satu permainan, soalnya berselang-seling dari gedung-gedung yang sudah dikerjakan. */
export function MainSatu({ level, game }: { level: Level; game: string }) {
  const w = WORK.find(x => x.id === game), id = `main-${level}-${game}`, [putaran, setP] = useState(0), [akhir, setA] = useState<{ n: number; miss: Task[] } | null>(null)
  const [m, err, ulang] = useLoad<{ tasks: Task[]; awal?: Awal }>(async () => (await lanjutkan(id)) ?? { tasks: await susun(level, game as GameId) }, putaran)
  const lagi = () => { buang(id); setA(null); setP(putaran + 1) }
  if (err || !w || !m || !m.tasks.length) return <Meja sky={level} title={w?.name ?? 'Main'} back="main"><div class="ask center">{err ? <Gagal apa="Soalnya" ulang={ulang} /> : (!w || m) && <><h1>Belum terbuka</h1><p>Coba dulu permainan ini sekali di Belajar.</p><button class="btn" onClick={() => go(level)}>Ke Belajar</button></>}</div></Meja>
  if (akhir) {
    const benar = akhir.n - akhir.miss.length, us = [...new Set(akhir.miss.map(t => t.unit))].slice(0, 3)
    return <Meja sky={level} title={w.name} back="main"><div class="ask center"><Kambing lebar={96} senang /><h1>{benar === akhir.n ? 'Benar semua!' : `${benar} dari ${akhir.n} benar`}</h1>
      {!!us.length && <p>Yang meleset dari {us.map((u, i) => <>{i ? ', ' : ''}<a href={`#${u}`}>{level.toUpperCase()} gedung {nomorOf(u)}</a></>)}.</p>}
      <div class="aksi"><button class="btn" onClick={lagi}>Main lagi</button><button class="btn alt" onClick={() => go('main')}>Pilih permainan lain</button></div></div></Meja>
  }
  return <Round key={putaran} id={id} tasks={m.tasks} awal={m.awal} cat={0} title={w.name} back="main" fn={w.fn} ulang={lagi} onDone={(_, miss) => { sfx('win'); setA({ n: m.tasks.length, miss }) }} />
}
async function susun(l: Level, g: GameId): Promise<Task[]> {
  if (!(g in PER_RONDE)) return []
  const us = shuffle(bahan(l, g, (await loadIndex()).map(u => u.id))).slice(0, 5); if (!us.length) return []
  const n = Math.min(10, PER_RONDE[g as keyof typeof PER_RONDE]), tiap = Math.ceil(n / us.length)
  return shuffle((await Promise.all(us.map(loadUnit))).flatMap(u => tasksOf(u, g, tiap))).slice(0, n)
}
