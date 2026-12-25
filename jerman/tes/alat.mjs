// Perkakas robot: membuka halaman, mengenali soal di layar, lalu menjawabnya benar atau salah.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
export const LEVEL = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'], HARI = 864e5
/** Jumlah soal per ronde, sama dengan PER_RONDE di src/games/ronde.ts. Kolamnya boleh lebih besar. */
export const PER_RONDE = { artikel: 16, jamak: 8, satz: 7, endung: 7, hoeren: 5, werk: 6, fehler: 6 }
export const strip = s => s.replace(/[.!?…]+$/, ''), kunci = a => a.map(x => x.toLowerCase()).sort().join('|'), polos = s => s.toLowerCase().replace(/[^\p{L}\d ]/gu, '').replace(/\s+/g, ' ').trim()
const urut = (x, o) => o.map(i => x.chunks[i].t)

/** Pilihan jamak yang benar, dihitung terpisah dari kode aplikasinya: [tanpa, -e, -en, -er, -s] dan titik di atas vokal. null = di luar pola. */
export function jamak({ de, pl, k }) {
  if (!pl || pl.length < 2 || !'mfn'.includes(k)) return null
  const m = [...de.matchAll(/au|[aou]/gi)].at(-1), T = { a: 'ä', o: 'ö', u: 'ü', A: 'Ä', O: 'Ö', U: 'Ü' }, um = m && de.slice(0, m.index) + T[m[0][0]] + de.slice(m.index + 1)
  for (const b of [de, um]) for (const [i, f] of [[''], ['e', 'se'], ['n', 'en', 'nen'], ['er'], ['s']].entries()) if (b && f.some(x => b + x === pl)) return { titik: b === um, i }
  return de.replace(/(um|a|us|on)$/, '') + 'en' === pl ? { titik: false, i: 2 } : null
}

