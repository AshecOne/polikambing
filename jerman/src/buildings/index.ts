import type { Level } from '../lib/types'
import type { Plan } from '../ui/shapes'
import { a1 } from './a1'
import { a2 } from './a2'
import { b1 } from './b1'
import { b2 } from './b2'
import { c1 } from './c1'
import { c2 } from './c2'
/** Kantor pengawas bangunan: tempat tes level. Selalu hitam, supaya beda dari gedung belajar. */
export const amt: Plan = { name: 'Bauamt', w: 9, h: 13.5, bricks: [
  ['r', -0.4, 0, 9.8, 0.6], ['w', 0, 0.6, 2.6, 3.4], ['a', 2.6, 0.6, 3.8, 3.4], ['w', 6.4, 0.6, 2.6, 3.4], ['r', -0.2, 4, 9.4, 0.6],
  ['w', 0, 4.6, 3, 2.8], ['w', 3, 4.6, 3, 2.8], ['w', 6, 4.6, 3, 2.8], ['r', -0.2, 7.4, 9.4, 0.6], ['t', 1, 8, 7, 2.4], ['r', 4.35, 10.2, 0.3, 3.2], ['r', 4.65, 11.6, 2.4, 1.6]] }
const all: Partial<Record<Level, Plan[]>> = { a1, a2, b1, b2, c1, c2 }
export const planOf = (l: Level, n: number): Plan => (all[l] ?? a1)[(n - 1) % (all[l] ?? a1).length]
