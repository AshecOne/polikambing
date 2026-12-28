import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Plan } from '../ui/shapes'
import { Building, type Slot } from '../ui/Building'
import type { Level } from '../lib/types'
import { sfx } from '../lib/audio'
import { Centang, Gembok } from '../ui/icons'
import type { Dunia } from './dunia'

export interface Bangunan {
  id: string; nama: string                 // nama dibacakan pembaca layar, mis. "Kenalan, gedung 1"
  plan: Plan; slots?: Slot[]
  tanda?: string                           // isi penanda bulat di atasnya: "1" sampai "8"
  kunci?: boolean; lolos?: boolean         // penanda gembok, atau centang
  lit?: boolean; dark?: boolean            // jendela menyala; gedung tes yang hitam
}
export interface PropsAdegan {
  sky: Level
  gedung: Bangunan[]
  /** Gedung di tengah layar; kambingnya berdiri di depannya dan melompat ke sana bila berganti. */
  pilih: number
  /** Digeser, digulir, panah keyboard, atau gedung lain diketuk. */
  ganti?: (i: number) => void
  /** Gedung yang sudah di tengah diketuk lagi. */
  masuk?: (i: number) => void
  /** jalan = gedung terpilih dan tetangganya · dekat = satu gedung penuh, baloknya bisa diketuk · kambing = kambing besar, gedungnya di belakang */
  jarak?: 'jalan' | 'dekat' | 'kambing'
  balok?: number | null; onBalok?: (i: number) => void
  /** Bagian kanvas yang tertutup panel, px dari tiap tepi: isinya dipusatkan di sisanya. */
  ruang?: { kiri?: number; atas?: number; kanan?: number; bawah?: number }
  /** Naikkan angkanya untuk membuat kambingnya melompat gembira. */
  senang?: number
  class?: string
}

/* Satu dunia untuk semua layar. Dimuat sekali, saat pertama kali diperlukan. null = perangkat ini tidak bisa WebGL. */
let dunia: Promise<Dunia | null> | null = null
const ambilDunia = () => (dunia ??= import('./dunia').then(m => { const d = new m.Dunia(); d.muat().catch(() => { /* kotanya tetap tampil tanpa kambing */ }); return d }).catch(e => { console.warn('Kota 3D tidak bisa dibuka:', e); return null }))
const bolehPanah = (e: KeyboardEvent) => !e.altKey && !e.ctrlKey && !e.metaKey && !(e.target instanceof HTMLElement && e.target.closest('input,textarea,select,dialog,[role=spinbutton],[role=dialog]'))

