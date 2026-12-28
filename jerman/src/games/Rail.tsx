import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Chunk, HoerItem, SatzItem, Turn, WerkItem } from '../lib/types'
import { Foot, luncur, Papan, Piece, Say, Ucap, useFlip, useTry, type Lepas } from '../ui/bits'
import { hush, sfx } from '../lib/audio'
import { awalKecil } from '../lib/kata'
import { cap, norm, scramble } from '../lib/util'

export interface PlayProps<T> { item: T; unit: string; help: boolean; done: (first: boolean) => void }

/** Tempat balok akan masuk: urutannya, dan letak garis penandanya di dalam rel. */
interface Sisip { at: number; x: number; y: number; h: number }
/** Tempat menyusun + pilihan kata: dasar untuk susun kalimat, dengar, percakapan, dan gabung kata.
 * Balok bisa diketuk (masuk ke ujung, atau keluar lagi) atau diseret (masuk di mana pun, digeser, ditarik keluar). Dengan keyboard: Enter, lalu panah kiri dan kanan untuk menggeser.
 * `tetap` = balok yang sudah terpasang di depan dan tidak bisa dipindah. */
export function RailBoard({ pieces, placed, set, paint, bad, clamp, joined, locked, tetap }: { pieces: Chunk[]; placed: number[]; set: (p: number[]) => void; paint: boolean; bad?: number | null; clamp?: boolean; joined?: boolean; locked?: boolean; tetap?: number }) {
  const order = useMemo(() => scramble(pieces.map((_, i) => i)), [pieces]), huruf = useMemo(() => pieces.reduce((n, p) => n + p.t.length, 0), [pieces])
  const lepas = useRef<Lepas | null>(null), ref = useFlip<HTMLDivElement>(placed.join() + paint, lepas)
  // Balok yang dipasang lenyap dari pilihan, jadi fokus keyboard dipindahkan ke balok berikutnya atau ke tombol periksa
  const pindah = useRef(false), fokus = useRef('')
  useLayoutEffect(() => {
    const f = fokus.current, p = pindah.current; fokus.current = ''; pindah.current = false
    if (f) ref.current?.querySelector<HTMLElement>(`.rail [data-flip="${f}"]`)?.focus({ preventScroll: true })
    else if (p && document.activeElement === document.body) (ref.current?.querySelector<HTMLElement>('.tray button') ?? document.querySelector<HTMLElement>('.foot .btn'))?.focus({ preventScroll: true })
  }, [placed])
  // Relnya ikut meninggi. Kalau layarnya tidak cukup lagi, tempat kosong bekas balok disingkirkan supaya balok yang belum dipasang tidak terdorong ke bawah tombol
  const [sesak, setSesak] = useState(false), kunci = useRef(locked); kunci.current = locked
  const ukur = () => { if (!kunci.current && document.documentElement.scrollHeight > innerHeight + 1) setSesak(true) }
  useLayoutEffect(ukur, [placed])
  // Panel "Belum pas" dan perintah "awal lain" juga menambah tinggi, tanpa ada balok yang berpindah
  useEffect(() => { const o = new ResizeObserver(ukur); o.observe(document.body); for (const e of document.querySelectorAll('.foot,.papan')) o.observe(e); return () => o.disconnect() }, [])
  const ganti = (p: number[]) => { sfx('tap'); pindah.current = true; set(p) }
  const tap = (i: number) => { if (locked || i === tetap || performance.now() - usai.current < 150) return; ganti(placed.includes(i) ? placed.filter(x => x !== i) : [...placed, i]) }

  /* seret */
  const [seret, setSeret] = useState<{ i: number; w: number; h: number } | null>(null), [sisip, setSisip] = useState<Sisip | null>(null)
  const bayang = useRef<HTMLDivElement>(null), di = useRef([0, 0]), usai = useRef(-1e3), batal = useRef<(() => void) | null>(null)
  const taruh = () => { if (bayang.current) bayang.current.style.transform = `translate(${di.current[0]}px,${di.current[1]}px) rotate(-2deg)` }
  useLayoutEffect(taruh, [seret])
  useEffect(() => () => batal.current?.(), [])
  /** Urutan tempat balok i masuk bila dilepas di titik ini; null = di luar tempat menyusun. */
  const letak = (x: number, y: number, i: number): Sisip | null => {
    const rel = ref.current?.querySelector('.rail'), R = rel?.getBoundingClientRect()
    if (!rel || !R || x < R.left - 24 || x > R.right + 24 || y < R.top - 28 || y > R.bottom + 16) return null
    const k = [...rel.querySelectorAll<HTMLElement>('.pc[data-flip]')].filter(e => e.dataset.flip !== 'p' + i).map(e => e.getBoundingClientRect())
    if (!k.length) return { at: 0, x: 0, y: 0, h: 0 }
    let at = k.findIndex(r => y < r.top - 6 || (y < r.bottom + 7 && x < r.left + r.width / 2)); if (at < 0) at = k.length
    if (tetap !== undefined) at = Math.max(1, at)
    // Garisnya menempel di balok yang sebaris dengan jari: sisi kirinya, atau sisi kanan balok sebelumnya bila jatuh di ujung baris
    const kanan = k[at], kiri = k[at - 1], r = kanan && (!kiri || y >= kanan.top - 6) ? kanan : kiri
    return { at, x: (r === kanan ? r.left - (joined ? 0 : 3) : r.right + (joined ? 0 : 3)) - R.left, y: r.top - R.top, h: r.height }
  }
  const mulai = (e: PointerEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('button.pc[data-flip]'); if (!el || locked || !e.isPrimary || e.button > 0 || batal.current) return
    const i = +el.dataset.flip!.slice(1), id = e.pointerId, x0 = e.clientX, y0 = e.clientY; let r: DOMRect | null = null, ke: Sisip | null = null
    const gerak = (m: PointerEvent) => {
      if (m.pointerId !== id) return
      if (!r) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < 8) return; r = el.getBoundingClientRect(); setSeret({ i, w: r.width, h: r.height }) }
      di.current = [r.left + m.clientX - x0, r.top + m.clientY - y0]; taruh()
      const b = letak(m.clientX, m.clientY, i); if (b?.at !== ke?.at || b?.x !== ke?.x || b?.y !== ke?.y) setSisip(b); ke = b
    }
    const beres = () => { removeEventListener('pointermove', gerak); removeEventListener('pointerup', angkat); removeEventListener('pointercancel', gagal); removeEventListener('keydown', esc); batal.current = null; setSeret(null); setSisip(null) }
    const angkat = (m: PointerEvent) => {
      if (m.pointerId !== id) return
      beres(); if (!r) return   // tidak bergeser: biar menjadi ketukan biasa
      usai.current = performance.now()
      const [left, top] = di.current, sisa = placed.filter(x => x !== i), baru = ke ? [...sisa.slice(0, ke.at), i, ...sisa.slice(ke.at)] : sisa
      if (baru.join() === placed.join()) { const b = el.getBoundingClientRect(); return luncur(el, left - b.left, top - b.top) }
      lepas.current = { id: 'p' + i, left, top }; ganti(baru)
    }
    const gagal = (m: PointerEvent) => { if (m.pointerId === id) beres() }
    const esc = (k: KeyboardEvent) => { if (k.key === 'Escape' && r) { k.preventDefault(); usai.current = performance.now(); beres() } }
    addEventListener('pointermove', gerak); addEventListener('pointerup', angkat); addEventListener('pointercancel', gagal); addEventListener('keydown', esc); batal.current = beres
  }
  const panah = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, el = d ? (e.target as Element).closest<HTMLElement>('.rail button[data-flip]') : null; if (!el || locked) return
    const i = +el.dataset.flip!.slice(1), a = placed.indexOf(i), b = a + d; e.preventDefault()
    if (b < 0 || b >= placed.length || placed[b] === tetap) return
    const p = [...placed]; p[a] = placed[b]; p[b] = i; sfx('tap'); fokus.current = 'p' + i; set(p)
  }

  const muka = (i: number, pos: number) => (pos === 0 && !joined ? cap(pieces[i].t) : pieces[i].t), diam = (i: number) => locked || i === tetap, kelas = (i: number) => (seret?.i === i ? 'angkat' : !locked && i === tetap ? 'paku' : undefined)
  return <div class={`board${huruf > 60 ? ' banyak' : ''}${huruf > 95 || sesak ? ' padat' : ''}${locked ? ' beres' : ''}${seret ? ' menyeret' : ''}`} ref={ref} onPointerDown={mulai} onKeyDown={panah}>
    <div class={`rail${joined ? ' joined' : ''}${sisip ? ' sasaran' : ''}`} role="group" aria-label={joined ? 'Kata yang kamu susun' : 'Kalimat yang kamu susun'}>
      {placed.map((i, pos) => <Piece key={i} id={'p' + i} k={pieces[i].k} paint={paint} bad={bad === pos} kelas={kelas(i)} onClick={diam(i) ? undefined : () => tap(i)}>{muka(i, pos)}{bad === pos && <span class="sr" lang="id"> mulai meleset di sini</span>}</Piece>)}
      {clamp && !placed.length && <span class="slot2 one">awal kalimat</span>}{clamp && placed.length < 2 && <span class="slot2">kata kerja</span>}
      {!placed.length && !clamp && <span class="hintline">Ketuk atau seret {joined ? 'potongannya' : 'katanya'} ke sini</span>}
      {!!sisip?.h && <span class="sisip" aria-hidden="true" style={`left:${sisip.x}px;top:${sisip.y}px;height:${sisip.h}px`} />}
    </div>
    <div class="tray" role="group" aria-label={joined ? 'Pilihan potongan kata' : 'Pilihan kata'}>{order.map(i => <span class={`nest${placed.includes(i) || locked ? ' pergi' : ''}`} key={i}>{placed.includes(i) || locked ? <Piece ghost>{pieces[i].t}</Piece> : <Piece id={'p' + i} kelas={kelas(i)} onClick={() => tap(i)}>{pieces[i].t}</Piece>}</span>)}</div>
    {seret && <div class="terbang" ref={bayang} style={`width:${seret.w}px;height:${seret.h}px`} aria-hidden="true"><Piece k={pieces[seret.i].k} paint={paint}>{muka(seret.i, placed.indexOf(seret.i))}</Piece></div>}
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
  const t = useTry(first => { if (round === 0 && first && second) { hush(); setRound(1); setUsual(null); set([second[0]]); t.reset() } else done(first || round === 1) })
  const goals = round ? item.orders.filter(o => o[0] === second![0]) : item.orders
  const text = (o: number[]) => cap(o.map(i => item.chunks[i].t).join(' ')) + item.end
  const off = t.ph === 'miss' ? firstOff(placed.map(i => item.chunks[i].t), goals.map(o => o.map(i => item.chunks[i].t))) : null
  const v2 = item.rail === 'v2'
  const commit = () => { const same = sama(placed, goals, item.chunks), alt = same || item.rail === 'vend' ? null : near(placed, goals, item.chunks); setUsual(alt); if (!t.commit(same || !!alt, text(alt ?? (same ? placed : goals[0])), unit) && t.missed >= 2) set(goals[0]) }
  return <>
    <Papan perintah="Susun dalam bahasa Jerman">
      <div class="ask"><p class="say-id">{item.id}</p>{round === 1 && <p class="turn">Sekali lagi dengan awal yang lain. Sekarang mulai dengan <b lang="de">{cap(item.chunks[second![0]].t)}</b>.</p>}</div>
      <RailBoard pieces={item.chunks} placed={placed} set={p => { if (round && p[0] !== second![0]) return; set(p); t.edit() }} paint={t.over} bad={off} clamp={help && v2 && !t.over} locked={t.over} tetap={round ? second![0] : undefined} />
    </Papan>
    <Foot t={t} can={placed.length === item.chunks.length} onCommit={commit} src={round ? undefined : item.src}
      hint={v2 && off === 1 ? 'Di kalimat berita, tempat kedua selalu milik kata kerja yang berubah bentuk.' : item.rail === 'vend' && off !== null && item.chunks[placed[off]]?.k === 'v' ? 'Di anak kalimat, kata kerjanya menunggu di ujung.' : 'Lihat kata yang miring, urutannya mulai bergeser di situ.'}
      nextLabel={round === 0 && second && t.ph === 'fit' && !t.missed ? 'Susun dengan awal lain' : 'Lanjut'}>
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
  const commit = () => { if (!t.commit(norm(placed.map(i => pieces[i].t).join(' ')) === norm(goal.join(' ')), item.de, unit) && t.missed >= 2) set(goal.map((_, i) => i)) }
  return <>
    <Papan perintah="Susun yang kamu dengar">
      <div class="ask radio"><Say de={item.de} unit={unit} big otomatis={350} />{skip ? <p class="say-id">{item.id}</p> : <button type="button" class="quiet" onClick={() => setSkip(true)}>Sedang tidak bisa mendengar? Tampilkan artinya</button>}</div>
      <RailBoard pieces={pieces} placed={placed} set={p => { set(p); t.edit() }} paint={false} bad={off} locked={t.over} />
    </Papan>
    <Foot t={t} can={placed.length > 0} onCommit={commit} hint="Dengarkan lagi tepat di kata yang miring." src={item.src}><span lang="de">{item.de}</span> {item.id} <Ucap de={item.de} unit={unit} /></Foot>
  </>
}

