// Jalur yang jarang dilewati. Tiap ekspor = satu bagian: menerima perkakas, mengembalikan daftar pekerjaan yang boleh berjalan bersamaan.
import { HARI, LEVEL, PER_RONDE, jamak, polos, strip } from './alat.mjs'
const balok = (b, due, g) => ({ b, due: Date.now() + due * HARI, seen: '', ...(g ? { g } : {}) }), simpanan = x => ({ v: 1, bricks: {}, done: {}, exam: {}, notes: {}, last: null, level: 'a1', mute: true, quiet: false, slow: false, mulai: { l: 'a1', at: 1, n: 0 }, ...x })
const tugas = (R, nama, opsi, fn) => () => R.bagian(nama, fn, opsi)
const BATAS = 10

/** Salah dua kali di soal pertama tiap permainan: petunjuk, jawaban, lalu soal itu muncul lagi dan ronde tetap bisa selesai. */
export const salah = R => ['a1-4', 'a2-7', 'b1-3', 'b2-5', 'c1-6', 'c2-8'].map(id => tugas(R, `salah ${id}`, {}, async o => {
  const { p } = o, u = R.pack[id]
  for (const g of Object.keys(PER_RONDE)) {
    if (g === 'jamak' && u.words.filter(jamak).length < 4) continue
    await o.ke(`${id}-${g}`); const d = await R.ronde(o, { unit: id, salah: n => n === 0 }), n = Math.min(PER_RONDE[g], g === 'artikel' ? 16 : g === 'jamak' ? u.words.filter(jamak).length : u[g].length), i = d.findIndex(x => x.lagi)
    R.harus(d.length === n + 1 && d.filter(x => x.lagi).length === 1 && d[i]?.x === d[0].x && i === Math.min(3, n - 1) + 1, `${o.nama} ${g}: soal yang meleset tidak muncul lagi sekali setelah tiga soal lain (posisi ${i})`)
    const persen = Math.round(100 * (1 - 1 / n)); R.harus((await o.teks('.end .note')).includes(`${persen}%`), `${o.nama} ${g}: nilai penutup bukan ${persen}%`)
    if (g === 'artikel') { const s = (await o.simpan('baukasten.v1')).bricks[`${id}/${d[0].x.de}`]; R.harus(s?.b === 1, `${o.nama}: kata yang dijawab benar di kesempatan kedua belum tercat`) }
  }
  // Ngobrol: balasan yang keliru ditolak dengan alasannya, susunan yang keliru ditunjukkan benarnya
  await o.ke(`${id}-gespraech`); const G = u.gespraech; let a = 0, b = 0
  for (const t of G.turns) {
    if (t.who !== 'du') { await o.foot(); continue }
    if (t.pick) { if (!a++) { const x = p.locator('.reply', { hasText: t.pick[0].de }).first(); await x.click(); R.harus((await o.teks('.foot .note')).includes(t.pick[0].why) && await x.isDisabled(), `${o.nama} ngobrol: alasan balasan keliru tidak tampil`) } await p.locator('.reply', { hasText: t.de }).first().click(); continue }
    const k = strip(t.de).split(/\s+/); if (k.length > 2 && !b++) { const balik = [...k].reverse(); await o.lay(balik); await o.foot(); await p.waitForSelector('.foot.miss'); await p.locator('.rail button').first().click(); await o.lay([balik[0]]); await o.foot(); await p.waitForSelector('.foot.shown'); R.harus((await o.teks('.foot .note')).includes(t.de), `${o.nama} ngobrol: kalimat benar tidak ditunjukkan`) } else { await o.lay(k); await o.foot(); await p.waitForSelector('.foot.fit') }
    await o.foot()
  }
  const milikku = G.turns.filter(t => t.who === 'du').length; await o.foot(); R.harus((await o.teks('.end .note')).includes(`${Math.round(100 * (milikku - (a > 0) - (b > 0)) / milikku)}%`), `${o.nama} ngobrol: nilai penutup keliru`)
  // Cari bukti: dua kali menunjuk kalimat yang salah
  await o.ke(`${id}-lesen`); await o.foot(); const L = u.lesen
  for (const [i, q] of L.qs.entries()) {
    if (!i) for (const _ of [0, 1]) { if (q.ev < 0) await p.locator('.sent').first().click({ position: { x: 6, y: 8 } }); else await p.locator('.q .none').click(); await o.foot() } else { if (q.ev < 0) await p.locator('.q .none').click(); else await p.locator('.sent').nth(q.ev).click({ position: { x: 6, y: 8 } }); await o.foot() }
    if (!i) R.harus((await o.teks('.foot .note')).includes(q.why), `${o.nama} bukti: alasannya tidak tampil`); await o.foot()
  }
  R.harus((await o.teks('.foot .note')).includes(`${L.qs.length - 1} dari ${L.qs.length}`), `${o.nama} bukti: hitungan keliru`)
}))

