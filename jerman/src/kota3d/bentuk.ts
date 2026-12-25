/* Denah 16 balok (buildings/*.ts) menjadi balok kayu 3D. Satu gedung = satu geometri, supaya HP cukup menggambarnya sekali.
   Tiap titik membawa nomor baloknya, jadi balok bisa dicat, disorot, dan dijatuhkan satu per satu di shader. */
import { BufferAttribute, BufferGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, Matrix4, Path, Shape, SphereGeometry } from 'three'
import type { Brick, Plan } from '../ui/shapes'

/** Tebal gedung dari depan ke belakang. */
export const TEBAL = 5
const CELAH = 0.012, SERONG = 0.085
/** Jenis permukaan di atribut `pola`: kayu, cat polos, cat bergaris, cat berbintik, cat bersilang, kaca. */
export const POLA = { kayu: 0, polos: 1, garis: 2, bintik: 3, silang: 4, kaca: 5 } as const

const luas = (a: Brick, b: Brick) => Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])) * Math.max(0, Math.min(a[2] + a[4], b[2] + b[4]) - Math.max(a[2], b[2]))
/** [belakang, depan] tiap balok. Yang digambar di atas balok lain (jarum jam, palang) menempel di mukanya. */
function kedalaman(bs: Brick[]): [number, number][] {
  const z: [number, number][] = []
  bs.forEach((b, i) => {
    const [s, , y, w, h] = b, alas = bs.slice(0, i).map((c, j) => [luas(b, c) / (w * h), j] as const).filter(([l]) => l > 0.55)
    if (alas.length && alas.reduce((a, [l]) => a + l, 0) > 0.6) { const muka = Math.max(...alas.map(([, j]) => z[j][1])); z.push([muka - 0.25, muka + 0.36]); return }
    const lepas = y < 0.05 && w <= 1.1 && h < 4.2 && !bs.some((c, j) => j !== i && c[2] < 0.05 && c[4] >= h && Math.abs(c[1] + c[3] / 2 - b[1] - w / 2) < (c[3] + w) / 2 + 0.05 && c[3] > 1.1)
    const tipis = lepas || (w < 1.3 && h > w * 1.5 && y > 0.05), bibir = s === 'r' && h <= 1 && w > 3.5
    let t = tipis ? Math.max(0.85, w) : s === 'c' ? w : s === 'd' && y < 0.05 ? w * 0.9 : TEBAL + (bibir ? 0.7 : s === 't' ? 0.9 : s === 's' ? 0.3 : 0)
    if (s === 's') t = Math.min(t, w)
    z.push([-t / 2, t / 2])
  })
  // Tiang gerbang dan kolom besar yang berdiri di bawah balok lebar tetap setebal gedungnya
  bs.forEach((b, i) => { if (b[2] < 0.05 && b[4] > 4 && b[3] < 1.3 && bs.some(c => Math.abs(c[2] - b[4]) < 0.05 && c[3] > 5 && c[1] <= b[1] + b[3] && c[1] + c[3] >= b[1])) z[i] = [-TEBAL / 2 + 0.3, TEBAL / 2 - 0.3] })
  return z
}
function siluet([s, x, y, w, h]: Brick): Shape {
  const c = CELAH + SERONG, a = x + c, b = x + w - c, d = y + c, e = y + h - c, m = x + w / 2, o = new Shape(), p = (t: [number, number][]) => { t.forEach(([u, v], i) => (i ? o.lineTo(u, v) : o.moveTo(u, v))); o.closePath(); return o }
  switch (s) {
    case 't': { const k = c * 1.5; return p([[a + k, d], [b - k, d], [m, e - k * 0.5]]) }
    case 'l': return p([[a + c * 2, d], [b, d], [b, e - c * 2]])
    case 'k': return p([[a, d], [b - c * 2, d], [a, e - c * 2]])
    case 'a': {
      const t = Math.min(0.6, w * 0.2) + SERONG, R = w / 2 - t, puncak = Math.min(y + h - 0.45 - SERONG, y + h * 0.86), bahu = Math.max(y + 0.1, puncak - R)
      o.moveTo(a, d); o.lineTo(x + t, d); o.lineTo(x + t, bahu)
      for (let i = 1; i <= 14; i++) { const r = Math.PI * (1 - i / 14); o.lineTo(m + R * Math.cos(r), bahu + (puncak - bahu) * Math.sin(r)) }
      o.lineTo(b - (t - c), d); o.lineTo(b, d); o.lineTo(b, e); o.lineTo(a, e); o.closePath(); return o
    }
    case 'c': o.absarc(m, y + h / 2, w / 2 - c, 0, Math.PI * 2, false); return o
    default: {
      p([[a, d], [b, d], [b, e], [a, e]])
      if (s === 'w') { const q = Math.min(w, h) * 0.24 + SERONG, l = new Path(); l.moveTo(x + q, y + q); l.lineTo(x + q, y + h - q); l.lineTo(x + w - q, y + h - q); l.lineTo(x + w - q, y + q); l.closePath(); o.holes.push(l) }
      return o
    }
  }
}
/** Limas untuk atap menara. */
function limas(x: number, y: number, w: number, h: number, t: number) {
  const m = x + w / 2, a = w / 2 - CELAH, z = t / 2, P = [[m - a, y, z], [m + a, y, z], [m + a, y, -z], [m - a, y, -z]], q = [m, y + h, 0], v: number[] = []
  for (let i = 0; i < 4; i++) v.push(...P[i], ...P[(i + 1) % 4], ...q)
  v.push(...P[0], ...P[2], ...P[1], ...P[0], ...P[3], ...P[2])
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g
}
function kotakKaca([, x, y, w, h]: Brick, z: number) {
  const q = Math.min(w, h) * 0.24, g = new BufferGeometry(), [a, b, c, d] = [x + q - 0.05, x + w - q + 0.05, y + q - 0.05, y + h - q + 0.05]
  g.setAttribute('position', new Float32BufferAttribute([a, c, z, b, c, z, b, d, z, a, c, z, b, d, z, a, d, z], 3)); g.computeVertexNormals(); return g
}

