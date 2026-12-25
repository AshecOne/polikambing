import { useRef, useState } from 'preact/hooks'
import type { Kind } from '../lib/types'
import { motif, paths, pane, type Brick, type Plan } from './shapes'

export interface Slot { k: Kind; b: number; due?: boolean; label?: string }
interface P { plan: Plan; slots?: Slot[]; lit?: boolean; dark?: boolean; pick?: number | null; onPick?: (i: number) => void; title?: string; class?: string }

const ARAH: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
/** Balok terdekat ke arah panah; yang menyimpang ke samping dihitung lebih jauh. */
function tetangga(bs: Brick[], i: number, [ax, ay]: [number, number]): number {
  const c = ([, x, y, w, h]: Brick) => [x + w / 2, y + h / 2], [x0, y0] = c(bs[i]); let best = i, d = Infinity
  bs.forEach((b, j) => { const [x, y] = c(b), maju = (x - x0) * ax + (y - y0) * ay, samping = Math.abs((x - x0) * ay) + Math.abs((y - y0) * ax), n = maju + samping * 2.2; if (j !== i && maju > 0.15 && n < d) { d = n; best = j } })
  return best
}

/** Gedung dari 16 balok. Tanpa cat = kata belum dikuasai. Warna dan motif = gender kata.
 * Dengan onPick, tiap balok adalah tombol: sekali Tab untuk masuk, panah untuk berpindah, Enter untuk memilih. */
export function Building({ plan, slots, lit, dark, pick, onPick, title, class: cls }: P) {
  const pad = 0.7, [di, setDi] = useState(0), [fokus, setFokus] = useState(false), svg = useRef<SVGSVGElement>(null), masuk = fokus ? di : pick ?? di
  const tombol = (i: number) => onPick && {
    role: 'button' as const, tabIndex: i === masuk ? 0 : -1, 'aria-label': slots?.[i]?.label, 'aria-pressed': pick === i, onClick: () => { setDi(i); onPick(i) }, onFocus: () => setDi(i),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i) }
      if (ARAH[e.key]) { e.preventDefault(); const j = tetangga(plan.bricks, i, ARAH[e.key]); setDi(j); setFokus(true); svg.current?.querySelectorAll<SVGGElement>('.brk')[j].focus() }
    },
  }
  return (
    <svg ref={svg} class={'bld ' + (cls ?? '') + (dark ? ' bld-dark' : '')} viewBox={`${-pad} ${-plan.h - pad} ${plan.w + pad * 2} ${plan.h + pad}`} style={`--w:${plan.w + pad * 2};--h:${plan.h + pad}`} role={onPick ? 'group' : title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : 'true'}
      onFocusCapture={onPick && (e => setFokus((e.target as Element).matches(':focus-visible')))} onBlurCapture={onPick && (() => setFokus(false))}>
      {plan.bricks.map((b, i) => {
        const s = slots?.[i], [face, shade, glint] = paths(b), win = pane(b), m = s?.b && (s.k === 'f' || s.k === 'n') ? motif(b, s.k) : ''
        return (
          <g key={i} class={`brk k-${s && s.b ? s.k : 'raw'}${s?.b === 1 ? ' wet' : ''}${s?.due ? ' due' : ''}${pick === i ? ' on' : ''}`} style={`--i:${i}`} {...tombol(i)}>
            <path class="face" d={face} /><path class="shade" d={shade} />{glint && <path class="glint" d={glint} />}{m && <path class="motif" d={m} />}
            {win && <path class={lit ? 'pane lit' : 'pane'} d={win} />}
          </g>
        )
      })}
      {onPick && fokus && <path class="cincin" d={paths(plan.bricks[di])[0]} />}
    </svg>
  )
}
