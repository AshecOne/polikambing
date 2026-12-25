import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Kind, Src } from '../lib/types'
import { hush, say, sfx, type Said } from '../lib/audio'
import { norm } from '../lib/util'
import { canHear, hear } from '../lib/native'
import { loadSources, srcOf, useLoad } from '../lib/content'
import { patch, useSave } from '../lib/store'
import { Ear } from './icons'
import { bisaRekam, Rekam } from './Rekam'

/** Potongan kata. Tanpa `paint` = kayu polos, supaya warna tidak membocorkan jawaban. */
export function Piece(p: { k?: Kind; paint?: boolean; id?: string; bad?: boolean; ghost?: boolean; onClick?: () => void; children: ComponentChildren; big?: boolean; label?: string }) {
  const c = `pc ${p.paint && p.k ? 'k-' + p.k : 'k-raw'}${p.bad ? ' bad' : ''}${p.ghost ? ' ghost' : ''}${p.big ? ' big' : ''}`
  return p.onClick ? <button type="button" class={c} data-flip={p.id} lang="de" onClick={p.onClick} aria-label={p.label}>{p.children}</button> : <span class={c} data-flip={p.id} lang="de" aria-hidden={p.ghost ? 'true' : undefined}>{p.children}</span>
}

/** Materi gagal dimuat: selalu ada jalan untuk mencoba lagi. */
export const Gagal = ({ apa = 'Materi', ulang }: { apa?: string; ulang: () => void }) => <div class="gagal" role="alert"><p>{apa} belum bisa dimuat. Periksa sambungan internetmu, lalu coba lagi. Progresmu aman.</p><button type="button" class="btn alt" onClick={ulang}>Coba lagi</button></div>

/** Balok terbang dari tempat lama ke tempat baru (FLIP). */
export function useFlip<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null), old = useRef(new Map<string, DOMRect>())
  useLayoutEffect(() => {
    const now = new Map<string, DOMRect>(), still = matchMedia('(prefers-reduced-motion:reduce)').matches
    ref.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach(e => {
      const r = e.getBoundingClientRect(), o = old.current.get(e.dataset.flip!); now.set(e.dataset.flip!, r)
      if (o && !still && (Math.abs(o.left - r.left) > 2 || Math.abs(o.top - r.top) > 2))
        e.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px)`, zIndex: 5 }, { transform: 'none', zIndex: 5 }], { duration: 260, easing: 'cubic-bezier(.3,1.25,.5,1)' })
    })
    old.current = now
  }, [dep])
  return ref
}

/** Tombol dengar + lambat. Memberi tahu jika perangkat tidak punya suara Jerman. */
export function Say({ de, unit, big }: { de: string; unit?: string; big?: boolean }) {
  const s = useSave(), [st, set] = useState<Said | 'on' | null>(null)
  const play = async () => { set('on'); const r = await say(de, unit, () => set(x => (x === 'none' ? x : null))); if (r === 'none') set('none') }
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

/** Ucapkan sendiri: pengenal suara mencatat kata yang tertangkap, atau rekam lalu bandingkan dengan contoh. Tidak ada nilai. */
export function Ucap({ de, unit }: { de: string; unit?: string }) {
  const [st, set] = useState<'idle' | 'on' | 'no' | { got: Set<string> }>('idle'), dengar = canHear && st !== 'no'
  if (!dengar && !bisaRekam) return st === 'no' ? <small class="ucap">Mikrofon tidak tersedia di sini. Ucapkan saja keras-keras.</small> : null
  const start = async () => { hush(); set('on'); const h = await hear(); set(typeof h === 'string' ? h : { got: new Set(h.flatMap(x => norm(x).split(' '))) }) }
  return <span class="ucap">{dengar && <button type="button" onClick={start} disabled={st === 'on'}>{st === 'on' ? 'Silakan bicara' : typeof st === 'object' ? 'Ucapkan lagi' : 'Ucapkan sendiri'}</button>}
    {bisaRekam && st !== 'on' && <Rekam de={de} unit={unit} />}
    {typeof st === 'object' && <small lang="de">{de.split(/\s+/).map((w, i) => <span key={i} class={st.got.has(norm(w)) ? 'heard' : 'lost'}>{w} </span>)}<span class="sr" lang="id">Yang tertangkap: {de.split(/\s+/).filter(w => st.got.has(norm(w))).length} dari {de.split(/\s+/).length} kata.</span></small>}</span>
}

export const Umlaut = ({ on }: { on: (c: string) => void }) => <div class="uml" aria-label="Huruf Jerman">{'äöüß'.split('').map(c => <button type="button" key={c} onPointerDown={e => e.preventDefault()} onClick={() => on(c)}>{c}</button>)}</div>

export type Phase = 'try' | 'miss' | 'fit' | 'shown'
/** Aturan umpan balik untuk semua permainan: meleset sekali = tunjukkan letaknya, dua kali = pasang yang benar + alasannya. */
export function useTry(done: (first: boolean) => void) {
  const [ph, setPh] = useState<Phase>('try'), miss = useRef(0)
  return {
    ph, over: ph === 'fit' || ph === 'shown', get missed() { return miss.current },
    commit(ok: boolean) { if (ok) { sfx('fit'); setPh('fit') } else { miss.current++; sfx('miss'); setPh(miss.current > 1 ? 'shown' : 'miss') } return ok },
    edit() { if (ph === 'miss') setPh('try') },
    next() { done(ph === 'fit' && miss.current === 0) },
    reset() { miss.current = 0; setPh('try') },
  }
}
export type Try = ReturnType<typeof useTry>

/** Lantai kerja hitam di bawah: satu tombol pasang, satu catatan. */
export function Foot({ t, can, label = 'Pasang', onCommit, hint, children, src, lead, nextLabel = 'Lanjut' }: { lead?: ComponentChildren; t: Try; can: boolean; label?: string; onCommit?: () => void; hint?: ComponentChildren; children?: ComponentChildren; src?: Src; nextLabel?: string }) {
  return <footer class={'foot ' + t.ph} aria-live="polite">
    <div class="note">{lead}
      {t.ph === 'miss' && <><b>Belum pas.</b> {hint}</>}
      {t.over && <><b>{t.ph === 'fit' ? 'Klik, pas!' : 'Yang pas begini.'}</b> {children}{src && <From src={src} />}</>}
    </div>
    {t.over ? <button class="btn inv" onClick={t.next}>{nextLabel}</button> : onCommit && <button class="btn inv" disabled={!can} onClick={onCommit}>{label}</button>}
  </footer>
}
