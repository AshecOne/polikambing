import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { Kind } from '../lib/types'
import { hush, sfx } from '../lib/audio'
import { useKembali } from '../lib/kembali'
import { Say } from './bits'
import { Back, Kanan } from './icons'

/** Halaman penuh untuk daftar yang bisa panjang: menutupi layar asalnya, dan hanya daftarnya yang bergulir. Tombol kembali HP menutupnya. Di desktop: lembar di tengah. */
export function Halaman({ judul, ket, tutup, children }: { judul: string; ket?: ComponentChildren; tutup: () => void; children: ComponentChildren }) {
  const r = useRef<HTMLDialogElement>(null), asal = useRef(document.activeElement as HTMLElement | null)
  useKembali(tutup)
  useEffect(() => { const e = r.current!; if (!e.open) e.showModal(); return () => { hush(); e.close(); asal.current?.focus?.({ preventScroll: true }) } }, [])
  return <dialog ref={r} class="hlm" aria-labelledby="hlm-j" onCancel={e => { e.preventDefault(); tutup() }} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); tutup() } }} onClick={e => { if (e.target === e.currentTarget) tutup() }}>
    <header class="hlm-atas"><button type="button" class="icon" aria-label="Kembali" onClick={tutup}><Back /></button><div><h2 id="hlm-j" tabIndex={-1} autoFocus>{judul}</h2>{ket && <p>{ket}</p>}</div></header>
    <div class="hlm-isi">{children}</div>
  </dialog>
}

/** Baris yang membuka halaman penuh berisi `children`. */
export function BukaHalaman({ label, kecil, judul, ket, children }: { label: string; kecil?: string; judul: string; ket?: ComponentChildren; children: ComponentChildren }) {
  const [buka, setBuka] = useState(false)
  return <><button type="button" class="hlm-buka" aria-haspopup="dialog" onClick={() => { sfx('tap'); setBuka(true) }}><span><b>{label}</b>{kecil && <small>{kecil}</small>}</span><Kanan /></button>
    {buka && <Halaman judul={judul} ket={ket} tutup={() => setBuka(false)}>{children}</Halaman>}</>
}

/** Kata atau kalimat dengan suara dan artinya. `k` = jenis katanya, untuk warnanya. */
export const DaftarUcap = ({ isi }: { isi: { de: string; id: string; k?: Kind; unit: string }[] }) => <ul class="lp-salah">{isi.map((x, i) => <li key={i}><Say de={x.de} unit={x.unit} /><p>{x.k ? <span class={`t-${x.k}`} lang="de">{x.de}</span> : <b lang="de">{x.de}</b>}<small>{x.id}</small></p></li>)}</ul>