/** Materi dibaca dari paket yang sedang disajikan, bukan dari folder materi/: yang diuji persis yang dimuat aplikasi. */
export async function siapkan(base) {
  const pack = {}, akar = base.replace(/[^/]*$/, '')
  await Promise.all(LEVEL.map(async l => Object.assign(pack, await (await fetch(`${akar}pack/${l}.json`)).json())))
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] }), bad = [], hitung = { soal: 0, periksa: 0 }
  const lapor = m => { if (!bad.includes(m)) bad.push(m) }
  /** Harus benar; dihitung sebagai satu pemeriksaan. */
  const harus = (ok, m) => { hitung.periksa++; if (!ok) lapor(m); return ok }
  // Service worker (public/sw.js) dimatikan: ia melayani pack dari simpanannya sendiri, jadi pack tiruan dan gangguan buatan tes tidak akan sampai
  async function buka(nama, { simpanan = { mute: true }, kini, ...opsi } = {}) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block', ...opsi }), p = await c.newPage(); p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000)
    const o = { p, c, at: '', nama }; p.on('pageerror', e => lapor(`${nama} ${o.at}: ${e.message}`))
    if (kini) await c.clock.setSystemTime(kini)
    await p.addInitScript(s => { try { if (!localStorage.getItem('baukasten.v1')) localStorage.setItem('baukasten.v1', s) } catch {} }, JSON.stringify(simpanan))
    o.ke = async h => { o.at = h; await p.goto(base + '#' + h); await p.evaluate(() => 0) }
    o.lebar = async () => { const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 1) lapor(`${nama} ${o.at}: melebar ${x}px`) }
    /** Begitu soal tampil, tiap balok, pilihan, dan tombol jawaban sudah terlihat di atas kaki halaman. Playwright menggulir sendiri saat mengetuk, jadi harus diukur. */
    o.terlihat = async g => { hitung.periksa++; const r = await p.evaluate(() => { const y = innerHeight - (document.querySelector('.foot')?.getBoundingClientRect().height ?? 0); return [...document.querySelectorAll('.tray button,.reply,.pot,.pick,.reel button,.akhiran button,.crack button,.ok')].filter(e => { const b = e.getBoundingClientRect(); return b.top + scrollY + b.height / 2 > y }).map(e => e.textContent || e.getAttribute('aria-label')) }); if (r.length) lapor(`${nama} ${g}: tersembunyi di bawah kaki halaman: ${r.join(', ')} [${(await o.teks('.say-id, .want b')).slice(0, 60)}]`) }
    /** Obrolan panjang: tiap gelembung setinggi isinya (tidak menumpuk), dan yang terakhir terlihat. */
    o.obrolan = async () => { await p.waitForTimeout(60); const x = await p.evaluate(() => { const L = document.querySelector('.log'), g = [...L.querySelectorAll('.line')], k = L.getBoundingClientRect(), a = g.at(-1)?.getBoundingClientRect(); return { n: g.length, tumpuk: g.filter(e => e.scrollHeight > e.clientHeight + 1).length, akhir: !a || a.bottom <= k.bottom + 2 } }); hitung.periksa++; if (x.tumpuk) lapor(`${nama} ${o.at}: ${x.tumpuk} dari ${x.n} gelembung obrolan menumpuk`); if (!x.akhir) lapor(`${nama} ${o.at}: gelembung terakhir tidak terlihat`) }
    o.simpan = k => p.evaluate(k => JSON.parse(localStorage.getItem(k) ?? 'null'), k)
    o.foot = () => p.locator('.foot .btn').last().click()
    o.teks = s => p.locator(s).first().textContent({ timeout: 2500 }).catch(() => '')
    /** Pasang balok satu per satu. Huruf besar dan tanda baca di baki boleh berbeda dari kalimatnya. */
    o.lay = async t => { await p.waitForSelector('.tray button'); for (const w of t) { const ada = await p.locator('.tray button').allTextContents(), i = [x => x === w, x => x.toLowerCase() === w.toLowerCase(), x => polos(x) === polos(w)].map(f => ada.findIndex(f)).find(n => n >= 0); if (i === undefined) throw new Error(`balok "${w}" tidak ada di baki: ${ada}`); await p.locator('.tray button').nth(i).click() } }
    return o
  }
  /** Satu bagian uji: galat ditangkap dan dilaporkan, halamannya selalu ditutup. */
  async function bagian(nama, fn, opsi) { const o = await buka(nama, opsi); try { await fn(o) } catch (e) { lapor(`${nama} ${o.at}: ${String(e.message).split('\n')[0]} [${String(e.stack).match(/(\w+\.mjs:\d+)/g)?.find(x => !x.startsWith('alat')) ?? ''}]`) } await o.c.close() }

  const units = Object.values(pack).filter(u => u.words), semua = g => units.flatMap(u => u[g].map(x => ({ u, x })))
  /** Kenali soal ronde yang sedang tampil. salah() = satu jawaban keliru yang belum dicoba. */
  async function soal(o, unit) {
    const { p, lay } = o, us = unit ? [pack[unit]] : units, cari = (g, f) => { const r = semua(g).find(({ u, x }) => us.includes(u) && f(x)); if (!r) throw new Error('soal di layar tidak ada di materi: ' + g); return r.x }
    await p.waitForSelector('.soal > *'); const ada = s => p.locator(s).count(), pasang = () => o.foot()
    if (await ada('.pots, .drop')) {
      const de = (await o.teks('.drop .pc')), w = cari('words', x => x.de === de), n = { m: 0, f: 1, n: 2 }[w.k], arti = n === undefined
      return { g: 'artikel', x: w, benar: () => arti ? p.getByRole('button', { name: w.id, exact: true }).first().click() : p.locator('.pot').nth(n).click(), salah: async () => { const t = p.locator(arti ? '.pick:not([disabled])' : '.pot:not([disabled])'); for (const b of await t.all()) { const s = arti ? await b.textContent() : await b.locator('span').textContent(); if (s !== (arti ? w.id : ['der', 'die', 'das'][n])) return b.click() } } }
    }
    if (await ada('#ingat')) { const id = await o.teks('.say-id'), w = cari('words', x => x.id === id), goal = { m: 'der ', f: 'die ', n: 'das ', p: 'die ' }[w.k] ?? ''; const tulis = async t => { await p.fill('#ingat', t); await pasang() }; return { g: 'ingat', x: w, benar: () => tulis(goal + w.de), salah: () => tulis('xx') } }
    if (await ada('.ganda')) {
      const de = (await o.teks('.ganda .pc')).slice(4), w = cari('words', x => x.de === de), { titik, i } = jamak(w)
      const pilih = async n => { await p.locator('.akhiran [role=group] button').nth(n).click(); const t = p.locator('.titik'); if (await t.count() && (await t.getAttribute('aria-pressed') === 'true') !== titik) await t.click(); await pasang() }
      return { g: 'jamak', x: w, benar: () => pilih(i), salah: () => pilih((i + 1) % 5) }
    }
    if (await ada('.gapline')) {
      const id = await o.teks('.say-id'), t = await p.locator('.gapline > span:not(.reel)').allTextContents(), x = cari('endung', y => y.id === id && y.text.split(/\{\d\}/).filter(Boolean).every((s, i) => s === t.filter(Boolean)[i]))
      const putar = async salah => { for (const [s, q] of x.slots.entries()) { const r = p.locator('.reel').nth(s), op = await r.locator('i').allTextContents(), ingin = salah && !s ? q.opts.find((_, i) => i !== q.a) : q.opts[q.a], kini = +(await r.locator('.win').getAttribute('aria-valuenow')) + 1, n = op.indexOf(ingin) - kini; for (let j = 0; j < Math.abs(n); j++) await r.locator(n > 0 ? '.down' : '.up').click() } await pasang() }
      return { g: 'endung', x, benar: () => putar(false), salah: () => putar(true) }
    }
    if (await ada('.crack')) {
      const id = await o.teks('.say-id'), t = (await p.locator('.crack .pc').allTextContents()).join(' '), x = cari('fehler', y => y.id === id && y.de === t)
      return { g: 'fehler', x, benar: async () => { if (!x.wrong) return p.locator('.ok').click(); if (!(await ada('#fix'))) await p.locator('.crack button').nth(x.de.slice(0, x.de.indexOf(x.wrong)).split(' ').length - 1).click(); await p.fill('#fix', x.right); await pasang() }, salah: () => x.wrong ? p.locator('.ok').click() : p.locator('.crack button').first().click() }
    }
    const baki = kunci(await p.locator('.tray .nest').allTextContents()), rel = async w => { for (const b of await p.locator('.rail button').all()) void b, await p.locator('.rail button').first().click(); await lay(w); await pasang() }
    if (await ada('.radio')) { const x = cari('hoeren', y => kunci([...strip(y.de).split(/\s+/), ...y.extra]) === baki), k = strip(x.de).split(/\s+/); return { g: 'hoeren', x, benar: () => rel(k), salah: () => rel([k[1] ?? x.extra[0]]) } }
    const tanya = await o.teks('.ask')
    // Bakinya bisa sama persis (Glückspilz dan Pechvogel), jadi arti harfiahnya ikut dicocokkan
    if (/Secara harfiah/.test(tanya)) { const x = cari('werk', y => tanya.includes(y.lit) && kunci([...y.parts, ...y.extra]) === baki); return { g: 'werk', x, benar: () => rel(x.parts), salah: () => rel([...x.parts].reverse()) } }
    const id = await o.teks('.say-id'), x = cari('satz', y => y.id === id && kunci(y.chunks.map(c => c.t)) === baki), V = i => x.chunks[i].k === 'v', T = a => urut(x, a).join(' ')
    // Susunan yang pasti ditolak: awalnya lain, atau letak verbanya lain
    let kacau = null; for (let n = 0; n < 400 && !kacau; n++) { const a = x.chunks.map((_, i) => i).sort(() => Math.random() - 0.5); if (x.orders.every(o2 => T(o2) !== T(a) && (o2[0] !== a[0] || o2.some((j, i) => V(j) !== V(a[i]))))) kacau = a }
    return { g: 'satz', x, kedua: x.orders.find(q => q[0] !== x.orders[0][0]), benar: () => rel(urut(x, x.orders[0])), salah: () => rel(urut(x, kacau)), lagi: async s => { await lay(urut(x, s).slice(1)); await pasang() } }
  }
  /** Mainkan ronde sampai penutupnya. salah(n, s) = jawab salah dua kali di soal ke-n (kemunculan pertama). */
  async function ronde(o, { unit, salah = () => false, tutup = '.feier', maks = 60, periksa } = {}) {
    const { p } = o, daftar = []
    for (let n = 0; n < maks; n++) {
      if (await p.locator(tutup).count()) return daftar
      const s = await soal(o, unit), lagi = /Sekali lagi/.test(await o.teks('.mtop')), keliru = !lagi && salah(daftar.filter(x => !x.lagi).length, s); hitung.soal++; await o.terlihat(s.g)
      if (keliru) {
        await s.salah(); await p.waitForSelector('.foot.miss'); harus((await o.teks('.foot .note')).length > 14, `${o.nama} ${s.g}: petunjuk pertama kosong`)
        await s.salah(); await p.waitForSelector('.foot.shown'); harus(/Yang pas begini/.test(await o.teks('.foot .note')), `${o.nama} ${s.g}: jawaban tidak ditunjukkan setelah salah kedua`)
      } else { await s.benar(); await p.waitForSelector('.foot.fit') }
      await periksa?.(s, { keliru, lagi })
      await o.foot(); if (s.g === 'satz' && s.kedua && !keliru && await p.locator('.turn').count()) { await s.lagi(s.kedua); await p.waitForSelector('.foot.fit'); await o.foot() }
      daftar.push({ g: s.g, x: s.x, keliru, lagi }); await p.evaluate(() => new Promise(r => requestAnimationFrame(r)))
    }
    throw new Error('ronde tidak pernah selesai')
  }
  return { b, pack, units, bad, hitung, lapor, harus, buka, bagian, soal, ronde, akar }
}
