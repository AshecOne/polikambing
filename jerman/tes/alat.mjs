// Perkakas robot: membuka halaman, mengenali soal di layar, lalu menjawabnya benar atau salah.
// Tiap ketukan memakai titik yang benar-benar terlihat: tombol yang tertutup kaki halaman atau berada di luar layar dilaporkan, bukan digulir diam-diam.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
export const LEVEL = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'], HARI = 864e5
/** Jumlah soal per ronde, sama dengan PER_RONDE di src/games/ronde.ts. Kolamnya boleh lebih besar. */
export const PER_RONDE = { artikel: 16, jamak: 8, satz: 7, endung: 7, hoeren: 5, werk: 6, fehler: 6 }
/** Urutan langkah di satu gedung, sama dengan WORK di src/games/meta.ts. */
export const LANGKAH = ['kenal', 'artikel', 'regel', 'satz', 'endung', 'hoeren', 'jamak', 'werk', 'fehler', 'gespraech', 'lesen', 'schreiben']
const ART = { m: 'der ', f: 'die ', n: 'das ', p: 'die ' }
export const full = w => (ART[w.k] ?? '') + w.de, cap = s => s[0].toUpperCase() + s.slice(1), tidur = ms => new Promise(r => setTimeout(r, ms))
export const strip = s => s.replace(/[.!?…]+$/, ''), kunci = a => a.map(x => x.toLowerCase()).sort().join('|'), polos = s => s.toLowerCase().replace(/[^\p{L}\d ]/gu, '').replace(/\s+/g, ' ').trim()
export const kalimatSatz = (x, o = x.orders[0]) => cap(o.map(i => x.chunks[i].t).join(' ')) + x.end, kalimatEndung = x => x.text.replace(/\{(\d)\}/g, (_, i) => x.slots[i].opts[x.slots[i].a]), kalimatFehler = x => (x.wrong ? x.de.replace(x.wrong, x.right) : x.de)

/** Pilihan jamak yang benar, dihitung terpisah dari kode aplikasinya: [tanpa, -e, -en, -er, -s] dan titik di atas vokal. null = di luar pola. */
export function jamak({ de, pl, k }) {
  if (!pl || pl.length < 2 || !'mfn'.includes(k)) return null
  const m = [...de.matchAll(/au|[aou]/gi)].at(-1), T = { a: 'ä', o: 'ö', u: 'ü', A: 'Ä', O: 'Ö', U: 'Ü' }, um = m && de.slice(0, m.index) + T[m[0][0]] + de.slice(m.index + 1)
  for (const b of [de, um]) for (const [i, f] of [[''], ['e', 'se'], ['n', 'en', 'nen'], ['er'], ['s']].entries()) if (b && f.some(x => b + x === pl)) return { titik: b === um, i }
  return de.replace(/(um|a|us|on)$/, '') + 'en' === pl ? { titik: false, i: 2 } : null
}
export const langkahOf = u => LANGKAH.filter(g => g !== 'jamak' || u.words.filter(jamak).length >= 4), wajib = u => langkahOf(u).filter(g => g !== 'schreiben')

/* ---- simpanan awal ---- */
const satu = a => Object.fromEntries(a.map(x => [x, 1])), GEDUNG = LEVEL.flatMap(l => [1, 2, 3, 4, 5, 6, 7, 8].map(n => `${l}-${n}`)), TUTOR = satu(['warna', 'belajar', ...[...LANGKAH, 'ingat'].map(x => 'main:' + x)])
/** Bawaannya semua gedung terbuka dan semua peragaan sudah pernah dilihat, supaya soal mana pun langsung bisa dimainkan tanpa mengubah aplikasinya. */
export const simpanan = x => ({ v: 1, bricks: {}, done: {}, exam: {}, notes: {}, last: null, mulai: { l: 'a1', at: 1, n: 0 }, level: 'a1', buka: 'c2', lolos: satu(GEDUNG), tutor: TUTOR, mute: true, quiet: false, slow: false, ...x })
/** Pengguna yang sudah sampai di gedung ini: semua gedung sebelumnya lolos, dan langkah-langkah ini sudah selesai di dalamnya. */
export const sampai = (id, langkah = [], x) => { const l = id.slice(0, 2), n = +id[3]; return simpanan({ level: l, buka: l, lolos: satu(GEDUNG.filter(g => g.startsWith(l) && +g[3] < n)), done: langkah.length ? { [id]: satu(langkah) } : {}, ...x }) }
export const balok = (b, due, g) => ({ b, due: Date.now() + due * HARI, seen: '', ...(g ? { g } : {}) })

