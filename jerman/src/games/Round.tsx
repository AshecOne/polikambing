import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { Level } from '../lib/types'
import { Close } from '../ui/icons'
import { buang } from '../lib/sesi'
import { go } from '../lib/util'
import { Artikel, Ingat } from './Artikel'
import { Endung } from './Endung'
import { Fehler } from './Fehler'
import { Jamak } from './Jamak'
import { Hoeren, Satz, Werk } from './Rail'
import { catat, simpanRonde, type Awal, type Task } from './ronde'

/** Ruang main: langit level sebagai meja, lantai hitam sebagai tempat memasang. */
export function Meja({ sky, title, sub, back, left, total, ulang, children }: { sky: Level; title: string; sub?: string; back: string; left?: number; total?: number; ulang?: () => void; children: ComponentChildren }) {
  return <main class="meja" data-sky={sky}>
    <header class="mtop"><button class="icon" aria-label="Tutup" onClick={() => go(back)}><Close /></button><div><b>{title}</b>{sub && <span>{sub}</span>}</div>
      {total ? <div class="prog" role="img" aria-label={`${total - (left ?? 0)} dari ${total}`}>{Array.from({ length: total }, (_, i) => <i key={i} class={i < total - (left ?? 0) ? 'on' : ''} />)}</div> : null}</header>
    {ulang && <p class="lanjutan">Dilanjutkan dari tadi. <button type="button" onClick={ulang}>Mulai dari awal</button></p>}
    {children}
  </main>
}

/** Antrean soal. Yang meleset kembali lagi sekali, beberapa soal kemudian. Posisinya disimpan setelah tiap soal. */
export function Round({ id, tasks, awal, cat, title, back, fn, ulang, onDone }: { id: string; tasks: Task[]; awal?: Awal; cat: number; title: string; back: string; fn?: string; ulang: () => void; onDone: (score: number, missed: Task[]) => void }) {
  const [q, setQ] = useState(() => (awal?.q ?? tasks.map((_, i) => [i, 0])).map(([i, again]) => ({ t: tasks[i], i, again: !!again }))), [n, setN] = useState(0), [miss, setMiss] = useState<number[]>(awal?.miss ?? []), soal = useRef<HTMLDivElement>(null)
  // Soal baru: fokus keyboard dan pembaca layar pindah ke pertanyaannya, kecuali kotak isian sudah mengambilnya
  useEffect(() => { if (n && document.activeElement === document.body) soal.current?.focus({ preventScroll: true }) }, [n])
  const cur = q[0]; if (!cur) return null
  const done = (first: boolean) => {
    const m = first || cur.again ? miss : [...miss, cur.i], rest = q.slice(1)
    if (!cur.again) catat(cur.t, first)
    if (!first && !cur.again) rest.splice(Math.min(3, rest.length), 0, { ...cur, again: true })
    if (!rest.length) { buang(id); onDone(1 - m.length / tasks.length, m.map(i => tasks[i])) }
    else { simpanRonde(id, tasks, { q: rest.map(x => [x.i, +x.again]), miss: m, cat }); setMiss(m); setQ(rest); setN(n + 1) }
  }
  const p = { unit: cur.t.unit, help: cur.i < 2, done }
  const t = cur.t
  return <Meja sky={t.unit.slice(0, 2) as Level} title={title} sub={cur.again ? 'Sekali lagi yang tadi' : fn} back={back} left={q.filter(x => !x.again).length} total={tasks.length} ulang={awal && !n ? ulang : undefined}>
    <div class="soal" ref={soal} tabIndex={-1} role="group" aria-label={`Soal ${n + 1}`}>
      {t.g === 'artikel' ? <Artikel key={n} {...p} item={t.item} pool={t.pool} /> : t.g === 'ingat' ? <Ingat key={n} {...p} item={t.item} /> : t.g === 'jamak' ? <Jamak key={n} {...p} item={t.item} /> : t.g === 'satz' ? <Satz key={n} {...p} item={t.item} /> : t.g === 'endung' ? <Endung key={n} {...p} item={t.item} /> : t.g === 'hoeren' ? <Hoeren key={n} {...p} item={t.item} /> : t.g === 'werk' ? <Werk key={n} {...p} item={t.item} /> : <Fehler key={n} {...p} item={t.item} />}
    </div>
  </Meja>
}
