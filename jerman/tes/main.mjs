// Robot penguji Baukasten: memainkan setiap soal di setiap unit dan tes, lalu jalur-jalur yang jarang dilewati, dan melaporkan yang bermasalah.
// Pakai: node jerman/tes/main.mjs [http://localhost:5199/jerman/index.html] [bagian ...]
//   a1, b2-3, c1-tes   semua soal unit atau tes itu, dijawab benar
//   salah kunci lompat ...   satu jalur, namanya di jalur.mjs
//   jalur              semua jalur; tanpa bagian = semuanya. Bagian bisa dijalankan bersamaan di beberapa terminal.
// Lingkungan: LAYAR=390x844 untuk ukuran layar lain, TAB=4 untuk halaman yang berjalan bersamaan.
import { PER_RONDE, jamak, sampai, siapkan, simpanan, wajib } from './alat.mjs'
import * as JALUR from './jalur.mjs'
const [base = 'http://localhost:5199/jerman/index.html', ...minta] = process.argv.slice(2), R = await siapkan(base), { pack, bad, hitung, lapor, harus } = R
const isJalur = m => m === 'jalur' || m in JALUR, materi = minta.filter(m => !isJalur(m))
for (const m of materi) if (!Object.keys(pack).some(f => f === m || f.startsWith(m + '-'))) { console.log(`Bagian "${m}" tidak dikenal.`); process.exit(2) }
const berkas = Object.keys(pack).filter(f => (!minta.length || materi.some(m => f === m || f.startsWith(m + '-')))), jalur = Object.keys(JALUR).filter(j => !minta.length || minta.includes('jalur') || minta.includes(j))

// Layar terkecil yang didukung: kalau muat di sini, muat di mana pun. cepat = jeda di aplikasi dipersingkat; lama aslinya diuji di jalur "suara"
const [lebar, tinggi] = (process.env.LAYAR ?? '360x640').split('x').map(Number), KECIL = { viewport: { width: lebar, height: tinggi }, cepat: 8 }
const tes = id => R.bagian(id, async o => {
  const { p } = o, u = pack[id], l = id.slice(0, 2); await o.ke('tes-' + l); await o.ketuk('.fbtn.isi'); await o.tenang()
  for (const q of u.parts) {
    o.at = q.title; for (const [i, x] of q.items.entries()) { hitung.soal++; await o.ketuk(`.qs li:nth-child(${i + 1}) label`, x.a) }
    const ket = await p.evaluate(() => document.querySelector('.asal')?.textContent ?? ''); if (q.src !== 'app') harus({ utuh: /disalin utuh/, ringkas: /dipersingkat dari/, rangkai: /dirangkai/ }[q.asal]?.test(ket) ?? /dipersingkat atau disesuaikan/.test(ket), `${id} ${q.title}: keterangan asal teks tidak cocok (${q.asal}): ${ket}`)
    await o.lebar(); await o.ketuk('.frow .fbtn'); await o.tenang()
  }
  for (const _ of u.out) { await o.lebar(); await o.ketuk('.frow .fbtn'); await o.tenang() }
  harus((await o.teks('.verdict .big')).startsWith('100'), `${id}: nilai ${await o.teks('.verdict .big')}, harusnya 100`); harus(!(await o.simpan('baukasten.sesi'))?.['tes-' + l], `${id}: tes yang sudah selesai masih tersimpan sebagai belum selesai`)
  const s = await o.simpan(); harus(l === 'c2' ? s.buka === 'c2' : s.buka !== l && /sekarang terbuka/.test(await o.teks('.naik')), `${id}: lulus tes level tidak membuka level berikutnya`)
}, { ...KECIL, simpanan: sampai(id.slice(0, 2) + '-1') })