/** Ulangan berkala: batas 10, jenis soal menurut kekuatan, jadwal maju dan mundur, dan syarat kokoh. */
export const perbaiki = R => {
  const kata = R.pack['a1-1'].words, benda = kata.filter(jamak), N = Date.now(), lama = [1, 3, 7, 16, 40]
  return [
    tugas(R, 'perbaiki batas', { simpanan: simpanan({ bricks: Object.fromEntries([...kata.map((w, i) => [`a1-1/${w.de}`, balok(1 + (i % 3), -1)])]) }) }, async o => {
      const { p } = o; await o.ke('a1'); R.harus(/^10$/.test(await o.teks('.modes em')), 'perbaiki: jumlah di beranda bukan 10'); await p.locator('.modes button').first().click(); await p.waitForSelector('.soal')
      const awal = (await o.simpan('baukasten.v1')).bricks; R.harus(await p.locator('.prog i').count() === BATAS, 'perbaiki: ronde tidak dibatasi 10 kata')
      const d = await R.ronde(o, { salah: n => n === 1, tutup: 'h1:has-text("Feierabend")' }), B = (await o.simpan('baukasten.v1')).bricks; R.harus(d.length === BATAS + 1, `perbaiki: ${d.length} soal, harusnya 11`)
      for (const [i, x] of d.entries()) { if (x.lagi || x.keliru) continue; const k = `a1-1/${x.x.de}`, a = awal[k], b = B[k]; R.harus(x.g === (a.b < 2 ? 'artikel' : a.b >= 3 && jamak(x.x) ? 'jamak' : 'ingat'), `perbaiki: ${k} (kekuatan ${a.b}) ditanya sebagai ${x.g}`); R.harus(b.b === a.b + 1 && Math.abs(b.due - Date.now() - lama[b.b - 1] * HARI) < 6e5, `perbaiki: jadwal ${k} keliru, ${a.b} jadi ${b.b}, ${((b.due - Date.now()) / HARI).toFixed(1)} hari`); void i }
      R.harus(/Masih ada 6 balok longgar/.test(await o.teks('.ask')), 'perbaiki: sisa balok longgar tidak disebut')
    }),
    tugas(R, 'perbaiki jadwal', { kini: N, simpanan: simpanan({ bricks: { [`a1-1/${benda[0].de}`]: { b: 1, due: N - 1000, seen: '' } } }) }, async o => {
      const { p, c } = o, k = `a1-1/${benda[0].de}`, baca = async () => (await o.simpan('baukasten.v1')).bricks[k], penutup = 'h1:has-text("Feierabend")'
      await o.ke('perbaiki'); await R.ronde(o, { tutup: penutup }); let b = await baca(); R.harus(b.b === 2, 'jadwal: tidak naik ke 2')
      await c.clock.setSystemTime(N + 2 * HARI); await o.ke('a1'); await o.ke('perbaiki'); await p.reload(); R.harus(/Semua masih kokoh/.test(await o.teks('h1')), 'jadwal: sudah ditanya lagi sebelum waktunya')
      for (const [hari, jenis, jadi] of [[4, 'ingat', 3], [12, 'jamak', 4], [40, 'ingat', 5]]) { await c.clock.setSystemTime(N + hari * HARI); await p.reload(); const d = await R.ronde(o, { tutup: penutup }); b = await baca(); R.harus(d[0].g === jenis && b.b === jadi, `jadwal hari ${hari}: ${d[0].g}, kekuatan ${b.b}; harusnya ${jenis}, ${jadi}`) }
      // Salah: turun satu tingkat dan langsung jatuh tempo, tetapi catnya tetap ada
      await c.clock.setSystemTime(N + 120 * HARI); await p.reload(); const s = await R.soal(o); await s.salah(); await s.salah(); await o.foot(); b = await baca(); R.harus(b.b === 4 && b.due <= N + 121 * HARI, `jadwal: setelah salah kekuatannya ${b.b}`)
    }),
    // Simpanan lama tanpa catatan cara: tidak ada cat yang hilang, dan tingkat 3 dianggap sudah pernah ditulis
    tugas(R, 'simpanan lama', { simpanan: { v: 1, bricks: Object.fromEntries(kata.map((w, i) => [`a1-1/${w.de}`, { b: 1 + (i % 5), due: i % 2 ? 0 : N + 9 * HARI, seen: '2026-1-1' }])), done: { 'a1-1': { artikel: 1 } }, exam: { a1: { score: 0.8, at: 1, by: {}, todo: [] } }, notes: { 'a1-1': 'Hallo' }, last: 'a1-1', level: 'a1', mute: true, quiet: false, slow: false } }, async o => {
      const { p } = o; await o.ke('a1'); await p.waitForSelector('.count i'); R.harus(await p.locator('.count i.on').count() === 16, 'simpanan lama: ada cat yang hilang'); R.harus(!(await p.locator('.tawar').count()), 'simpanan lama: tes penempatan masih ditawarkan'); R.harus(await p.locator('.plot').first().locator('.pane.lit').count() > 0, 'simpanan lama: lampu kelulusan padam')
      await o.ke('perbaiki'); await R.ronde(o, { tutup: 'h1:has-text("Feierabend")' }); const B = (await o.simpan('baukasten.v1')).bricks; R.harus(Object.keys(B).length === 16 && Object.values(B).every(x => x.b > 0 && typeof x.due === 'number'), 'simpanan lama: bentuknya rusak setelah ulangan')
      const naik = kata.filter((_, i) => i % 2 && 1 + (i % 5) === 3)[0]; if (naik) R.harus(B[`a1-1/${naik.de}`].b === 4, `simpanan lama: ${naik.de} harusnya kokoh`)
    }),
    // Kokoh perlu dua cara: hanya lewat Cat balok berhenti di "kering". Kalimat menguatkan yang tercat, tidak pernah mengecat.
    tugas(R, 'kokoh', { simpanan: simpanan({ bricks: { [`a1-1/${benda[0].de}`]: balok(3, -1, 'a'), [`a1-1/${benda[1].de}`]: balok(3, -1, 'i') } }) }, async o => {
      await o.ke('a1-1-artikel'); await R.ronde(o, { unit: 'a1-1' }); const B = (await o.simpan('baukasten.v1')).bricks; R.harus(B[`a1-1/${benda[0].de}`].b === 3, 'kokoh: naik padahal baru satu cara'); R.harus(B[`a1-1/${benda[1].de}`].b === 4, 'kokoh: tidak naik padahal sudah dua cara')
      await o.ke('a1-1'); await o.p.locator('.names button', { hasText: benda[0].de }).first().click(); R.harus(/tinggal diingat dengan cara lain/.test(await o.teks('.card')), 'kokoh: keterangan di gedung tidak muncul')
    }),
    tugas(R, 'kalimat menguatkan', { simpanan: simpanan({ bricks: { 'a1-3/Zimmer': balok(1, -1), 'a1-3/Küche': balok(3, -1, 'ai') } }) }, async o => {
      await o.ke('a1-3-satz'); await R.ronde(o, { unit: 'a1-3' }); await o.ke('a1-3-satz'); await R.ronde(o, { unit: 'a1-3' }); await o.p.waitForTimeout(100); const B = (await o.simpan('baukasten.v1')).bricks
      R.harus(B['a1-3/Zimmer'].b === 2 && B['a1-3/Zimmer'].g.includes('k'), `kalimat: Zimmer ${JSON.stringify(B['a1-3/Zimmer'])}`); R.harus(B['a1-3/Küche'].b === 3 && B['a1-3/Küche'].due < Date.now(), 'kalimat: Küche harusnya tetap kering dan tetap jatuh tempo'); R.harus(Object.keys(B).length === 2, 'kalimat: mengecat balok yang belum pernah dicat')
    }),
  ]
}

