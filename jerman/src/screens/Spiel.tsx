import { useEffect, useMemo, useState } from 'preact/hooks'
import type { GameId, Level, Unit } from '../lib/types'
import { loadUnit, useLoad } from '../lib/content'
import { finish, get } from '../lib/store'
import { ambil, buang, simpan } from '../lib/sesi'
import { preloadAudio, sfx } from '../lib/audio'
import { cap, go, shuffle } from '../lib/util'
import { workOf } from '../games/meta'
import { Meja, Round } from '../games/Round'
import { lanjutkan, tasksOf, type Awal, type Task } from '../games/ronde'
import { Gespraech, type Posisi as Giliran } from '../games/Gespraech'
import { Lesen, type Posisi as Baca } from '../games/Lesen'
import { Schreiben } from '../games/Schreiben'
import { Regel } from '../games/Regel'
import { Building } from '../ui/Building'
import { planOf } from '../buildings'
import { Far, slotsOf } from './Stadt'
import { Gagal, Say } from '../ui/bits'

interface Muat { u: Unit; tasks: Task[]; awal?: Awal; posisi: unknown }
/** Balok yang sudah tercat di gedung ini. */
const tercat = (u: Unit) => u.words.filter(w => get().bricks[`${u.id}/${w.de}`]?.b).length

export function Spiel({ unit, game }: { unit: string; game: GameId | 'regel' }) {
  const id = `${unit}-${game}`, [putaran, setPutaran] = useState(0), [score, setScore] = useState<number | null>(null), [maju, setMaju] = useState(false)
  const [m, err, ulangi] = useLoad<Muat>(async () => { const u = await loadUnit(unit), r = await lanjutkan(id); return { u, tasks: r?.tasks ?? tasksOf(u, game as GameId), awal: r?.awal, posisi: ambil(id) } }, `${id}/${putaran}`)
  const cat = useMemo(() => (m ? m.awal?.cat ?? tercat(m.u) : 0), [m]), lv = unit.slice(0, 2) as Level
  useEffect(() => preloadAudio(unit), [unit])
  const w = m ? workOf(m.u).find(x => x.id === game) : undefined
  if (m && !w) return <Meja sky={lv} title="Belum tersedia" back={unit}><div class="ask"><p>Bagian ini tidak ada di gedung ini.</p></div></Meja>
  if (err) return <Meja sky={lv} title="Belum bisa dibuka" back={unit}><div class="ask"><Gagal apa="Soalnya" ulang={ulangi} /></div></Meja>
  if (!m || !w) return <Meja sky={lv} title="" back={unit}><div /></Meja>
  const u = m.u, awal = () => { buang(id); setPutaran(putaran + 1) }, ingat = (p: object) => { simpan(id, p); setMaju(true) }
  const end = (s: number) => { buang(id); finish(unit, game, s); sfx('win'); setScore(s) }
  const meja = { sky: u.level, title: w.name, sub: w.fn, back: unit }
  if (score !== null && game !== 'regel') return <Feierabend u={u} game={game} score={score} baru={tercat(u) - cat} />
  if (game === 'regel') return <Meja {...meja}><Regel r={u.rule} unit={unit} done={() => { finish(unit, 'regel', 1); go(unit) }} /></Meja>
  if (game === 'gespraech') { const p = m.posisi as Giliran | null, ok = p && p.i <= u.gespraech.turns.length ? p : null; return <Meja {...meja} ulang={ok && !maju ? awal : undefined}><Gespraech key={putaran} g={u.gespraech} unit={unit} awal={ok} simpan={ingat} done={end} /></Meja> }
  if (game === 'lesen') { const p = m.posisi as Baca | null, ok = p && p.q <= u.lesen.qs.length ? p : null; return <Meja {...meja} ulang={ok && !maju ? awal : undefined}><Lesen key={putaran} l={u.lesen} unit={unit} awal={ok} simpan={ingat} done={end} /></Meja> }
  if (game === 'schreiben') return <Meja {...meja}><Schreiben s={u.schreiben} unit={unit} done={end} /></Meja>
  return <Round key={putaran} id={id} tasks={m.tasks} awal={m.awal} cat={cat} title={w.name} fn={w.fn} back={unit} ulang={awal} onDone={end} />
}

/** Penutup shift: gedungnya berubah, satu kalimat untuk dibawa pulang, selesai. */
function Feierabend({ u, game, score, baru }: { u: Unit; game: GameId; score: number; baru: number }) {
  const s = get(), slots = slotsOf(u, s), kerja = workOf(u)
  const keep = useMemo(() => { const x = shuffle(u.satz)[0]; return { de: cap(x.orders[0].map(i => x.chunks[i].t).join(' ')) + x.end, id: x.id } }, [])
  const i = kerja.findIndex(w => w.id === game), nxt = [...kerja.slice(i + 1), ...kerja.slice(0, i)].find(w => s.done[u.id]?.[w.id] === undefined)
  return <main class="meja feier" data-sky={u.level}><Far /><div class="stage grow"><Building plan={planOf(u.level, u.n)} slots={slots} /></div>
    <footer class="foot end"><div class="note"><h2 lang="de">Feierabend!</h2>
      <p>{baru > 0 ? `${baru} balok baru dicat. ` : ''}{game === 'schreiben' ? `Tulisanmu tersimpan di buku proyek. ${Math.round(score * u.schreiben.points.length)} dari ${u.schreiben.points.length} poin sudah ada.` : score >= 0.99 ? 'Semua pas di percobaan pertama.' : `${Math.round(score * 100)}% pas di percobaan pertama.`}</p>
      <p class="take"><b lang="de">{keep.de}</b> <Say de={keep.de} unit={u.id} /><br />{keep.id}</p></div>
      <div class="two"><button class="btn inv" onClick={() => go(u.id)}>Ke gedung</button>{nxt && <button class="btn ghosted" onClick={() => go(`${u.id}-${nxt.id}`)}>{nxt.name}</button>}</div></footer></main>
}
