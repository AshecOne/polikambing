import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Kind, Src } from '../lib/types'
import { hush, say, sfx, type Said } from '../lib/audio'
import { norm } from '../lib/util'
import { canHear, hear, type Dengar, type Heard, type TahapMik } from '../lib/native'
import { loadSources, srcOf, useLoad } from '../lib/content'
import { patch, useSave } from '../lib/store'
import { Buku, Centang, Ear, Mik, Putar } from './icons'
import { PanelMik } from './PanelMik'
import { bisaRekam, hentikan, Rekam } from './Rekam'

/** Potongan kata. Tanpa `paint` = kayu polos, supaya warna tidak membocorkan jawaban.
 * `big`: hurufnya mengecil sendiri untuk kata panjang; `kata` = teks yang diukur bila isinya bukan teks biasa. */
export function Piece(p: { k?: Kind; paint?: boolean; id?: string; bad?: boolean; ghost?: boolean; onClick?: () => void; children: ComponentChildren; big?: boolean; label?: string; kelas?: string; kata?: string }) {
  const c = `pc ${p.paint && p.k ? 'k-' + p.k : 'k-raw'}${p.bad ? ' bad' : ''}${p.ghost ? ' ghost' : ''}${p.big ? ' big' : ''}${p.kelas ? ' ' + p.kelas : ''}`
  const teks = p.kata ?? (typeof p.children === 'string' ? p.children : ''), gaya = p.big ? `--n:${teks.length <= 16 ? Math.max(6, teks.length) : Math.max(...teks.split(/[\s-]/).map(x => x.length))}` : undefined
  return p.onClick ? <button type="button" class={c} style={gaya} data-flip={p.id} lang="de" onClick={p.onClick} aria-label={p.label}>{p.children}</button> : <span class={c} style={gaya} data-flip={p.id} lang="de" aria-hidden={p.ghost ? 'true' : undefined}>{p.children}</span>
}

/** Materi gagal dimuat: selalu ada jalan untuk mencoba lagi. */
export const Gagal = ({ apa = 'Materi', ulang }: { apa?: string; ulang: () => void }) => <div class="gagal" role="alert"><p>{apa} belum bisa dimuat. Periksa sambungan internetmu, lalu coba lagi. Progresmu aman.</p><button type="button" class="btn alt" onClick={ulang}>Coba lagi</button></div>

/** Satu perintah pendek, lalu papan kertas tempat mengerjakannya. `usai` = sudah terjawab, jadi pilihannya disingkirkan. */
export const Papan = ({ perintah, kelas, usai, children }: { perintah: string; kelas?: string; usai?: boolean; children: ComponentChildren }) => <section class={`tempat${kelas ? ' ' + kelas : ''}${usai ? ' usai' : ''}`}><h2 class="perintah">{perintah}</h2><div class="papan">{children}</div></section>

/** Gerakkan elemen dari pergeseran dx, dy ke tempatnya sekarang. */
export function luncur(e: HTMLElement, dx: number, dy: number) {
  if ((Math.abs(dx) <= 2 && Math.abs(dy) <= 2) || matchMedia('(prefers-reduced-motion:reduce)').matches) return
  e.animate([{ transform: `translate(${dx}px,${dy}px)`, zIndex: 5 }, { transform: 'none', zIndex: 5 }], { duration: 260, easing: 'cubic-bezier(.3,1.25,.5,1)' })
}
export interface Lepas { id: string; left: number; top: number }
/** Balok terbang dari tempat lama ke tempat baru (FLIP). `dari` = balok yang baru dilepas jari, supaya geraknya mulai dari situ. */
export function useFlip<T extends HTMLElement>(dep: unknown, dari?: { current: Lepas | null }) {
  const ref = useRef<T>(null), old = useRef(new Map<string, { left: number; top: number }>())
  useLayoutEffect(() => {
    const now = new Map<string, { left: number; top: number }>(), d = dari?.current
    if (d) { old.current.set(d.id, { left: d.left, top: d.top + scrollY }); dari!.current = null }
    ref.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach(e => {
      const b = e.getBoundingClientRect(), r = { left: b.left, top: b.top + scrollY }, o = old.current.get(e.dataset.flip!); now.set(e.dataset.flip!, r)
      if (o) luncur(e, o.left - r.left, o.top - r.top)
    })
    old.current = now
  }, [dep])
  return ref
}

/** Panah kiri dan kanan di papan ketik membalik halaman; null = sedang tidak bisa. Enter sudah dipegang tombol emasnya. */
export function usePanah(maju: (() => void) | null, mundur: (() => void) | null) {
  const r = useRef({ maju, mundur }); r.current = { maju, mundur }
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight') r.current.maju?.(); if (e.key === 'ArrowLeft') r.current.mundur?.() }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  }, [])
}