/** Kolam soal yang lebih besar dari satu ronde: jumlah tetap, yang baru dan yang meleset didahulukan, urutan mudah ke sulit terjaga. */
export const kolam = R => ['satz', 'endung', 'hoeren', 'werk', 'fehler'].map(g => tugas(R, `kolam ${g}`, {}, async o => {
  const { p } = o, id = 'a1-1', n = PER_RONDE[g], asli = R.pack[id][g], besar = [...asli]
  for (const u of R.units) if (besar.length < 3 * n && u.level === 'a1' && u.id !== id) besar.push(...u[g].slice(0, 3).filter(x => !besar.some(y => y.id === x.id)))
  const kol = besar.slice(0, 3 * n), palsu = { ...R.pack, [id]: { ...R.pack[id], [g]: kol } }
  await p.route('**/pack/a1.json', r => r.fulfill({ json: Object.fromEntries(Object.entries(palsu).filter(([k]) => k.startsWith('a1'))) }))
  const main = async (f = () => false) => { await p.goto('about:blank'); await o.ke(`${id}-${g}`); const d = (await R.ronde(o, { salah: f })).filter(x => !x.lagi).map(x => kol.findIndex(y => y.id === x.x.id && (y.de ?? y.text ?? '') === (x.x.de ?? x.x.text ?? ''))); R.harus(d.length === n && new Set(d).size === n && !d.includes(-1), `${o.nama}: ronde berisi ${d}`); if (g === 'satz' || g === 'hoeren') R.harus(d.every((x, i) => !i || x > d[i - 1]), `${o.nama}: urutannya tidak mengikuti materi: ${d}`); return d }
  const a = await main(i => i < 2), b = await main(), c = await main(), meleset = a.slice(0, 2)
  R.harus(meleset.every(x => b.includes(x)), `${o.nama}: soal yang meleset tidak kembali di ronde kedua`); R.harus(b.filter(x => !a.includes(x)).length === n - 2, `${o.nama}: ronde kedua tidak mendahulukan soal baru`)
  R.harus(new Set([...a, ...b, ...c]).size === Math.min(kol.length, 3 * n - 2), `${o.nama}: tiga ronde hanya menampilkan ${new Set([...a, ...b, ...c]).size} dari ${kol.length} soal`)
}))

/** Ngobrol: urutan kata lain yang benar, huruf awal balok, dan sapaan yang berganti di tengah obrolan. */
export const ngobrol = R => {
  const kecil = R.units.flatMap(u => u.gespraech.turns.map((t, i) => ({ u, t, i }))).filter(({ t }) => t.who === 'du' && !t.pick)
  /** Buka obrolan tepat di giliran tertentu, lewat simpanan posisi. */
  const loncat = async ({ p }, id, i, arti) => { await p.evaluate(([h, i]) => { localStorage.setItem('baukasten.sesi', JSON.stringify({ [h]: { i, good: 0, at: Date.now() } })); location.hash = 'kata'; setTimeout(() => { location.hash = h }) }, [id, i]); await p.waitForFunction(k => [...document.querySelectorAll('.want b')].some(b => b.textContent === k), arti) }
  const T = 'Ich habe heute Abend einen Termin.', A = 'Heute Abend habe ich einen Termin.'
  const palsu = (id, ubah) => { const g = structuredClone(R.pack[id]); ubah(g.gespraech); return r => r.fulfill({ json: { ...Object.fromEntries(Object.entries(R.pack).filter(([k]) => k.startsWith(id.slice(0, 2)))), [id]: g } }) }
  return [
    tugas(R, 'ngobrol urutan lain', {}, async o => {
      const { p } = o; await p.route('**/pack/a1.json', palsu('a1-4', g => { g.turns.find(t => t.de === T).alt = [A] })); await o.ke('a1-4-gespraech'); await o.foot(); const baki = await p.locator('.tray button').allTextContents(); R.harus(baki.includes('ich') && !baki.includes('Ich') && baki.includes('Termin.') === false && baki.includes('Termin'), `ngobrol: balok awal masih membocorkan huruf besar: ${baki}`)
      await o.lay(strip(A).split(' ')); R.harus((await o.teks('.rail button')) === 'Heute', 'ngobrol: balok pertama di rel tidak berhuruf besar'); await o.foot(); await p.waitForSelector('.foot.fit'); const c = await o.teks('.foot .note'); R.harus(/juga benar/.test(c) && c.includes(T), `ngobrol: versi yang lebih lazim tidak ditunjukkan: ${c}`); await o.foot()
      R.harus((await o.teks('.log .me p')).includes(T), 'ngobrol: obrolan tidak lanjut')
    }),
    tugas(R, 'ngobrol tanpa alt', {}, async o => { const { p } = o; await p.route('**/pack/a1.json', palsu('a1-4', g => g.turns.forEach(t => delete t.alt))); await o.ke('a1-4-gespraech'); await o.foot(); await o.lay(strip(A).split(' ')); await o.foot(); await p.waitForSelector('.foot.miss') }),
    // Semua alt di materi: bisa dirakit dari balok yang sama, dan memang diterima
    ...LEVEL.map(l => tugas(R, `ngobrol alt ${l}`, {}, async o => { for (const { u, t, i } of kecil.filter(x => x.u.level === l && x.t.alt?.length)) for (const alt of t.alt) {
      const k = s => polos(s).split(' ').sort().join(' '); if (!R.harus(k(alt) === k(t.de), `${u.id} "${alt}" tidak bisa dirakit dari balok "${t.de}"`)) continue
      await o.ke('kata'); await loncat(o, `${u.id}-gespraech`, i, t.id); await o.lay(strip(alt).split(/\s+/)); await o.foot(); R.hitung.soal++; await o.p.waitForSelector('.foot.fit').catch(() => R.lapor(`${u.id}: "${alt}" ditolak`))
    } })),
    // Kata pembuka: yang dikecilkan memang lazim ditulis kecil, kata benda dan Sie tetap besar
    tugas(R, 'ngobrol huruf', {}, async o => {
      const { p } = o, besar = new Set(R.units.flatMap(u => u.words.filter(w => 'mfnp'.includes(w.k)).flatMap(w => [w.de, w.pl]))); let sisa = []
      await o.ke('kata')
      for (const { u, t, i } of kecil) {
        const id = `${u.id}-gespraech`; await loncat(o, id, i, t.id)
        const inti = t.de.split(/\s+/)[0].replace(/[^\p{L}]/gu, ''), w = inti, baki = (await p.locator('.tray button').allTextContents()).map(x => x.replace(/[^\p{L}]/gu, '')), sopan = /^(Sie|Ihnen|Ihr)/.test(inti) && (u.gespraech.formal && !(u.gespraech.duAb <= i) || /\bAnda\b/i.test(t.id))
        if (baki.includes(w)) { if (!sopan && !besar.has(inti)) sisa.push(w) } else R.harus(baki.includes(w[0].toLowerCase() + w.slice(1)) && !sopan && !besar.has(inti), `${u.id}: "${w}" harusnya tetap berhuruf besar`)
      }
      sisa = [...new Set(sisa)]; R.harus(sisa.every(w => /^(Herr|Frau|Schlaf)$/.test(w)), `ngobrol: balok awal masih besar: ${sisa}`)
    }),
    tugas(R, 'ngobrol dari Sie ke du', {}, async o => {
      const { p } = o, id = 'b1-7', n = 7; await p.route('**/pack/b1.json', palsu(id, g => { g.formal = true; g.duAb = n })); await o.ke(`${id}-gespraech`)
      for (const [i, t] of R.pack[id].gespraech.turns.entries()) { const k = await o.teks('.scene span'); R.harus(k.includes(i < n ? 'Pakai Sie.' : 'Pakai du.'), `${id} giliran ${i}: ${k}`); if (t.who !== 'du') await o.foot(); else if (t.pick) await p.locator('.reply', { hasText: t.de }).first().click(); else { await o.lay(strip(t.de).split(/\s+/)); await o.foot(); await o.foot() } }
      await p.unroute('**/pack/b1.json'); await o.ke('b1-1-gespraech'); const g = R.pack['b1-1'].gespraech; R.harus((await o.teks('.scene span')).includes(g.formal ? 'Pakai Sie.' : 'Pakai du.'), 'ngobrol: tanpa duAb sapaannya berubah')
    }),
  ]
}

