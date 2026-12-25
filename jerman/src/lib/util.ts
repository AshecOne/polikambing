export function shuffle<T>(a: readonly T[]): T[] { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }
/** Acak, tapi tidak pernah kebetulan sama dengan urutan benar. */
export function scramble<T>(a: readonly T[]): T[] { if (a.length < 2) return [...a]; let r = shuffle(a); for (let i = 0; i < 8 && r.every((x, j) => x === a[j]); i++) r = shuffle(a); return r }
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Bandingkan tulisan bebas: abaikan huruf besar, tanda baca, spasi ganda; ae/oe/ue/ss diterima. */
export const norm = (s: string) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()
export const go = (h: string) => { location.hash = h }
/** Guliran halus, kecuali pengguna meminta gerakan dikurangi. */
export const halus = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth')
