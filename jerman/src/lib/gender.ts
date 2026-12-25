import type { Kind } from './types'
export const ART: Record<Kind, string> = { m: 'der', f: 'die', n: 'das', p: 'die', v: '', x: '' }
export const KINDNAME: Record<Kind, string> = { m: 'maskulin · der', f: 'feminin · die', n: 'neutral · das', p: 'jamak · die', v: 'kata kerja', x: 'kata lain' }
export const isNoun = (k: Kind) => k === 'm' || k === 'f' || k === 'n' || k === 'p'

/** Petunjuk akhiran yang benar-benar bisa diandalkan. null = harus dihafal. */
const RULES: [RegExp, Kind, string][] = [
  [/(chen|lein)$/, 'n', 'Akhiran -chen / -lein selalu das.'],
  [/(heit|keit|schaft|ung)$/, 'f', 'Akhiran -heit, -keit, -schaft, -ung selalu die.'],
  [/(tion|sion|tät|ik|ur|enz|anz|ie)$/, 'f', 'Akhiran -tion, -tät, -ik, -ur, -enz, -ie hampir selalu die.'],
  [/(ling|ismus|ant|ent|ist|or)$/, 'm', 'Akhiran -ling, -ismus, -ant, -ent, -ist, -or hampir selalu der.'],
  [/(ment|um|tum)$/, 'n', 'Akhiran -um dan -ment biasanya das.'],
  [/in$/, 'f', 'Orang perempuan dengan akhiran -in: die.'],
  [/e$/, 'f', 'Sekitar sembilan dari sepuluh benda berakhiran -e itu die.'],
]
export function hint(de: string, k: Kind): string | null {
  for (const [r, g, t] of RULES) if (r.test(de) && de.length > 4) return g === k ? t : null
  return null
}