/** Keliling jalan dan kota, termasuk perkiraan level yang tidak lagi jatuh hanya karena satu soal. */
export const keliling = R => [
  ...LEVEL.map(l => tugas(R, `keliling ${l}`, {}, async o => { await o.ke(`campur-${l}`); const d = await R.ronde(o, { tutup: 'h1:has-text("Feierabend")', salah: n => n === 2 }); R.harus(d.filter(x => !x.lagi).length === 10, `${o.nama}: ${d.length} soal`); R.harus(new Set(d.map(x => x.g)).size === 5, `${o.nama}: jenis soalnya tidak berselang-seling`); R.harus(/9 dari 10 pas/.test(await o.teks('.ask p')) && await o.p.locator('.ask a').count() === 1, `${o.nama}: penutupnya keliru`); await o.foot(); await o.p.waitForSelector('.street') })),
  ...[[1, 'C2'], [2, 'A2']].map(([gagal, harap]) => tugas(R, `keliling kota, ${gagal} meleset di A2`, {}, async o => {
    await o.ke('campur'); const d = await R.ronde(o, { tutup: 'h1:has-text("Feierabend")', salah: n => n >= 3 && n < 3 + gagal }); R.harus(d.filter(x => !x.lagi).length === 18, `${o.nama}: ${d.length} soal`); R.harus(new RegExp(`sekitar ${harap}`).test((await o.p.locator('.ask p').allTextContents()).join(' ')), `${o.nama}: perkiraan bukan ${harap}`); R.harus(await o.p.locator('.bars > div').count() === 6, `${o.nama}: hasil per level tidak lengkap`)
  })),
]

/** Tes penempatan: ditawarkan sekali, susunan tiap level sama, berhenti saat banyak salah, naik dan turun dengan benar. */
export const cari = R => {
  const jenis = async p => (await p.locator('.radio').count() ? 'dengar' : await p.locator('.kosong').count() ? 'bentuk' : await p.locator('.tray').count() ? 'susun' : 'kata')
  // bisa(level, nomor) = dijawab benar; selain itu "Belum tahu"
  const main = async (o, bisa) => { const { p } = o, log = {}
    for (let i = 0; i < 60; i++) {
      await p.waitForSelector('.cari, h1'); if (await p.locator('.bars').count()) return log
      const [, L, n] = (await o.teks('.mtop span')).match(/Soal (\w\d), nomor (\d)/), l = L.toLowerCase(), j = await jenis(p); (log[l] ??= []).push(j); R.hitung.soal++
      if (!bisa(l, +n - 1)) await p.getByRole('button', { name: 'Belum tahu' }).click()
      else if (j === 'kata') { const de = await o.teks('.say-id'), w = R.units.filter(u => u.level === l).flatMap(u => u.words).filter(x => de === ({ m: 'der ', f: 'die ', n: 'das ', p: 'die ' }[x.k] ?? '') + x.de); const ops = await p.locator('.pick').allTextContents(); R.harus(ops.length === 4 && new Set(ops).size === 4, `${o.nama}: pilihan arti tidak empat: ${ops}`); await p.locator('.pick').nth(ops.findIndex(t => w.some(x => x.id === t))).click() }
      else if (j === 'bentuk') { const id = await o.teks('.ask p >> nth=1'), ops = await p.locator('.pick').allTextContents(), x = R.units.filter(u => u.level === l).flatMap(u => u.endung).find(y => y.id === id && y.slots[0].opts.every(z => ops.includes(z))); await p.locator('.pick').nth(ops.indexOf(x.slots[0].opts[x.slots[0].a])).click() }
      else { const s = await R.soal(o, undefined); await s.benar() }
      await p.waitForFunction(t => document.querySelector('.mtop span')?.textContent !== t, `Soal ${L}, nomor ${n}`)
    } }
  const baru = { simpanan: { mute: true } }, POLA = 'bentuk bentuk dengar dengar kata kata susun susun'
  return [
    tugas(R, 'cari dari A1', baru, async o => { const { p } = o; await o.ke(''); await p.waitForSelector('.tawar'); await p.locator('.tawar .btn').click(); await p.locator('.pick').nth(1).click(); const h = await main(o, l => l !== 'b1'); R.harus(/Mulai dari B1/.test(await o.teks('h1')), `cari: saran ${await o.teks('h1')}, harusnya B1`); R.harus(['a1', 'a2'].every(l => [...h[l]].sort().join(' ') === POLA), `cari: susunan jenis tidak seimbang ${JSON.stringify(h)}`); R.harus(h.b1.length === 4 && !h.b2, `cari: tidak berhenti setelah empat salah (${h.b1.length})`)
      await o.foot(); await p.waitForSelector('.street'); const s = await o.simpan('baukasten.v1'); R.harus(s.level === 'b1' && s.mulai.l === 'b1' && s.mulai.n === 20, 'cari: hasil tidak tersimpan'); await o.ke(''); await p.waitForSelector('.now h1'); R.harus(!(await p.locator('.tawar').count()), 'cari: masih ditawarkan setelah tesnya selesai') }),
    tugas(R, 'cari dari B1 turun', baru, async o => { await o.ke('cari'); await o.p.locator('.pick').nth(2).click(); const h = await main(o, l => l === 'a1'); R.harus(Object.keys(h).join() === 'b1,a2,a1' && /Mulai dari A2/.test(await o.teks('h1')), `cari turun: ${Object.keys(h)} → ${await o.teks('h1')}`) }),
    tugas(R, 'cari semua lolos', baru, async o => { await o.ke('cari'); await o.p.locator('.pick').nth(2).click(); const h = await main(o, (l, n) => n % 3 !== 2); R.harus(Object.keys(h).join() === 'b1,b2,c1,c2' && /Mulai dari C2/.test(await o.teks('h1')) && Object.values(h).every(x => x.length === 8), `cari naik: ${JSON.stringify(h)}`) }),
    tugas(R, 'cari dilewati', baru, async o => { const { p } = o; await o.ke(''); await p.locator('.tawar .quiet').click(); R.harus(!(await p.locator('.tawar').count()), 'cari: tawaran tidak hilang setelah ditolak'); await p.reload(); await p.waitForSelector('.now h1'); R.harus(!(await p.locator('.tawar').count()), 'cari: ditawarkan lagi setelah ditolak') }),
    tugas(R, 'cari dilanjutkan', baru, async o => { const { p } = o; await o.ke('cari'); await p.locator('.pick').nth(1).click(); for (let i = 0; i < 2; i++) await p.getByRole('button', { name: 'Belum tahu' }).click(); const a = await o.teks('.soal .ask'); await p.reload(); await p.waitForSelector('.cari'); R.harus((await o.teks('.soal .ask')) === a && /nomor 3/.test(await o.teks('.mtop span')), 'cari: tidak kembali ke soal yang sama')
      await p.locator('.lanjutan button').click(); R.harus(/Seberapa jauh/.test(await o.teks('h1')), 'cari: mulai dari awal tidak jalan') }),
    tugas(R, 'cari tanpa suara', baru, async o => { const { p } = o; await o.ke('cari'); await p.locator('.pick').nth(1).click(); for (let i = 0; i < 3; i++) await p.getByRole('button', { name: 'Belum tahu' }).click(); await p.locator('.quiet').click(); R.harus(await jenis(p) === 'bentuk' && /nomor 4/.test(await o.teks('.mtop span')), 'cari: soal suara tidak diganti') }),
  ]
}

