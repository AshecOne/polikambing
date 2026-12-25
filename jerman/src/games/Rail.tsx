import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Chunk, HoerItem, SatzItem, Turn, WerkItem } from '../lib/types'
import { Foot, Piece, Say, Ucap, useFlip, useTry } from '../ui/bits'
import { say, sfx } from '../lib/audio'
import { awalKecil } from '../lib/kata'
import { cap, norm, scramble } from '../lib/util'

export interface PlayProps<T> { item: T; unit: string; help: boolean; done: (first: boolean) => void }

/** Rel + baki: dasar untuk rakit kalimat, dengar, percakapan, dan kata majemuk. */
export function RailBoard({ pieces, placed, set, paint, bad, clamp, joined, locked }: { pieces: Chunk[]; placed: number[]; set: (p: number[]) => void; paint: boolean; bad?: number | null; clamp?: boolean; joined?: boolean; locked?: boolean }) {
  const order = useMemo(() => scramble(pieces.map((_, i) => i)), [pieces])
  const ref = useFlip<HTMLDivElement>(placed.join() + paint)
  // Balok yang dipasang lenyap dari baki, jadi fokus keyboard dipindahkan ke balok berikutnya atau ke tombol pasang
  const pindah = useRef(false)
  useLayoutEffect(() => { if (!pindah.current) return; pindah.current = false; if (document.activeElement === document.body) (ref.current?.querySelector<HTMLElement>('.tray button') ?? document.querySelector<HTMLElement>('.foot .btn'))?.focus({ preventScroll: true }) }, [placed])
  const tap = (i: number) => { if (locked) return; sfx('tap'); pindah.current = true; set(placed.includes(i) ? placed.filter(x => x !== i) : [...placed, i]) }
  return <div class="board" ref={ref}>
    <div class={'rail' + (joined ? ' joined' : '')} role="group" aria-label="Rel">
      {placed.map((i, pos) => [clamp && pos === 1 && <span class="clamp" key="c" aria-hidden="true" />, <Piece key={i} id={'p' + i} k={pieces[i].k} paint={paint} bad={bad === pos} onClick={() => tap(i)}>{pos === 0 && !joined ? cap(pieces[i].t) : pieces[i].t}{bad === pos && <span class="sr" lang="id"> mulai meleset di sini</span>}</Piece>])}
      {clamp && !placed.length && <span class="slot2 one">1</span>}{clamp && placed.length < 2 && <span class="slot2">2 · verba</span>}
      {!placed.length && !clamp && <span class="hintline">Ketuk balok di bawah</span>}
    </div>
    {!locked && <div class="tray" role="group" aria-label="Baki balok">{order.map(i => <span class="nest" key={i}>{placed.includes(i) ? <Piece ghost>{pieces[i].t}</Piece> : <Piece id={'p' + i} onClick={() => tap(i)}>{pieces[i].t}</Piece>}</span>)}</div>}
  </div>
}

/** Posisi pertama yang menyimpang dari urutan benar yang paling mirip. */
function firstOff(got: string[], goals: string[][]): number {
  return Math.max(...goals.map(g => { const i = got.findIndex((x, j) => norm(x) !== norm(g[j] ?? '')); return i < 0 ? got.length : i }))
}

const KAKU = /^(nicht|mich|mir|dich|dir|sich|uns|euch|ihn|ihm|ihr|es|sie|er|ich|du|wir|man|Sie|Ihnen)$/
/** Sama dengan salah satu urutan yang benar, walaupun ada balok kembar. */
const sama = (got: number[], goals: number[][], c: Chunk[]) => { const t = (o: number[]) => o.map(i => c[i].t).join(' '); return goals.some(g => t(g) === t(got)) }
/** Struktur benar (awal sama, semua verba di tempatnya), hanya keterangan di tengah yang bertukar: diterima, lalu ditunjukkan urutan yang lebih lazim. */
function near(got: number[], goals: number[][], c: Chunk[]): number[] | null {
  return goals.find(g => g[0] === got[0] && got.every((x, i) => x === g[i] || (c[x].k !== 'v' && c[g[i]].k !== 'v' && !KAKU.test(c[x].t) && !c[x].t.includes(',')))) ?? null
}

