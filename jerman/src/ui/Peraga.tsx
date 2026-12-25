import type { ComponentChildren, ComponentType, Ref } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Level } from '../lib/types'
import { hush, sfx } from '../lib/audio'
import { get } from '../lib/store'
import { Close, Putar } from './icons'
import { Kambing } from './Kambing'

/* Peragaan: sebuah tangan memainkan contoh kecil di papan yang bentuknya sama dengan aslinya. Mesinnya sama dengan ruang Mandarin.
   Adegannya komponen biasa: papannya digambar dari state, dan naskahnya menggerakkan tangan sambil mengubah state itu.

     export default function Contoh() {
       const [isi, setIsi] = useState('')
       return <Panggung naskah={async p => {
         setIsi(''); await p.tunggu(700)          // selalu kembali ke keadaan awal dulu: naskahnya berputar terus
         await p.ketuk('kata'); setIsi('bin'); p.bunyi(() => sfx('fit'))
         await p.tunggu(1200)
       }}><span data-p="kata">bin</span><b>{isi}</b></Panggung>
     }
   Ukuran di panggung memakai var(--pg): panggungnya selebar 20 satuan dan setinggi 21 sampai 25 satuan (style/peraga.css). */

/** Tempat di panggung: nama di atribut `data-p`, atau [x, y] sebagai bagian 0..1 dari panggung. */
export type Sasaran = string | readonly [x: number, y: number]
export interface Sutradara {
  /** Putaran ke berapa, mulai dari 0. */
  readonly putaran: number
  tunggu(ms: number): Promise<void>
  /** Tangan bergerak ke sasaran tanpa menekan. */
  ke(s: Sasaran, ms?: number): Promise<void>
  /** Yang ditunjuk ikut tampak tertekan (atribut data-tekan). */
  tekan(): Promise<void>
  lepas(): Promise<void>
  /** ke + tekan + lepas. State yang berubah karena ketukan ini diubah sesudahnya. */
  ketuk(s: Sasaran): Promise<void>
  /** Tekan di titik pertama, tarik lewat semua titik, lalu lepas. `saat(maju, titik)`: maju 0..1 menurut panjang lintasan, dan titik terakhir yang sudah dicapai. */
  seret(titik: readonly Sasaran[], o?: { ms?: number; saat?: (maju: number, titik: number) => void }): Promise<void>
  /** Letak ujung jari sekarang, piksel dari sudut panggung. Untuk benda yang ikut terseret. */
  readonly ujung: readonly [number, number]
  /** Bunyi hanya terdengar di putaran pertama, supaya tidak mengganggu. */
  bunyi(f: () => unknown): void
  /** Singkirkan tangannya dulu, mis. saat hasilnya diperlihatkan. */
  sembunyi(): void
}
class Berhenti extends Error {}
const halus = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)
const minimGerak = () => matchMedia('(prefers-reduced-motion:reduce)').matches