export function Werk({ item, unit, done }: PlayProps<WerkItem>) {
  const pieces = useMemo<Chunk[]>(() => [...item.parts, ...item.extra].map(t => ({ t, k: item.k })), [item])
  const [placed, set] = useState<number[]>([]), t = useTry(done), art = { m: 'der ', f: 'die ', n: 'das ', p: 'die ', v: '', x: '' }[item.k]
  const commit = () => { if (!t.commit(placed.map(i => pieces[i].t).join('').toLowerCase() === item.de.toLowerCase(), art + item.de, unit) && t.missed >= 2) set(item.parts.map((_, i) => i)) }
  return <>
    <Papan perintah="Gabung jadi satu kata">
      <div class="ask"><p class="say-id">{item.id}</p><p class="harfiah">Secara harfiah: {item.lit}</p></div>
      <RailBoard pieces={pieces} placed={placed} set={p => { set(p); t.edit() }} paint={t.over} bad={t.ph === 'miss' ? 0 : null} joined locked={t.over} />
    </Papan>
    <Foot t={t} can={placed.length > 1} onCommit={commit} hint="Inti artinya ada di potongan paling belakang, penjelasnya di depan." src={item.src}>
      <span lang="de">{art}{item.de}</span> <Say de={art + item.de} unit={unit} /> {art && <>Artikelnya ikut kata terakhir.</>}</Foot>
  </>
}

