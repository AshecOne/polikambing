import type { ComponentChildren } from 'preact'
import { useContext, useEffect, useRef, useState } from 'preact/hooks'
import type { Level } from '../lib/types'
import { Close, Kiri } from '../ui/icons'
import { Pemandu } from '../ui/Pemandu'
import { TombolTutor, TutorCtx } from '../ui/Kambing'
import { hush } from '../lib/audio'
import { buang } from '../lib/sesi'
import { go } from '../lib/util'
import { Artikel, Ingat } from './Artikel'
import { Endung } from './Endung'
import { Fehler } from './Fehler'
import { Jamak } from './Jamak'
import { Hoeren, Satz, Werk } from './Rail'
import { catat, simpanRonde, type Awal, type Task } from './ronde'

/** Ruang main: kepala dengan kemajuan, lalu papan kertas di atas langit level.
 * `mundur` = ada halaman sebelumnya: panahnya di kiri, tombol tutupnya pindah ke kanan.
 * `sub` = keterangan penting; di HP menggantikan judul bila ada hitungan soal, dan kalau isinya sendiri hitungan ("Kata 3 dari 16") menjadi hitungannya. `ket` = tambahan yang hanya tampil di layar lebar. */
export function Meja({ sky, title, sub, ket, back, mundur, left, total, ulang, children }: { sky: Level; title: string; sub?: string; ket?: string; back: string; mundur?: () => void; left?: number; total?: number; ulang?: () => void; children: ComponentChildren }) {
  const tutor = useContext(TutorCtx), sudah = total ? total - (left ?? 0) : 0, kini = Math.min(total ?? 0, sudah + 1), cacah = /\d dari \d/.test(sub ?? '')
  const tutup = <button key="tutup" type="button" class="icon" aria-label="Tutup" onClick={() => go(back)}><Close /></button>
  return <main class="meja" data-sky={sky}>
    <header class="mtop">{mundur ? <button key="mundur" type="button" class="icon balik" aria-label="Halaman sebelumnya" onClick={mundur}><Kiri /></button> : tutup}
      <div class="mjd"><p>{title && <b class={sub && total && !cacah ? 'ganti' : ''}>{title}</b>}{sub && <span class={cacah ? 'cacah' : ''}>{sub}</span>}{ket && <small>{ket}</small>}{total && !cacah ? <em aria-hidden="true">{kini} dari {total}</em> : null}</p>
        {total ? <div class="prog" role="img" aria-label={`Soal ${kini} dari ${total}, ${sudah} sudah selesai`}>{Array.from({ length: total }, (_, i) => <i key={i} class={i < sudah ? 'on' : i === sudah ? 'kini' : ''} />)}</div> : null}</div>
      {(tutor || mundur) && <div class="mtop-k">{tutor && <TombolTutor saat={tutor} />}{mundur && tutup}</div>}</header>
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
    hush()   // ucapan soal ini tidak ikut ke soal berikutnya
    const m = first || cur.again ? miss : [...miss, cur.i], rest = q.slice(1)
    if (!cur.again) catat(cur.t, first)
    if (!first && !cur.again) rest.splice(Math.min(3, rest.length), 0, { ...cur, again: true })
    if (!rest.length) { buang(id); onDone(1 - m.length / tasks.length, m.map(i => tasks[i])) }
    else { simpanRonde(id, tasks, { q: rest.map(x => [x.i, +x.again]), miss: m, cat }); setMiss(m); setQ(rest); setN(n + 1) }
  }
  const p = { unit: cur.t.unit, help: cur.i < 2, done }
  const t = cur.t
  return <Pemandu key={t.g} langkah={t.g}><Meja sky={t.unit.slice(0, 2) as Level} title={title} sub={cur.again ? 'Sekali lagi yang tadi' : undefined} ket={fn} back={back} left={q.filter(x => !x.again).length} total={tasks.length} ulang={awal && !n ? ulang : undefined}>
    <div class="soal" ref={soal} tabIndex={-1} role="group" aria-label={`Soal ${n + 1}`}>
      {t.g === 'artikel' ? <Artikel key={n} {...p} item={t.item} pool={t.pool} /> : t.g === 'ingat' ? <Ingat key={n} {...p} item={t.item} /> : t.g === 'jamak' ? <Jamak key={n} {...p} item={t.item} /> : t.g === 'satz' ? <Satz key={n} {...p} item={t.item} /> : t.g === 'endung' ? <Endung key={n} {...p} item={t.item} /> : t.g === 'hoeren' ? <Hoeren key={n} {...p} item={t.item} /> : t.g === 'werk' ? <Werk key={n} {...p} item={t.item} /> : <Fehler key={n} {...p} item={t.item} />}
    </div>
  </Meja></Pemandu>
}
