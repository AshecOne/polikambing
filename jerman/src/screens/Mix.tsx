import { useMemo, useState } from 'preact/hooks'
import { LEVELS, type GameId, type Level, type Unit } from '../lib/types'
import { loadIndex, loadUnit, useLoad } from '../lib/content'
import { caraOf, dueKeys, get, KOKOH } from '../lib/store'
import { jamakOf } from '../lib/kata'
import { buang } from '../lib/sesi'
import { sfx } from '../lib/audio'
import { go, shuffle } from '../lib/util'
import { Meja, Round } from '../games/Round'
import { lanjutkan, tasksOf, type Awal, type Task } from '../games/ronde'
import { Gagal } from '../ui/bits'

/** Paling banyak sekian balok sekali jalan, supaya ulangan tidak pernah terasa menumpuk. */
export const BATAS_PERBAIKI = 10
/** perbaiki = balok yang jatuh tempo. campur = satu gedung/jalan/kota, jenis soal berselang-seling. */
export function Mix({ mode, scope }: { mode: 'perbaiki' | 'campur'; scope: string }) {
  const id = mode + (scope && '-' + scope), [putaran, setPutaran] = useState(0), [end, setEnd] = useState<{ score: number; miss: Task[] } | null>(null), lv = useMemo(() => (LEVELS.find(l => scope.startsWith(l)) ?? get().level) as Level, [])
  // Ulangan yang terpotong hanya dilanjutkan di hari yang sama: besok jadwalnya sudah lain
  const [m, err, ulangi] = useLoad<{ tasks: Task[]; awal?: Awal }>(async () => (await lanjutkan(id, mode === 'perbaiki' ? 0.5 : 14)) ?? { tasks: await (mode === 'perbaiki' ? repair(scope) : tour(scope)) }, putaran)
  const title = mode === 'perbaiki' ? 'Perbaiki balok' : scope ? `Keliling ${scope.toUpperCase()}` : 'Keliling kota', tasks = m?.tasks
  if (err || !tasks) return <Meja sky={lv} title={title} back={lv}><div class="ask">{err && <Gagal apa="Soalnya" ulang={ulangi} />}</div></Meja>
  if (!tasks.length) return <Meja sky={lv} title={title} back={lv}><div class="ask center"><h1>Semua masih kokoh</h1><p>Belum ada balok yang perlu diperbaiki. Datang lagi besok, atau bangun gedung baru.</p></div><footer class="foot"><div class="note" /><button class="btn inv" onClick={() => go(lv)}>Kembali</button></footer></Meja>
  if (end) {
    const byLv = LEVELS.map(l => { const all = tasks.filter(t => t.unit.startsWith(l)), bad = end.miss.filter(t => t.unit.startsWith(l)); return { l, n: all.length, ok: all.length - bad.length } }).filter(x => x.n)
    // Satu soal meleset dari tiga masih dianggap lolos
    const guess = mode === 'campur' && !scope ? byLv.find(x => x.ok / x.n < 0.6)?.l ?? 'c2' : null, houses = [...new Set(end.miss.map(t => t.unit))].slice(0, 4)
    const sisa = mode === 'perbaiki' ? dueKeys(get(), scope).length : 0
    return <Meja sky={lv} title={title} back={lv}><div class="ask center"><h1 lang="de">Feierabend!</h1><p>{tasks.length - end.miss.length} dari {tasks.length} pas di percobaan pertama.</p>
      {guess && <><Batang rows={byLv} /><p>Perkiraan kasar: sekitar <b>{guess.toUpperCase()}</b>. Hanya tiga soal per level, jadi <a href="#cari">tes penempatan</a> lebih bisa dipegang.</p></>}
      {!!houses.length && <p>Layak dikunjungi lagi: {houses.map((h, i) => <>{i ? ', ' : ''}<a href={'#' + h}>{h.toUpperCase()}</a></>)}</p>}
      {sisa > 0 && <p>Masih ada {sisa} balok longgar. Cukup untuk hari ini, sisanya bisa besok.</p>}</div>
      <footer class="foot fit"><div class="note" />{guess ? <button class="btn inv" onClick={() => go(guess)}>Ke jalan {guess.toUpperCase()}</button> : <button class="btn inv" onClick={() => go(lv)}>Selesai</button>}</footer></Meja>
  }
  return <Round key={putaran} id={id} tasks={tasks} awal={m.awal} cat={0} title={title} back={lv} fn={mode === 'perbaiki' ? 'Kata yang hampir terlupa' : 'Campuran semua permainan'} ulang={() => { buang(id); setPutaran(putaran + 1) }} onDone={(score, miss) => { sfx('win'); setEnd({ score, miss }) }} />
}
/** Hasil per level sebagai deretan balok. */
export const Batang = ({ rows }: { rows: { l: string; n: number; ok: number }[] }) => <div class="bars">{rows.map(x => <div key={x.l} role="img" aria-label={`${x.l.toUpperCase()}: ${x.ok} dari ${x.n} benar`}><b>{x.l.toUpperCase()}</b>{Array.from({ length: x.n }, (_, i) => <i key={i} class={i < x.ok ? 'on' : ''} />)}</div>)}</div>

async function repair(scope: string): Promise<Task[]> {
  const s = get(), keys = dueKeys(s, scope).slice(0, BATAS_PERBAIKI), ix = await loadIndex()
  return keys.flatMap((k): Task[] => {
    const [u, de] = [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)], b = ix.find(x => x.id === u), item = b?.words.find(w => w.de === de), t = s.bricks[k]
    if (!b || !item) return []
    if (t.b < 2) return [{ g: 'artikel', unit: u, item, pool: b.words }]
    // Kata yang sudah hampir kokoh sekali ditanya bentuk jamaknya, supaya diingat dengan cara lain
    return t.b >= KOKOH - 1 && jamakOf(item) && !caraOf(t).includes('p') ? [{ g: 'jamak', unit: u, item }] : [{ g: 'ingat', unit: u, item }]
  })
}
const KINDS: GameId[] = ['satz', 'endung', 'hoeren', 'fehler', 'werk']
async function tour(scope: string): Promise<Task[]> {
  const ix = await loadIndex(), units = ix.filter(u => u.id.startsWith(scope)).map(u => u.id), lvs = LEVELS.filter(l => units.some(u => u.startsWith(l)))
  const picks = scope ? shuffle(units).slice(0, 5) : lvs.flatMap(l => shuffle(units.filter(u => u.startsWith(l))).slice(0, 3))
  const us: Unit[] = await Promise.all(picks.map(loadUnit)); let k = Math.floor(Math.random() * 5)
  return us.flatMap(u => (scope ? [0, 1] : [0]).flatMap(() => tasksOf(u, KINDS[k++ % KINDS.length], 1)))
}
