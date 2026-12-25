import { useMemo, useState } from 'preact/hooks'
import { LEVELS, type GameId, type Level, type Unit } from '../lib/types'
import { loadIndex, loadUnit, useLoad } from '../lib/content'
import { bebas, gedungKini, gedungTerbuka, idOf, jalanTerbuka, langkahSelesai, levelOf, nomorOf } from '../lib/jalur'
import { caraOf, dueKeys, get, KOKOH, type Save } from '../lib/store'
import { jamakOf } from '../lib/kata'
import { buang } from '../lib/sesi'
import { sfx } from '../lib/audio'
import { go, shuffle } from '../lib/util'
import { Meja, Round } from '../games/Round'
import { lanjutkan, tasksOf, type Awal, type Task } from '../games/ronde'
import { Gagal } from '../ui/bits'
import { Gerbang } from '../ui/Gerbang'
import { Kambing } from '../ui/Kambing'

/** Paling banyak sekian kata sekali jalan, supaya ulangan tidak pernah terasa menumpuk. */
export const BATAS_PERBAIKI = 10
const besar = (l: string) => l.toUpperCase()
/** perbaiki = kata yang jatuh tempo, dibuka dari Ulang. campur = soal acak dari satu level atau semuanya, jenis soalnya berselang-seling, dibuka dari Main. */
export function Mix({ mode, scope }: { mode: 'perbaiki' | 'campur'; scope: string }) {
  const id = mode + (scope && '-' + scope), [putaran, setPutaran] = useState(0), [end, setEnd] = useState<Task[] | null>(null), lv = useMemo(() => (LEVELS.find(l => scope.startsWith(l)) ?? get().level) as Level, [])
  // Ulangan yang terpotong hanya dilanjutkan di hari yang sama: besok jadwalnya sudah lain
  const [m, err, ulangi] = useLoad<{ tasks: Task[]; awal?: Awal }>(async () => (await lanjutkan(id, mode === 'perbaiki' ? 0.5 : 14)) ?? { tasks: await (mode === 'perbaiki' ? repair(scope) : tour(scope)) }, putaran)
  const ulang = mode === 'perbaiki', title = ulang ? 'Ulang kata' : scope ? `Campuran ${besar(scope)}` : 'Campuran semua level', tasks = m?.tasks, meja = { sky: lv, title, back: ulang ? 'ulang' : 'main' }
  const lagi = () => { buang(id); setEnd(null); setPutaran(putaran + 1) }
  if (err || !tasks) return <Meja {...meja}><div class="ask center">{err && <Gagal apa="Soalnya" ulang={ulangi} />}</div></Meja>
  if (!tasks.length) {
    const s = get(), kini = gedungKini(s, lv) ?? idOf(lv, 1)
    if (!ulang && !jalanTerbuka(s, lv)) return <Meja {...meja}><div class="ask center"><Gerbang l={lv} /></div></Meja>
    return <Meja {...meja}><div class="ask center"><Kambing lebar={96} />{ulang ? <><h1>Tidak ada yang perlu diulang</h1><p>Semua kata yang sudah kamu pelajari masih segar. Kembali lagi besok.</p></> : <><h1>Belum ada bahannya</h1><p>Soalnya diambil dari permainan yang sudah kamu coba di Belajar.</p></>}<div class="mx-aksi"><button class="btn" onClick={() => go(ulang ? lv : kini)}>Lanjut belajar</button></div></div></Meja>
  }
  if (end) {
    const benar = tasks.length - end.length, byLv = LEVELS.map(l => { const n = tasks.filter(t => t.unit.startsWith(l)).length; return { l, n, ok: n - end.filter(t => t.unit.startsWith(l)).length } }).filter(x => x.n)
    const us = [...new Set(end.map(t => t.unit))].slice(0, 4), sisa = ulang ? dueKeys(get(), scope).length : 0
    return <Meja {...meja}><div class="ask center"><Kambing lebar={96} senang /><h1>{!end.length ? 'Benar semua!' : `${benar} dari ${tasks.length} benar`}</h1>
      {!ulang && byLv.length > 1 && <Batang rows={byLv} />}
      {ulang ? <p>{end.length ? 'Yang meleset kembali lebih cepat, yang tepat muncul lebih jarang.' : 'Kata-kata ini muncul lagi beberapa hari ke depan.'}{sisa > 0 && ` Masih ada ${sisa} kata lagi, boleh sekarang atau besok.`}</p>
        : !!us.length && <p>Yang meleset dari {us.map((u, i) => <>{i ? ', ' : ''}<a href={'#' + u}>{besar(levelOf(u))} gedung {nomorOf(u)}</a></>)}.</p>}
      <div class="mx-aksi">{ulang ? <><button class="btn" onClick={() => go('ulang')}>Selesai</button>{sisa > 0 && <button class="btn alt" onClick={lagi}>Ulang {Math.min(sisa, BATAS_PERBAIKI)} kata lagi</button>}</>
        : <><button class="btn" onClick={lagi}>Main lagi</button><button class="btn alt" onClick={() => go('main')}>Pilih permainan lain</button></>}</div></div></Meja>
  }
  return <Round key={putaran} id={id} tasks={tasks} awal={m.awal} cat={0} title={title} back={meja.back} fn={ulang ? 'Kata yang hampir terlupa' : 'Soal acak'} ulang={lagi} onDone={(_, miss) => { sfx('win'); setEnd(miss) }} />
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
/** Jenis soal yang boleh keluar dari sebuah gedung: semuanya kalau gedungnya bebas, kalau belum hanya langkah yang sudah selesai. Kosong = belum ada bahan. */
function jenisDari(s: Save, unit: string): GameId[] {
  if (!gedungTerbuka(s, unit)) return []
  if (bebas(s, unit)) return KINDS
  const j = KINDS.filter(g => langkahSelesai(s, unit, g)); return j.length ? j : langkahSelesai(s, unit, 'artikel') ? ['artikel'] : []
}
/** n soal dari gedung-gedung ini, dibagi rata, dan jenisnya berganti tiap soal. */
function campur(us: Unit[], n: number): Task[] {
  const s = get(), urutan = Array.from({ length: n }, (_, i) => { const a = i % us.length, u = us[a], j = jenisDari(s, u.id); return { u, g: j[(a + Math.floor(i / us.length)) % j.length] } }), stok = new Map<string, Task[]>()
  // Soal sejenis dari gedung yang sama diambil sekaligus, supaya tidak ada yang keluar dua kali
  for (const { u, g } of urutan) { const k = u.id + g; if (!stok.has(k)) stok.set(k, tasksOf(u, g, urutan.filter(x => x.u === u && x.g === g).length)) }
  return urutan.flatMap(({ u, g }) => stok.get(u.id + g)!.shift() ?? [])
}
async function tour(scope: string): Promise<Task[]> {
  const s = get(), ada = (await loadIndex()).map(u => u.id).filter(u => u.startsWith(scope) && jenisDari(s, u).length), ambil = (l: string, n: number) => Promise.all(shuffle(ada.filter(u => u.startsWith(l))).slice(0, n).map(loadUnit))
  if (scope) { const us = await ambil(scope, 5); return us.length ? campur(us, 10) : [] }
  return (await Promise.all(LEVELS.map(l => ambil(l, 3)))).flatMap(us => (us.length ? campur(us, 3) : []))
}