/** Waktu tes habis, dan formulir yang diserahkan kosong. */
export const habis = R => {
  const isi = l => R.pack[`${l}-tes`]
  return [
    tugas(R, 'habis: waktu', {}, async o => {
      const { p, c } = o, e = isi('a1'); await c.clock.install(); await o.ke('tes-a1'); await p.locator('.fbtn').first().click(); await p.locator('.qs li').first().locator('label').nth(e.parts[0].items[0].a).click()
      const jam = async () => { const [m, s] = (await o.teks('.tbar time')).split(':'); return +m * 60 + +s }; const a = await jam(); await c.clock.runFor(30000); R.harus(Math.abs(a - (await jam()) - 30) <= 1, 'habis: jam tes tidak berjalan')
      // Layar tidak terlihat: jamnya ikut berhenti
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); const h = await jam(); await c.clock.runFor(60000); R.harus(await jam() === h, 'habis: waktu tetap berjalan saat aplikasi dijeda'); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }) })
      await c.clock.runFor(e.minutes * 60000); R.harus(/Waktu habis/.test(await o.teks('.form')), 'habis: tidak ada pemberitahuan waktu habis'); R.harus((await o.teks('.form h1')) === 'Schreiben', 'habis: tidak pindah ke bagian menulis'); R.harus(!(await p.locator('.tbar time').count()), 'habis: jam masih tampil')
      for (const _ of e.out) await p.locator('.frow .fbtn').click(); const n = e.parts.reduce((x, q) => x + q.items.length, 0); R.harus((await o.teks('.verdict .big')).startsWith(String(Math.round(100 / n))), 'habis: soal kosong tidak dihitung salah'); R.harus(/Noch nicht/.test(await o.teks('.stamp')), 'habis: harusnya belum lulus')
    }),
    ...LEVEL.map(l => tugas(R, `habis: formulir kosong ${l}`, {}, async o => {
      const { p } = o, e = isi(l); await o.ke(`tes-${l}`); await p.locator('.fbtn').first().click(); for (const q of e.parts) { R.harus((await o.teks('.frow')).includes(`${q.items.length} soal belum diisi`), `${o.nama}: jumlah soal kosong keliru`); await p.locator('.frow .fbtn').click() }
      for (const _ of e.out) await p.locator('.frow .fbtn').click(); const s = e.parts.reduce((x, q) => x + q.items.length, 0); R.harus((await o.teks('.verdict .big')).startsWith('0'), `${o.nama}: nilainya bukan 0`); R.harus((await o.teks('details summary')).includes(`${s} jawaban`), `${o.nama}: daftar yang meleset tidak lengkap`); await p.locator('details summary').click(); await o.lebar()
      const gedung = await p.locator('.todo li').count(); R.harus(gedung > 0 && gedung <= 6, `${o.nama}: daftar gedung ${gedung}`); await p.locator('.todo button').first().click(); await p.waitForSelector('.works')
    })),
  ]
}

