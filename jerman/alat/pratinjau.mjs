// Buat gambar pratinjau link (public/pratinjau.jpg) dan ikon tab PNG (public/ikon.png): node tools/pratinjau.mjs
// Perlu Playwright, sengaja tidak dicatat di package.json: npm i --no-save playwright
import './index.mjs'
import { readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
const R = fileURLToPath(new URL('..', import.meta.url)), W = 1200, H = 630
const { chromium } = await import('playwright').catch(() => { console.error('Playwright belum ada. Pasang dulu: npm i --no-save playwright'); process.exit(1) })
const v = await createServer({ root: R, logLevel: 'error', server: { host: '127.0.0.1', port: 5190 } }); await v.listen()
// Pakai Chrome yang sudah terpasang; kalau tidak ada, Chromium dari: npx playwright install chromium
const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch()).catch(async e => { await v.close(); throw e })
try {
  const p = await b.newPage({ viewport: { width: W, height: H }, colorScheme: 'light', reducedMotion: 'reduce' })
  p.on('pageerror', e => { throw e })
  await p.goto(v.resolvedUrls.local[0] + 'tools/pratinjau.html'); await p.waitForSelector('body[data-siap]')
  // WhatsApp kadang memotong gambar jadi kotak di tengah, jadi semua tulisan harus muat di sana
  const L = (W - H) / 2
  for (const [t, l, r] of await p.locator('.judul span').evaluateAll(x => x.map(e => { const q = e.getBoundingClientRect(); return [e.textContent, q.left, q.right] }))) {
    console.log(`"${t}" lebar ${Math.round(r - l)} px`)
    if (l < L || r > W - L) throw new Error(`Tulisan "${t}" keluar dari kotak ${H} × ${H} di tengah`)
  }
  await p.screenshot({ path: R + 'public/pratinjau.jpg', type: 'jpeg', quality: 90 })
  const kb = statSync(R + 'public/pratinjau.jpg').size / 1000
  if (kb > 600) throw new Error(`pratinjau.jpg ${kb.toFixed(0)} KB, batas WhatsApp 600 KB`)
  await p.setViewportSize({ width: 96, height: 96 })
  await p.setContent(`<style>body{margin:0}svg{display:block;width:96px}</style>${readFileSync(R + 'public/ikon.svg', 'utf8')}`)
  await p.screenshot({ path: R + 'public/ikon.png' })
  console.log(`Jadi: public/pratinjau.jpg (${W} × ${H}, ${kb.toFixed(0)} KB) dan public/ikon.png`)
} finally { await b.close(); await v.close() }