/** Dijalankan di dalam halaman, sebelum aplikasinya. */
function pasang({ s, cepat }) {
  try { if (s && !localStorage.getItem('baukasten.v1')) localStorage.setItem('baukasten.v1', s) } catch { /* penyimpanan sengaja diblokir */ }
  if (cepat > 1) { const asli = window.setTimeout; window.setTimeout = (f, ms = 0, ...a) => asli(f, ms >= 100 ? ms / cepat : ms, ...a) }
  const polos = s => s.toLowerCase().replace(/[^\p{L}\d ]/gu, '').replace(/\s+/g, ' ').trim(), semua = s => [...document.querySelectorAll(s)], T = s => document.querySelector(s)?.textContent ?? '', nama = e => (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 50)
  /** Yang mana dari semua yang cocok: nomor (negatif = dari belakang), { teks } yang sama persis, { bukan } teks ini, atau { kata } balok yang huruf besar dan tanda bacanya boleh berbeda. */
  const yang = (s, i) => { const a = semua(s); return typeof i === 'number' ? a.at(i) : 'teks' in i ? a.find(e => e.textContent === i.teks) : 'bukan' in i ? a.find(e => e.textContent !== i.bukan) : a.find(e => e.textContent === i.kata) ?? a.find(e => e.textContent.toLowerCase() === i.kata.toLowerCase()) ?? a.find(e => polos(e.textContent) === polos(i.kata)) }
  const tengah = e => { const b = e.getClientRects()[0] ?? e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] }
  /** Kosong bila titik tengahnya bisa disentuh; selain itu, apa yang menghalanginya. */
  const halang = e => { const [x, y] = tengah(e); if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return 'di luar layar'; const h = document.elementFromPoint(x, y); return !h || e.contains(h) || h.closest('label')?.contains(e) ? '' : `tertutup ${h.closest('.foot,.kn-kaki,.nav') ? 'kaki halaman' : h.className || h.tagName}` }
  addEventListener('click', e => { if (robot.sasaran?.contains(e.target)) robot.tepat = true }, true)
  window.robot = {
    titik(s, i) { const e = yang(s, i); if (!e || e.disabled) return null; robot.sasaran = e; robot.tepat = false; const h = halang(e); if (h) e.scrollIntoView({ block: 'center' }); const [x, y] = tengah(e); return { x, y, halang: h, nama: nama(e), soal: !!e.closest('.soal,.kn,.obrol,.pots,.picks'), masih: h && halang(e) } },
    /** Semua yang bisa ditekan di layar soal tetapi tidak terlihat, dan berapa jauh layarnya bisa digulir. */
    periksa: () => ({ sembunyi: semua('.tray button,.reply,.pot,.pick,.pilihan,.celah,.crack button,.ok,.none,.foot .btn,.kn-kaki .btn,.kn-kata .pc,.uml button').filter(e => !e.disabled && halang(e)).map(e => `${nama(e)} (${halang(e)})`), gulir: document.documentElement.scrollHeight - innerHeight, lebar: document.documentElement.scrollWidth - innerWidth }),
    lihat: () => ({ ada: Object.fromEntries(Object.entries({ ingat: '#ingat', ganda: '.ganda', celah: '.gapline', retak: '.crack', radio: '.radio', baki: '.tray', giliran: '.turn', pot: '.pot', kosong: '.kosong', besar: '.drop .pc', kartu: '.kn-kartu', tanya: '.kn-tanya' }).map(([k, s]) => [k, !!document.querySelector(s)])), id: T('.say-id'), besar: T('.drop .pc'), satu: T('.ganda .pc'), tanya: T('.kn-tanya .pc'), harfiah: T('.harfiah'), kecil: T('.say-id + p'), sub: T('.mtop span'), pilih: semua('.pick').map(e => e.textContent), retak: semua('.crack .pc').map(e => e.textContent), baki: semua('.tray .nest').map(e => e.textContent), rel: semua('.rail button').length, celah: [...(document.querySelector('.gapline')?.childNodes ?? [])].map(e => (e.matches('.celah') ? '{}' : e.textContent)).join('') }),
  }
}