/** Tes dan ronde yang terpotong. */
export const lanjut = R => [
  tugas(R, 'lanjut: tes', {}, async o => {
    const { p } = o, e = R.pack['a2-tes'], pilih = i => p.locator('.qs li').nth(i).locator('label').nth(1); await o.ke('tes-a2'); await p.locator('.fbtn').first().click(); for (let i = 0; i < 3; i++) await pilih(i).click(); await p.locator('.frow .fbtn').click(); await pilih(0).click(); await p.waitForTimeout(1200); const jam = await o.teks('.tbar time')
    await p.reload(); await p.waitForSelector('.sela'); R.harus(/bagian 2 dari/.test(await o.teks('.sela')), 'lanjut: posisi tes tidak disebut'); await o.ke('a2'); await p.locator('.plot').last().click(); R.harus(/Lanjutkan tes/.test(await o.teks('.now .btn')), 'lanjut: tidak ditawarkan di jalan'); await p.locator('.now .btn').click(); await p.locator('.sela .fbtn').click()
    const det = t => t.split(':').reduce((a, x) => a * 60 + +x, 0); R.harus(Math.abs(det(await o.teks('.tbar time')) - det(jam)) <= 3, `lanjut: sisa waktu berubah dari ${jam} ke ${await o.teks('.tbar time')}`); R.harus(await pilih(0).locator('input').isChecked(), 'lanjut: jawaban hilang'); R.harus((await o.teks('.frow')).includes(`${e.parts[1].items.length - 1} soal belum diisi`), 'lanjut: hitungan soal kosong keliru')
    R.harus(!JSON.stringify(await o.simpan('baukasten.v1')).includes('sidik'), 'lanjut: jawaban tes masuk ke simpanan utama')
    // Keluar: tidak ada yang hilang tanpa konfirmasi
    const keluar = () => p.locator('.tbar .flink').click(); await keluar(); await p.waitForSelector('dialog[open]'); await p.keyboard.press('Escape'); R.harus(!(await p.locator('dialog[open]').count()) && await pilih(0).locator('input').isChecked(), 'lanjut: Esc tidak kembali ke tes'); await keluar(); await p.getByRole('button', { name: 'Simpan dan keluar' }).click(); await p.waitForSelector('.street'); R.harus(!!(await o.simpan('baukasten.sesi'))['tes-a2'], 'lanjut: simpan dan keluar malah menghapus')
    await o.ke('tes-a2'); await p.locator('.sela .flink').click(); await p.getByRole('button', { name: 'Tidak jadi' }).click(); R.harus(await p.locator('.sela').count() === 1, 'lanjut: tidak jadi, tetapi simpanannya hilang'); await p.locator('.sela .fbtn').click(); await keluar(); await p.getByRole('button', { name: /Batalkan tes/ }).click(); await p.waitForSelector('.kop'); R.harus(!(await p.locator('.sela').count()) && !(await o.simpan('baukasten.sesi'))?.['tes-a2'], 'lanjut: tes yang dibatalkan masih tersimpan')
    await p.locator('.fbtn').first().click(); R.harus(!(await p.locator('.qs input:checked').count()), 'lanjut: jawaban lama terbawa ke tes baru')
  }),
  tugas(R, 'lanjut: tes menulis', {}, async o => {
    const { p } = o, e = R.pack['b1-tes']; await o.ke('tes-b1'); await p.locator('.fbtn').first().click(); for (const _ of e.parts) await p.locator('.frow .fbtn').click(); await p.fill('#tes-tulis', 'Liebe Lea, ich wohne jetzt in Bonn.'); await p.locator('.box input').first().check(); await p.reload(); await p.locator('.sela .fbtn').click(); R.harus(await p.inputValue('#tes-tulis') === 'Liebe Lea, ich wohne jetzt in Bonn.' && await p.locator('.box input').first().isChecked(), 'lanjut: tulisan tes hilang')
  }),
  tugas(R, 'lanjut: materi tes berganti', {}, async o => { const { p } = o; await o.ke('tes-c1'); await p.locator('.fbtn').first().click(); await p.locator('.qs li label').first().click(); const c = structuredClone(R.pack['c1-tes']); c.parts[0].items[0].q += ' (baru)'; await p.route('**/pack/c1.json', r => r.fulfill({ json: { 'c1-tes': c } })); await p.reload(); await p.waitForSelector('.kop'); R.harus(!(await p.locator('.sela').count()), 'lanjut: jawaban lama ditempel ke soal yang sudah berganti') }),
  ...['a1-2-artikel', 'a2-3-jamak', 'a2-1-satz', 'b1-4-endung', 'b2-2-hoeren', 'c1-1-werk', 'c2-7-fehler', 'campur-b1'].map(h => tugas(R, `lanjut: ${h}`, {}, async o => {
    const { p } = o, unit = /^\w\d-\d/.test(h) ? h.slice(0, 4) : undefined; await o.ke(h); let s = await R.soal(o, unit); const ganti = async () => { await o.foot(); if (s.g === 'satz' && s.kedua && await p.locator('.turn').count()) { await s.lagi(s.kedua); await o.foot() } }; await s.salah(); await s.salah(); const pertama = s.x; await ganti(); s = await R.soal(o, unit); await s.benar(); await ganti()
    const k = (await R.soal(o, unit)).x; await p.reload(); R.harus((await R.soal(o, unit)).x === k, `${o.nama}: tidak kembali ke soal yang sama`); R.harus(/Dilanjutkan dari tadi/.test(await o.teks('.lanjutan')), `${o.nama}: tidak ada keterangan dilanjutkan`); if (unit) { await o.ke(unit); await p.waitForSelector('.works'); R.harus(/^Lanjutkan/.test(await o.teks('.now .btn')), `${o.nama}: gedung tidak menawarkan lanjutannya`); await o.ke(h) }
    const d = await R.ronde(o, { unit, tutup: '.feier, h1:has-text("Feierabend")' }); R.harus(d.some(x => x.lagi && x.x === pertama), `${o.nama}: soal yang tadi meleset tidak muncul lagi`); R.harus(!(await o.simpan('baukasten.sesi'))?.[h], `${o.nama}: ronde yang selesai masih tersimpan`)
    if (h === 'a1-2-artikel') R.harus(/16 balok baru dicat/.test(await o.teks('.end .note')), 'lanjut: jumlah balok baru hanya dihitung setelah dilanjutkan')
    // Mulai dari awal
    await p.goto('about:blank'); await o.ke(h); s = await R.soal(o, unit); await s.benar(); await ganti(); await p.reload(); await p.locator('.lanjutan button').click(); await p.waitForFunction(() => !document.querySelector('.prog i.on')); R.harus(!(await p.locator('.lanjutan').count()), `${o.nama}: mulai dari awal tidak jalan`)
  })),
  tugas(R, 'lanjut: ngobrol dan bacaan', {}, async o => {
    const { p } = o; await o.ke('a1-4-gespraech'); await o.foot(); const w = await o.teks('.want'); await p.reload(); await p.waitForSelector('.want'); R.harus((await o.teks('.want')) === w && await p.locator('.lanjutan').count() === 1, 'lanjut: obrolan mulai dari awal'); await p.locator('.lanjutan button').click(); await p.waitForFunction(() => !document.querySelector('.want'))
    await o.ke('a1-4-lesen'); await o.foot(); const L = R.pack['a1-4'].lesen; await p.locator('.sent').nth(L.qs[0].ev).click({ position: { x: 6, y: 8 } }); await o.foot(); await o.foot(); await p.reload(); await p.waitForSelector('.q'); R.harus((await o.teks('.q')).includes(L.qs[1].q), 'lanjut: bacaan mulai dari awal')
  }),
]

