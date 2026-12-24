// Gambar pratinjau link (WhatsApp, X): public/pratinjau.jpg, 1200 × 630
//   npm install --no-save playwright && npx playwright install chromium
//   node alat/pratinjau.mjs
// Warna, kotak, petak, dan hurufnya diambil langsung dari CSS aplikasi, jadi ikut berubah kalau tampilannya berubah.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const R = fileURLToPath(new URL('..', import.meta.url)), HASIL = R + 'public/pratinjau.jpg'
const L = 1200, T = 630, U = 45          // U = sisi satu kotak: 14 baris pas setinggi gambar
const HANZI = ['听', '读', '写', '问']      // nada 1, 2, 3, 4: sama dengan urutan nada dan tinta di nama "Ēmpát Nǎdà"
const TINTA = ['biru', 'hijau', 'hitam', 'merah']
const gagal = s => { console.error('Gagal: ' + s); process.exit(1) }

const { chromium } = await import('playwright').catch(() => gagal('Playwright belum ada. Jalankan: npm install --no-save playwright && npx playwright install chromium'))

// hanzi dan pinyin dari materi HSK 1 di aplikasi
const { kata } = JSON.parse(readFileSync(R + 'public/data/l1.json', 'utf8'))
const petak = HANZI.map((h, i) => {
  const k = kata.find(x => x.h === h) ?? gagal(`${h} tidak ada di materi HSK 1`)
  return `<span class="pt" style="--tin:var(--${TINTA[i]})"><span class="pyb"><span>${k.p}</span></span><span class="bar"><span class="kt"><span lang="zh-CN">${h}</span></span></span></span>`
}).join('')
const kosong = '<span class="pt"><span class="bar"><span class="kt"></span></span></span>'.repeat(3)
// tulisan nama dari Kepala.tsx
const nama = readFileSync(R + 'src/ui/Kepala.tsx', 'utf8').match(/class="logo"[^\n]*?>(<span class="g-biru">.*?)<\/button>/)?.[1] ?? gagal('tulisan nama tidak ditemukan di src/ui/Kepala.tsx')

const html = `<!DOCTYPE html><html lang="id" data-theme="light"><meta charset="utf-8">
<link rel="stylesheet" href="/src/gaya.css"><link rel="stylesheet" href="/src/ui/pulpen.css"><style>
:root{--u:${U}px}
body{width:${L}px;height:${T}px;min-height:0;overflow:hidden;position:relative;background-position:calc(50% + var(--u)/2) calc(var(--u)/2);transition:none}
body>*{position:absolute;margin-top:calc(var(--u)/2);left:0;right:0;display:flex;justify-content:center;white-space:nowrap}
.nama{top:calc(var(--u)*1);font:500 93px/calc(var(--u)*3) var(--kai)}
.nama span{color:var(--g)}
.nama>div{white-space:pre}
.baris{top:calc(var(--u)*5)}
.baris>*{flex:none;display:flex;align-items:flex-end}
.pt{--s:calc(var(--u)*3);flex:none}
.pt .pyb{height:var(--u)}
.pt .pyb span{font-size:34px;line-height:calc(var(--u)*.9);color:var(--tin)}
.kt{color:var(--tin)}
.baris .teks{position:relative;z-index:1}
.sisi{--tin:var(--jiplak)}
.ket{top:calc(var(--u)*10);font:600 41px/calc(var(--u)*2) var(--sans)}
.ket .stab{padding:0 .14em;margin-right:-.14em}
</style>
<body><div class="nama teks"><div>${nama}</div></div>
<div class="baris"><span class="sisi">${kosong}</span><span class="teks">${petak}</span><span class="sisi">${kosong}</span></div>
<div class="ket teks"><div>Belajar Mandarin <span class="stab">HSK 1–6</span></div></div></body></html>`

const JENIS = { '.css': 'text/css', '.woff2': 'font/woff2' }
const b = await chromium.launch()
try {
  const h = await b.newPage({ viewport: { width: L, height: T }, colorScheme: 'light' })
  // tanpa server: berkas proyek dilayani langsung dari disk, selain itu ditolak
  await h.route('**/*', r => {
    const p = new URL(r.request().url()).pathname
    if (p === '/') return r.fulfill({ contentType: 'text/html', body: html })
    const f = [R + 'public' + p, R + p.slice(1)].find(existsSync)
    return f && JENIS[extname(f)] ? r.fulfill({ contentType: JENIS[extname(f)], body: readFileSync(f) }) : r.abort()
  })
  await h.goto('http://pratinjau.test/')
  await h.evaluate(() => document.fonts.ready)

  // setiap huruf harus digambar oleh WenKai atau Onest dari public/font, bukan huruf pengganti dari komputer
  const c = await h.context().newCDPSession(h)
  await c.send('DOM.enable'); await c.send('CSS.enable')
  const { root } = await c.send('DOM.getDocument', { depth: -1 })
  const { nodeIds } = await c.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'body *' })
  const huruf = new Set()
  for (const nodeId of nodeIds) for (const f of (await c.send('CSS.getPlatformFontsForNode', { nodeId })).fonts) {
    if (!f.isCustomFont) gagal(`ada tulisan yang digambar dengan huruf "${f.familyName}" dari komputer`)
    huruf.add(f.familyName)
  }

  // semua tulisan harus di dalam kotak tengah, karena WhatsApp kadang memotong gambar jadi kotak
  const [kiri, kanan] = await h.evaluate(() => {
    const k = [...document.querySelectorAll('.teks')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() })
    return [Math.min(...k.map(x => x.left)), Math.max(...k.map(x => x.right))]
  })
  if (kiri < (L - T) / 2 || kanan > (L + T) / 2) gagal(`tulisan keluar dari kotak tengah (${kiri}–${kanan})`)

  const jpg = await h.screenshot({ type: 'jpeg', quality: 95 })
  if (jpg.length > 600_000) gagal(`gambar ${jpg.length} byte, lebih dari batas WhatsApp (600 KB)`)
  writeFileSync(HASIL, jpg)
  console.log(`Jadi: ${HASIL} (${(statSync(HASIL).size / 1000).toFixed(0)} KB)`)
  console.log(`Huruf: ${[...huruf].join(', ')}. Tulisan di ${Math.round(kiri)}–${Math.round(kanan)} px, kotak tengah ${(L - T) / 2}–${(L + T) / 2} px.`)
} finally { await b.close() }