/** Tombol dengar + lambat. Memberi tahu jika perangkat tidak punya suara Jerman. `otomatis` = diucapkan sendiri sekian milidetik setelah tampil. */
export function Say({ de, unit, big, otomatis }: { de: string; unit?: string; big?: boolean; otomatis?: number }) {
  const s = useSave(), [st, set] = useState<Said | 'on' | null>(null)
  const jam = useRef(0), play = async () => { clearTimeout(jam.current); set('on'); const r = await say(de, unit, () => set(x => (x === 'none' ? x : null))); if (r === 'none') set('none') }
  useEffect(() => { if (otomatis === undefined) return; jam.current = window.setTimeout(() => { if (!document.hidden) void play() }, otomatis); return () => clearTimeout(jam.current) }, [])
  return <span class={'say' + (big ? ' big' : '') + (st === 'on' ? ' on' : '')}>
    <button type="button" class="icon" aria-label={big ? 'Dengarkan' : `Dengarkan: ${de.length > 80 ? 'contoh' : de}`} onClick={play}><Ear /></button>
    {big && <button type="button" class="icon slow" aria-label="Putar pelan" aria-pressed={s.slow} onClick={() => { patch(d => { d.slow = !d.slow }); play() }}>pelan</button>}
    {st === 'none' && <small>Perangkat ini tidak punya suara Jerman untuk kalimat ini.</small>}
  </span>
}

/** Rujukan kecil di bawah tiap soal. */
export function From({ src }: { src: Src | Src[] }) {
  const [t] = useLoad(loadSources, 0), list = [src].flat()
  return <small class="from">{list.map((x, i) => { const r = srcOf(x, t); return <span key={x}>{i ? ' · ' : 'Sumber: '}{x === 'app' ? 'disusun untuk aplikasi ini' : r ? <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a> : x}{r && r.lic !== 'rujukan' ? ` (${r.lic})` : ''}</span> })}</small>
}

const MIK: Record<TahapMik, string> = { siap: 'Tunggu, mikrofon disiapkan', mulai: 'Bicara sekarang', suara: 'Suaramu terdengar', olah: 'Mencocokkan ucapanmu' }
const PESAN: Record<string, string> = {
  sepi: 'Tidak ada suara yang tertangkap. Coba lagi, lebih dekat ke mikrofon.', gagal: 'Pengenal suara sedang terganggu. Periksa internetmu, lalu coba lagi.',
  tolak: 'Izin mikrofon ditolak. Izinnya bisa diubah di setelan aplikasi atau peramban.', no: 'Pengenal suara tidak tersedia di perangkat ini.',
}
/** Ucapkan sendiri: pengenal suara mencatat kata yang tertangkap, atau rekam lalu bandingkan dengan contoh. Tidak ada nilai. */
export function Ucap({ de, unit }: { de: string; unit?: string }) {
  const [tahap, setTahap] = useState<TahapMik | null>(null), [h, setH] = useState<Heard | null>(null), [merekam, setMerekam] = useState(false)
  const el = useRef<HTMLSpanElement>(null), garis = useRef<HTMLSpanElement>(null), sesi = useRef<Dengar | null>(null), [terukur, setTerukur] = useState(false)
  useEffect(() => () => sesi.current?.batal(), [])
  useEffect(() => { if (h) el.current?.querySelector('.mik-hasil')?.scrollIntoView({ block: 'nearest' }) }, [h])
  if (!canHear && !bisaRekam) return null
  const mulai = async () => {
    hentikan(); hush(); setH(null); setTahap('siap')
    const s = (sesi.current = hear(setTahap, v => { setTerukur(true); garis.current?.style.setProperty('--v', v.toFixed(2)) })), x = await s.hasil
    if (sesi.current !== s) return
    sesi.current = null; setTahap(null); setH(x === 'batal' ? null : x)
  }
  const kata = de.split(/\s+/).filter(w => norm(w)), got = Array.isArray(h) ? new Set(h.flatMap(x => norm(x).split(' '))) : null, kena = got ? kata.filter(w => got.has(norm(w))).length : 0
  return <span class="ucap" ref={el}>
    {tahap ? <PanelMik st={tahap} judul={MIK[tahap]} duga={!terukur} garis={garis} henti={() => sesi.current?.henti()}>{tahap === 'mulai' ? <>Ucapkan: <span lang="de">{de}</span></> : tahap === 'suara' ? 'Teruskan sampai kalimatnya habis.' : ''}</PanelMik>
      : canHear && h !== 'no' && !merekam && <button type="button" class="mik-mulai" onClick={mulai}><Mik />{h ? 'Coba lagi' : 'Ucapkan sendiri'}</button>}
    {bisaRekam && <Rekam de={de} unit={unit} saat={setMerekam} sembunyi={!!tahap} />}
    {!tahap && !merekam && h && <small class="mik-hasil" role="status">{got ? <><b>{kena === kata.length ? 'Semua kata terdengar jelas.' : kena ? `${kena} dari ${kata.length} kata terdengar.` : 'Katanya belum dikenali.'}</b> <span lang="de">{kata.map((w, i) => <span key={i} class={got.has(norm(w)) ? 'heard' : 'lost'}>{w} </span>)}</span></> : PESAN[h as string]}</small>}
  </span>
}