/** Untuk tes penempatan: benar atau tidak, tanpa umpan balik. */
export const urutanBenar = (item: SatzItem, got: number[]) => sama(got, item.orders, item.chunks) || (item.rail !== 'vend' && !!near(got, item.orders, item.chunks))

export function Satz({ item, unit, help, done }: PlayProps<SatzItem>) {
  const [placed, set] = useState<number[]>([]), [round, setRound] = useState(0), [usual, setUsual] = useState<number[] | null>(null)
  const second = item.orders.find(o => o[0] !== item.orders[0][0])
  const t = useTry(first => { if (round === 0 && first && second) { setRound(1); setUsual(null); set([second[0]]); t.reset() } else done(first || round === 1) })
  const goals = round ? item.orders.filter(o => o[0] === second![0]) : item.orders
  const text = (o: number[]) => cap(o.map(i => item.chunks[i].t).join(' ')) + item.end
  const off = t.ph === 'miss' ? firstOff(placed.map(i => item.chunks[i].t), goals.map(o => o.map(i => item.chunks[i].t))) : null
  const v2 = item.rail === 'v2'
  const commit = () => { const same = sama(placed, goals, item.chunks), alt = same || item.rail === 'vend' ? null : near(placed, goals, item.chunks); setUsual(alt); const ok = t.commit(same || !!alt); if (ok) say(text(placed), unit); else if (t.missed >= 2) set(goals[0]) }
  return <>
    <div class="ask"><p class="say-id">{item.id}</p>{round === 1 && <p class="turn">Bangun ulang: sekarang mulai dengan <b lang="de">{cap(item.chunks[second![0]].t)}</b>.</p>}</div>
    <RailBoard pieces={item.chunks} placed={placed} set={p => { if (round && p[0] !== second![0]) return; set(p); t.edit() }} paint={t.over} bad={off} clamp={help && v2 && !t.over} locked={t.over} />
    <Foot t={t} can={placed.length === item.chunks.length} onCommit={commit} src={round ? undefined : item.src}
      hint={v2 && off === 1 ? 'Di kalimat berita, posisi 2 selalu milik kata kerja yang berubah bentuk.' : item.rail === 'vend' && off !== null && item.chunks[placed[off]]?.k === 'v' ? 'Di anak kalimat, kata kerjanya menunggu di ujung.' : 'Lihat balok yang miring, urutannya mulai bergeser di situ.'}
      nextLabel={round === 0 && second && t.ph === 'fit' && !t.missed ? 'Bangun ulang' : 'Lanjut'}>
      {usual && 'Strukturnya sudah benar. Urutan yang lebih lazim: '}<span lang="de">{text(usual ?? (t.ph === 'fit' ? placed : goals[0]))}</span> <Say de={text(usual ?? (t.ph === 'fit' ? placed : goals[0]))} unit={unit} /><Ucap de={text(usual ?? (t.ph === "fit" ? placed : goals[0]))} unit={unit} />
    </Foot>
  </>
}

/** Balok untuk soal mendengar: kata-kata kalimatnya, lalu pengecohnya. */
export const dengarBalok = (item: HoerItem, unit: string): Chunk[] => { const kecil = (t: string) => awalKecil(t, unit.slice(0, 2), /\bAnda\b/i.test(item.id)); return [...item.de.replace(/[.!?…]+$/, '').split(/\s+/).map((t, i) => (i ? t : kecil(t))), ...item.extra.map(kecil)].map(t => ({ t, k: 'x' })) }

