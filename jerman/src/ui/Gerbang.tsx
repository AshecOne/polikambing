import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { LEVELS, type Level } from '../lib/types'
import { useKembali } from '../lib/kembali'
import { patch, useSave } from '../lib/store'
import { go } from '../lib/util'
import { urut } from '../lib/jalur'
import { Gembok } from './icons'
import { Kambing } from './Kambing'

/** Kata-kata dan dua jalan membuka sebuah level, sama dengan Gerbang di ruang Mandarin. Lebih dari satu level di atas yang terbuka: tes penempatan, supaya tidak mengerjakan tesnya satu per satu. */
export function syaratLevel(l: Level, buka: Level) {
  const syarat = LEVELS[Math.max(0, urut(l) - 1)], dekat = urut(l) - urut(buka) === 1, N = syarat.toUpperCase()
  return { judul: `${l.toUpperCase()} masih terkunci`, teks: `Terbuka setelah ${N} selesai, atau langsung kalau kamu lulus tesnya.`, tes: dekat ? `Tes ${N}` : 'Cek levelku', ke: dekat ? `tes-${syarat}` : 'cari', kembali: `Kembali ke ${buka.toUpperCase()}` }
}
/** Penjaga level yang belum terbuka. `kembali`: apa yang dilakukan tombol kedua, bawaannya membuka jalan level yang sedang dikerjakan. */
export function Gerbang({ l, kembali }: { l: Level; kembali?: () => void }) {
  const s = useSave(), x = syaratLevel(l, s.buka)
  return <section class="grb" aria-labelledby="grb-j"><Kambing lebar={64} />
    <div><h2 id="grb-j"><Gembok /> {x.judul}</h2><p>{x.teks}</p></div>
    <div class="aksi"><button class="btn" onClick={() => go(x.ke)}>{x.tes}</button><button class="btn alt" onClick={kembali ?? (() => { patch(d => { d.level = d.buka }); go(s.buka) })}>{x.kembali}</button></div>
  </section>
}
/** Lembar kecil untuk sesuatu yang masih terkunci: kambing, judul, satu kalimat cara membukanya, lalu tombolnya (yang pertama .btn, sisanya .btn.alt). Dari bawah di HP, di tengah di desktop. */
export function LembarKunci({ judul, teks, tutup, children }: { judul: string; teks: ComponentChildren; tutup: () => void; children: ComponentChildren }) {
  const r = useRef<HTMLDialogElement>(null), asal = useRef(document.activeElement as HTMLElement | null)
  useKembali(tutup)
  useEffect(() => { const e = r.current!; if (!e.open) e.showModal(); return () => { e.close(); asal.current?.focus?.({ preventScroll: true }) } }, [])
  return <dialog ref={r} class="knc" aria-labelledby="knc-j" onCancel={e => { e.preventDefault(); tutup() }} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); tutup() } }} onClick={e => { if (e.target === e.currentTarget) tutup() }}>
    <div class="knc-isi"><div class="knc-atas"><Kambing lebar={64} /><div><h2 id="knc-j" tabIndex={-1} autoFocus>{judul}</h2><p>{teks}</p></div></div>{children}</div>
  </dialog>
}