export interface Bentuk { geo: BufferGeometry; kiri: number; kanan: number; tinggi: number }
const simpanan = new Map<Plan, Bentuk>()
/** Titik tengahnya di x = 0, dasarnya di y = 0. */
export function bentukOf(plan: Plan): Bentuk {
  const ada = simpanan.get(plan); if (ada) return ada
  const z = kedalaman(plan.bricks), bagian: { g: BufferGeometry; i: number; kaca: boolean }[] = []
  plan.bricks.forEach((b, i) => {
    const [s, x, y, w, h] = b, [z0, z1] = z[i], tempel = z1 - z0 < 0.7
    let g: BufferGeometry
    if (s === 's') g = limas(x, y, w, h, z1 - z0)
    else if (s === 'c' && w > 7) {   // bianglala: pelek dan jari-jari, bukan bola
      const R = w / 2, o = new Shape(), n = 8; o.absarc(0, 0, R - 0.1, 0, Math.PI * 2, false)
      for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2, e = a + (Math.PI * 2) / n, p = new Path(), r1 = R - 0.95, d = 0.2; p.moveTo(Math.cos((a + e) / 2) * 0.75, Math.sin((a + e) / 2) * 0.75); for (let q = 0; q <= 8; q++) { const u = a + d / r1 + ((e - a - (2 * d) / r1) * q) / 8; p.lineTo(Math.cos(u) * r1, Math.sin(u) * r1) } p.closePath(); o.holes.push(p) }
      g = new ExtrudeGeometry(o, { depth: 1, bevelEnabled: true, bevelSize: SERONG, bevelThickness: SERONG, bevelSegments: 2, curveSegments: 40 }); g.translate(x + R, y + R, -0.5)
    }
    else if (s === 'c' && !tempel) { g = new IcosahedronGeometry(w / 2 - CELAH, 4); g.translate(x + w / 2, y + h / 2, 0) }
    else if (s === 'd') { g = new SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(); g.applyMatrix4(new Matrix4().makeScale(w / 2 - CELAH, h - CELAH, (z1 - z0) / 2 - CELAH)); g.translate(x + w / 2, y, 0); g.computeVertexNormals(); halusKubah(g, x + w / 2, y, w / 2, h, (z1 - z0) / 2) }
    else { g = new ExtrudeGeometry(siluet(b), { depth: z1 - z0 - SERONG * 2, bevelEnabled: true, bevelSize: SERONG, bevelThickness: SERONG, bevelSegments: tempel ? 1 : 2, curveSegments: 20 }); g.translate(0, 0, z0 + SERONG) }
    bagian.push({ g: g.index ? g.toNonIndexed() : g, i, kaca: false })
    if (s === 'w') bagian.push({ g: kotakKaca(b, z1 - 0.5), i, kaca: true }, { g: kotakKaca(b, z0 + 0.5).applyMatrix4(new Matrix4()), i, kaca: true })
  })
  const n = bagian.reduce((a, b) => a + b.g.getAttribute('position').count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), B = new Float32Array(n * 2)
  let k = 0, kiri = Infinity, kanan = -Infinity, tinggi = 0
  for (const { g, i, kaca } of bagian) {
    const p = g.getAttribute('position'), q = g.getAttribute('normal')
    P.set(p.array as Float32Array, k * 3); N.set(q.array as Float32Array, k * 3)
    for (let j = 0; j < p.count; j++) { B[(k + j) * 2] = i; B[(k + j) * 2 + 1] = kaca ? 1 : 0; const x = p.getX(j); kiri = Math.min(kiri, x); kanan = Math.max(kanan, x); tinggi = Math.max(tinggi, p.getY(j)) }
    k += p.count; g.dispose()
  }
  const m = (kiri + kanan) / 2; for (let j = 0; j < n; j++) P[j * 3] -= m
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(P, 3)); geo.setAttribute('normal', new BufferAttribute(N, 3)); geo.setAttribute('balok', new BufferAttribute(B, 2)); geo.computeBoundingBox(); geo.computeBoundingSphere()
  const o = { geo, kiri: kiri - m, kanan: kanan - m, tinggi }; simpanan.set(plan, o); return o
}
function halusKubah(g: BufferGeometry, x: number, y: number, a: number, b: number, c: number) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal')
  for (let i = 0; i < p.count; i++) { let u = (p.getX(i) - x) / (a * a), v = (p.getY(i) - y) / (b * b), w = p.getZ(i) / (c * c); const l = Math.hypot(u, v, w) || 1; n.setXYZ(i, u / l, v / l, w / l) }
}

/** Warna dan pola tiap titik menurut cat tiap baloknya. */
export function catGedung(geo: BufferGeometry, warna: (balok: number) => { c: Color; pola: number }, kaca: Color, dari?: BufferGeometry): BufferGeometry {
  const g = dari ?? new BufferGeometry(), B = geo.getAttribute('balok'), n = B.count
  if (!dari) { for (const a of ['position', 'normal', 'balok']) g.setAttribute(a, geo.getAttribute(a)); g.boundingBox = geo.boundingBox; g.boundingSphere = geo.boundingSphere; g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('pola', new BufferAttribute(new Float32Array(n), 1)) }
  const C = g.getAttribute('color') as BufferAttribute, P = g.getAttribute('pola') as BufferAttribute, isi = new Map<number, { c: Color; pola: number }>()
  for (let i = 0; i < n; i++) {
    const b = B.getX(i); let w = isi.get(b); if (!w) isi.set(b, (w = warna(b)))
    if (B.getY(i)) { C.setXYZ(i, kaca.r, kaca.g, kaca.b); P.setX(i, POLA.kaca) } else { C.setXYZ(i, w.c.r, w.c.g, w.c.b); P.setX(i, w.pola) }
  }
  C.needsUpdate = P.needsUpdate = true; return g
}