export function Panggung({ naskah, children, class: c = '' }: { naskah: (p: Sutradara) => Promise<void>; children: ComponentChildren; class?: string }) {
  const akar = useRef<HTMLDivElement>(null), tgn = useRef<HTMLSpanElement>(null), n = useRef(naskah)
  n.current = naskah
  useEffect(() => {
    let mati = false, putaran = 0, x = 0, y = 0, kena: Element | null = null
    const tenang = minimGerak(), a = akar.current!, t = tgn.current!
    const taruh = (u: number, v: number) => { x = u; y = v; t.style.transform = `translate(${u}px,${v}px)` }
    const jalan = (ms: number, f: (p: number) => void) => new Promise<void>((ok, no) => {
      const t0 = performance.now(), l = (k: number) => { if (mati) return no(new Berhenti()); const p = Math.max(0, Math.min(1, ms > 0 ? (k - t0) / ms : 1)); f(p); if (p < 1) requestAnimationFrame(l); else ok() }
      requestAnimationFrame(l)
    })
    const cari = (s: Sasaran) => (typeof s === 'string' ? a.querySelector(`[data-p="${CSS.escape(s)}"]`) : null)
    const letak = (s: Sasaran): [number, number] => {
      const r = a.getBoundingClientRect(), e = cari(s)
      if (typeof s !== 'string') return [s[0] * r.width, s[1] * r.height]
      if (!e) { console.warn(`Peragaan: tidak ada data-p="${s}"`); return [x, y] }
      const q = e.getBoundingClientRect(); return [q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top]
    }
    const p: Sutradara = {
      get putaran() { return putaran }, get ujung() { return [x, y] as const },
      tunggu: ms => jalan(ms, () => {}),
      async ke(s, ms = 650) { const [u, v] = letak(s), x0 = x, y0 = y; kena = cari(s); t.classList.add('ada'); await jalan(tenang ? 0 : ms, k => { const h = halus(k); taruh(x0 + (u - x0) * h, y0 + (v - y0) * h) }) },
      async tekan() { t.classList.add('tekan'); kena?.setAttribute('data-tekan', ''); await jalan(170, () => {}) },
      async lepas() { t.classList.remove('tekan'); kena?.removeAttribute('data-tekan'); await jalan(130, () => {}) },
      async ketuk(s) { await p.ke(s); await p.tunggu(120); await p.tekan(); await p.lepas() },
      async seret(titik, { ms, saat } = {}) {
        await p.ke(titik[0]); await p.tekan()
        const q = titik.map(letak), d = [0]; for (let i = 1; i < q.length; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]))
        const L = d[d.length - 1] || 1; saat?.(0, 0)
        // Gerakan dikurangi: bendanya langsung berpindah di tengah waktu, tanpa meluncur
        await jalan(ms ?? Math.max(700, L * 5), k => {
          const s = (tenang ? Math.round(k) : halus(k)) * L; let i = 1; while (i < q.length - 1 && d[i] < s) i++
          const f = (s - d[i - 1]) / (d[i] - d[i - 1] || 1); taruh(q[i - 1][0] + (q[i][0] - q[i - 1][0]) * f, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * f)
          saat?.(s / L, s >= d[i] - 0.5 ? i : i - 1)
        })
        await p.lepas()
      },
      bunyi(f) { if (!putaran) try { void Promise.resolve(f()).catch(() => {}) } catch { /* tanpa suara pun peragaannya jalan */ } },
      sembunyi() { t.classList.remove('ada', 'tekan') },
    }
    taruh(a.clientWidth * 0.8, a.clientHeight + 30)
    void (async () => {
      try { for (;; putaran++) { await n.current(p); p.sembunyi(); await p.tunggu(1300) } } catch (e) { if (!(e instanceof Berhenti)) console.warn('Peragaan berhenti:', e) }
    })()
    return () => { mati = true; hush() }
  }, [])
  return <div class={`pgg ${c}`} ref={akar} aria-hidden="true" inert>{children}<Tangan r={tgn} /></div>
}
/** Ujung telunjuknya tepat di titik (0,0). */
const Tangan = ({ r }: { r?: Ref<HTMLSpanElement> }) => <span class="tgn" ref={r}><i /><svg viewBox="0 0 40 52"><path d="M11 5c0-5 8-5 8 0v17l3-1c3-1 5 1 5 3 3-1 5 1 5 3 3 0 5 1 5 4v9c0 7-4 11-11 11h-4c-5 0-8-2-10-6L4 34c-2-4 3-7 6-4l1 2z" /></svg></span>
/** Tangan yang mengetuk-ngetuk di layar sungguhan. Taruh di dalam elemen ber-position: relative yang harus ditekan. Tidak menghalangi sentuhan. */
export const Tunjuk = () => <span class="tjk" aria-hidden="true"><Tangan /></span>

/** Layar peragaan, menutupi semuanya. `cara` hanya untuk pembaca layar: adegannya sendiri yang menjelaskan. Kalau adegannya gagal dimuat, langsung `gagal` (bawaannya `mulai`), supaya tidak pernah menghalangi. */
export function Tutor({ nama, cara, muat, mulai, keluar, gagal = mulai, sky, label = 'Mulai' }: { nama: string; cara: string; muat: () => Promise<{ default: ComponentType }>; mulai: () => void; keluar: () => void; gagal?: () => void; sky?: Level; label?: string }) {
  const [A, setA] = useState<ComponentType | null>(null), [n, setN] = useState(0), judul = useRef<HTMLHeadingElement>(null), utama = useRef<HTMLButtonElement>(null)
  useEffect(() => { let hidup = true; muat().then(x => { if (hidup) setA(() => x.default) }, () => { if (hidup) gagal() }); return () => { hidup = false } }, [])
  useLayoutEffect(() => { judul.current?.focus({ preventScroll: true }) }, [])
  /** Papannya hanya contoh. Kalau disentuh, tombol emasnya yang melompat. */
  const colek = () => { if (!minimGerak()) utama.current?.animate({ translate: ['0 0', '0 -9px', '0 0'] }, { duration: 260, iterations: 2, easing: 'ease-out' }) }
  return <div class="ttr" data-sky={sky ?? get().level} role="dialog" aria-modal="true" aria-label={`Cara bermain ${nama}`} tabIndex={-1} onKeyDown={e => { if (e.key !== 'Escape') e.stopPropagation() }}>
    <header class="ttr-atas"><button type="button" class="icon" aria-label="Tutup" onClick={keluar}><Close /></button><h1 tabIndex={-1} ref={judul}>{nama}</h1></header>
    <p class="sr">{cara}</p>
    <div class="ttr-papan"><div class="kartu ttr-kartu" onClick={colek}><div class="ttr-isi">{A && <A key={n} />}</div></div></div>
    <div class="ttr-kaki"><Kambing lebar={64} />
      <button type="button" class="btn alt" aria-label="Ulangi peragaan" title="Ulangi peragaan" onClick={() => { sfx('tap'); setN(n + 1) }}><Putar /></button>
      <button type="button" class="btn" ref={utama} onClick={() => { hush(); sfx('tap'); mulai() }}>{label}</button></div>
  </div>
}
