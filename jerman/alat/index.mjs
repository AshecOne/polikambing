// Kemas materi untuk aplikasi: public/jerman/pack/{index,sources,a1..c2,suara-a1..c2}.json
import { readFileSync as r, writeFileSync as w, existsSync as x, mkdirSync } from 'node:fs'
const R = new URL('..', import.meta.url).pathname, C = R + 'materi/', M = R + 'materi/suara/', P = R + '../public/jerman/pack/'
// Acak tetap: urutan balok tidak mengelompok per gender, tapi selalu sama tiap kali dikemas
const h = s => { let n = 7; for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0; return n ^ (n >>> 13) }
const mix = (id, ws) => [...ws].sort((a, b) => h(id + a.de) - h(id + b.de))
const J = f => JSON.parse(r(f, 'utf8')), out = [], src = {}; mkdirSync(P, { recursive: true })
for (const l of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
  const pack = {}, voice = {}
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 'tes']) {
    const id = `${l}-${n}`
    if (x(C + id + '.json')) { const d = (pack[id] = J(C + id + '.json')); if (n !== 'tes') d.words = mix(id, d.words); if (n !== 'tes') out.push({ id, level: l, n, de: d.de, idn: d.idn, goal: d.goal, words: d.words }) }
    if (x(M + id + '.json')) { const { '#': _, ...m } = J(M + id + '.json'); voice[id] = m }
  }
  if (x(`${C}src-${l}.json`)) Object.assign(src, J(`${C}src-${l}.json`))
  w(P + l + '.json', JSON.stringify(pack)); w(`${P}suara-${l}.json`, JSON.stringify(voice))
}
w(P + 'index.json', JSON.stringify(out)); w(P + 'sources.json', JSON.stringify(src))
console.log(out.length, 'unit,', Object.keys(src).length, 'sumber')