// Satu unit dibagi tiga tugas yang berjalan bersamaan
const BAGIAN = [['kenal', 'artikel', 'jamak', 'fehler'], ['satz', 'werk', 'regel', 'gespraech'], ['endung', 'hoeren', 'lesen', 'schreiben', 'tes']]
const unit = (id, bagian) => R.bagian(id, async o => {
  const { p } = o, u = pack[id]; let gagal = 0
  const main = async (g, fn) => { if (gagal > 2 || !bagian.includes(g)) return; try { await o.lagi(`${id}-${g}`); await fn(); await o.lebar(); if (g !== 'regel') await o.ada('.feier') } catch (e) { gagal++; lapor(`${id} ${g}: ${String(e.message).split('\n')[0]} [${String(e.stack).match(/(\w+\.mjs:\d+)/g)?.[0]}]`) } }
  await main('kenal', async () => { const x = await R.kenal(o, u); harus(x.kartu === 16 && x.cek === 16, `${id} kenal: ${x.kartu} kartu, ${x.cek} cek`) })
  if (bagian.includes('kenal')) { await o.ke(`${id}-kata`); await o.ada('.ktg-b'); await o.pas('16 kata'); await o.ketuk('.ktg-b', 3); await o.ke(id); await o.ada('.works'); await o.lebar() }
  for (const g of Object.keys(PER_RONDE).filter(g => bagian.includes(g))) {
    const kolam = g === 'artikel' ? u.words : g === 'jamak' ? u.words.filter(jamak) : u[g], n = Math.min(kolam.length, PER_RONDE[g]), muncul = new Set()
    if (g === 'jamak' && kolam.length < 4) { await o.ke(`${id}-jamak`); await o.ada('.ask p'); harus(/tidak ada di gedung ini/.test(await o.teks('.ask')), `${id} jamak: harusnya tidak ditawarkan`); continue }
    // Ulangi sampai seluruh kolam keluar: soal yang belum pernah muncul harus didahulukan
    for (let r = 0; r < Math.ceil(kolam.length / n); r++) await main(g, async () => { const d = await R.ronde(o, { unit: id }); harus(d.length === n, `${id} ${g}: ${d.length} soal, harusnya ${n}`); d.forEach(x => muncul.add(x.x)) })
    if (!gagal) harus(muncul.size === kolam.length, `${id} ${g}: baru ${muncul.size} dari ${kolam.length} soal yang keluar`)
  }
  await main('regel', async () => { const n = await R.regel(o, u); harus(n > u.rule.say.length, `${id} aturan: hanya ${n} halaman`); await o.ada('.works') })
  await main('gespraech', async () => { await R.ngobrol(o, u); await o.foot() })
  await main('lesen', async () => { await o.foot(); for (const q of u.lesen.qs) { hitung.soal++; await o.ketuk(...(q.ev < 0 ? ['.q .none'] : ['.sent', q.ev])); await o.foot(); await o.kaki('fit'); await o.foot() } await o.foot() })
  await main('schreiben', async () => { await p.fill('#tulis', 'Das ist ein kleiner Test von mir.'); await o.foot(); for (const x of await p.locator('.diary .tugas input').all()) await x.check(); await o.foot() })
  // Semua langkahnya selesai, jadi tesnya terbuka; lulus membuka gedung berikutnya, dan gedung kedelapan membuka level berikutnya
  await main('tes', async () => {
    const d = await R.tesLompat(o, [id]); harus(d.length === 10, `${id} tes: ${d.length} soal, harusnya 10`); harus(/^Lolos!/.test(await o.teks('.ptp-kartu')), `${id} tes: semua benar tetapi tidak lolos`)
    const s = await o.simpan(), l = id.slice(0, 2); harus(s.lolos[id] === 1, `${id} tes: lolosnya tidak tercatat`); if (id[3] === '8' && l !== 'c2') harus(s.buka !== l, `${id} tes: level berikutnya tidak terbuka`)
    if (id !== 'c2-8') harus(/sekarang terbuka/.test(await o.teks('.ptp-kartu')), `${id} tes: tidak disebut apa yang terbuka`)
  })
}, { ...KECIL, simpanan: bagian.includes('tes') ? sampai(id, wajib(pack[id])) : simpanan() })
const q = [...jalur.flatMap(j => JALUR[j](R)), ...berkas.flatMap(id => (id.endsWith('tes') ? [() => tes(id)] : BAGIAN.map(b => () => unit(id, b))))]
await Promise.all(Array.from({ length: +(process.env.TAB ?? 8) }, async () => { for (let j; (j = q.shift());) await j() })); await R.tutup()
console.log(`${berkas.length} berkas, ${jalur.length} jalur, ${hitung.soal} soal dimainkan, ${hitung.periksa} pemeriksaan, ${bad.length} masalah`); bad.slice(0, 60).forEach(x => console.log('  ' + x.slice(0, 260))); process.exit(bad.length ? 1 : 0)