/** Kota balok 3D. Mengisi elemen induknya (induknya harus position:relative dan punya tinggi). Tanpa WebGL: gambar datarnya. */
export function Adegan(p: PropsAdegan) {
  const el = useRef<HTMLDivElement>(null), langit = useRef<HTMLElement>(null), tanda = useRef<HTMLDivElement>(null), d = useRef<Dunia | null>(null), kini = useRef(p), [siap, setSiap] = useState<'' | 'ya' | 'datar'>(''), [tunggu, setTunggu] = useState(false)
  kini.current = p
  const jalan = (p.jarak ?? 'jalan') === 'jalan'
  const warna = () => { const c = getComputedStyle(langit.current!).color, n = (c.match(/[\d.]+/g) ?? ['246', '179', '157']).map(Number), k = /^color/.test(c) ? n.map(x => x * 255) : n; return { langit: `rgb(${k.slice(0, 3).map(Math.round).join()})`, gelap: matchMedia('(prefers-color-scheme:dark)').matches && p.sky !== 'c1' && p.sky !== 'c2' } }
  const ganti = (i: number) => { const k = kini.current, n = Math.max(0, Math.min(k.gedung.length - 1, i)); if (n !== k.pilih && k.ganti) { sfx('tap'); k.ganti(n) } }

  useEffect(() => {
    let hidup = true, ro: ResizeObserver | undefined; const e = el.current!
    void ambilDunia().then(w => {
      if (!hidup || !langit.current) return   // layarnya sudah diganti selagi kotanya dimuat
      if (!w) { setSiap('datar'); return }
      d.current = w; e.prepend(w.kanvas); w.atur(kini.current, warna()); w.ukuran(e.clientWidth, e.clientHeight)
      let tampil = false   // baru diperlihatkan setelah bingkai pertamanya digambar dan penandanya sudah di tempatnya
      w.saatLetak = t => {
        if (tanda.current) [...tanda.current.children].forEach((x, i) => { const q = t[i]; if (q) (x as HTMLElement).style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)` })
        if (!tampil) { tampil = true; setSiap('ya') }
      }
      ro = new ResizeObserver(() => w.ukuran(e.clientWidth, e.clientHeight)); ro.observe(e); w.jalan()
    })
    return () => { hidup = false; ro?.disconnect(); const w = d.current; d.current = null; if (w && w.kanvas.parentNode === e) { w.henti(); w.kanvas.remove() } }   // layar berikutnya bisa saja sudah mengambil kanvasnya
  }, [])
  // Balok yang disusun selama menunggu. Kota yang sudah pernah dimuat muncul lebih cepat dari ini, jadi baloknya tidak sempat berkedip
  useEffect(() => { const t = setTimeout(() => setTunggu(!siap), siap ? 350 : 160); return () => clearTimeout(t) }, [siap])
  const r = p.ruang
  useLayoutEffect(() => { if (langit.current) d.current?.atur(kini.current, warna()) }, [p.sky, p.gedung, p.pilih, p.jarak, p.balok, p.senang, r?.kiri, r?.atas, r?.kanan, r?.bawah])

  // Panah keyboard berlaku di seluruh halaman, kecuali sedang mengetik
  useEffect(() => {
    if (!jalan || !p.ganti) return
    const f = (e: KeyboardEvent) => { if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && bolehPanah(e)) { e.preventDefault(); ganti(kini.current.pilih + (e.key === 'ArrowRight' ? 1 : -1)) } }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  }, [jalan, !!p.ganti])
  // Roda tetikus dan usapan dua jari di trackpad: satu gedung sekali dorong
  useEffect(() => {
    const e = el.current; if (!e || !jalan || !p.ganti) return
    let kumpul = 0, jeda = 0, tm = 0
    const f = (w: WheelEvent) => {
      if (w.ctrlKey) return; w.preventDefault(); clearTimeout(tm); tm = window.setTimeout(() => { kumpul = 0 }, 160)
      if (performance.now() < jeda) return; kumpul += (Math.abs(w.deltaX) > Math.abs(w.deltaY) ? w.deltaX : w.deltaY) * (w.deltaMode ? 30 : 1)
      if (Math.abs(kumpul) > 45) { ganti(kini.current.pilih + Math.sign(kumpul)); kumpul = 0; jeda = performance.now() + 380 }
    }
    e.addEventListener('wheel', f, { passive: false }); return () => { clearTimeout(tm); e.removeEventListener('wheel', f) }
  }, [jalan, !!p.ganti])

  const sentuh = useRef<{ x: number; y: number; t: number; lx: number; laju: number; geser: boolean } | null>(null)
  const titik = (e: PointerEvent) => { const b = el.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] as const }
  const turun = (e: PointerEvent) => { if (e.button || (e.target as Element).closest('.adg-no')) return; const [x, y] = titik(e); sentuh.current = { x, y, t: performance.now(), lx: x, laju: 0, geser: false } }
  const gerak = (e: PointerEvent) => {
    const [x, y] = titik(e), s = sentuh.current, w = d.current; if (e.pointerType === 'mouse') w?.lihat(x, y); if (!s || !w) return
    if (!s.geser && Math.abs(x - s.x) > 7) { s.geser = true; el.current!.setPointerCapture(e.pointerId) }
    if (s.geser) { const n = performance.now(); s.laju = s.laju * 0.6 + ((x - s.lx) / Math.max(1, n - s.t)) * 0.4; s.t = n; s.lx = x; w.seret(x - s.x, s.laju) }
  }
  const naik = (e: PointerEvent) => {
    const s = sentuh.current, w = d.current; sentuh.current = null; if (!s || !w) return
    if (s.geser) { ganti(w.lepas()); return }
    if (e.type === 'pointercancel') return
    const [x, y] = titik(e), k = kini.current, q = w.kena(x, y); if (!q) return
    if (q === 'kambing') { w.gembira(); return }
    if (k.onBalok && q.gedung === k.pilih && q.balok >= 0) k.onBalok(q.balok); else if (q.gedung !== k.pilih) ganti(q.gedung); else if (k.masuk) { sfx('tap'); k.masuk(q.gedung) }
  }
  const b = p.gedung[p.pilih]
  return <div ref={el} class={`adegan ${p.jarak ?? 'jalan'} ${siap} ${p.class ?? ''}`} data-sky={p.sky} onPointerDown={turun} onPointerMove={gerak} onPointerUp={naik} onPointerCancel={naik} onPointerLeave={() => d.current?.lihat(null)}>
    <i ref={langit} class="adg-langit" aria-hidden="true" />
    {tunggu && <div class="adg-muat" aria-hidden="true" style={`inset:${r?.atas ?? 0}px ${r?.kanan ?? 0}px ${r?.bawah ?? 0}px ${r?.kiri ?? 0}px`}><span><i /><i /><i /><i /></span></div>}
    {siap === 'datar' && b && <div class="adg-datar"><Building plan={b.plan} slots={b.slots} pick={p.balok} onPick={p.onBalok} lit={b.lit} dark={b.dark} title={b.nama} /></div>}
    {jalan && p.gedung.length > 1 && <div class="adg-tanda" ref={tanda} role="group" aria-label="Deretan gedung. Panah kiri dan kanan untuk berpindah.">
      {p.gedung.map((g, i) => <button type="button" key={g.id} class={`adg-no plot${g.lolos ? ' lolos' : ''}${g.kunci ? ' kunci' : ''}`} aria-pressed={i === p.pilih} aria-label={`${g.nama}${g.kunci ? ', terkunci' : g.lolos ? ', lolos' : ''}`} onClick={() => (i === p.pilih ? p.masuk?.(i) : ganti(i))}><span aria-hidden="true">{g.kunci ? <Gembok /> : g.lolos ? <Centang /> : g.tanda ?? ''}</span></button>)}
    </div>}
  </div>
}
