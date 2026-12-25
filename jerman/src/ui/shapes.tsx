/** Balok gedung. Grid: x ke kanan, y dari tanah ke atas. Cahaya selalu dari kiri. */
export type Shape = 'r' | 'w' | 'a' | 't' | 'l' | 'k' | 'd' | 'c' | 's' | 'p'
export type Brick = [Shape, number, number, number, number]
export interface Plan { name: string; w: number; h: number; bricks: Brick[] }

const f = (n: number) => +n.toFixed(2)

/** Lubang jendela untuk balok 'w' (menyala setelah tes level lulus). */
export function pane([s, x, y0, w, h]: Brick): string {
  if (s !== 'w') return ''
  const p = Math.min(w, h) * 0.26
  return `M${f(x + p)} ${f(-(y0 + h) + p)}H${f(x + w - p)}V${f(-y0 - p)}H${f(x + p)}Z`
}

/** [muka, bayangan, kilau] sebagai path SVG; Y sudah dibalik (y kecil = atas) */
export function paths([s, x, y0, w, h]: Brick): [string, string, string] {
  const y = -(y0 + h), b = -y0, r = x + w, m = x + w / 2
  const e = Math.min(0.42, w * 0.16), g = 0.14
  switch (s) {
    case 'r': case 'p': case 'w':
      return [`M${x} ${y}H${r}V${b}H${x}Z`, `M${f(r - e)} ${y}H${r}V${b}H${f(r - e)}Z`, `M${x} ${y}H${r}V${f(y + g)}H${x}Z`]
    case 'a': { // lengkung pintu
      const t = Math.min(0.6, w * 0.2), R = (w - 2 * t) / 2, top = f(Math.max(y + 0.45, b - h * 0.86))
      const cy = f(Math.min(top + R, b - 0.1))
      return [`M${x} ${y}H${r}V${b}H${f(r - t)}V${cy}A${f(R)} ${f(cy - top)} 0 0 0 ${f(x + t)} ${cy}V${b}H${x}Z`,
        `M${f(r - Math.min(e, t * 0.6))} ${y}H${r}V${b}H${f(r - Math.min(e, t * 0.6))}Z M${f(x + t)} ${b}V${cy}A${f(R)} ${f(cy - top)} 0 0 1 ${f(m)} ${top}A${f(R - 0.18)} ${f(cy - top)} 0 0 0 ${f(x + t + 0.24)} ${cy}V${b}Z`,
        `M${x} ${y}H${r}V${f(y + g)}H${x}Z`]
    }
    case 't': return [`M${x} ${b}L${m} ${y}L${r} ${b}Z`, `M${m} ${y}L${r} ${b}H${f(m + w * 0.16)}Z`, `M${m} ${y}L${x} ${b}H${f(x + 0.2)}L${m} ${f(y + 0.22)}Z`]
    case 's': return [`M${x} ${b}L${m} ${y}L${r} ${b}Z`, `M${m} ${y}L${r} ${b}H${m}Z`, '']
    case 'l': return [`M${x} ${b}L${r} ${y}V${b}Z`, `M${f(r - e)} ${f(y + (e * h) / w)}L${r} ${y}V${b}H${f(r - e)}Z`, `M${x} ${b}L${r} ${y}V${f(y + 0.2)}L${f(x + 0.3)} ${b}Z`]
    case 'k': return [`M${x} ${y}L${r} ${b}H${x}Z`, `M${x} ${y}L${r} ${b}H${f(r - Math.max(0.5, w * 0.28))}Z`, '']
    case 'd': return [`M${x} ${b}A${f(w / 2)} ${h} 0 0 1 ${r} ${b}Z`, `M${m} ${y}A${f(w / 2)} ${h} 0 0 1 ${r} ${b}H${f(r - w * 0.2)}A${f(w * 0.3)} ${h} 0 0 0 ${m} ${y}Z`, '']
    case 'c': { const R = w / 2, c = f(y + R)
      return [`M${x} ${c}a${R} ${R} 0 1 0 ${w} 0a${R} ${R} 0 1 0 ${-w} 0Z`, `M${m} ${y}A${R} ${R} 0 0 1 ${m} ${f(y + w)}A${f(R * 0.7)} ${R} 0 0 0 ${m} ${y}Z`, ''] }
  }
}

/** Bagian mendatar yang terisi balok pada ketinggian v (0 = dasar), tanpa pintu dan jendela. */
function isi([s, x, , w, h]: Brick, v: number): [number, number][] {
  const r = x + w, m = x + w / 2, t = v / h, sisi = (a: number): [number, number][] => [[m - a, m + a]]
  switch (s) {
    case 'w': { const p = Math.min(w, h) * 0.26; return v > p - 0.15 && v < h - p + 0.15 ? [[x, x + p], [r - p, r]] : [[x, r]] }
    case 'a': {
      const tepi = Math.min(0.6, w * 0.2), R = (w - 2 * tepi) / 2, puncak = Math.min(h - 0.45, h * 0.86), bahu = Math.max(puncak - R, 0.1)
      if (v > puncak + 0.1) return [[x, r]]
      const a = v <= bahu ? R : R * Math.sqrt(Math.max(0, 1 - ((v - bahu) / (puncak - bahu)) ** 2)); return [[x, m - a], [m + a, r]]
    }
    case 't': case 's': return sisi((w / 2) * (1 - t))
    case 'l': return [[x + w * t, r]]
    case 'k': return [[x, r - w * t]]
    case 'd': return sisi((w / 2) * Math.sqrt(1 - t * t))
    case 'c': return sisi((w / 2) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)))
    default: return [[x, r]]
  }
}
/** Pembeda gender selain warna: die bergaris seperti papan, das berbintik seperti paku balok, der dan jamak polos.
 * Digambar per balok, jadi garis dan bintiknya selalu utuh dan rata tengah. */
export function motif(b: Brick, k: 'f' | 'n'): string {
  const [, , y0, , h] = b, JARAK = 0.92, baris = Math.max(1, Math.round(h / JARAK)); let d = '', pendek = ''
  for (let i = 0; i < baris; i++) {
    const v = ((i + 0.5) * h) / baris, y = f(-(y0 + v))
    for (const [a, z] of isi(b, v)) {
      const l = z - a
      if (k === 'f') { const g = `M${f(a + Math.min(0.2, l / 5))} ${y}H${f(z - Math.min(0.2, l / 5))}`; if (l > 0.95) d += g; else if (l > 0.25) pendek += g }
      else if (l > 0.42) { const n = Math.max(1, Math.round((l - 0.1) / JARAK)); for (let j = 0; j < n; j++) d += `M${f(a + ((j + 0.5) * l) / n)} ${y}h0` }
    }
  }
  return d || pendek   // garis pendek di samping jendela dan pintu hanya mengganggu, kecuali memang itu satu-satunya tempat
}