/** Giliran bicara tanpa pilihan: susun kata demi kata. Urutan lain yang juga benar diterima, lalu ditunjukkan yang lebih lazim. */
export function BuildLine({ turn, sopan, unit, onFit }: { turn: Turn; sopan: boolean; unit: string; onFit: (first: boolean) => void }) {
  const { de, alt = [] } = turn, kata = (s: string) => s.trim().split(/\s+/)
  const pieces = useMemo<Chunk[]>(() => kata(de.replace(/[.!?…]+$/, '')).map((t, i) => ({ t: i ? t : awalKecil(t, unit.slice(0, 2), sopan || /\bAnda\b/i.test(turn.id)), k: 'x' })), [de]), [placed, set] = useState<number[]>([]), [lain, setLain] = useState(false)
  const susunan = norm(placed.map(i => pieces[i].t).join(' ')), t = useTry(onFit), off = t.ph === 'miss' ? firstOff(placed.map(i => pieces[i].t), [de, ...alt].map(kata)) : null
  const commit = () => {
    const juga = susunan !== norm(de) && alt.some(x => norm(x) === susunan); setLain(juga)
    if (!t.commit(juga || susunan === norm(de), de, unit) && t.missed >= 2) set(pieces.map((_, i) => i))
  }
  return <>
    <RailBoard pieces={pieces} placed={placed} set={p => { set(p); t.edit() }} paint={false} bad={off} locked={t.over} />
    <Foot t={t} can={placed.length === pieces.length} onCommit={commit} hint="Urutannya mulai bergeser di kata yang miring.">{lain && 'Urutanmu juga benar. Yang lebih lazim: '}<span lang="de">{de}</span> <Say de={de} unit={unit} /></Foot>
  </>
}
