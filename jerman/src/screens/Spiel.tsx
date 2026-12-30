import { useEffect, useMemo, useState } from 'preact/hooks'
import type { GameId, Level, Unit } from '../lib/types'
import { loadUnit, useLoad } from '../lib/content'
import { finish, get } from '../lib/store'
import { ambil, buang, simpan } from '../lib/sesi'
import { hush, preloadAudio, sfx } from '../lib/audio'
import { go } from '../lib/util'
import { workOf } from '../games/meta'
import { Meja, Round } from '../games/Round'
import { lanjutkan, tasksOf, type Awal, type Task } from '../games/ronde'
import { Gespraech, type Posisi as Giliran } from '../games/Gespraech'
import { Lesen, type Posisi as Baca } from '../games/Lesen'
import { Schreiben } from '../games/Schreiben'
import { Regel, type Posisi as Halaman } from '../games/Regel'
import { Gagal } from '../ui/bits'
import { Pemandu } from '../ui/Pemandu'
import { langkahTerbuka } from '../lib/jalur'
import { Feierabend } from './Feierabend'
import { Haus } from './Haus'

interface Muat { u: Unit; tasks: Task[]; awal?: Awal; posisi: unknown }
/** Balok yang sudah tercat di gedung ini. */
const tercat = (u: Unit) => u.words.filter(w => get().bricks[`${u.id}/${w.de}`]?.b).length

export function Spiel({ unit, game }: { unit: string; game: GameId | 'regel' }) {
  const id = `${unit}-${game}`, [putaran, setPutaran] = useState(0), [score, setScore] = useState<number | null>(null), [maju, setMaju] = useState(false)
  const [m, err, ulangi] = useLoad<Muat>(async () => { const u = await loadUnit(unit), r = await lanjutkan(id); return { u, tasks: r?.tasks ?? tasksOf(u, game as GameId), awal: r?.awal, posisi: ambil(id) } }, `${id}/${putaran}`)
  const cat = useMemo(() => (m ? m.awal?.cat ?? tercat(m.u) : 0), [m]), lv = unit.slice(0, 2) as Level, tutup = useMemo(() => !!m && !langkahTerbuka(get(), m.u, game), [m])
  useEffect(() => preloadAudio(unit), [unit])
  const w = m ? workOf(m.u).find(x => x.id === game) : undefined
  if (m && !w) return <Meja sky={lv} title="Belum tersedia" back={unit}><div class="ask"><p>Bagian ini tidak ada di gedung ini.</p></div></Meja>
  if (err) return <Meja sky={lv} title="Belum bisa dibuka" back={unit}><div class="ask"><Gagal apa="Soalnya" ulang={ulangi} /></div></Meja>
  if (!m || !w) return <Meja sky={lv} title="" back={unit}><div /></Meja>
  if (tutup) return <Haus unit={unit} />   // alamat yang diketik langsung: langkahnya belum terbuka, jadi gedungnya saja yang diperlihatkan
  const u = m.u, awal = () => { buang(id); setPutaran(putaran + 1) }, ingat = (p: object) => { simpan(id, p); setMaju(true) }
  const end = (s: number) => { hush(); buang(id); finish(unit, game, s); sfx('win'); setScore(s) }
  const meja = { sky: u.level, title: w.name, sub: w.fn, back: unit }
  if (score !== null && game !== 'regel') return <Feierabend u={u} game={game} score={score} baru={tercat(u) - cat} />
  if (game === 'regel') { const p = m.posisi as Halaman | null, ok = p && p.i > 0 ? p : null; return <Regel key={putaran} r={u.rule} unit={unit} meja={{ sky: u.level, title: w.name, ket: w.fn, back: unit }} awal={ok} simpan={ingat} ulang={ok && !maju ? awal : undefined} done={() => { buang(id); finish(unit, 'regel', 1); go(unit) }} /> }
  if (game === 'gespraech') { const p = m.posisi as Giliran | null, ok = p && p.i <= u.gespraech.turns.length ? p : null; return <Pemandu langkah="gespraech"><Meja {...meja} ulang={ok && !maju ? awal : undefined}><Gespraech key={putaran} g={u.gespraech} unit={unit} awal={ok} simpan={ingat} done={end} /></Meja></Pemandu> }
  if (game === 'lesen') { const p = m.posisi as Baca | null, ok = p && p.q <= u.lesen.qs.length ? p : null; return <Pemandu langkah="lesen"><Meja {...meja} ulang={ok && !maju ? awal : undefined}><Lesen key={putaran} l={u.lesen} unit={unit} awal={ok} simpan={ingat} done={end} /></Meja></Pemandu> }
  if (game === 'schreiben') return <Pemandu langkah="schreiben"><Meja {...meja}><Schreiben s={u.schreiben} unit={unit} done={end} /></Meja></Pemandu>
  return <Round key={putaran} id={id} tasks={m.tasks} awal={m.awal} cat={cat} title={w.name} fn={w.fn} back={unit} ulang={awal} onDone={end} />
}