export function Hoeren({ item, unit, done }: PlayProps<HoerItem>) {
  const pieces = useMemo(() => dengarBalok(item, unit), [item])
  const n = item.de.trim().split(/\s+/).length, [placed, set] = useState<number[]>([]), [skip, setSkip] = useState(false)
  const t = useTry(done), goal = pieces.slice(0, n).map(p => p.t)
  const off = t.ph === 'miss' ? firstOff(placed.map(i => pieces[i].t), [goal]) : null
  const commit = () => { if (!t.commit(norm(placed.map(i => pieces[i].t).join(' ')) === norm(goal.join(' '))) && t.missed >= 2) set(goal.map((_, i) => i)) }
  return <>
    <div class="ask radio"><Say de={item.de} unit={unit} big />{skip ? <p class="say-id">{item.id}</p> : <button class="quiet" onClick={() => setSkip(true)}>Sedang tidak bisa mendengar? Tampilkan artinya</button>}</div>
    <RailBoard pieces={pieces} placed={placed} set={p => { set(p); t.edit() }} paint={false} bad={off} locked={t.over} />
    <Foot t={t} can={placed.length > 0} onCommit={commit} hint="Dengarkan lagi tepat di balok yang miring." src={item.src}><span lang="de">{item.de}</span> {item.id} <Ucap de={item.de} unit={unit} /></Foot>
  </>
}

export function Werk({ item, unit, done }: PlayProps<WerkItem>) {
  const pieces = useMemo<Chunk[]>(() => [...item.parts, ...item.extra].map(t => ({ t, k: item.k })), [item])
  const [placed, set] = useState<number[]>([]), t = useTry(done), art = { m: 'der ', f: 'die ', n: 'das ', p: 'die ', v: '', x: '' }[item.k]
  const commit = () => { const ok = t.commit(placed.map(i => pieces[i].t).join('').toLowerCase() === item.de.toLowerCase()); if (ok) say(art + item.de, unit); else if (t.missed >= 2) set(item.parts.map((_, i) => i)) }
  return <>
    <div class="ask"><p class="say-id">{item.id}</p><p>Secara harfiah: {item.lit}</p></div>
    <RailBoard pieces={pieces} placed={placed} set={p => { set(p); t.edit() }} paint={t.over} bad={t.ph === 'miss' ? 0 : null} joined locked={t.over} />
    <Foot t={t} can={placed.length > 1} label="Sambung" onCommit={commit} hint="Inti artinya ada di balok paling belakang, penjelasnya di depan." src={item.src}>
      <span lang="de">{art}{item.de}</span> <Say de={art + item.de} unit={unit} /> {art && <>Artikelnya ikut kata terakhir.</>}</Foot>
  </>
}

/** Giliran bicara tanpa pilihan: rakit kata demi kata. Urutan lain yang juga benar diterima, lalu ditunjukkan yang lebih lazim. */
export function BuildLine({ turn, sopan, unit, onFit }: { turn: Turn; sopan: boolean; unit: string; onFit: (first: boolean) => void }) {
  const { de, alt = [] } = turn, kata = (s: string) => s.trim().split(/\s+/)
  const pieces = useMemo<Chunk[]>(() => kata(de.replace(/[.!?…]+$/, '')).map((t, i) => ({ t: i ? t : awalKecil(t, unit.slice(0, 2), sopan || /\bAnda\b/i.test(turn.id)), k: 'x' })), [de]), [placed, set] = useState<number[]>([]), [lain, setLain] = useState(false)
  const susunan = norm(placed.map(i => pieces[i].t).join(' ')), t = useTry(onFit), off = t.ph === 'miss' ? firstOff(placed.map(i => pieces[i].t), [de, ...alt].map(kata)) : null
  const commit = () => {
    const juga = susunan !== norm(de) && alt.some(x => norm(x) === susunan); setLain(juga)
    if (t.commit(juga || susunan === norm(de))) say(de, unit); else if (t.missed >= 2) set(pieces.map((_, i) => i))
  }
  return <>
    <RailBoard pieces={pieces} placed={placed} set={p => { set(p); t.edit() }} paint={false} bad={off} locked={t.over} />
    <Foot t={t} can={placed.length === pieces.length} label="Katakan" onCommit={commit} hint="Urutannya mulai bergeser di balok yang miring.">{lain && 'Urutanmu juga benar. Yang lebih lazim: '}<span lang="de">{de}</span></Foot>
  </>
}
