// Robot penguji Baukasten: memainkan setiap soal di setiap unit dan tes, lalu jalur-jalur yang jarang dilewati, dan melaporkan yang bermasalah.
// Pakai: node jerman/tes/main.mjs [http://localhost:5199/jerman/index.html] [bagian ...]
//   a1, b2-3, c1-tes   semua soal unit atau tes itu, dijawab benar
//   salah perbaiki kolam ngobrol keliling cari habis lanjut gagal papan rekam   satu jalur (lihat jalur.mjs)
//   jalur              semua jalur; tanpa bagian = semuanya. Bagian bisa dijalankan bersamaan di beberapa terminal.
import { PER_RONDE, jamak, siapkan, strip } from './alat.mjs'
import * as JALUR from './jalur.mjs'
const [base = 'http://localhost:5199/jerman/index.html', ...minta] = process.argv.slice(2), R = await siapkan(base), { pack, bad, hitung, lapor, harus } = R
const isJalur = m => m === 'jalur' || m in JALUR, materi = minta.filter(m => !isJalur(m))
for (const m of materi) if (!Object.keys(pack).some(f => f === m || f.startsWith(m + '-'))) { console.log(`Bagian "${m}" tidak dikenal.`); process.exit(2) }
const berkas = Object.keys(pack).filter(f => (!minta.length || materi.some(m => f === m || f.startsWith(m + '-')))), jalur = Object.keys(JALUR).filter(j => !minta.length || minta.includes('jalur') || minta.includes(j))

// Layar terkecil yang didukung: kalau muat di sini, muat di mana pun
const KECIL = { viewport: { width: 360, height: 640 } }
const tes = id => R.bagian(id, async o => {
  const { p } = o, u = pack[id], l = id.slice(0, 2); await o.ke('tes-' + l); await p.locator('.fbtn').first().click()
  for (const q of u.parts) {
    o.at = q.title; for (const [i, x] of q.items.entries()) { hitung.soal++; await p.locator('.qs li').nth(i).locator('label').nth(x.a).click() }
    const ket = await p.locator('.asal').textContent({ timeout: 300 }).catch(() => ''); if (q.src !== 'app') harus({ utuh: /disalin utuh/, ringkas: /dipersingkat dari/, rangkai: /dirangkai/ }[q.asal]?.test(ket) ?? /dipersingkat atau disesuaikan/.test(ket), `${id} ${q.title}: keterangan asal teks tidak cocok (${q.asal}): ${ket}`)
    await o.lebar(); await p.locator('.frow .fbtn').click()
  }
  for (const _ of u.out) { await o.lebar(); await p.locator('.frow .fbtn').click() }
  const n = await o.teks('.verdict .big'); harus(n.startsWith('100'), `${id}: nilai ${n}, harusnya 100`); harus(!(await o.simpan('baukasten.sesi'))?.['tes-' + l], `${id}: tes yang sudah selesai masih tersimpan sebagai belum selesai`)
}, KECIL)
// Satu unit dibagi tiga tugas yang berjalan bersamaan
const BAGIAN = [['artikel', 'jamak', 'fehler'], ['satz', 'werk', 'regel', 'gespraech'], ['endung', 'hoeren', 'lesen', 'schreiben']]
const unit = (id, bagian) => R.bagian(id, async o => {
  const { p } = o, u = pack[id]; let gagal = 0
  const main = async (g, fn) => { if (gagal > 2 || !bagian.includes(g)) return; try { await o.ke(`${id}-${g}`); await fn(); await o.lebar(); if (g !== 'regel') await p.waitForSelector('.feier', { timeout: 1500 }) } catch (e) { gagal++; lapor(`${id} ${g}: ${String(e.message).split('\n')[0]}`) } }
  if (bagian === BAGIAN[0]) { await o.ke(id); await p.locator('.names button').nth(3).click(); await p.waitForSelector('.card h2'); await o.lebar() }
  for (const g of Object.keys(PER_RONDE).filter(g => bagian.includes(g))) {
    const kolam = g === 'artikel' ? u.words : g === 'jamak' ? u.words.filter(jamak) : u[g], n = Math.min(kolam.length, PER_RONDE[g]), muncul = new Set()
    if (g === 'jamak' && kolam.length < 4) { await o.ke(`${id}-jamak`); harus(/tidak ada di gedung ini/.test(await o.teks('.ask')), `${id} jamak: harusnya tidak ditawarkan`); continue }
    // Ulangi sampai seluruh kolam keluar: soal yang belum pernah muncul harus didahulukan
    for (let r = 0; r < Math.ceil(kolam.length / n); r++) await main(g, async () => { await p.goto('about:blank'); await o.ke(`${id}-${g}`); const d = await R.ronde(o, { unit: id }); harus(d.length === n, `${id} ${g}: ${d.length} soal, harusnya ${n}`); d.forEach(x => muncul.add(x.x)) })
    if (!gagal) harus(muncul.size === kolam.length, `${id} ${g}: baru ${muncul.size} dari ${kolam.length} soal yang keluar`)
  }
  await main('regel', async () => { await o.foot(); await p.waitForSelector('.works') })
  await main('gespraech', async () => { for (const t of u.gespraech.turns) { hitung.soal++; if (t.who === 'du') { await p.waitForSelector('.want'); await o.terlihat('ngobrol') } if (t.who !== 'du') await o.foot(); else if (t.pick) await p.locator('.reply', { hasText: t.de }).first().click(); else { await o.lay(strip(t.de).split(/\s+/)); await o.foot(); await p.waitForSelector('.foot.fit'); await o.foot() } } await o.obrolan(); await o.foot() })
  await main('lesen', async () => { await o.foot(); for (const q of u.lesen.qs) { hitung.soal++; if (q.ev < 0) await p.locator('.q .none').click(); else await p.locator('.sent').nth(q.ev).click({ position: { x: 6, y: 8 } }); await o.foot(); await o.foot() } await o.foot() })
  await main('schreiben', async () => { await p.fill('#tulis', 'Das ist ein kleiner Test von mir.'); await o.foot(); for (const x of await p.locator('.diary input').all()) await x.check(); await o.foot() })
}, KECIL)
const q = [...jalur.flatMap(j => JALUR[j](R)), ...berkas.flatMap(id => (id.endsWith('tes') ? [() => tes(id)] : BAGIAN.map(b => () => unit(id, b))))]
await Promise.all(Array.from({ length: +(process.env.TAB ?? 8) }, async () => { for (let j; (j = q.shift());) await j() })); await R.b.close()
console.log(`${berkas.length} berkas, ${jalur.length} jalur, ${hitung.soal} soal dimainkan, ${hitung.periksa} pemeriksaan, ${bad.length} masalah`); bad.slice(0, 40).forEach(x => console.log('  ' + x.slice(0, 260))); process.exit(bad.length ? 1 : 0)