/** Internet putus: materi gagal, suara gagal. Selalu ada penjelasan dan jalan untuk mencoba lagi. */
export const gagal = R => [
  ...[['', '.now h1', 'index'], ['kota', '.row .bld', 'index'], ['kata', '.words li', 'index'], ['sumber', '.srcs.small li', 'sources'], ['b1-2', '.works', 'b1'], ['b1-2-satz', '.tray', 'b1'], ['b1-2-lesen', '.sheet', 'b1'], ['campur-b1', '.soal', 'b1'], ['tes-b1', '.kop', 'b1']].map(([h, muncul, berkas]) => tugas(R, `gagal memuat #${h}`, {}, async o => {
    const { p } = o, pola = `**/pack/${berkas}.json`; await p.route(pola, r => r.abort()); await o.ke(h); await p.waitForSelector('.gagal'); const t = await o.teks('.gagal'); R.harus(/belum bisa dimuat/.test(t) && !/fetch|undefined|\d{3}/i.test(t), `${o.nama}: pesannya "${t}"`); await o.lebar(); await p.unroute(pola); await p.getByRole('button', { name: 'Coba lagi' }).click(); await p.waitForSelector(muncul); R.harus(!(await p.locator('.gagal').count()), `${o.nama}: pesannya tidak hilang`)
  })),
  tugas(R, 'gagal memuat: tes penempatan', { simpanan: { mute: true } }, async o => { const { p } = o; await p.route('**/pack/a1.json', r => r.abort()); await o.ke('cari'); await p.locator('.pick').nth(1).click(); await p.waitForSelector('.gagal'); await p.unroute('**/pack/a1.json'); await p.getByRole('button', { name: 'Coba lagi' }).click(); await p.waitForSelector('.cari') }),
  tugas(R, 'gagal suara: soal mendengar', {}, async o => { const { p } = o; await p.route('**/*.mp3', r => r.abort()); await o.ke('a1-4-hoeren'); await p.locator('.say button').first().click(); await p.waitForFunction(() => /tidak punya suara Jerman/.test(document.querySelector('.say')?.textContent ?? '')); await p.locator('.quiet').click(); R.harus((await o.teks('.say-id')).length > 3, 'gagal suara: arti tidak bisa ditampilkan'); await R.ronde(o, { unit: 'a1-4' })
    await p.unroute('**/*.mp3'); await p.goto('about:blank'); await o.ke('a1-4-hoeren'); await R.soal(o, 'a1-4'); await p.locator('.say button').first().click(); await p.waitForSelector('.say.on'); await p.waitForFunction(() => !document.querySelector('.say.on')); R.harus(!/tidak punya/.test(await o.teks('.say')), 'gagal suara: tidak pulih setelah internet kembali') }),
  tugas(R, 'gagal suara: tes', {}, async o => {
    const { p } = o, e = R.pack['a1-tes'], i = e.parts.findIndex(q => q.audio); await p.route('**/*.mp3', r => r.abort()); await o.ke('tes-a1'); await p.locator('.fbtn').first().click(); for (let k = 0; k < i; k++) await p.locator('.frow .fbtn').click(); await p.locator('.tape .fbtn').click(); await p.waitForSelector('[role=alert]', { timeout: 20000 }); R.harus(await p.locator('.tape i.x').count() === 0 && await p.locator('.tape .fbtn').isEnabled(), 'gagal suara: jatah putar tetap berkurang'); await p.locator('[role=alert] .flink').click(); R.harus((await o.teks('.ptext')).includes(e.parts[i].audio[0].de), 'gagal suara: naskahnya tidak tampil')
    await p.unroute('**/*.mp3'); await p.locator('.tape .fbtn').click(); await p.waitForFunction(() => /Sedang diputar/.test(document.querySelector('.tape').textContent)); await p.waitForTimeout(700)
    // Aplikasi dijeda di tengah rekaman: suara berhenti dan jatahnya kembali
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); await p.waitForFunction(() => /Putar rekaman/.test(document.querySelector('.tape').textContent), undefined, { timeout: 3000 }); R.harus(await p.locator('.tape i.x').count() === 0, 'jeda: jatah putar tidak kembali')
  }),
  tugas(R, 'penyimpanan diblokir', {}, async o => { const { p } = o; await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('diblokir') } }) }); await o.ke('a1-1-endung'); await R.ronde(o, { unit: 'a1-1' }) }),
]