/** Materi dibaca dari paket yang sedang disajikan, bukan dari folder materi/: yang diuji persis yang dimuat aplikasi. */
export async function siapkan(base) {
  const pack = {}, akar = base.replace(/[^/]*$/, ''), ambil = async f => (await fetch(`${akar}pack/${f}.json`)).json()
  await Promise.all(LEVEL.map(async l => Object.assign(pack, await ambil(l))))
  const luncur = (...args) => chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', ...args] })
  // Tanpa WebGL kotanya digambar datar: jauh lebih ringan di mesin tanpa GPU, dan sekaligus menguji jalur cadangan itu. Kota 3D punya jalurnya sendiri (kota di jalur.mjs)
  const b = await luncur('--disable-3d-apis'), bad = [], hitung = { soal: 0, periksa: 0 }; let b3 = null
  const lapor = m => { if (!bad.includes(m)) bad.push(m) }
  /** Harus benar; dihitung sebagai satu pemeriksaan. */
  const harus = (ok, m) => { hitung.periksa++; if (!ok) lapor(m); return ok }
  // Service worker (public/sw.js) dimatikan: ia melayani pack dari simpanannya sendiri, jadi pack tiruan dan gangguan buatan tes tidak akan sampai
  async function buka(nama, { simpanan: s = simpanan(), kini, cepat = 1, webgl, jam, ...opsi } = {}) {
    const c = await (webgl ? await (b3 ??= luncur('--use-angle=swiftshader', '--enable-unsafe-swiftshader')) : b).newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block', ...opsi }), p = await c.newPage(); p.setDefaultTimeout(8000); p.setDefaultNavigationTimeout(30000)
    const o = { p, c, at: '', nama }; p.on('pageerror', e => lapor(`${nama} ${o.at}: ${e.message}${(e.stack ?? '').split('\n').slice(1, 5).map(b => ' <' + b.trim().replace(/^at /, '')).join('')}`))
    if (kini) await c.clock.setSystemTime(kini)
    await p.addInitScript(pasang, { s: s && JSON.stringify(s), cepat })
    o.ke = async h => { o.at = h; await p.goto(base + '#' + h); await o.tenang() }
    /** Buka alamat yang sama dari awal, tanpa memuat ulang halamannya. */
    o.lagi = async h => { if (p.url().startsWith(base)) { await p.evaluate(() => { location.hash = 'tes' }); await o.ada('.dts') } await o.ke(h) }
    o.simpan = (k = 'baukasten.v1') => p.evaluate(k => JSON.parse(localStorage.getItem(k) ?? 'null'), k)
    o.ada = s => p.waitForSelector(s, { state: 'attached' })
    o.jumlah = s => p.locator(s).count()
    o.teks = s => p.locator(s).first().textContent({ timeout: 2500 }).catch(() => '')
    o.lihat = () => p.evaluate(() => robot.lihat())
    o.ketuk = async (s, i = 0) => {
      for (const t0 = Date.now(); ; await tidur(20)) {
        const t = await p.evaluate(([s, i]) => robot.titik(s, i), [s, i])
        if (t) {
          if (t.halang && t.soal) lapor(`${nama} ${o.at}: "${t.nama}" ${t.halang}`)
          const k = t.halang ? (await o.tenang(), await p.evaluate(([s, i]) => robot.titik(s, i), [s, i])) ?? t : t   // baru digulir: ukur lagi setelah layarnya diam
          if (k.masih) lapor(`${nama} ${o.at}: "${k.nama}" tidak bisa disentuh, ${k.masih}`); await p.mouse.click(k.x, k.y)
          if (k.masih || await p.evaluate(() => robot.tepat)) return   // isinya bergeser tepat saat diketuk (misalnya daftar sumber baru selesai dimuat): ulangi
        }
        if (Date.now() - t0 > 8000) throw new Error(`tidak bisa diketuk: ${s} ${JSON.stringify(i)}`)
      }
    }
    o.tombol = nama => p.getByRole('button', { name: nama }).first().click()
    /** Tunggu sampai layar yang baru selesai digambar, termasuk pekerjaan yang dijalankan aplikasi sesudah gambar pertamanya. */
    o.tenang = () => (jam ? null : p.evaluate(() => new Promise(r => requestAnimationFrame(() => setTimeout(() => requestAnimationFrame(r))))))
    o.foot = async () => { await o.ketuk('.foot .btn', -1); await o.tenang() }
    o.kaki = ph => p.waitForSelector('.foot.' + ph, { state: 'attached' })
    /** Layar yang seharusnya pas: semua yang bisa ditekan terlihat, tidak bisa digulir, tidak melebar. */
    o.pas = async (apa, gulir = 0) => { hitung.periksa++; const x = await p.evaluate(() => robot.periksa()); if (x.sembunyi.length) lapor(`${nama} ${apa}: tidak terlihat: ${x.sembunyi.slice(0, 4).join(', ')}`); if (x.gulir > gulir + 1) { lapor(`${nama} ${apa}: bisa digulir ${x.gulir}px`); await p.screenshot({ path: `tes/hasil/gulir-${(nama + ' ' + apa).replace(/[^\w-]+/g, '-').slice(0, 80)}.png` }).catch(() => {}) }; if (x.lebar > 1) lapor(`${nama} ${apa}: melebar ${x.lebar}px`) }
    o.lebar = async () => { const x = await p.evaluate(() => robot.periksa().lebar); if (x > 1) lapor(`${nama} ${o.at}: melebar ${x}px`) }
    /** Pasang balok satu per satu. Huruf besar dan tanda baca di baki boleh berbeda dari kalimatnya. */
    o.lay = async t => { for (const w of t) await o.ketuk('.tray button', { kata: w }); await o.pas(`${o.at} "${t.join(' ').slice(0, 40)}" terpasang`) }
    return o
  }
  /** Satu bagian uji: galat ditangkap dan dilaporkan, halamannya selalu ditutup. */
  async function bagian(nama, fn, opsi) { const o = await buka(nama, opsi); try { await fn(o) } catch (e) { lapor(`${nama} ${o.at}: ${String(e.message).split('\n')[0]} [${String(e.stack).match(/(\w+\.mjs:\d+)/g)?.find(x => !x.startsWith('alat')) ?? ''}]`) } await o.c.close() }

  const units = Object.values(pack).filter(u => u.words), semua = g => units.flatMap(u => u[g].map(x => ({ u, x })))
  /** Kenali soal yang sedang tampil; unit = satu gedung atau beberapa, kosong = semuanya. salah() = satu jawaban keliru yang belum dicoba. */
  async function soal(o, unit) {
    await o.ada('.soal > *'); const { ketuk, lay } = o, L = await o.lihat(), us = unit ? [unit].flat().map(id => pack[id]) : units, baki = kunci(L.baki)
    const cari = (g, f) => { const r = semua(g).find(({ u, x }) => us.includes(u) && f(x)); if (!r) throw new Error(`soal di layar tidak ada di materi: ${g} ${JSON.stringify(L.id || L.besar)}`); return r.x }
    if (L.ada.besar) {
      const w = cari('words', x => x.de === L.besar && (L.ada.pot ? 'mfn'.includes(x.k) : L.pilih.includes(x.id)))
      return { g: 'artikel', x: w, benar: () => (L.ada.pot ? ketuk('.pot.k-' + w.k) : ketuk('.pick', { teks: w.id })), salah: () => (L.ada.pot ? ketuk(`.pot:not([disabled],.k-${w.k})`) : ketuk('.pick:not([disabled])', { bukan: w.id })) }
    }
    if (L.ada.ingat) { const w = cari('words', x => x.id === L.id), tulis = async t => { await o.p.fill('#ingat', t); await o.foot() }; return { g: 'ingat', x: w, benar: () => tulis(full(w)), salah: () => tulis('xx') } }
    if (L.ada.ganda) {
      const w = cari('words', x => full(x) === L.satu && jamak(x)), { titik, i } = jamak(w)
      const pilih = async n => { await ketuk('.akhiran [role=group] button', n); if (await o.jumlah(`.titik[aria-pressed=${!titik}]`)) await ketuk('.titik'); await o.foot() }
      return { g: 'jamak', x: w, benar: () => pilih(i), salah: () => pilih((i + 1) % 5) }
    }
    if (L.ada.celah) {
      const x = cari('endung', y => y.id === L.id && y.text.replace(/\{\d\}/g, '{}') === L.celah.replace(/\{\}/g, '{}'))
      const isi = async salah => { for (const [s, q] of x.slots.entries()) { if (x.slots.length > 1) await ketuk('.celah', s); await (salah && !s ? ketuk('.pilihan:not([disabled])', { bukan: q.opts[q.a] }) : ketuk('.pilihan', { teks: q.opts[q.a] })) } await o.foot() }
      return { g: 'endung', x, benar: () => isi(false), salah: () => isi(true) }
    }
    if (L.ada.retak) {
      const t = L.retak.join(' '), x = cari('fehler', y => y.id === L.id && y.de === t)
      return { g: 'fehler', x, benar: async () => { if (!x.wrong) return ketuk('.ok'); await ketuk('.crack button', x.de.slice(0, x.de.indexOf(x.wrong)).split(' ').length - 1); await o.p.fill('#fix', x.right); await o.foot() }, salah: () => (x.wrong ? ketuk('.ok') : ketuk('.crack button')) }
    }
    const rel = async w => { for (let n = (await o.lihat()).rel; n--;) await ketuk('.rail button'); await lay(w); await o.foot() }
    if (L.ada.radio) { const x = cari('hoeren', y => kunci([...strip(y.de).split(/\s+/), ...y.extra]) === baki), k = strip(x.de).split(/\s+/); return { g: 'hoeren', x, benar: () => rel(k), salah: () => rel([k[1] ?? x.extra[0]]) } }
    // Bakinya bisa sama persis (Glückspilz dan Pechvogel), jadi arti harfiahnya ikut dicocokkan
    if (L.harfiah) { const x = cari('werk', y => L.harfiah.includes(y.lit) && y.id === L.id && kunci([...y.parts, ...y.extra]) === baki); return { g: 'werk', x, benar: () => rel(x.parts), salah: () => rel([...x.parts].reverse()) } }
    const x = cari('satz', y => y.id === L.id && kunci(y.chunks.map(c => c.t)) === baki), V = i => x.chunks[i].k === 'v', kata = a => a.map(i => x.chunks[i].t), T = a => kata(a).join(' ')
    // Susunan yang pasti ditolak: awalnya lain, atau letak verbanya lain
    let kacau = null; for (let n = 0; n < 400 && !kacau; n++) { const a = x.chunks.map((_, i) => i).sort(() => Math.random() - 0.5); if (x.orders.every(q => T(q) !== T(a) && (q[0] !== a[0] || q.some((j, i) => V(j) !== V(a[i]))))) kacau = a }
    return { g: 'satz', x, kedua: x.orders.find(q => q[0] !== x.orders[0][0]), benar: () => rel(kata(x.orders[0])), salah: () => rel(kata(kacau)), lagi: async s => { await lay(kata(s).slice(1)); await o.foot() } }
  }
  /** Mainkan ronde sampai penutupnya. salah(n, s) = jawab salah dua kali di soal ke-n (kemunculan pertama). */
  async function ronde(o, { unit, salah = () => false, tutup = '.feier', maks = 60, periksa, sebelum } = {}) {
    const daftar = []
    for (let n = 0; n < maks; n++) {
      await sebelum?.()
      if (await o.jumlah(tutup)) return daftar
      const s = await soal(o, unit), lagi = /Sekali lagi/.test(await o.p.evaluate(() => robot.lihat().sub)), keliru = !lagi && salah(daftar.filter(x => !x.lagi).length, s), apa = `${s.g} "${(s.x.id ?? '').slice(0, 40)}"`; hitung.soal++; await o.pas(apa)
      if (keliru) {
        await s.salah(); await o.kaki('miss'); harus((await o.teks('.foot .note')).length > 14, `${o.nama} ${apa}: petunjuk pertama kosong`); await o.pas(apa + ' setelah meleset')
        await s.salah(); await o.kaki('shown'); harus(/^Jawaban yang benar./.test(await o.teks('.foot .note')), `${o.nama} ${apa}: jawaban tidak ditunjukkan setelah salah kedua`)
      } else { await s.benar(); await o.kaki('fit') }
      await periksa?.(s, { keliru, lagi })
      await o.foot(); if (s.kedua && !keliru && await o.jumlah('.turn')) { await o.pas(apa + ' awal lain'); await s.lagi(s.kedua); await o.kaki('fit'); await o.foot() }
      daftar.push({ g: s.g, x: s.x, keliru, lagi })
    }
    throw new Error('ronde tidak pernah selesai')
  }

  /* ---- langkah yang bukan ronde ---- */
  /** Enam belas kartu, dengan cek tiap empat kata. salah(n) = pilih arti yang keliru dulu di cek ke-n. */
  async function kenal(o, u, salah = () => false) {
    let kartu = 0, cek = 0
    for (let n = 0; n < 200; n++) {
      if (await o.jumlah('.feier')) return { kartu, cek }
      const L = await o.lihat(), no = await o.p.evaluate(() => document.querySelector('.kn-tanya .pc,.kn-kata .pc')?.textContent ?? '')
      if (L.ada.kartu) { harus(no === full(u.words[kartu]) && (await o.teks('.kn-arti h1')) === u.words[kartu].id, `${o.nama} kenal: kartu ke-${kartu + 1} berisi "${no}"`); await o.pas(`kenal "${no}"`); kartu++; await o.ketuk('.kn-kaki .btn', -1); continue }
      if (!L.ada.tanya) { await tidur(20); continue }
      const w = u.words.find(x => full(x) === L.tanya), keliru = salah(cek); await o.pas(`kenal, cek "${L.tanya}"`); harus(L.pilih.length === 4, `${o.nama} kenal: pilihan arti ${L.pilih.length}`); cek++; hitung.soal++
      if (keliru) { await o.ketuk('.kn-pilih .pick', { bukan: w.id }); await o.p.waitForFunction(() => /Bukan itu/.test(document.querySelector('.kn-kaki').textContent)) }
      await o.ketuk('.kn-pilih .pick', { teks: w.id }); if (keliru) { await o.pas('kenal, sesudah meleset'); await o.ketuk('.kn-kaki .btn'); continue }
      await o.p.waitForFunction(() => !document.querySelector('.kn-tepat'))   // tepat di percobaan pertama: pindah sendiri
    }
    throw new Error('kenalan kata tidak pernah selesai')
  }
  const suara = l => (suara[l] ??= ambil('suara-' + l))
  /** Aturan, satu hal per halaman: semua langkah, contoh, dan tabelnya tampil tepat sekali, halaman terakhir berisi kalimat yang keliru dan yang tepat, dan tiap halaman pas di layar. Mengembalikan jumlah halamannya. */
  async function regel(o, u) {
    const r = u.rule, k = r.kasus, langkah = [], contoh = []; let tabel = 0
    for (let n = 1; n < 20; n++) {
      await o.ada('.rg'); await o.tenang(); await o.pas(`aturan halaman ${n}`)
      const x = await o.p.evaluate(() => { const T = s => [...document.querySelectorAll(s)].map(e => e.textContent.trim()); return { judul: T('.rg h1')[0], teks: T('.rg-teks > p:not(.rg-lagi)'), dengar: !!document.querySelector('.benar .say'), contoh: T('.rg-kal:not(.salah,.benar) > p'), sel: T('.rg-tabel th,.rg-tabel td'), sempit: [...document.querySelectorAll('.rg-tabel')].some(e => e.scrollWidth > e.clientWidth + 1), salah: T('.salah s')[0], benar: T('.benar > p')[0], mau: T('.rg-mau')[0], cacah: T('.mjd em')[0], tombol: T('.kn-kaki .btn').at(-1), baris: Math.max(...[...document.querySelectorAll('.kn-kaki .btn')].map(e => e.offsetHeight)) } })
      harus(x.cacah.startsWith(`${n} dari `), `${o.nama} aturan: halaman ${n} tertulis "${x.cacah}"`); harus(x.baris <= 58, `${o.nama} aturan halaman ${n}: tombol kakinya ${x.baris}px`); harus(!x.sempit, `${o.nama} aturan halaman ${n}: tabelnya melebar`); if (n === 1) harus(x.judul === r.title, `${o.nama} aturan: judulnya "${x.judul}"`)
      if (x.tombol !== 'Paham') { langkah.push(...x.teks); contoh.push(...x.contoh); if (x.sel.length) { tabel++; harus(x.sel.join('|') === [r.table.head, ...r.table.rows].flat().join('|'), `${o.nama} aturan: isi tabelnya berbeda`) } await o.ketuk('.kn-kaki .btn', -1); continue }
      harus(x.cacah === `${n} dari ${n}`, `${o.nama} aturan: halaman terakhir tertulis "${x.cacah}"`); harus(langkah.join('|') === r.say.join('|'), `${o.nama} aturan: langkahnya ${langkah.length} dari ${r.say.length}`); harus([...contoh].sort().join('|') === r.show.map(x => x.de).sort().join('|'), `${o.nama} aturan: contohnya ${contoh.length} dari ${r.show.length}`); harus(tabel === +!!r.table, `${o.nama} aturan: tabelnya tampil ${tabel} kali`)
      harus(k ? x.salah === k.salah && x.benar === k.benar && x.mau.endsWith(k.id) && x.teks[0] === k.kenapa : x.teks[0] === r.trap, `${o.nama} aturan: isi halaman "Hati-hati" keliru`); if (k && (await suara(u.level))[u.id]?.[k.benar]) harus(x.dengar, `${o.nama} aturan: kalimat yang tepat punya rekaman tetapi tidak ada tombolnya`); await o.ketuk('.kn-kaki .btn', -1); return n
    }
    throw new Error('aturan tidak pernah sampai di halaman terakhir')
  }
  /** Obrolan sampai selesai. Lawan bicara menunggu balasan pemain selesai diucapkan, jadi tombolnya ditunggu aktif. */
  async function ngobrol(o, u, dari = 0) {
    const T = u.gespraech.turns
    for (const [i, t] of T.entries()) {
      if (i < dari) continue; hitung.soal++
      if (t.who !== 'du') { await o.p.waitForFunction(n => document.querySelectorAll('.log .line:not(.nanti)').length === n && !document.querySelector('.foot .btn').disabled, i + 1); harus((await o.teks('.foot .btn')) === (i + 1 < T.length ? 'Balas' : 'Lanjut'), `${o.nama} ngobrol: tulisan tombol giliran ${i} keliru`); await o.foot(); continue }
      await o.ada('.want'); await o.pas(`ngobrol giliran ${i}`); if (t.pick) await o.ketuk('.reply', { teks: t.de }); else { await o.lay(strip(t.de).split(/\s+/)); await o.foot(); await o.kaki('fit'); await o.foot() }
    }
    await o.p.waitForFunction(() => /langsung pas/.test(document.querySelector('.foot').textContent)); await o.tenang()
    const x = await o.p.evaluate(() => { const L = document.querySelector('.log'), g = [...L.querySelectorAll('.line')], k = L.getBoundingClientRect(); return { n: g.length, tumpuk: g.filter(e => e.scrollHeight > e.clientHeight + 1).length, akhir: g.at(-1).getBoundingClientRect().bottom <= k.bottom + 2 } })
    harus(x.n === T.length, `${o.nama} ngobrol: ${x.n} gelembung, giliran ${T.length}`); harus(!x.tumpuk, `${o.nama} ngobrol: ${x.tumpuk} gelembung menumpuk`); harus(x.akhir, `${o.nama} ngobrol: gelembung terakhir tidak terlihat`)
  }
  /** Satu soal tes tanpa umpan balik: tes penempatan, tes gedung, dan tes lompat. */
  async function butir(o, us = units.map(u => u.id)) {
    await o.ada('.cari'); const L = await o.lihat(), u = us.map(id => pack[id]), ada = (g, f) => u.flatMap(v => v[g].map(x => ({ x, unit: v.id }))).filter(({ x }) => f(x)), satu = (r, g) => { if (!r.length) throw new Error(`soal tes tidak ada di gedungnya: ${g} ${L.id || L.tanya}`); return r }
    if (L.ada.pot) { const r = satu(ada('words', w => w.de === L.tanya && 'mfn'.includes(w.k)), 'artikel'); return { j: 'artikel', unit: r[0].unit, benar: () => o.ketuk('.pot.k-' + r[0].x.k) } }
    if (L.ada.kosong) { const r = satu(ada('endung', x => x.id === L.kecil && x.slots[0].opts.every(z => L.pilih.includes(z))), 'bentuk'); return { j: 'bentuk', unit: r[0].unit, benar: () => o.ketuk('.pick', { teks: r[0].x.slots[0].opts[r[0].x.slots[0].a] }) } }
    if (L.ada.baki) { const g = L.ada.radio ? 'hoeren' : 'satz', s = await soal(o, us), r = satu(ada(g, x => x === s.x), g); return { j: L.ada.radio ? 'dengar' : 'susun', unit: r[0].unit, benar: () => s.benar() } }
    const r = satu(ada('words', w => full(w) === L.id && L.pilih.includes(w.id)), 'kata'); harus(L.pilih.length === 4 && new Set(L.pilih).size === 4, `${o.nama}: pilihan arti tidak empat: ${L.pilih}`); return { j: 'kata', unit: r[0].unit, benar: () => o.ketuk('.pick', { teks: r[0].x.id }) }
  }
  /** Tes gedung atau tes lompat dari layar pembukanya. bisa(n, s) = dijawab benar; selain itu "Belum tahu". */
  async function tesLompat(o, us, bisa = () => true) {
    await o.ada('.lp-aturan'); await o.ketuk('.kn-kaki .btn', -1); const log = []
    for (let n = 0; n < 40; n++) {
      if (await o.jumlah('.feier,.lp-belum')) return log
      const s = await butir(o, us); hitung.soal++; await o.pas(`tes, soal ${n + 1} (${s.j})`); log.push(s); if (bisa(n, s)) await s.benar(); else await o.ketuk('.foot.dua .btn')
    }
    throw new Error('tes tidak pernah selesai')
  }
  const tutup = async () => { await b.close(); if (b3) await (await b3).close() }
  return { b, pack, units, bad, hitung, lapor, harus, buka, bagian, soal, ronde, kenal, regel, ngobrol, butir, tesLompat, akar, ambil, tutup }
}