export const Umlaut = ({ on }: { on: (c: string) => void }) => <div class="uml" role="group" aria-label="Huruf Jerman">{'äöüß'.split('').map(c => <button type="button" key={c} onPointerDown={e => e.preventDefault()} onClick={() => on(c)}>{c}</button>)}</div>

/** Sisipkan satu huruf di tempat kursor, lalu kembalikan kursornya ke belakang huruf itu. */
export function sisipkan(e: HTMLTextAreaElement, c: string, put: (v: string) => void) {
  const a = e.selectionStart; put(e.value.slice(0, a) + c + e.value.slice(e.selectionEnd)); requestAnimationFrame(() => { e.focus(); e.setSelectionRange(a + 1, a + 1) })
}

export type Phase = 'try' | 'miss' | 'fit' | 'shown'
/** Aturan umpan balik untuk semua permainan: meleset sekali = tunjukkan letaknya, dua kali = pasang yang benar + alasannya.
 * `jawab` = kalimat Jerman yang benar. Diucapkan begitu jawabannya terlihat, baik karena tepat maupun karena ditunjukkan; tidak pada meleset pertama. */
export function useTry(done: (first: boolean) => void) {
  const [ph, setPh] = useState<Phase>('try'), miss = useRef(0)
  return {
    ph, over: ph === 'fit' || ph === 'shown', get missed() { return miss.current },
    commit(ok: boolean, jawab?: string, unit?: string) {
      if (ok) { sfx('fit'); setPh('fit') } else { miss.current++; sfx('miss'); setPh(miss.current > 1 ? 'shown' : 'miss') }
      if (jawab && (ok || miss.current > 1)) void say(jawab, unit, undefined, ok ? 0 : 450)   // sesudah bunyi melesetnya lewat
      return ok
    },
    edit() { if (ph === 'miss') setPh('try') },
    next() { done(ph === 'fit' && miss.current === 0) },
    reset() { miss.current = 0; setPh('try') },
  }
}
export type Try = ReturnType<typeof useTry>

const TANDA = { try: null, fit: <Centang />, miss: <Putar />, shown: <Buku /> }
/** Bawah layar main. Tanpa `judul` hanya tombolnya (`aksi`); dengan `judul` menjadi lembar umpan balik yang naik dari bawah.
 * `lead` = isi yang tetap di atasnya, misalnya pertanyaan bacaan. */
export function Kaki({ ph = 'try', judul, lead, aksi, children }: { ph?: Phase; judul?: string; lead?: ComponentChildren; aksi?: ComponentChildren; children?: ComponentChildren }) {
  return <footer class={`foot ${ph}${judul || aksi || lead ? '' : ' sepi'}`} aria-live="polite">{lead}
    <div class="lembar">{judul && <span class="tnd" aria-hidden="true">{TANDA[ph]}</span>}
      <div class="note">{judul ? <><b>{judul}</b><div>{children}</div></> : children}</div>{aksi}</div>
  </footer>
}

/** Kaki untuk soal: satu tombol periksa, lalu satu lembar umpan balik dengan satu tombol lanjut. */
export function Foot({ t, can, label = 'Periksa', onCommit, hint, children, src, lead, nextLabel = 'Lanjut' }: { lead?: ComponentChildren; t: Try; can: boolean; label?: string; onCommit?: () => void; hint?: ComponentChildren; children?: ComponentChildren; src?: Src; nextLabel?: string }) {
  const btn = useRef<HTMLButtonElement>(null)
  // Pilihan yang tadi ditekan sudah mati atau hilang: fokus keyboard langsung sampai di tombol lanjut
  useEffect(() => { const a = document.activeElement; if (t.over && (!a || a === document.body || a.matches(':disabled'))) btn.current?.focus({ preventScroll: true }) }, [t.over])
  return <Kaki ph={t.ph} lead={lead} judul={t.ph === 'fit' ? 'Benar!' : t.ph === 'shown' ? 'Jawaban yang benar' : t.ph === 'miss' ? 'Belum pas' : undefined}
    aksi={t.over ? <button type="button" class="btn" ref={btn} onClick={t.next}>{nextLabel}</button> : onCommit && <button type="button" class="btn" ref={btn} disabled={!can} onClick={onCommit}>{label}</button>}>
    {t.ph === 'miss' && hint}{t.over && <>{children}{src && <From src={src} />}</>}
  </Kaki>
}
