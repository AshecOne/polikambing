// Kemas materi untuk aplikasi: public/jerman/pack/{index,sources,a1..c2,suara-a1..c2}.json
import { readFileSync as r, writeFileSync as w, existsSync as x, mkdirSync } from 'node:fs'
const R = new URL('..', import.meta.url).pathname, C = R + 'materi/', M = R + 'materi/suara/', P = R + '../public/jerman/pack/'
// Acak tetap: urutan balok tidak mengelompok per gender, tapi selalu sama tiap kali dikemas
const h = s => { let n = 7; for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0; return n ^ (n >>> 13) }
const mix = (id, ws) => [...ws].sort((a, b) => h(id + a.de) - h(id + b.de))
const J = f => JSON.parse(r(f, 'utf8')), out = [], src = {}; mkdirSync(P, { recursive: true })
/* Halaman-halaman aturan: materi/aturan/<level>.json. `pasang` = untuk tiap langkah `say`, contoh `show` (nomornya) atau "tabel" yang ditunjukkan bersamanya; tiap contoh dan tabel tepat sekali.
   `kasus` = pasangan salah dan benar dari `trap`. `node jerman/alat/index.mjs cek` hanya memeriksa, tanpa menulis. */
const cek = process.argv[2] === 'cek', rusak = []
function aturan(id, a, u) {
  const x = m => rusak.push(`${id}: ${m}`), R = u.rule, k = a.kasus, teks = (n, t, maks) => { if (typeof t !== 'string' || !t.trim()) x(`${n} kosong`); else if (t.length > maks) x(`${n} ${t.length} huruf, paling banyak ${maks}: ${t}`); else if (/[—]/.test(t)) x(`${n} memakai tanda pisah panjang`) }
  const asing = Object.keys(a).filter(n => !['pasang', 'kasus'].includes(n)); if (asing.length) x(`kunci asing ${asing}`)
  if (!Array.isArray(a.pasang) || a.pasang.length !== R.say.length || !a.pasang.every(Array.isArray)) return x(`pasang harus ${R.say.length} daftar, satu untuk tiap langkah`)
  const isi = a.pasang.flat(), perlu = [...R.show.keys(), ...(R.table ? ['tabel'] : [])]
  if (isi.length !== perlu.length || perlu.some(n => !isi.includes(n))) x(`pasang memuat ${JSON.stringify(isi)}, seharusnya tiap isi ${JSON.stringify(perlu)} tepat sekali`)
  if (a.pasang.some(p => p.length > 2)) x('paling banyak dua isi di satu langkah')
  if (!k) return x('kasus belum ada')
  const lain = Object.keys(k).filter(n => !['salah', 'benar', 'id', 'kenapa', 'tanda'].includes(n)); if (lain.length) x(`kunci kasus asing ${lain}`)
  teks('salah', k.salah, 90); teks('benar', k.benar, 90); teks('id', k.id, 110); teks('kenapa', k.kenapa, 210)
  if (k.salah === k.benar) x('salah sama dengan benar')
  if (!Array.isArray(k.tanda) || k.tanda.length !== 2 || !k.salah.includes(k.tanda[0]) || !k.benar.includes(k.tanda[1])) x(`tanda ${JSON.stringify(k.tanda)} tidak ada di kalimatnya`)
}
for (const l of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
  const pack = {}, voice = {}, A = x(`${C}aturan/${l}.json`) ? J(`${C}aturan/${l}.json`) : {}
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 'tes']) {
    const id = `${l}-${n}`
    if (x(C + id + '.json')) { const d = (pack[id] = J(C + id + '.json')); if (n !== 'tes') d.words = mix(id, d.words); if (n !== 'tes') out.push({ id, level: l, n, de: d.de, idn: d.idn, goal: d.goal, words: d.words }) }
    if (x(M + id + '.json')) { const { '#': _, ...m } = J(M + id + '.json'); voice[id] = m }
  }
  for (const [id, u] of Object.entries(pack)) if (u.rule) { if (!A[id]) { if (cek) console.log(`${id}: belum ada`); continue } aturan(id, A[id], u); u.rule = { ...u.rule, ...A[id] } }
  for (const id in A) if (!pack[id]?.rule) rusak.push(`${id}: bukan gedung level ${l}`)
  if (x(`${C}src-${l}.json`)) Object.assign(src, J(`${C}src-${l}.json`))
  if (cek) continue
  w(P + l + '.json', JSON.stringify(pack)); w(`${P}suara-${l}.json`, JSON.stringify(voice))
}
if (rusak.length) { console.error(rusak.join('\n')); process.exit(1) }
if (cek) { console.log('aturan: tidak ada yang rusak'); process.exit(0) }
w(P + 'index.json', JSON.stringify(out)); w(P + 'sources.json', JSON.stringify(src))
console.log(out.length, 'unit,', Object.keys(src).length, 'sumber')