/** Keyboard, nama untuk pembaca layar, bidang sentuh, dan kontras. */
export const papan = R => [
  tugas(R, 'papan: gedung', {}, async o => {
    const { p } = o, u = R.pack['a1-4']; await o.ke('a1-4'); await p.waitForSelector('.brk[role=button]'); R.harus(await p.locator('.brk[tabindex="0"]').count() === 1, 'papan: gedung harusnya satu perhentian Tab'); await p.locator('.brk[tabindex="0"]').focus(); const nama = () => p.evaluate(() => document.activeElement.getAttribute('aria-label')); const dilihat = new Set([await nama()])
    for (let r = 0; r < 60; r++) { await p.keyboard.press(['ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowUp'][r % 8]); dilihat.add(await nama()) } R.harus(dilihat.size >= 10 && ![...dilihat].includes(null), `papan: panah hanya mencapai ${dilihat.size} balok`); R.harus(await p.locator('.cincin').count() === 1, 'papan: fokus di gedung tidak terlihat')
    const n = await nama(); await p.keyboard.press('Enter'); await p.waitForSelector('.card h2'); R.harus(n.startsWith(await o.teks('.card h2')), 'papan: Enter memilih balok yang lain'); R.harus(await p.locator('.names button').count() === 16 && u.words.every(w => [...dilihat].every(x => /, (belum|baru|mulai|kering|kokoh|sangat)/.test(x))), 'papan: nama balok tidak menyebut keadaannya')
  }),
  tugas(R, 'papan: satu ronde tanpa tetikus', {}, async o => {
    const { p } = o; await o.ke('a1-4-satz'); const s = await R.soal(o, 'a1-4'), t = s.x.orders[0].map(i => s.x.chunks[i].t); for (const w of t) { await p.locator('.tray button').filter({ hasText: new RegExp(`^${w}$`, 'i') }).first().focus(); await p.keyboard.press('Enter'); R.harus(await p.evaluate(() => document.activeElement !== document.body), 'papan: fokus hilang setelah balok dipasang') } R.harus(await p.evaluate(() => document.activeElement.matches('.foot .btn')), 'papan: fokus tidak pindah ke tombol pasang'); await p.keyboard.press('Enter'); await p.waitForSelector('.foot.fit'); R.harus(await p.evaluate(() => document.activeElement.matches('.foot .btn')), 'papan: fokus hilang setelah benar')
    await o.ke('a1-4-artikel'); const a = await R.soal(o, 'a1-4'); await a.benar(); await p.locator('.foot .btn').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(80); R.harus(await p.evaluate(() => !!document.activeElement.closest('.soal')), 'papan: fokus tidak pindah ke soal berikutnya')
  }),
  ...['', 'kota', 'kata', 'cari', 'a1-1', 'c1-2', 'a1-1-artikel', 'a1-1-jamak', 'a1-1-satz', 'a1-1-endung', 'a1-1-hoeren', 'a1-1-fehler', 'a1-1-gespraech', 'a1-1-lesen', 'a1-1-schreiben', 'tes-a1'].map(h => tugas(R, `papan: #${h}`, { viewport: { width: 360, height: 640 }, simpanan: simpanan({ bricks: Object.fromEntries(R.units.flatMap(u => u.words.map(w => [`${u.id}/${w.de}`, balok(2, 2)]))) }) }, async o => {
    const { p } = o; await o.ke(h); await p.waitForSelector('main h1, main h2, main b, main .soal'); await p.waitForTimeout(150); await o.lebar()
    const r = await p.evaluate(() => {
      const L = c => { const v = c.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }, rgb = s => s.match(/[\d.]+/g).map(Number), out = []
      for (const e of document.querySelectorAll('button,a[href],input,textarea,[role=button]')) {
        const b = e.getBoundingClientRect(), n = (e.getAttribute('aria-label') ?? '') + e.textContent + (e.labels?.[0]?.textContent ?? '') + (e.getAttribute('title') ?? ''); if (!b.width) continue
        if (!n.trim()) out.push('tanpa nama: ' + e.outerHTML.slice(0, 80))
        const a = getComputedStyle(e, '::after'), lebih = a.content !== 'none' && a.position === 'absolute' ? -Math.min(0, parseFloat(a.top) || 0) * 2 : 0, luas = e.closest('label')?.getBoundingClientRect().height ?? b.height
        if (Math.max(b.height, luas) + lebih < 43.5 && !e.closest('p,small,.reel,svg,.srcs,.names li small') && !e.matches('.sent,[tabindex="-1"]')) out.push(`tinggi ${Math.round(b.height)}: ${n.trim().slice(0, 40)}`)
      }
      for (const e of document.querySelectorAll('.k-m,.k-f,.k-n,.t-m,.t-f,.t-n')) { if (e.closest('svg') || !e.textContent.trim()) continue; const s = getComputedStyle(e), f = L(rgb(s.color)), b = L(rgb(s.backgroundColor)), k = (Math.max(f, b) + 0.05) / (Math.min(f, b) + 0.05); if (rgb(s.backgroundColor)[3] !== 0 && k < 4.5) out.push(`kontras ${k.toFixed(2)}: ${e.className} ${e.textContent.slice(0, 20)}`) }
      return [...new Set(out)]
    }); R.harus(!r.length, `${o.nama}: ${r.slice(0, 4).join(' | ')}`)
  })),
]

/** Rekam suara sendiri dengan mikrofon palsu, dan mikrofon yang ditolak. */
export const rekam = R => {
  const kebicara = async o => { await o.ke('tes-a1'); await o.p.locator('.fbtn').first().click(); const e = R.pack['a1-tes']; for (let i = 0; i < e.parts.length + e.out.findIndex(x => x.skill === 'sprechen'); i++) await o.p.locator('.frow .fbtn').click() }
  return [
    tugas(R, 'rekam', { permissions: ['microphone'] }, async o => {
      const { p } = o; await kebicara(o); R.harus(/tidak disimpan dan tidak dikirim/.test(await o.teks('.rekam')), 'rekam: penjelasan sebelum izin tidak ada'); await p.getByRole('button', { name: 'Rekam suaraku' }).click(); await p.waitForSelector('.rekam.rekam .henti'); await p.waitForTimeout(1300); await p.locator('.rekam .henti').click(); await p.waitForSelector('.rekam.ada'); await p.getByRole('button', { name: 'Suaraku' }).click(); R.harus(await p.locator('.rekam [aria-pressed=true]').count() === 1, 'rekam: tidak diputar'); await p.waitForFunction(() => !document.querySelector('.rekam [aria-pressed=true]'), undefined, { timeout: 6000 }); await o.lebar()
      const s = JSON.stringify(await p.evaluate(() => ({ ...localStorage }))); R.harus(!/blob:|audio\//.test(s), 'rekam: rekaman ikut tersimpan'); await p.reload(); await p.locator('.sela .fbtn').click(); R.harus(await p.getByRole('button', { name: 'Rekam suaraku' }).count() === 1, 'rekam: rekaman masih ada setelah halaman dimuat ulang')
    }),
    tugas(R, 'rekam ditolak', {}, async o => { const { p } = o; await p.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('ditolak', 'NotAllowedError') } }); await kebicara(o); await p.getByRole('button', { name: 'Rekam suaraku' }).click(); await p.waitForFunction(() => /Izin mikrofon ditolak/.test(document.querySelector('.rekam')?.textContent)); await p.locator('.frow .fbtn').click(); await p.waitForSelector('.verdict') }),
    tugas(R, 'rekam: keluar saat merekam', { permissions: ['microphone'] }, async o => { const { p } = o; await p.addInitScript(() => { const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async x => (window.__s = await asli(x)) }); await kebicara(o); await p.getByRole('button', { name: 'Rekam suaraku' }).click(); await p.waitForSelector('.rekam .henti'); await p.locator('.frow .fbtn').click(); await p.waitForTimeout(200); R.harus(await p.evaluate(() => window.__s.getTracks().every(t => t.readyState === 'ended')), 'rekam: mikrofon masih menyala setelah pindah layar') }),
  ]
}
