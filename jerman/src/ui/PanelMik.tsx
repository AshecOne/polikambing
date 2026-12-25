import type { ComponentChildren, Ref } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import type { TahapMik } from '../lib/native'

/** Keadaan mikrofon, satu bentuk di semua layar. Redup = belum merekam. Gelap = mikrofonnya menyala, jadi bicara sekarang.
 * Garisnya mengikuti kerasnya suara lewat `--v` (0 sampai 1) yang diisi langsung ke `garis`; `duga` = perangkatnya tidak memberi tahu, jadi garisnya hanya bergerak saat suara terdengar. */
export function PanelMik({ st, judul, duga, garis, henti, label = 'Selesai', children }: { st: TahapMik; judul: string; duga?: boolean; garis?: Ref<HTMLSpanElement>; henti?: () => void; label?: ComponentChildren; children?: ComponentChildren }) {
  const el = useRef<HTMLDivElement>(null), nyala = st === 'mulai' || st === 'suara'
  useEffect(() => el.current?.scrollIntoView({ block: 'nearest' }), [st])
  return <div class={`mik ${st}${nyala ? ' nyala' : ''}${duga ? ' duga' : ''}`} ref={el}>
    <span class="mik-garis" ref={garis} aria-hidden="true">{[0.5, 0.85, 1, 0.7, 0.45].map((t, i) => <i key={i} style={`--t:${t};--i:${i}`} />)}</span>
    <p role="status"><b>{judul}</b>{children && <span>{children}</span>}</p>
    {henti && nyala && <button type="button" class="mik-henti" onClick={henti}>{label}</button>}
  </div>
}
