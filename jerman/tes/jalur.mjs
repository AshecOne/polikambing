// Jalur yang jarang dilewati. Tiap ekspor = satu bagian: menerima perkakas, mengembalikan daftar pekerjaan yang boleh berjalan bersamaan.
import { HARI, LEVEL, PER_RONDE, balok, full, jamak, kalimatEndung, kalimatFehler, kalimatSatz, langkahOf, polos, sampai, simpanan, strip, tidur, wajib } from './alat.mjs'
/** Jeda di aplikasi dipersingkat delapan kali, kecuali di jalur yang menguji lamanya. */
const tugas = (R, nama, opsi, fn) => () => R.bagian(nama, fn, { cepat: 8, ...opsi })
const BATAS = 10, HP = { viewport: { width: 360, height: 640 } }, HASIL = '.meja > .ask h1', BARU = { simpanan: null }, satu = a => Object.fromEntries(a.map(x => [x, 1]))
const gedung = (l, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${l}-${a + i}`)

/* ================= alur belajar ================= */
/** Salah dua kali di soal pertama tiap permainan: petunjuk, jawaban, lalu soal itu muncul lagi dan ronde tetap bisa selesai. */
export const salah = R => ['a1-4', 'a2-7', 'b1-3', 'b2-5', 'c1-6', 'c2-8'].map(id => tugas(R, `salah ${id}`, {}, async o => {
  const u = R.pack[id], nilai = n => `${Math.round(100 * (1 - 1 / n))}% tepat di percobaan pertama`
  for (const g of Object.keys(PER_RONDE)) {
    if (!langkahOf(u).includes(g)) continue
    await o.lagi(`${id}-${g}`); const d = await R.ronde(o, { unit: id, salah: n => n === 0 }), n = Math.min(PER_RONDE[g], g === 'artikel' ? 16 : g === 'jamak' ? u.words.filter(jamak).length : u[g].length), i = d.findIndex(x => x.lagi)
    R.harus(d.length === n + 1 && d.filter(x => x.lagi).length === 1 && d[i]?.x === d[0].x && i === Math.min(3, n - 1) + 1, `${o.nama} ${g}: soal yang meleset tidak muncul lagi sekali setelah tiga soal lain (posisi ${i})`)
    R.harus((await o.teks('.end .note')).includes(nilai(n)), `${o.nama} ${g}: nilai penutup bukan "${nilai(n)}": ${await o.teks('.end .note')}`)
    if (g === 'artikel') { R.harus((await o.teks('.end .note')).includes('16 balok baru dicat'), `${o.nama}: jumlah balok baru keliru`); R.harus((await o.simpan()).bricks[`${id}/${d[0].x.de}`]?.b === 1, `${o.nama}: kata yang dijawab benar di kesempatan kedua belum tercat`) }
  }
  // Kenalan kata: yang meleset ditanya sekali lagi di cek yang sama, tanpa nilai
  await o.lagi(`${id}-kenal`); const k = await R.kenal(o, u, n => n === 0 || n === 7); R.harus(k.cek === 18, `${o.nama} kenal: ${k.cek} cek, harusnya 18`)
  // Ngobrol: balasan yang keliru ditolak dengan alasannya, susunan yang keliru ditunjukkan benarnya
  await o.lagi(`${id}-gespraech`); const T = u.gespraech.turns; let a = 0, b = 0
  for (const [i, t] of T.entries()) {
    if (t.who !== 'du') { await o.p.waitForFunction(n => document.querySelectorAll('.log .line:not(.nanti)').length === n && !document.querySelector('.foot .btn').disabled, i + 1); await o.foot(); continue }
    await o.ada('.want'); if (t.pick) { if (!a++) { await o.ketuk('.reply', { teks: t.pick[0].de }); R.harus((await o.teks('.foot .note')).includes(t.pick[0].why) && await o.jumlah('.reply[disabled]') === 1, `${o.nama} ngobrol: alasan balasan keliru tidak tampil`); await o.pas(`ngobrol giliran ${i} setelah meleset`) } await o.ketuk('.reply', { teks: t.de }); continue }
    const w = strip(t.de).split(/\s+/); if (w.length > 2 && !b++) { for (const f of ['miss', 'shown']) { const n = await o.jumlah('.rail button'); for (let j = 0; j < n; j++) await o.ketuk('.rail button'); await o.lay([...w].reverse()); await o.foot(); await o.kaki(f) } R.harus((await o.teks('.foot .note')).includes(t.de), `${o.nama} ngobrol: kalimat benar tidak ditunjukkan`) } else { await o.lay(w); await o.foot(); await o.kaki('fit') }
    await o.foot()
  }
  const milikku = T.filter(t => t.who === 'du').length, kena = milikku - (a > 0) - (b > 0); await o.p.waitForFunction(() => /langsung pas/.test(document.querySelector('.foot').textContent)); R.harus((await o.teks('.foot .note')).includes(`${kena} dari ${milikku} balasan`), `${o.nama} ngobrol: hitungan penutup keliru`); await o.foot(); await o.ada('.feier'); R.harus((await o.teks('.end .note')).includes(`${Math.round(100 * kena / milikku)}%`), `${o.nama} ngobrol: nilai penutup keliru`)
  // Baca teks: dua kali menunjuk kalimat yang salah
  await o.lagi(`${id}-lesen`); await o.foot(); const L = u.lesen
  for (const [i, q] of L.qs.entries()) {
    if (!i) for (const f of ['miss', 'shown']) { if (q.ev < 0) await o.ketuk('.sent'); else await o.ketuk('.q .none'); await o.foot(); await o.kaki(f) } else { await o.ketuk(...(q.ev < 0 ? ['.q .none'] : ['.sent', q.ev])); await o.foot(); await o.kaki('fit') }
    if (!i) R.harus((await o.teks('.foot .note')).includes(q.why), `${o.nama} bacaan: alasannya tidak tampil`); await o.foot()
  }
  R.harus((await o.teks('.foot .note')).includes(`${L.qs.length - 1} dari ${L.qs.length}`), `${o.nama} bacaan: hitungan keliru`)
}))

/** Aturan kunci (lib/jalur.ts): apa yang terbuka, apa yang membukanya, dan bahwa yang terkunci tetap bisa dilihat. */
export const kunci = R => {
  const keadaan = o => o.p.evaluate(() => [...document.querySelectorAll('.works > li')].map(e => e.className.replace('hs-', ''))), buka = async (o, id) => { await o.lagi(id); await o.ada('.works > li') }
  const terkunci = async (o, id) => { await buka(o, id); return (await keadaan(o)).every(x => x === 'kunci') && await o.jumlah('.hs-gerbang') === 1 }
  return [
    // Dari pengguna yang benar-benar baru sampai gedung kedua, hanya dengan menekan tombol yang ditawarkan
    tugas(R, 'pengguna baru', { ...HP, ...BARU }, async o => {
      const { p } = o, u = R.pack['a1-1'], L = langkahOf(u); await o.ke(''); await o.ada('.awl h1'); R.harus(/Sudah pernah belajar/.test(await o.teks('.awl h1')) && await o.jumlah('.awl .btn') === 2 && !await o.jumlah('.nav'), 'baru: tidak ditanya dulu'); await o.pas('pertanyaan pertama')
      await o.lagi('a1'); R.harus(await o.jumlah('.awl h1') === 1, 'baru: lewat alamat level pun harus ditanya dulu')
      await o.ketuk('.awl .btn'); await o.ada('.kn-tiga'); R.harus(p.url().endsWith('#a1-1-kenal'), 'baru: mulai dari nol tidak langsung ke kata pertama'); await o.pas('arti warna'); await o.ketuk('.kn-kaki .btn')
      for (const [i, g] of L.entries()) {
        if (g === 'schreiben') break
        if (g !== 'kenal') {
          // Gedungnya: yang sudah selesai, satu yang sekarang, sisanya terkunci. Tes dan tulisan tambahan menunggu semuanya
          await buka(o, 'a1-1'); const k = await keadaan(o), harap = [...wajib(u).map((_, j) => (j < i ? 'selesai' : j === i ? 'kini' : 'kunci')), 'kunci', 'kunci']; R.harus(k.join() === harap.join(), `baru, sebelum ${g}: keadaan langkah ${k}`)
          const nanti = wajib(u)[i + 1]; if (nanti) { await o.lagi(`a1-1-${nanti}`); await o.ada('.works'); R.harus(!await o.jumlah('.meja,.ttr'), `baru: ${nanti} terbuka lewat alamat padahal ${g} belum selesai`) }
          await buka(o, 'a1-1'); await o.ketuk('.hs-bar .btn')
          if (g !== 'regel') { await o.ada('.ttr'); await o.ketuk('.ttr-kaki .btn', -1) }
        }
        if (g === 'kenal') await R.kenal(o, u); else if (g === 'regel') await R.regel(o, u); else if (g === 'gespraech') { await R.ngobrol(o, u); await o.foot() } else if (g === 'lesen') { await o.foot(); for (const q of u.lesen.qs) { await o.ketuk(...(q.ev < 0 ? ['.q .none'] : ['.sent', q.ev])); await o.foot(); await o.foot() } await o.foot() } else await R.ronde(o, { unit: 'a1-1' })
        await o.ada(g === 'regel' ? '.works' : '.feier'); if (g !== 'regel') { const t = await o.teks('.ptp-aksi .btn'), w = wajib(u)[i + 1]; R.harus(w ? t.startsWith('Lanjut: ') : t === 'Ambil tes gedung', `baru, sesudah ${g}: tombolnya "${t}"`) }
        R.harus((await o.simpan()).done['a1-1'][g] !== undefined, `baru: ${g} tidak tercatat selesai`)
      }
      R.harus(await terkunci(o, 'a1-2'), 'baru: gedung kedua terbuka sebelum tesnya lulus'); await o.lagi('a1-1-tes'); await R.tesLompat(o, ['a1-1']); R.harus(/^Lolos!.*sekarang terbuka/.test(await o.teks('.ptp-kartu')), 'baru: lulus tes gedung tidak membuka gedung kedua')
      await o.ketuk('.ptp-aksi .btn'); await o.ada('.works'); const k = await keadaan(o); R.harus(p.url().endsWith('#a1-2') && k[0] === 'kini' && k.slice(1).every(x => x === 'kunci'), `baru: gedung kedua ${k}`); R.harus(await terkunci(o, 'a1-3'), 'baru: gedung ketiga ikut terbuka')
      await o.lagi(''); await o.ada('.now h1'); R.harus(!await o.jumlah('.awl'), 'baru: masih ditanya setelah mulai')
    }),
    ...[[8, true], [7, false]].map(([benar, lulus]) => tugas(R, `tes gedung ${benar} dari 10`, { ...HP, simpanan: sampai('a1-1', wajib(R.pack['a1-1'])) }, async o => {
      const u = R.pack['a1-1']; await o.ke('a1-1'); await o.ada('.works'); R.harus((await o.teks('.hs-bar .btn')) === 'Mulai tes', 'tes gedung: tidak ditawarkan setelah semua langkah'); R.harus((await keadaan(o)).at(-1) === 'selesai' || (await keadaan(o)).at(-1) === 'buka', 'tes gedung: Tulis sendiri belum terbuka')
      await o.ketuk('.hs-bar .btn'); const d = await R.tesLompat(o, ['a1-1'], n => n >= 10 - benar); R.harus(d.length === 10 && ['kata', 'artikel', 'bentuk', 'susun', 'dengar'].every(j => d.filter(x => x.j === j).length === 2), `tes gedung: susunannya ${d.map(x => x.j)}`)
      const s = await o.simpan(); R.harus((s.lolos['a1-1'] === 1) === lulus, `tes gedung: ${benar} dari 10 harusnya ${lulus ? 'lulus' : 'belum lulus'}`)
      if (lulus) return void R.harus(!await terkunci(o, 'a1-2'), 'tes gedung: gedung berikutnya masih terkunci')
      R.harus(/Sedikit lagi.*7 dari 10 soal tepat\. Lulus mulai 8/.test(await o.teks('.lp-belum')) && await o.jumlah('.lp-ulang a') > 0, 'tes gedung: hasil yang belum lulus tidak menjelaskan apa yang diulang'); await o.pas('tes gedung belum lulus')
      await o.ketuk('.hlm-buka'); await o.ada('.hlm[open]'); R.harus(await o.jumlah('.hlm .lp-salah li') === 3, 'tes gedung: daftar yang meleset tidak lengkap'); await o.p.keyboard.press('Escape'); await o.p.waitForFunction(() => !document.querySelector('.hlm'))
      await o.ketuk('.kn-kaki .btn', -1); await R.tesLompat(o, ['a1-1']); R.harus((await o.simpan()).lolos['a1-1'] === 1, 'tes gedung: percobaan kedua tidak tercatat'); void u
    })),
    // Gedung kedelapan lulus, tetapi gedung ketiga belum: levelnya belum terbuka dan diarahkan ke yang ketinggalan
    tugas(R, 'delapan gedung', { simpanan: sampai('a1-8', wajib(R.pack['a1-8']), { lolos: satu(['a1-1', 'a1-2', 'a1-4', 'a1-5', 'a1-6', 'a1-7']) }) }, async o => {
      await o.ke('a1-8-tes'); await R.tesLompat(o, ['a1-8']); let s = await o.simpan(); R.harus(s.lolos['a1-8'] === 1 && s.buka === 'a1', 'delapan gedung: A2 terbuka padahal gedung ketiga belum lolos'); await o.ketuk('.ptp-aksi .btn'); await o.ada('.works'); R.harus(o.p.url().endsWith('#a1-3'), 'delapan gedung: tidak diarahkan ke gedung yang ketinggalan')
      await o.lagi('lompat-a1-4'); await o.p.waitForSelector('.works, .meja', { timeout: 8000 }); R.harus(await o.jumlah('.works') > 0, 'delapan gedung: tes lompat ke gedung yang sudah lolos tetap dibuka')
      await o.p.evaluate(d => { const s = JSON.parse(localStorage.getItem('baukasten.v1')); s.done['a1-3'] = d; localStorage.setItem('baukasten.v1', JSON.stringify(s)) }, satu(wajib(R.pack['a1-3']))); await o.p.reload(); await o.lagi('a1-3-tes'); await R.tesLompat(o, ['a1-3']); s = await o.simpan(); R.harus(s.buka === 'a2' && /A2 ikut terbuka/.test(await o.teks('.ptp-kartu')), 'delapan gedung: A2 tidak terbuka setelah semuanya lolos'); R.harus(!await terkunci(o, 'a2-1'), 'delapan gedung: gedung pertama A2 masih terkunci')
    }),
    // Tes level: 60% membuka level berikutnya, satu soal di bawahnya tidak
    ...['a1', 'b2'].flatMap(l => [0, 1].map(kurang => tugas(R, `tes level ${l} ${kurang ? 'di bawah' : 'tepat'} 60%`, { simpanan: sampai(`${l}-1`) }, async o => {
      const e = R.pack[`${l}-tes`], naik = LEVEL[LEVEL.indexOf(l) + 1], n = e.parts.reduce((a, q) => a + q.items.length, 0); let sisa = Math.ceil(n * 0.6) - kurang; await o.ke(`tes-${l}`); await o.ketuk('.fbtn.isi'); await o.tenang()
      for (const q of e.parts) { for (const [i, x] of q.items.entries()) if (sisa-- > 0) await o.ketuk(`.qs li:nth-child(${i + 1}) label`, x.a); await o.ketuk('.frow .fbtn'); await o.tenang() } for (const _ of e.out) { await o.ketuk('.frow .fbtn'); await o.tenang() }
      const s = await o.simpan(); R.harus((s.buka === naik) === !kurang && /Belum lulus/.test(await o.teks('.stamp')) === !!kurang, `${o.nama}: buka ${s.buka}, "${await o.teks('.stamp b')}"`); if (kurang) return
      await o.ketuk('.frow .fbtn'); await o.ada('.street'); R.harus(o.p.url().endsWith('#' + naik), `${o.nama}: tidak diantar ke ${naik}`); R.harus(!await terkunci(o, `${naik}-1`) && !await terkunci(o, `${l}-7`) && await terkunci(o, `${naik}-2`), `${o.nama}: yang terbuka keliru`)
    }))),
    // Yang terkunci tetap bisa dilihat, dan selalu ada jalan untuk membukanya
    tugas(R, 'melihat yang terkunci', { ...HP, simpanan: sampai('a1-1') }, async o => {
      const ada = async (h, s, isi, apa) => { await o.lagi(h); await o.ada(s); const t = await o.teks(s); R.harus(isi.test(t), `terkunci #${h}: ${apa}: "${t.slice(0, 90)}"`) }
      await ada('a1-5', '.hs-gerbang', /masih terkunci/, 'tidak dijelaskan'); R.harus((await o.teks('.hs-bar .btn')) === 'Tes untuk lompat ke sini' && (await keadaan(o)).every(x => x === 'kunci'), 'terkunci: gedung kelima tidak menawarkan tes lompat')
      await o.ketuk('.works .hs-isi', 3); await o.ada('.knc[open]'); R.harus(/masih terkunci/.test(await o.teks('.knc')), 'terkunci: langkahnya tidak menjelaskan'); await o.p.keyboard.press('Escape'); await o.p.waitForFunction(() => !document.querySelector('.knc')); R.harus(await o.jumlah('.works') > 0, 'terkunci: Escape malah meninggalkan gedung')
      await ada('a1-5-kata', '.ktg-isi', new RegExp(R.pack['a1-5'].words[0].de), 'katanya tidak bisa dilihat'); R.harus(await o.jumlah('.ktg-b') === 16, 'terkunci: 16 kata tidak lengkap')
      for (const h of ['a1-5-satz', 'a1-5-kenal', 'a1-5-tes', 'a1-1-tes', 'lompat-b1-3', 'lompat-a1-1']) { await o.lagi(h); await o.ada('.works'); R.harus(!await o.jumlah('.meja'), `terkunci: #${h} terbuka lewat alamat`) }
      await ada('a2', '.now', /A2 masih terkunci\..*Tes A1/, 'level berikutnya'); await ada('b1', '.now', /B1 masih terkunci\..*Cek levelku/, 'dua level di atas'); R.harus((await o.simpan()).level === 'a1', 'terkunci: level yang hanya dilihat tersimpan sebagai tempat belajar')
      await ada('tes-b1', '.now', /B1 masih terkunci/, 'tes level'); await ada('campur-b1', '.grb', /B1 masih terkunci/, 'campuran'); await ada('b1-2', '.hs-gerbang', /B1 masih terkunci/, 'gedung di level lain')
      await o.lagi('a1'); await o.ada('.now h1'); for (let i = 0; i < 4; i++) await o.ketuk('.pnh.kanan'); R.harus(/Masih terkunci\..*Kenalan|Masih terkunci\./.test(await o.teks('.now')) && /Ambil tesnya/.test(await o.teks('.now')), 'terkunci: beranda tidak menjelaskan gedung kelima'); await o.pas('beranda, gedung terkunci'); await o.ketuk('.now a.quiet'); await o.ada('.hs-gerbang')
      await o.lagi('tes'); await o.ketuk('.dts button', 2); await o.ada('.knc[open]'); await o.ketuk('.knc .btn'); await o.ada('.cr-pilih')
      await o.lagi('main'); await o.ketuk('.plv button', 3); await o.ada('.grb'); await o.ketuk('.grb .btn.alt'); await o.ada('.mn-daftar'); await o.ketuk('.mn-daftar .kunci'); await o.ada('.knc[open]')
    }),
    // Langkah di gedung yang sama: ketuk yang masih terkunci, lembarnya menyebut apa yang harus selesai dulu
    tugas(R, 'langkah terkunci', { ...HP, simpanan: sampai('a2-3', ['kenal', 'artikel']) }, async o => {
      await buka(o, 'a2-3'); R.harus((await keadaan(o)).slice(0, 4).join() === 'selesai,selesai,kini,kunci', `langkah: ${await keadaan(o)}`); await o.ketuk('.works .hs-isi', 4); await o.ada('.knc[open]'); R.harus(/Terbuka setelah “Aturannya” selesai/.test(await o.teks('.knc')), `langkah: ${await o.teks('.knc')}`); await o.ketuk('.knc .btn'); await o.ada('.rg')
      await buka(o, 'a2-3'); await o.ketuk('.works .hs-isi', 1); await o.ada('.pots, .picks')   // yang sudah selesai boleh diulang
    }),
    // Yang pernah dikerjakan tidak pernah terkunci lagi, walaupun levelnya sendiri terkunci
    tugas(R, 'pernah dikerjakan', { simpanan: simpanan({ buka: 'a1', lolos: {}, done: { 'b1-4': { artikel: 0.9, satz: 1 } }, bricks: { 'a2-6/x': balok(1, 3) } }) }, async o => {
      await buka(o, 'b1-4'); const k = await keadaan(o), L = langkahOf(R.pack['b1-4']); R.harus(k[L.indexOf('kenal')] === 'selesai' && k[L.indexOf('artikel')] === 'selesai' && k[L.indexOf('satz')] === 'selesai' && k[L.indexOf('regel')] === 'kini' && k[L.indexOf('endung')] === 'kunci', `pernah: keadaan B1 gedung 4 ${k}`)
      R.harus(!await terkunci(o, 'a2-6'), 'pernah: gedung yang katanya pernah dicat terkunci'); R.harus(await terkunci(o, 'b1-3') && await terkunci(o, 'b1-5') && await terkunci(o, 'a1-2'), 'pernah: tetangganya ikut terbuka'); await o.lagi('b1-4-satz'); await o.ada('.tray')
    }),
    // Simpanan dari versi sebelum ada kunci: yang pernah dikerjakan tetap terbuka, dan tidak satu pun catatan yang hilang
    ...[['balok', { bricks: { 'b1-2/Beruf': { b: 2, due: 0, seen: '' } } }, 'b1'], ['tes level lulus', { exam: { a2: { score: 0.8, at: 1, by: {}, todo: [] } } , done: { 'a2-1': { artikel: 1 } } }, 'b1'], ['tes level gagal', { exam: { a2: { score: 0.5, at: 1, by: {}, todo: [] } }, done: { 'a2-1': { artikel: 1 } } }, 'a2'], ['tes penempatan', { mulai: { l: 'b2', at: 1, n: 20 } }, 'b2'], ['gedung tuntas', { done: { 'a1-1': satu(['artikel', 'regel', 'satz', 'endung', 'hoeren', 'werk', 'fehler', 'gespraech', 'lesen']) } }, 'a1']].map(([apa, x, harap]) => tugas(R, `versi lama, ${apa}`, { simpanan: { v: 1, bricks: {}, done: {}, exam: {}, notes: { 'a1-1': 'Hallo' }, last: null, level: 'a1', mute: true, quiet: false, slow: false, ...x } }, async o => {
      await o.ke(''); await o.ada('.now h1'); R.harus(!await o.jumlah('.awl'), `${o.nama}: ditanya seperti pengguna baru`); for (const l of LEVEL) { const i = LEVEL.indexOf(l), j = LEVEL.indexOf(harap); await o.lagi(`${l}-1`); await o.ada('.works'); R.harus((await o.jumlah('.hs-gerbang') === 0) === (i <= j), `${o.nama}: ${l} gedung 1 ${i <= j ? 'terkunci' : 'terbuka'}`) }
      if (apa === 'gedung tuntas') R.harus(!await terkunci(o, 'a1-2') && await terkunci(o, 'a1-3'), `${o.nama}: gedung kedua harusnya terbuka`)
      const s = await o.simpan(); R.harus(s.notes['a1-1'] === 'Hallo' && Object.entries(x).every(([k, v]) => Object.entries(v).every(([a, b]) => JSON.stringify(s[k][a]) === JSON.stringify(b))), `${o.nama}: ada catatan lama yang berubah`)
    })),
    tugas(R, 'versi lama, hanya setelan', { simpanan: { mute: true } }, async o => { await o.ke(''); await o.ada('.awl h1') }),
  ]
}

/** Tes lompat: beberapa gedung sekaligus, sebagian terbukti, berhenti di tengah, dan melompat ke level berikutnya. */
export const lompat = R => [
  tugas(R, 'lompat lulus', { ...HP, simpanan: sampai('a1-2') }, async o => {
    await o.ke('a1-5'); await o.ada('.works'); await o.ketuk('.hs-bar .btn'); const d = await R.tesLompat(o, gedung('a1', 2, 4)); R.harus(d.length === 12 && new Set(d.map(x => x.unit)).size === 3, `lompat: ${d.length} soal dari ${new Set(d.map(x => x.unit)).size} gedung`)
    const s = await o.simpan(); R.harus(gedung('a1', 2, 4).every(u => s.lolos[u] === 2) && !s.lolos['a1-5'] && s.buka === 'a1', `lompat: ${JSON.stringify(s.lolos)}`); await o.p.waitForTimeout(700); await o.ketuk('.ptp-aksi .btn'); await o.ada('.works'); R.harus(o.p.url().endsWith('#a1-5') && !await o.jumlah('.hs-gerbang'), 'lompat: gedung tujuannya masih terkunci')
    await o.lagi('a1-6'); await o.ada('.hs-gerbang'); await o.lagi('a1-3'); await o.ada('.works'); R.harus(!await o.jumlah('.hs-gerbang,.hs-kunci'), 'lompat: gedung yang dilewati harusnya bebas dibuka')
  }),
  tugas(R, 'lompat sebagian', { ...HP, simpanan: sampai('a1-2') }, async o => {
    await o.ke('lompat-a1-5'); const d = await R.tesLompat(o, gedung('a1', 2, 4), n => n < 6); R.harus(d.length === 9, `lompat sebagian: berhenti setelah ${d.length} soal, harusnya 9`); const s = await o.simpan(); R.harus(s.lolos['a1-2'] === 2 && !s.lolos['a1-3'], `lompat sebagian: ${JSON.stringify(s.lolos)}`); R.harus(/Kamu sudah sampai sini/.test(await o.teks('.ptp-kartu')), 'lompat sebagian: hasilnya tidak dijelaskan')
    R.harus(!Object.keys(s.bricks).some(k => /^a1-[34]/.test(k)), 'lompat sebagian: gedung yang belum terbukti ikut mencatat kata, jadi ikut terbuka'); await o.ketuk('.ptp-aksi .btn.alt'); const e = await R.tesLompat(o, gedung('a1', 3, 4)); R.harus(e.length === 12 && !e.some(x => x.unit === 'a1-2') && (await o.simpan()).lolos['a1-4'] === 2, 'lompat sebagian: percobaan kedua masih menanyakan yang sudah lolos')
  }),
  tugas(R, 'lompat gagal', { simpanan: sampai('b1-1') }, async o => {
    const dulu = await (await o.ke('lompat-b1-4'), o.simpan()), d = await R.tesLompat(o, gedung('b1', 1, 3), () => false), s = await o.simpan(); R.harus(d.length === 3 && JSON.stringify([s.lolos, s.bricks, s.buka]) === JSON.stringify([dulu.lolos, dulu.bricks, dulu.buka]), 'lompat gagal: tiga kali meleset harusnya berhenti tanpa mengubah apa pun'); R.harus(/Mulai dari sini dulu/.test(await o.teks('.ptp-kartu')), 'lompat gagal: tidak diberi tempat mulai')
    await o.ketuk('.hlm-buka'); await o.ada('.hlm[open]'); await o.ketuk('.hlm .icon'); await o.p.waitForFunction(() => !document.querySelector('.hlm')); await o.ketuk('.ptp-aksi .btn'); await o.ada('.works'); R.harus(o.p.url().endsWith('#b1-1'), 'lompat gagal: tidak diantar ke gedung pertama')
  }),
  tugas(R, 'lompat ke level berikutnya', { simpanan: sampai('a2-7') }, async o => {
    await o.ke('lompat-b1-1'); const d = await R.tesLompat(o, gedung('a2', 7, 8)); const s = await o.simpan(); R.harus(d.length === 12 && s.buka === 'b1' && /Level B1 ikut terbuka/.test(await o.teks('.ptp-kartu')), `lompat level: ${d.length} soal, buka ${s.buka}`); await o.lagi('b1-1'); await o.ada('.works'); R.harus(!await o.jumlah('.hs-gerbang'), 'lompat level: gedung pertama B1 masih terkunci')
  }),
  tugas(R, 'lompat terpotong', { ...HP, simpanan: sampai('c1-3') }, async o => {
    const { p } = o, us = gedung('c1', 3, 5); await o.ke('lompat-c1-6'); await o.ketuk('.kn-kaki .btn', -1); for (let i = 0; i < 4; i++) await (await R.butir(o, us)).benar(); await o.ada('.cari'); const soal = () => p.evaluate(() => document.querySelector('.cari .say-id,.cari .kn-tanya')?.textContent ?? [...document.querySelectorAll('.cari .nest')].map(e => e.textContent).sort().join()), a = await soal()
    await p.reload(); await o.ada('.lp-aturan'); R.harus((await o.teks('.kn-kaki .btn >> nth=1')) === 'Lanjutkan', `lompat terpotong: ${await o.teks('.kn-kaki')}`); await o.ketuk('.kn-kaki .btn', -1); await o.ada('.cari'); R.harus(await soal() === a, 'lompat terpotong: tidak kembali ke soal yang sama')
    R.harus(!(await o.simpan()).lolos['c1-3'], 'lompat terpotong: hasil tercatat sebelum selesai'); await p.reload(); await o.ketuk('.kn-kaki .btn.alt'); await o.ada('.cari'); R.harus(/^1 dari/.test(await o.teks('.mjd em')), 'lompat terpotong: "Dari awal" tidak mulai dari soal pertama')
  }),
  tugas(R, 'lompat tanpa suara', { ...HP, simpanan: sampai('a2-1', wajib(R.pack['a2-1'])) }, async o => {
    await o.ke('a2-1-tes'); await o.ketuk('.kn-kaki .btn', -1); let n = 0, ganti = 0; for (; n < 12 && !await o.jumlah('.feier'); n++) { if (await o.jumlah('.radio')) { ganti++; const no = await o.teks('.mjd em'); await o.ketuk('.radio .quiet'); await o.p.waitForFunction(() => !document.querySelector('.radio')); R.harus((await o.teks('.mjd em')) === no, 'tanpa suara: nomor soalnya berubah') } await (await R.butir(o, ['a2-1'])).benar(); await o.tenang() }
    R.harus(n === 10 && ganti === 1 && (await o.simpan()).lolos['a2-1'] === 1, `tanpa suara: ${n} soal, ${ganti} kali diganti`)
  }),
]

/** Peragaan kambing: diputar sekali sebelum permainan pertama, bisa dibuka lagi tanpa kehilangan jawaban, dan adegannya tidak pernah tersandung. */
export const tutor = R => [
  ...['artikel', 'satz', 'endung', 'hoeren', 'jamak', 'werk', 'fehler', 'gespraech', 'lesen', 'schreiben', 'ingat'].map(g => tugas(R, `peragaan ${g}`, { ...HP, cepat: 1, reducedMotion: 'no-preference', simpanan: simpanan({ tutor: { warna: 1, belajar: 1 }, bricks: { 'a1-1/Name': balok(2, -1) } }) }, async o => {
    const { p } = o, id = g === 'ingat' ? 'perbaiki' : `a1-4-${g}`, sadap = []; p.on('console', m => { if (/Peragaan/.test(m.text())) sadap.push(m.text()) }); await o.ke(id); await o.ada('.ttr .pgg'); await o.pas(`peragaan ${g}`); R.harus(!await o.jumlah('.meja'), `${o.nama}: permainannya sudah jalan di belakang peragaan`)
    await p.waitForFunction(() => document.querySelector('.tgn.ada')); await tidur(8000); R.harus(!sadap.length, `${o.nama}: ${sadap[0]}`); await o.ketuk('.ttr-kaki .btn.alt'); await o.ada('.ttr .pgg')
    // Ditutup dengan silang: kembali, dan belum dihitung sudah dilihat
    await o.ketuk('.ttr-atas .icon'); await p.waitForFunction(() => !document.querySelector('.ttr')); R.harus(!(await o.simpan()).tutor['main:' + g], `${o.nama}: ditutup sebelum mulai, tetapi dicatat sudah dilihat`); await o.lagi(id); await o.ada('.ttr'); await o.ketuk('.ttr-kaki .btn', -1); await o.ada('.meja'); R.harus((await o.simpan()).tutor['main:' + g] === 1, `${o.nama}: tidak dicatat sudah dilihat`)
    // Dibuka lagi di tengah permainan: Escape menutupnya, dan yang sudah dikerjakan tetap ada
    if (g === 'satz') { await o.ketuk('.tray button'); await o.ketuk('.tray button') } if (g === 'ingat') await p.fill('#ingat', 'der N'); await o.ketuk('.tkb'); await o.ada('.ttr'); R.harus((await o.teks('.ttr-kaki .btn >> nth=1')) === 'Lanjut main', `${o.nama}: tombolnya bukan "Lanjut main"`); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.ttr'))
    if (g === 'satz') R.harus(await o.jumlah('.rail button') === 2, `${o.nama}: balok yang sudah dipasang hilang`); if (g === 'ingat') R.harus(await p.inputValue('#ingat') === 'der N', `${o.nama}: ketikan hilang`)
    await o.ketuk('.tkb'); await o.ada('.ttr'); await p.waitForTimeout(150); await p.goBack(); await p.waitForFunction(() => !document.querySelector('.ttr')); R.harus(await o.jumlah('.meja') === 1, `${o.nama}: tombol kembali meninggalkan permainannya`)
    await o.lagi(id); await o.ada('.meja'); R.harus(!await o.jumlah('.ttr'), `${o.nama}: diputar lagi padahal sudah dilihat`)
  })),
  tugas(R, 'arti warna', { ...HP, simpanan: simpanan({ tutor: {} }) }, async o => { await o.ke('b2-3-kenal'); await o.ada('.kn-tiga'); await o.pas('arti warna'); await o.ketuk('.kn-kaki .btn', -1); await o.ada('.kn-kartu'); R.harus((await o.simpan()).tutor.warna === 1, 'arti warna: tidak dicatat'); await o.ketuk('.kn-kaki .btn', -1); await o.ketuk('.tkb'); await o.ada('.kn-tiga'); await o.p.keyboard.press('Escape'); await o.ada('.kn-kartu'); R.harus(await o.jumlah('[aria-label="Kata sebelumnya"]') === 1, 'arti warna: kembali ke kata pertama') }),
]

/* ================= ulangan, kolam, campuran ================= */
/** Ulangan berkala: batas 10, jenis soal menurut kekuatan, jadwal maju dan mundur, dan syarat kokoh. */
export const perbaiki = R => {
  const kata = R.pack['a1-1'].words, benda = kata.filter(jamak), N = Date.now(), lama = [1, 3, 7, 16, 40]
  return [
    tugas(R, 'ulang batas', { ...HP, simpanan: simpanan({ bricks: Object.fromEntries(kata.map((w, i) => [`a1-1/${w.de}`, balok(1 + (i % 3), -1)])) }) }, async o => {
      const { p } = o; await o.ke('ulang'); await o.ada('.ulg-kata'); R.harus(/^16 kata perlu diulang/.test(await o.teks('.hal-utama h1')) && await o.jumlah('.ulg-kata li') === 11 && (await o.teks('.nav em')) === '10', 'ulang: jumlahnya keliru'); await o.lebar(); await o.ketuk('.hal-utama .btn'); await o.ada('.soal')
      const awal = (await o.simpan()).bricks; R.harus(await o.jumlah('.prog i') === BATAS, 'ulang: ronde tidak dibatasi 10 kata')
      const d = await R.ronde(o, { salah: n => n === 1, tutup: HASIL }), B = (await o.simpan()).bricks; R.harus(d.length === BATAS + 1, `ulang: ${d.length} soal, harusnya 11`)
      for (const x of d) { if (x.lagi || x.keliru) continue; const k = `a1-1/${x.x.de}`, a = awal[k], b = B[k]; R.harus(x.g === (a.b < 2 ? 'artikel' : a.b >= 3 && jamak(x.x) ? 'jamak' : 'ingat'), `ulang: ${k} (kekuatan ${a.b}) ditanya sebagai ${x.g}`); R.harus(b.b === a.b + 1 && Math.abs(b.due - Date.now() - lama[b.b - 1] * HARI) < 6e5, `ulang: jadwal ${k} keliru, ${a.b} jadi ${b.b}, ${((b.due - Date.now()) / HARI).toFixed(1)} hari`) }
      // Yang meleset sudah dijawab benar di kesempatan kedua, jadi sisanya hanya yang belum ditanya
      R.harus(/^9 dari 10 benar/.test(await o.teks(HASIL)) && /Masih ada 6 kata lagi/.test(await o.teks('.meja > .ask')), `ulang: penutupnya "${await o.teks('.meja > .ask')}"`); await o.pas('Ulang, hasil'); await o.ketuk('.mx-aksi .btn.alt'); await o.ada('.soal'); R.harus(await o.jumlah('.prog i') === 6, 'ulang: sisanya tidak ditawarkan'); void p
    }),
    tugas(R, 'ulang jadwal', { kini: N, simpanan: simpanan({ bricks: { [`a1-1/${benda[0].de}`]: { b: 1, due: N - 1000, seen: '' } } }) }, async o => {
      const { p, c } = o, k = `a1-1/${benda[0].de}`, baca = async () => (await o.simpan()).bricks[k]
      await o.ke('perbaiki'); await R.ronde(o, { tutup: HASIL }); let b = await baca(); R.harus(b.b === 2, 'jadwal: tidak naik ke 2')
      await c.clock.setSystemTime(N + 2 * HARI); await o.lagi('perbaiki'); await o.ada(HASIL); R.harus(/Tidak ada yang perlu diulang/.test(await o.teks(HASIL)), 'jadwal: sudah ditanya lagi sebelum waktunya'); await o.lagi('ulang'); R.harus(/Semua masih segar/.test(await o.teks('.hal-utama')) && /ditanya sehari lagi|ditanya \d+ (hari|jam) lagi/.test(await o.teks('.hal-utama')), `jadwal: ${await o.teks('.hal-utama')}`)
      for (const [hari, jenis, jadi] of [[4, 'ingat', 3], [12, 'jamak', 4], [40, 'ingat', 5]]) { await c.clock.setSystemTime(N + hari * HARI); await o.lagi('perbaiki'); const d = await R.ronde(o, { tutup: HASIL }); b = await baca(); R.harus(d[0].g === jenis && b.b === jadi, `jadwal hari ${hari}: ${d[0].g}, kekuatan ${b.b}; harusnya ${jenis}, ${jadi}`) }
      // Salah: turun satu tingkat dan langsung jatuh tempo, tetapi catnya tetap ada
      await c.clock.setSystemTime(N + 120 * HARI); await o.lagi('perbaiki'); const s = await R.soal(o); await s.salah(); await s.salah(); await o.foot(); b = await baca(); R.harus(b.b === 4 && b.due <= N + 121 * HARI, `jadwal: setelah salah kekuatannya ${b.b}`)
    }),
    // Simpanan lama tanpa catatan cara: tidak ada cat yang hilang, dan tingkat 3 dianggap sudah pernah ditulis
    tugas(R, 'ulang simpanan lama', { simpanan: { v: 1, bricks: Object.fromEntries(kata.map((w, i) => [`a1-1/${w.de}`, { b: 1 + (i % 5), due: i % 2 ? 0 : N + 9 * HARI, seen: '2026-1-1' }])), done: { 'a1-1': { artikel: 1 } }, exam: { a1: { score: 0.8, at: 1, by: {}, todo: [] } }, notes: { 'a1-1': 'Hallo' }, last: 'a1-1', level: 'a1', mute: true, quiet: false, slow: false } }, async o => {
      await o.ke('a1-1-kata'); await o.ada('.ktg-b'); R.harus(await o.jumlah('.ktg-b:not(.k-raw)') === 16, 'simpanan lama: ada cat yang hilang'); await o.lagi('tes'); R.harus(/Lulus/.test(await o.teks('.dts li')), 'simpanan lama: kelulusan A1 hilang')
      await o.lagi('perbaiki'); for (const s of ['.ttr', '.ttr']) { await tidur(60); if (await o.jumlah(s)) await o.ketuk('.ttr-kaki .btn', -1) }
      await R.ronde(o, { tutup: HASIL, periksa: null, sebelum: async () => { if (await o.jumlah('.ttr')) await o.ketuk('.ttr-kaki .btn', -1) } }); const B = (await o.simpan()).bricks; R.harus(Object.keys(B).length === 16 && Object.values(B).every(x => x.b > 0 && typeof x.due === 'number'), 'simpanan lama: bentuknya rusak setelah ulangan')
      const naik = kata.filter((_, i) => i % 2 && 1 + (i % 5) === 3)[0]; if (naik) R.harus(B[`a1-1/${naik.de}`].b === 4, `simpanan lama: ${naik.de} harusnya kuat`)
    }),
    // Kuat perlu dua cara: hanya lewat der, die, das berhenti di "ingat". Kalimat menguatkan yang tercat, tidak pernah mengecat.
    tugas(R, 'ulang dua cara', { simpanan: simpanan({ bricks: { [`a1-1/${benda[0].de}`]: balok(3, -1, 'a'), [`a1-1/${benda[1].de}`]: balok(3, -1, 'i') } }) }, async o => {
      await o.ke('a1-1-artikel'); await R.ronde(o, { unit: 'a1-1' }); const B = (await o.simpan()).bricks; R.harus(B[`a1-1/${benda[0].de}`].b === 3, 'dua cara: naik padahal baru satu cara'); R.harus(B[`a1-1/${benda[1].de}`].b === 4, 'dua cara: tidak naik padahal sudah dua cara')
      await o.lagi('a1-1'); await o.ada('.brk[role=button]'); await o.p.locator('.brk[role=button]').nth(kata.indexOf(benda[0])).dispatchEvent('click'); R.harus(/tinggal diingat dengan cara lain/.test(await o.teks('.card')), 'dua cara: keterangan di gedung tidak muncul')
    }),
    tugas(R, 'kalimat menguatkan', { simpanan: simpanan({ bricks: { 'a1-3/Zimmer': balok(1, -1), 'a1-3/Küche': balok(3, -1, 'ai') } }) }, async o => {
      for (let i = 0; i < 2; i++) { await o.lagi('a1-3-satz'); await R.ronde(o, { unit: 'a1-3' }) } await tidur(100); const B = (await o.simpan()).bricks
      R.harus(B['a1-3/Zimmer'].b === 2 && B['a1-3/Zimmer'].g.includes('k'), `kalimat: Zimmer ${JSON.stringify(B['a1-3/Zimmer'])}`); R.harus(B['a1-3/Küche'].b === 3 && B['a1-3/Küche'].due < Date.now(), 'kalimat: Küche harusnya tetap kering dan tetap jatuh tempo'); R.harus(Object.keys(B).length === 2, 'kalimat: mengecat balok yang belum pernah dicat')
    }),
  ]
}

/** Kolam soal yang lebih besar dari satu ronde: jumlah tetap, yang baru dan yang meleset didahulukan, urutan mudah ke sulit terjaga. */
export const kolam = R => ['satz', 'endung', 'hoeren', 'werk', 'fehler'].map(g => tugas(R, `kolam ${g}`, {}, async o => {
  const { p } = o, id = 'a1-1', n = PER_RONDE[g], besar = [...R.pack[id][g]]
  for (const u of R.units) if (besar.length < 3 * n && u.level === 'a1' && u.id !== id) besar.push(...u[g].slice(0, 3).filter(x => !besar.some(y => y.id === x.id)))
  const kol = besar.slice(0, 3 * n), palsu = { ...R.pack, [id]: { ...R.pack[id], [g]: kol } }
  await p.route('**/pack/a1.json', r => r.fulfill({ json: Object.fromEntries(Object.entries(palsu).filter(([k]) => k.startsWith('a1'))) }))
  const main = async (f = () => false) => { await o.lagi(`${id}-${g}`); const d = (await R.ronde(o, { salah: f })).filter(x => !x.lagi).map(x => kol.findIndex(y => y.id === x.x.id && (y.de ?? y.text ?? '') === (x.x.de ?? x.x.text ?? ''))); R.harus(d.length === n && new Set(d).size === n && !d.includes(-1), `${o.nama}: ronde berisi ${d}`); if (g === 'satz' || g === 'hoeren') R.harus(d.every((x, i) => !i || x > d[i - 1]), `${o.nama}: urutannya tidak mengikuti materi: ${d}`); return d }
  const a = await main(i => i < 2), b = await main(), c = await main(), meleset = a.slice(0, 2)
  R.harus(meleset.every(x => b.includes(x)), `${o.nama}: soal yang meleset tidak kembali di ronde kedua`); R.harus(b.filter(x => !a.includes(x)).length === n - 2, `${o.nama}: ronde kedua tidak mendahulukan soal baru`)
  R.harus(new Set([...a, ...b, ...c]).size === Math.min(kol.length, 3 * n - 2), `${o.nama}: tiga ronde hanya menampilkan ${new Set([...a, ...b, ...c]).size} dari ${kol.length} soal`)
}))

/** Menu Main: campuran tiap level dan semua level, tiap permainan dari beberapa gedung, dan hanya dari yang sudah pernah dicoba. */
export const campur = R => [
  ...LEVEL.map(l => tugas(R, `campur ${l}`, HP, async o => {
    await o.ke(`campur-${l}`); const d = await R.ronde(o, { tutup: HASIL, salah: n => n === 2 }); R.harus(d.filter(x => !x.lagi).length === 10, `${o.nama}: ${d.length} soal`); R.harus(new Set(d.map(x => x.g)).size === 5, `${o.nama}: jenis soalnya tidak berselang-seling`); R.harus(d.every(x => R.units.some(u => u.level === l && u[x.g].includes(x.x))), `${o.nama}: ada soal dari level lain`)
    R.harus(/^9 dari 10 benar/.test(await o.teks(HASIL)) && await o.jumlah('.meja > .ask a') === 1, `${o.nama}: penutupnya keliru`); await o.pas('hasil campuran'); await o.ketuk('.mx-aksi .btn.alt'); await o.ada('.mn-daftar')
  })),
  tugas(R, 'campur semua level', HP, async o => { await o.ke('campur'); const d = await R.ronde(o, { tutup: HASIL, salah: n => n === 4 }); R.harus(d.filter(x => !x.lagi).length === 18 && await o.jumlah('.bars > div') === 6, `${o.nama}: ${d.length} soal, hasil per level ${await o.jumlah('.bars > div')}`); R.harus(/A2: 2 dari 3/.test(await o.p.evaluate(() => [...document.querySelectorAll('.bars > div')].map(e => e.getAttribute('aria-label')).join())), `${o.nama}: hasil A2 keliru`); await o.pas('hasil semua level'); await o.ketuk('.mx-aksi .btn'); await o.ada('.soal') }),
  tugas(R, 'main satu permainan', HP, async o => {
    await o.ke('main'); await o.ada('.mn-daftar li'); R.harus(await o.jumlah('.mn-daftar .kunci') === 0, 'main: ada yang terkunci padahal semuanya bebas')
    for (const [i, g] of ['artikel', 'satz', 'endung', 'hoeren', 'jamak', 'werk', 'fehler'].entries()) { await o.lagi('main'); await o.ketuk('.mn-daftar button', i); await o.ada('.soal'); R.harus(o.p.url().endsWith(`#main-a1-${g}`), `main: tombol ke-${i + 1} membuka ${o.p.url().split('#')[1]}`); const d = await R.ronde(o, { tutup: HASIL }); R.harus(d.length === Math.min(10, PER_RONDE[g]) && d.every(x => x.g === g), `main ${g}: ${d.length} soal`); R.harus(/Benar semua/.test(await o.teks(HASIL)), `main ${g}: penutupnya keliru`) }
    for (const g of ['gespraech', 'lesen', 'schreiben']) { await o.lagi('main'); await o.ketuk('.mn-daftar button', 7 + ['gespraech', 'lesen', 'schreiben'].indexOf(g)); await o.ada({ gespraech: '.log', lesen: '.sheet', schreiben: '#tulis' }[g]) }
  }),
  // Bahannya hanya dari langkah yang sudah selesai; permainan yang belum pernah dicoba terkunci
  tugas(R, 'main dari yang sudah dicoba', { simpanan: sampai('a1-1', ['kenal', 'artikel', 'regel', 'satz']) }, async o => {
    await o.ke('main'); await o.ada('.mn-daftar li'); R.harus(await o.jumlah('.mn-daftar li') === 10 && await o.jumlah('.mn-daftar .kunci') === 8, `main: ${await o.jumlah('.mn-daftar .kunci')} terkunci, harusnya 8`); await o.lagi('main-a1-endung'); R.harus(/Belum terbuka/.test(await o.teks(HASIL)), 'main: permainan yang belum dicoba terbuka lewat alamat')
    await o.lagi('campur-a1'); const d = await R.ronde(o, { tutup: HASIL }); R.harus(d.length > 0 && d.every(x => x.g === 'satz' && R.pack['a1-1'].satz.includes(x.x)), `main: campuran berisi ${d.map(x => x.g)}`)
  }),
  tugas(R, 'main tanpa bahan', { simpanan: sampai('a1-1') }, async o => { await o.ke('main'); await o.ada('.mn-campur'); R.harus(/Kenalan dulu lewat Belajar/.test(await o.teks('.mn-campur')), 'main: pengguna baru tidak diarahkan ke Belajar'); await o.lagi('campur-a1'); R.harus(/Belum ada bahannya/.test(await o.teks(HASIL)), 'main: campuran tanpa bahan tidak dijelaskan') }),
]

/* ================= ngobrol ================= */
/** Ngobrol: urutan kata lain yang benar, huruf awal balok, dan sapaan yang berganti di tengah obrolan. */
export const ngobrol = R => {
  const kecil = R.units.flatMap(u => u.gespraech.turns.map((t, i) => ({ u, t, i }))).filter(({ t }) => t.who === 'du' && !t.pick)
  /** Buka obrolan tepat di giliran tertentu, lewat simpanan posisi. */
  const loncat = async (o, id, i) => { await o.p.evaluate(([h, i]) => { localStorage.setItem('baukasten.sesi', JSON.stringify({ [h]: { i, good: 0, at: Date.now() } })) }, [id, i]); await o.lagi(id); await o.p.waitForFunction(n => document.querySelectorAll('.log .line').length === n && document.querySelector('.tray button'), i) }
  const T = 'Ich habe heute Abend einen Termin.', A = 'Heute Abend habe ich einen Termin.'
  const palsu = (id, ubah) => { const g = structuredClone(R.pack[id]); ubah(g.gespraech); return r => r.fulfill({ json: { ...Object.fromEntries(Object.entries(R.pack).filter(([k]) => k.startsWith(id.slice(0, 2)))), [id]: g } }) }
  const bagi = (a, n) => Array.from({ length: n }, (_, k) => a.filter((_, i) => i % n === k))
  return [
    tugas(R, 'ngobrol urutan lain', {}, async o => {
      const { p } = o; await p.route('**/pack/a1.json', palsu('a1-4', g => { g.turns.find(t => t.de === T).alt = [A] })); await o.ke('a1-4-gespraech'); await o.foot(); await o.ada('.tray button'); const baki = await p.locator('.tray button').allTextContents(); R.harus(baki.includes('ich') && !baki.includes('Ich') && !baki.includes('Termin.') && baki.includes('Termin'), `ngobrol: balok awal masih membocorkan huruf besar: ${baki}`)
      await o.lay(strip(A).split(' ')); R.harus((await o.teks('.rail button')) === 'Heute', 'ngobrol: balok pertama di rel tidak berhuruf besar'); await o.foot(); await o.kaki('fit'); const c = await o.teks('.foot .note'); R.harus(/juga benar/.test(c) && c.includes(T), `ngobrol: versi yang lebih lazim tidak ditunjukkan: ${c}`); await o.foot(); await o.ada('.log .me'); R.harus((await o.teks('.log .me p')).includes(T), 'ngobrol: obrolan tidak lanjut')
    }),
    tugas(R, 'ngobrol tanpa alt', {}, async o => { await o.p.route('**/pack/a1.json', palsu('a1-4', g => g.turns.forEach(t => delete t.alt))); await o.ke('a1-4-gespraech'); await o.foot(); await o.ada('.tray button'); await o.lay(strip(A).split(' ')); await o.foot(); await o.kaki('miss') }),
    // Semua alt di materi: bisa dirakit dari balok yang sama, dan memang diterima
    ...LEVEL.map(l => tugas(R, `ngobrol alt ${l}`, {}, async o => { await o.ke('tes'); for (const { u, t, i } of kecil.filter(x => x.u.level === l && x.t.alt?.length)) for (const alt of t.alt) {
      const k = s => polos(s).split(' ').sort().join(' '); if (!R.harus(k(alt) === k(t.de), `${u.id} "${alt}" tidak bisa dirakit dari balok "${t.de}"`)) continue
      await loncat(o, `${u.id}-gespraech`, i); await o.lay(strip(alt).split(/\s+/)); await o.foot(); R.hitung.soal++; await o.kaki('fit').catch(() => R.lapor(`${u.id}: "${alt}" ditolak`))
    } })),
    // Kata pembuka: yang dikecilkan memang lazim ditulis kecil, kata benda dan Sie tetap besar
    ...bagi(kecil, 4).map((bagian, k) => tugas(R, `ngobrol huruf ${k + 1}`, {}, async o => {
      const besar = new Set(R.units.flatMap(u => u.words.filter(w => 'mfnp'.includes(w.k)).flatMap(w => [w.de, w.pl]))); let sisa = []; await o.ke('tes')
      for (const { u, t, i } of bagian) {
        await loncat(o, `${u.id}-gespraech`, i)
        const w = t.de.split(/\s+/)[0].replace(/[^\p{L}]/gu, ''), baki = (await o.p.locator('.tray button').allTextContents()).map(x => x.replace(/[^\p{L}]/gu, '')), sopan = /^(Sie|Ihnen|Ihr)/.test(w) && (u.gespraech.formal && !(u.gespraech.duAb <= i) || /\bAnda\b/i.test(t.id))
        if (baki.includes(w)) { if (!sopan && !besar.has(w)) sisa.push(w) } else R.harus(baki.includes(w[0].toLowerCase() + w.slice(1)) && !sopan && !besar.has(w), `${u.id}: "${w}" harusnya tetap berhuruf besar`)
      }
      sisa = [...new Set(sisa)]; R.harus(sisa.every(w => /^(Herr|Frau|Schlaf)$/.test(w)), `ngobrol: balok awal masih besar: ${sisa}`)
    })),
    tugas(R, 'ngobrol dari Sie ke du', {}, async o => {
      const { p } = o, id = 'b1-7', n = 7; await p.route('**/pack/b1.json', palsu(id, g => { g.formal = true; g.duAb = n })); await o.ke(`${id}-gespraech`)
      for (const [i, t] of R.pack[id].gespraech.turns.entries()) { const k = await o.teks('.sapaan'); R.harus(k.includes(i < n ? 'Pakai Sie' : 'Pakai du'), `${id} giliran ${i}: ${k}`); if (t.who !== 'du') { await p.waitForFunction(() => !document.querySelector('.foot .btn').disabled); await o.foot() } else if (t.pick) await o.ketuk('.reply', { teks: t.de }); else { await o.lay(strip(t.de).split(/\s+/)); await o.foot(); await o.foot() } }
      await p.unroute('**/pack/b1.json'); await o.lagi('b1-1-gespraech'); await o.ada('.sapaan'); R.harus((await o.teks('.sapaan')).includes(R.pack['b1-1'].gespraech.formal ? 'Pakai Sie' : 'Pakai du'), 'ngobrol: tanpa duAb sapaannya berubah')
    }),
  ]
}

/* ================= tes ================= */
/** Tes penempatan: ditawarkan di pertanyaan pertama, susunan tiap level sama, berhenti saat banyak salah, naik dan turun dengan benar, dan membuka semua yang di bawahnya. */
export const cari = R => {
  // bisa(level, nomor) = dijawab benar; selain itu "Belum tahu"
  const main = async (o, bisa) => { const log = {}
    for (let i = 0; i < 60; i++) {
      await o.ada('.cari,.cr-jejak'); if (await o.jumlah('.cr-jejak')) return log
      const sub = (await o.lihat()).sub, [, L, n] = sub.match(/Soal (\w\d), nomor (\d)/), l = L.toLowerCase(), s = await R.butir(o, gedung(l, 1, 8)); (log[l] ??= []).push(s.j); R.hitung.soal++; await o.pas(`cek level, ${sub}`)
      if (bisa(l, +n - 1)) await s.benar(); else await o.ketuk('.foot.dua .btn'); await o.p.waitForFunction(t => document.querySelector('.mtop span')?.textContent !== t, sub)
    } }
  const POLA = 'bentuk bentuk dengar dengar kata kata susun susun', hasil = o => o.teks('.cr h1'), mulai = async (o, i) => { await o.ada('.cr-pilih'); await o.ketuk('.cr-pilih .pick', i) }
  return [
    tugas(R, 'cari dari A1', { ...HP, ...BARU }, async o => {
      await o.ke(''); await o.ketuk('.awl .btn.alt'); await o.ada('.cr-pilih'); await o.pas('cek level, pembuka'); await mulai(o, 1); const h = await main(o, l => l !== 'b1'); R.harus(/Kamu mulai di B1/.test(await hasil(o)), `cari: ${await hasil(o)}, harusnya B1`); R.harus(['a1', 'a2'].every(l => [...h[l]].sort().join(' ') === POLA), `cari: susunan jenis tidak seimbang ${JSON.stringify(h)}`); R.harus(h.b1.length === 4 && !h.b2, `cari: tidak berhenti setelah empat salah (${h.b1.length})`); await o.pas('cek level, hasil')
      const s = await o.simpan(); R.harus(s.level === 'b1' && s.buka === 'b1' && s.mulai.l === 'b1' && s.mulai.n === 20, 'cari: hasil tidak tersimpan'); await o.ketuk('.cr .btn'); await o.ada('.now h1'); await o.lagi(''); await o.ada('.now h1'); R.harus(!await o.jumlah('.awl'), 'cari: masih ditanya setelah tesnya selesai')
      // Hasil B1: A1 dan A2 terbuka semua, B1 mulai dari gedung pertama
      for (const [id, terbuka] of [['a1-8', 1], ['a2-5', 1], ['b1-1', 1], ['b1-2', 0], ['b2-1', 0]]) { await o.lagi(id); await o.ada('.works'); R.harus(!await o.jumlah('.hs-gerbang') === !!terbuka, `cari: ${id} harusnya ${terbuka ? 'terbuka' : 'terkunci'}`) } await o.lagi('a2-5'); await o.ada('.works'); R.harus(await o.jumlah('.works .hs-kunci') === 1, 'cari: langkah di gedung A2 tidak bebas (hanya tes gedungnya yang menunggu)')
    }),
    tugas(R, 'cari dari B1 turun', BARU, async o => { await o.ke('cari'); await mulai(o, 2); const h = await main(o, l => l === 'a1'); R.harus(Object.keys(h).join() === 'b1,a2,a1' && /Kamu mulai di A2/.test(await hasil(o)), `cari turun: ${Object.keys(h)} → ${await hasil(o)}`) }),
    tugas(R, 'cari semua lolos', BARU, async o => { await o.ke('cari'); await mulai(o, 2); const h = await main(o, (l, n) => n % 3 !== 2); R.harus(Object.keys(h).join() === 'b1,b2,c1,c2' && /Kamu mulai di C2/.test(await hasil(o)) && Object.values(h).every(x => x.length === 8), `cari naik: ${JSON.stringify(h)}`) }),
    // Hasilnya lebih rendah dari yang sudah terbuka: tidak ada yang tertutup
    tugas(R, 'cari tidak menutup', { simpanan: sampai('b2-3') }, async o => { await o.ke('cari'); await mulai(o, 1); await main(o, () => false); const s = await o.simpan(); R.harus(s.buka === 'b2' && s.lolos['b2-2'] === 1 && /Hasil kali ini A1/.test(await hasil(o)) && /tetap terbuka/.test(await o.teks('.cr')), `cari: hasil rendah mengubah buka menjadi ${s.buka}`) }),
    tugas(R, 'cari tanpa tes', BARU, async o => { await o.ke('cari'); await mulai(o, 0); await o.ada('.kn'); R.harus(o.p.url().endsWith('#a1-1-kenal'), 'cari: "Belum pernah belajar" tidak langsung mulai') }),
    tugas(R, 'cari dilanjutkan', { ...HP, ...BARU }, async o => { const { p } = o, soal = () => p.evaluate(() => document.querySelector('.cari').textContent.length + (document.querySelector('.say-id')?.textContent ?? '')); await o.ke('cari'); await mulai(o, 1); for (let i = 0; i < 2; i++) { await o.ketuk('.foot.dua .btn'); await o.tenang() } const a = await soal(); await p.reload(); await o.ada('.cari'); R.harus(await soal() === a && /nomor 3/.test((await o.lihat()).sub), 'cari: tidak kembali ke soal yang sama')
      await o.lagi(''); R.harus(/lanjutkan dari tadi/.test(await o.teks('.awl')), 'cari: pertanyaan pertama tidak menyebut tes yang terpotong'); await o.lagi('cari'); await o.tombol('Mulai dari awal'); await o.ada('.cr-pilih') }),
    tugas(R, 'cari tanpa suara', { ...HP, ...BARU }, async o => { await o.ke('cari'); await mulai(o, 1); for (let i = 0; i < 3; i++) { await o.ketuk('.foot.dua .btn'); await o.tenang() } await o.ada('.radio'); await o.ketuk('.radio .quiet'); await o.p.waitForFunction(() => !document.querySelector('.radio')); R.harus((await R.butir(o)).j === 'bentuk' && /nomor 4/.test((await o.lihat()).sub), 'cari: soal suara tidak diganti') }),
  ]
}

/** Waktu tes habis, dan formulir yang diserahkan kosong. */
export const habis = R => {
  const isi = l => R.pack[`${l}-tes`]
  return [
    tugas(R, 'habis: waktu', { jam: true, cepat: 1 }, async o => {
      const { p, c } = o, e = isi('a1'); await c.clock.install(); await o.ke('tes-a1'); await p.locator('.fbtn.isi').click(); await p.locator('.qs li').first().locator('label').nth(e.parts[0].items[0].a).click()
      const jam = async () => { const [m, s] = (await o.teks('.tbar time')).split(':'); return +m * 60 + +s }; const a = await jam(); await c.clock.runFor(30000); R.harus(Math.abs(a - (await jam()) - 30) <= 1, 'habis: jam tes tidak berjalan')
      // Layar tidak terlihat: jamnya ikut berhenti
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); const h = await jam(); await c.clock.runFor(60000); R.harus(await jam() === h, 'habis: waktu tetap berjalan saat aplikasi dijeda'); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }) })
      await c.clock.runFor(e.minutes * 60000); R.harus(/Waktu habis/.test(await o.teks('.form')), 'habis: tidak ada pemberitahuan waktu habis'); R.harus((await o.teks('.form h1')) === 'Schreiben', 'habis: tidak pindah ke bagian menulis'); R.harus(!await o.jumlah('.tbar time'), 'habis: jam masih tampil')
      for (const _ of e.out) await p.locator('.frow .fbtn').click(); const n = e.parts.reduce((x, q) => x + q.items.length, 0); R.harus((await o.teks('.verdict .big')).startsWith(String(Math.round(100 / n))), 'habis: soal kosong tidak dihitung salah'); R.harus(/Belum lulus/.test(await o.teks('.stamp')), 'habis: harusnya belum lulus')
    }),
    ...LEVEL.map(l => tugas(R, `habis: formulir kosong ${l}`, HP, async o => {
      const { p } = o, e = isi(l); await o.ke(`tes-${l}`); await o.ketuk('.fbtn.isi'); await o.tenang(); for (const q of e.parts) { R.harus((await o.teks('.frow')).includes(`${q.items.length} soal belum diisi`), `${o.nama}: jumlah soal kosong keliru`); await o.ketuk('.frow .fbtn'); await o.tenang() }
      for (const _ of e.out) { await o.ketuk('.frow .fbtn'); await o.tenang() } const s = e.parts.reduce((x, q) => x + q.items.length, 0); R.harus(/^0/.test(await o.teks('.verdict .big')), `${o.nama}: nilainya bukan 0`); R.harus((await o.teks('.hlm-buka')).includes(`${s} jawaban`), `${o.nama}: daftar yang meleset tidak lengkap`); await o.ketuk('.hlm-buka'); await o.ada('.hlm[open]'); R.harus(await o.jumlah('.hlm .qs li') === s, `${o.nama}: halaman jawabannya tidak lengkap`); await o.lebar(); await o.ketuk('.hlm .icon'); await p.waitForFunction(() => !document.querySelector('.hlm'))
      const n = await o.jumlah('.todo li'); R.harus(n > 0 && n <= 6, `${o.nama}: daftar gedung ${n}`); await o.ketuk('.todo button'); await o.ada('.works')
    })),
  ]
}

/** Tes dan ronde yang terpotong. */
export const lanjut = R => [
  tugas(R, 'lanjut: tes', {}, async o => {
    const { p } = o, e = R.pack['a2-tes'], pilih = i => p.locator('.qs li').nth(i).locator('label').nth(1); await o.ke('tes-a2'); await o.ketuk('.fbtn.isi'); await o.tenang(); for (let i = 0; i < 3; i++) await pilih(i).click(); await p.locator('.frow .fbtn').click(); await o.tenang(); await pilih(0).click(); await p.waitForTimeout(1200); const jam = await o.teks('.tbar time')
    await p.reload(); await o.ada('.sela'); R.harus(/bagian 2 dari/.test(await o.teks('.sela')), 'lanjut: posisi tes tidak disebut'); await o.lagi('tes'); R.harus(/A2.*Lanjutkan/.test(await o.teks('.dts li >> nth=1')), 'lanjut: tidak ditawarkan di daftar tes'); await o.lagi('a2'); await o.ada('.now h1'); for (let i = 0; i < 9 && await o.jumlah('.pnh.kanan'); i++) { await o.ketuk('.pnh.kanan'); await o.tenang() } R.harus((await o.teks('.now .btn')) === 'Lanjutkan tes', 'lanjut: tidak ditawarkan di jalan'); await o.ketuk('.now .btn'); await o.ketuk('.sela .fbtn')
    const det = t => t.split(':').reduce((a, x) => a * 60 + +x, 0); await o.ada('.tbar time'); R.harus(Math.abs(det(await o.teks('.tbar time')) - det(jam)) <= 5, `lanjut: sisa waktu berubah dari ${jam} ke ${await o.teks('.tbar time')}`); R.harus(await pilih(0).locator('input').isChecked(), 'lanjut: jawaban hilang'); R.harus((await o.teks('.frow')).includes(`${e.parts[1].items.length - 1} soal belum diisi`), 'lanjut: hitungan soal kosong keliru')
    R.harus(!JSON.stringify(await o.simpan()).includes('sidik'), 'lanjut: jawaban tes masuk ke simpanan utama')
    // Keluar: tidak ada yang hilang tanpa konfirmasi
    const keluar = () => o.ketuk('.tbar .flink'); await keluar(); await o.ada('dialog[open]'); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog[open]')); R.harus(await pilih(0).locator('input').isChecked(), 'lanjut: Esc tidak kembali ke tes'); await keluar(); await o.tombol('Simpan dan keluar'); await o.ada('.dts'); R.harus(!!(await o.simpan('baukasten.sesi'))['tes-a2'], 'lanjut: simpan dan keluar malah menghapus')
    await o.lagi('tes-a2'); await o.ketuk('.sela .flink'); await o.tombol('Tidak jadi'); R.harus(await o.jumlah('.sela') === 1, 'lanjut: tidak jadi, tetapi simpanannya hilang'); await p.waitForFunction(() => !document.querySelector('dialog[open]')); await o.ketuk('.sela .fbtn'); await keluar(); await o.tombol(/Batalkan tes/); await o.ada('.kop'); R.harus(!await o.jumlah('.sela') && !(await o.simpan('baukasten.sesi'))?.['tes-a2'], 'lanjut: tes yang dibatalkan masih tersimpan')
    await o.ketuk('.fbtn.isi'); await o.ada('.qs'); R.harus(!await o.jumlah('.qs input:checked'), 'lanjut: jawaban lama terbawa ke tes baru')
  }),
  tugas(R, 'lanjut: tes menulis', {}, async o => {
    const { p } = o, e = R.pack['b1-tes'], isi = 'Liebe Lea, ich wohne jetzt in Bonn.'; await o.ke('tes-b1'); await o.ketuk('.fbtn.isi'); await o.tenang(); for (const _ of e.parts) { await o.ketuk('.frow .fbtn'); await o.tenang() } await p.fill('#tes-tulis', isi); await p.locator('.box input').first().check(); await p.reload(); await o.ketuk('.sela .fbtn'); await o.ada('#tes-tulis'); R.harus(await p.inputValue('#tes-tulis') === isi && await p.locator('.box input').first().isChecked(), 'lanjut: tulisan tes hilang')
  }),
  tugas(R, 'lanjut: materi tes berganti', {}, async o => { const { p } = o; await o.ke('tes-c1'); await o.ketuk('.fbtn.isi'); await o.tenang(); await o.ketuk('.qs li label'); const c = structuredClone(R.pack['c1-tes']); c.parts[0].items[0].q += ' (baru)'; await p.route('**/pack/c1.json', r => r.fulfill({ json: { 'c1-tes': c } })); await p.reload(); await o.ada('.kop'); R.harus(!await o.jumlah('.sela'), 'lanjut: jawaban lama ditempel ke soal yang sudah berganti') }),
  ...['a1-2-artikel', 'a2-3-jamak', 'a2-1-satz', 'b1-4-endung', 'b2-2-hoeren', 'c1-1-werk', 'c2-7-fehler', 'campur-b1', 'main-b2-satz'].map(h => tugas(R, `lanjut: ${h}`, HP, async o => {
    const { p } = o, unit = /^\w\d-\d/.test(h) ? h.slice(0, 4) : undefined; await o.ke(h); let s = await R.soal(o, unit); const ganti = async () => { await o.foot(); if (s.kedua && await o.jumlah('.turn')) { await s.lagi(s.kedua); await o.foot() } }; await s.salah(); await s.salah(); const pertama = s.x; await ganti(); s = await R.soal(o, unit); await s.benar(); await ganti()
    const k = (await R.soal(o, unit)).x; await p.reload(); R.harus((await R.soal(o, unit)).x === k, `${o.nama}: tidak kembali ke soal yang sama`); R.harus(/Dilanjutkan dari tadi/.test(await o.teks('.lanjutan')), `${o.nama}: tidak ada keterangan dilanjutkan`); await o.pas('dilanjutkan')
    if (unit) { await o.lagi(unit); await o.ada('.works'); R.harus(await o.p.evaluate(() => [...document.querySelectorAll('.works em')].filter(e => e.textContent === 'Lanjutkan').length) === 1, `${o.nama}: gedung tidak menandai langkah yang terpotong`); await o.lagi(h) }
    const d = await R.ronde(o, { unit, tutup: `.feier, ${HASIL}` }); R.harus(d.some(x => x.lagi && x.x === pertama), `${o.nama}: soal yang tadi meleset tidak muncul lagi`); R.harus(!(await o.simpan('baukasten.sesi'))?.[h], `${o.nama}: ronde yang selesai masih tersimpan`)
    if (h === 'a1-2-artikel') R.harus(/16 balok baru dicat/.test(await o.teks('.end .note')), 'lanjut: jumlah balok baru hanya dihitung setelah dilanjutkan')
    // Mulai dari awal
    await o.lagi(h); s = await R.soal(o, unit); await s.benar(); await ganti(); await p.reload(); await o.ketuk('.lanjutan button'); await p.waitForFunction(() => !document.querySelector('.prog i.on')); R.harus(!await o.jumlah('.lanjutan'), `${o.nama}: mulai dari awal tidak jalan`)
  })),
  tugas(R, 'lanjut: kenalan', HP, async o => {
    const { p } = o, u = R.pack['a2-2']; await o.ke('a2-2-kenal'); for (let i = 0; i < 4; i++) await o.ketuk('.kn-kaki .btn', -1); for (let i = 0; i < 4; i++) { const t = (await o.lihat()).tanya; await o.ketuk('.kn-pilih .pick', { teks: u.words.find(w => full(w) === t).id }); await p.waitForFunction(t => document.querySelector('.kn-tanya .pc')?.textContent !== t, t) } await o.ketuk('.kn-kaki .btn', -1); const k = await o.teks('.kn-arti h1'); R.harus(k === u.words[5].id, `kenalan: kata keenam "${k}"`)
    await p.reload(); await o.ada('.kn-kartu'); R.harus((await o.teks('.kn-arti h1')) === k && await o.jumlah('.lanjutan') === 1, 'kenalan: tidak kembali ke kata yang sama'); await o.pas('kenalan dilanjutkan'); R.harus(await o.jumlah('.kn-kaki .btn') === 2 && await o.jumlah('.mtop .icon') === 2, 'kenalan: kakinya harus dua tombol, mundur dan tutup di kepala'); await o.ketuk('.mtop .balik'); R.harus((await o.teks('.kn-arti h1')) === u.words[4].id, 'kenalan: tombol kata sebelumnya'); await p.keyboard.press('ArrowRight'); R.harus((await o.teks('.kn-arti h1')) === k, 'kenalan: panah kanan')
    await p.reload(); await o.ketuk('.lanjutan button'); await p.waitForFunction(t => document.querySelector('.kn-arti h1')?.textContent === t, u.words[0].id)
  }),
  tugas(R, 'lanjut: aturan', HP, async o => {
    const { p } = o, hal = () => o.teks('.mjd em'), di = async (n, apa) => R.harus((await p.waitForFunction(n => document.querySelector('.mjd em')?.textContent.startsWith(n + ' dari '), n, { timeout: 2500 }).then(() => true, () => false)), `aturan: ${apa} seharusnya ke halaman ${n}, bukan "${await hal()}"`), maju = () => o.ketuk('.kn-kaki .btn', -1)
    await o.lagi('a2-1'); await o.ke('a2-1-regel'); await o.ada('.rg'); const tombol = async n => await o.jumlah('.kn-kaki .btn') === 2 && await o.jumlah('.mtop .balik') === n && await o.jumlah('.mtop [aria-label=Tutup]') === 1; R.harus(await tombol(0), 'aturan: halaman pertama harus tanpa tombol mundur'); await maju(); await maju(); await di(3, 'tombol Lanjut'); R.harus(await tombol(1), 'aturan: tombol mundur harus di kepala, dan kakinya tetap dua tombol')
    // Mundur satu halaman dulu: tombolnya, tombol kembali, Escape, dan panah. Dari halaman pertama baru keluar
    await o.ketuk('.mtop .balik'); await di(2, 'tombol mundur'); await maju(); await di(3, 'tombol Lanjut'); await p.waitForTimeout(700); await p.goBack(); await di(2, 'tombol kembali'); await p.waitForTimeout(700); await p.goBack(); await di(1, 'tombol kembali kedua'); await p.keyboard.press('ArrowRight'); await di(2, 'panah kanan'); await p.keyboard.press('ArrowLeft'); await di(1, 'panah kiri'); await p.keyboard.press('ArrowLeft'); await di(1, 'panah kiri di halaman pertama')
    await maju(); await di(2, 'tombol Lanjut'); await p.keyboard.press('Escape'); await di(1, 'Escape'); await p.waitForTimeout(700); await p.goBack(); await o.ada('.works'); R.harus(p.url().endsWith('#a2-1'), 'aturan: tombol kembali di halaman pertama tidak keluar')
    // Ditinggalkan lalu dilanjutkan
    await o.lagi('a2-1-regel'); await o.ada('.rg'); await maju(); await maju(); await di(3, 'tombol Lanjut'); await o.ketuk('.mtop [aria-label=Tutup]'); await o.ada('.works'); R.harus(await p.evaluate(() => [...document.querySelectorAll('.works em')].filter(e => e.textContent === 'Lanjutkan').length) === 1, 'aturan: gedung tidak menandai aturan yang terpotong')
    await o.lagi('a2-1-regel'); await di(3, 'dilanjutkan'); R.harus(await o.jumlah('.lanjutan') === 1, 'aturan: tidak ada keterangan dilanjutkan'); await o.pas('aturan dilanjutkan'); await o.ketuk('.lanjutan button'); await di(1, 'mulai dari awal'); R.harus(!await o.jumlah('.lanjutan'), 'aturan: keterangan dilanjutkan tidak hilang')
    // Halaman sumber menutup layarnya; kembali dan panah tidak menggerakkan halaman di belakangnya
    while (!/Paham/.test(await o.teks('.kn-kaki'))) await maju(); const akhir = +(await hal()).split(' ')[0]; await o.ketuk('.rg-sumber'); await o.ada('.hlm[open] a'); const isi = await o.teks('.hlm'), r = R.pack['a2-1'].rule; R.harus(r.show.every(x => isi.includes(x.de)) && await o.jumlah('.hlm a') === r.refs.length + r.show.filter(x => x.src !== 'app').length, 'aturan: sumbernya tidak lengkap'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.hlm')); await di(akhir, 'menutup sumber')
    await maju(); await o.ada('.works'); R.harus((await o.simpan()).done['a2-1'].regel === 1 && !(await o.simpan('baukasten.sesi'))?.['a2-1-regel'], 'aturan: selesainya tidak tercatat atau posisinya masih tersimpan')
    // Halaman terakhir juga diingat, termasuk di gedung yang tabelnya mendapat halaman sendiri
    let banyak = 0; for (const x of ['a1-8', 'c2-2']) { await o.lagi(x + '-regel'); await o.ada('.rg'); while (!/Paham/.test(await o.teks('.kn-kaki'))) await maju(); const n = +(await hal()).split(' ')[0]; banyak = Math.max(banyak, n - R.pack[x].rule.say.length); await o.lagi(x + '-regel'); await o.ada('.rg'); await di(n, `${x} dilanjutkan di halaman terakhir`) }
    R.harus(banyak > 1, 'aturan: tidak ada gedung uji yang tabelnya berhalaman sendiri')
  }),
  tugas(R, 'lanjut: ngobrol dan bacaan', {}, async o => {
    const { p } = o; await o.ke('a1-4-gespraech'); await o.foot(); const w = await o.teks('.want'); await p.reload(); await o.ada('.want'); R.harus((await o.teks('.want')) === w && await o.jumlah('.lanjutan') === 1, 'lanjut: obrolan mulai dari awal'); await o.ketuk('.lanjutan button'); await p.waitForFunction(() => !document.querySelector('.want'))
    await o.lagi('a1-4-lesen'); await o.foot(); const L = R.pack['a1-4'].lesen; await o.ketuk(...(L.qs[0].ev < 0 ? ['.q .none'] : ['.sent', L.qs[0].ev])); await o.foot(); await o.foot(); await p.reload(); await o.ada('.q'); R.harus((await o.teks('.q')).includes(L.qs[1].q), 'lanjut: bacaan mulai dari awal')
  }),
]

/** Saran untuk tulisan sendiri: yang benar tidak pernah disalahkan, yang keliru ditunjukkan bentuk benarnya, dan nilainya tidak ikut berubah. */
export const tulis = R => {
  const saran = o => o.p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.saran > li:not(.ket)')].map(e => [e.querySelector('div > b').textContent, e.classList.contains('ok') ? 'ok' : [...e.querySelectorAll('p > span')].map(x => x.textContent).join(', ')]))), RAPI = 'Huruf besar dan ä ö ü ß sudah rapi', BESAR = 'Kata benda ditulis dengan huruf besar', TITIK = 'Pakai huruf ä, ö, ü, dan ß'
  const banding = async (o, t) => { await o.p.fill('#tulis', t); if (!await o.jumlah('.model')) await o.foot(); await o.p.waitForFunction(() => document.querySelector('.saran > li:not(.ket)')); await o.tenang(); return saran(o) }
  return [
    // Semua kalimat Jerman di materi benar, jadi tidak satu pun boleh mendapat saran
    ...LEVEL.map(l => tugas(R, `saran untuk yang benar ${l}`, {}, async o => {
      const e = R.pack[`${l}-tes`], us = R.units.filter(u => u.level === l), T = [...us.flatMap(u => [...u.satz.flatMap(x => x.orders.map(a => kalimatSatz(x, a))), ...u.endung.map(kalimatEndung), ...u.hoeren.map(x => x.de), ...u.fehler.map(kalimatFehler), ...u.rule.show.map(x => x.de), ...u.gespraech.turns.map(x => x.de), ...u.lesen.paras.flat(), u.schreiben.model]), ...e.parts.flatMap(q => [q.text ?? '', ...(q.audio ?? []).map(x => x.de)]), ...e.out.map(x => x.model)]
      await o.ke(`${l}-1-schreiben`); const s = await banding(o, T.join('\n')); R.hitung.periksa += T.length; R.harus(s[RAPI] === 'ok', `${o.nama}: ${JSON.stringify(s)}`)
      // Contohnya sendiri memenuhi jumlah kata yang diminta soalnya
      for (const u of us) { await o.lagi(`${u.id}-schreiben`); const m = await banding(o, u.schreiben.model), j = Object.entries(m).find(([k]) => /^\d+ kata/.test(k)); R.harus(!j || j[1] === 'ok', `${u.id}: contohnya dinilai "${j?.[0]}"`) }
    })),
    tugas(R, 'saran untuk yang keliru', HP, async o => {
      await o.ke('a2-3-schreiben'); await o.pas('tulis sendiri'); let s = await banding(o, 'Ich brauche eine wohnung fuer mich. Die Strasse ist schoen.'); R.harus(s[BESAR] === 'wohnung → Wohnung' && s[TITIK] === 'fuer → für, Strasse → Straße, schoen → schön' && Object.keys(s).some(k => /^10 kata, diminta 30–40\. Masih kurang panjang$/.test(k)), `saran: ${JSON.stringify(s)}`)
      // Diperbaiki di tempat: sarannya langsung hilang. Yang bisa berarti lain hanya ditandai sesudah penentu
      s = await banding(o, 'Ich brauche eine Wohnung für mich.'); R.harus(s[RAPI] === 'ok', `saran: masih ada setelah diperbaiki: ${JSON.stringify(s)}`); s = await banding(o, 'Ich reise gern. Ein paar Freunde haben recht. Wir machen eine reise.'); R.harus(s[BESAR] === 'reise → Reise', `saran: ${JSON.stringify(s)}`); await o.lebar()
      for (const x of (await o.p.locator('.tugas input').all()).slice(0, 2)) await x.check(); await o.foot(); await o.ada('.feier'); R.harus((await o.simpan()).done['a2-3'].schreiben === 2 / R.pack['a2-3'].schreiben.points.length, 'saran: nilainya bukan dari centang saja')
    }),
    // Huruf Jerman masuk di tempat kursor, bukan di ujung tulisan
    tugas(R, 'saran di tes level', HP, async o => {
      const { p } = o, e = R.pack['a1-tes'], sela = () => p.evaluate(() => { const t = document.querySelector('textarea'); t.focus(); t.setSelectionRange(1, 1) }); await o.ke('a1-1-schreiben'); await p.fill('#tulis', 'schn'); await sela(); await o.ketuk('.uml button', 1); await o.tenang(); R.harus(await p.inputValue('#tulis') === 'söchn', `huruf Jerman: ${await p.inputValue('#tulis')}`)
      await o.lagi('tes-a1'); await o.ketuk('.fbtn.isi'); await o.tenang(); for (const _ of e.parts) { await o.ketuk('.frow .fbtn'); await o.tenang() } await p.fill('#tes-tulis', 'Ich habe keine zeit.'); await sela(); await o.ketuk('.uml button', 0); await o.tenang(); R.harus(await p.inputValue('#tes-tulis') === 'Iäch habe keine zeit.', 'huruf Jerman di tes: tidak masuk di tempat kursor')
      await p.locator('.box input').first().check(); R.harus(/tulis: 1 dari 3/.test(await o.teks('.form')), 'saran di tes: jumlah centang tidak tampil'); await o.ketuk('details summary'); await o.ada('.saran li b'); await p.waitForFunction(b => document.querySelector('.saran').textContent.includes(b), BESAR); const s = await saran(o); R.harus(s[BESAR] === 'zeit → Zeit' && '1 dari 3 poin tugas kamu centang' in s, `saran di tes: ${JSON.stringify(s)}`); await o.lebar()
      await o.ketuk('.frow .fbtn'); await o.tenang(); for (const x of await p.locator('.box input').all()) await x.check(); await o.ketuk('.frow .fbtn'); await o.ada('.verdict'); R.harus(/^0/.test(await o.teks('.verdict .big')) && /menulis 1 dari 3 poin dan berbicara 7 dari 7 poin/.test(await o.teks('.tiny')), `saran di tes: ${await o.teks('.tiny')}`)
    }),
  ]
}

/* ================= gangguan dan alat bantu ================= */
/** Internet putus: materi gagal, suara gagal. Selalu ada penjelasan dan jalan untuk mencoba lagi. */
export const gagal = R => [
  ...[['', '.now h1', 'index'], ['kota', '.rows', 'index'], ['main', '.mn-daftar', 'index'], ['kata', '.words li', 'index'], ['sumber', '.srcs.small li', 'sources'], ['b1-2', '.works', 'b1'], ['b1-2-kata', '.ktg-b', 'b1'], ['b1-2-kenal', '.kn-kartu', 'b1'], ['b1-2-regel', '.rg', 'b1'], ['b1-2-satz', '.tray', 'b1'], ['b1-2-lesen', '.sheet', 'b1'], ['b1-2-tes', '.lp-aturan', 'b1'], ['campur-b1', '.soal', 'b1'], ['main-b1-satz', '.soal', 'b1'], ['tes-b1', '.kop', 'b1']].map(([h, muncul, berkas]) => tugas(R, `gagal memuat #${h}`, h ? HP : { ...HP, simpanan: sampai('a1-3') }, async o => {
    const { p } = o, pola = `**/pack/${berkas}.json`; await p.route(pola, r => r.abort()); await o.ke(h); await o.ada('.gagal'); const t = await o.teks('.gagal'); R.harus(/belum bisa dimuat/.test(t) && !/fetch|undefined|\d{3}/i.test(t), `${o.nama}: pesannya "${t}"`); await o.lebar(); await p.unroute(pola); await o.tombol('Coba lagi'); await o.ada(muncul); await p.waitForFunction(() => !document.querySelector('.gagal'))
  })),
  tugas(R, 'gagal memuat: tes penempatan', BARU, async o => { const { p } = o; await p.route('**/pack/a1.json', r => r.abort()); await o.ke('cari'); await o.ketuk('.cr-pilih .pick', 1); await o.ada('.gagal'); await p.unroute('**/pack/a1.json'); await o.tombol('Coba lagi'); await o.ada('.cari') }),
  tugas(R, 'gagal memuat: kota 3D dan peragaan', { simpanan: simpanan({ tutor: {} }) }, async o => { const { p } = o; await p.route(/assets\/(dunia|satz)-/, r => r.abort()); await o.ke('a1'); await o.ada('.adegan.datar'); R.harus(await o.jumlah('.adg-datar svg') === 1, 'gagal: gambar datarnya tidak tampil'); await o.lagi('a1-4-satz'); await o.ada('.tray'); R.harus(!await o.jumlah('.ttr'), 'gagal: peragaan yang tidak bisa dimuat menghalangi permainan') }),
  tugas(R, 'gagal suara: soal mendengar', { cepat: 1 }, async o => { const { p } = o; await p.route('**/*.mp3', r => r.abort()); await o.ke('a1-4-hoeren'); await p.waitForFunction(() => /tidak punya suara Jerman/.test(document.querySelector('.say')?.textContent ?? '')); await o.ketuk('.quiet'); R.harus((await o.teks('.say-id')).length > 3, 'gagal suara: arti tidak bisa ditampilkan'); await R.ronde(o, { unit: 'a1-4' })
    await p.unroute('**/*.mp3'); await p.addInitScript(() => { window.berbunyi = 0; new MutationObserver(() => { if (document.querySelector('.say.on')) window.berbunyi++ }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }) })
    await p.reload(); await o.lagi('a1-4-hoeren'); await p.waitForFunction(() => window.berbunyi && document.querySelector('.say') && !document.querySelector('.say.on')); R.harus(!/tidak punya/.test(await o.teks('.say')), 'gagal suara: tidak pulih setelah internet kembali') }),
  tugas(R, 'gagal suara: tes', { cepat: 1 }, async o => {
    const { p } = o, e = R.pack['a1-tes'], i = e.parts.findIndex(q => q.audio); await p.route('**/*.mp3', r => r.abort()); await o.ke('tes-a1'); await o.ketuk('.fbtn.isi'); await o.tenang(); for (let k = 0; k < i; k++) { await o.ketuk('.frow .fbtn'); await o.tenang() } await o.ketuk('.tape .fbtn'); await p.waitForSelector('[role=alert]', { timeout: 25000 }); R.harus(await o.jumlah('.tape i.x') === 0 && await p.locator('.tape .fbtn').isEnabled(), 'gagal suara: jatah putar tetap berkurang'); await o.ketuk('[role=alert] .flink'); R.harus((await o.teks('.ptext')).includes(e.parts[i].audio[0].de), 'gagal suara: naskahnya tidak tampil')
    await p.unroute('**/*.mp3'); await o.ketuk('.tape .fbtn'); await p.waitForFunction(() => /Sedang diputar/.test(document.querySelector('.tape').textContent)); await p.waitForTimeout(700)
    // Aplikasi dijeda di tengah rekaman: suara berhenti dan jatahnya kembali
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); await p.waitForFunction(() => /Putar rekaman/.test(document.querySelector('.tape').textContent)); R.harus(await o.jumlah('.tape i.x') === 0, 'jeda: jatah putar tidak kembali')
  }),
  tugas(R, 'penyimpanan diblokir', {}, async o => { const { p } = o; await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('diblokir') } }) }); await o.ke(''); await o.ketuk('.awl .btn'); await o.ada('.kn-tiga'); await o.ketuk('.kn-kaki .btn'); await R.kenal(o, R.pack['a1-1']); await o.ketuk('.ptp-aksi .btn'); await o.ada('.ttr'); await o.ketuk('.ttr-kaki .btn', -1); await R.ronde(o, { unit: 'a1-1' }) }),
]

/** Keyboard, seret, nama untuk pembaca layar, bidang sentuh, dan kontras. */
export const papan = R => [
  tugas(R, 'papan: gedung', {}, async o => {
    const { p } = o, u = R.pack['a1-4']; await o.ke('a1-4'); await o.ada('.brk[role=button]'); R.harus(await o.jumlah('.brk[tabindex="0"]') === 1, 'papan: gedung harusnya satu perhentian Tab'); await p.locator('.brk[tabindex="0"]').focus(); const nama = () => p.evaluate(() => document.activeElement.getAttribute('aria-label')); const dilihat = new Set([await nama()])
    for (let r = 0; r < 60; r++) { await p.keyboard.press(['ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowUp'][r % 8]); dilihat.add(await nama()) } R.harus(dilihat.size >= 10 && ![...dilihat].includes(null), `papan: panah hanya mencapai ${dilihat.size} balok`); R.harus(await o.jumlah('.cincin') === 1, 'papan: fokus di gedung tidak terlihat')
    const n = await nama(); await p.keyboard.press('Enter'); await o.ada('.card h2'); R.harus(n.startsWith(await o.teks('.card h2')), 'papan: Enter memilih balok yang lain'); R.harus([...dilihat].every(x => /, (belum dipelajari|baru dikenal|mulai ingat|ingat|kuat|sangat kuat)$/.test(x)), 'papan: nama balok tidak menyebut keadaannya'); void u
  }),
  tugas(R, 'papan: deretan gedung', {}, async o => { const { p } = o; await o.ke('a2'); await o.ada('.now h1'); const kini = () => p.evaluate(() => [...document.querySelectorAll('.adg-no')].findIndex(e => e.getAttribute('aria-pressed') === 'true')), a = await kini(); await p.keyboard.press(a ? 'ArrowLeft' : 'ArrowRight'); R.harus(await kini() === (a ? a - 1 : 1), 'papan: panah tidak memindahkan gedung'); for (let i = 0; i < 12; i++) await p.keyboard.press('ArrowRight'); R.harus(await kini() === 8 && /Tes level A2/.test(await o.teks('.now')), 'papan: panah kanan tidak sampai ke tes level') }),
  tugas(R, 'papan: satu ronde tanpa tetikus', {}, async o => {
    const { p } = o, aktif = s => p.evaluate(s => document.activeElement.matches(s), s); await o.ke('a1-4-satz'); const s = await R.soal(o, 'a1-4'), t = s.x.orders[0].map(i => s.x.chunks[i].t); for (const w of t) { await p.locator('.tray button').filter({ hasText: new RegExp(`^${w}$`, 'i') }).first().focus(); await p.keyboard.press('Enter'); R.harus(!await aktif('body'), 'papan: fokus hilang setelah balok dipasang') } R.harus(await aktif('.foot .btn'), 'papan: fokus tidak pindah ke tombol periksa')
    // Panah menggeser balok di dalam rel
    const rel = () => p.locator('.rail .pc').allTextContents(), a = await rel(); await p.locator('.rail button').last().focus(); await p.keyboard.press('ArrowLeft'); const b = await rel(); R.harus(b.at(-2).toLowerCase() === a.at(-1).toLowerCase() && await aktif('.rail button'), 'papan: panah kiri tidak menggeser balok'); await p.keyboard.press('ArrowRight'); R.harus((await rel()).join() === a.join(), 'papan: panah kanan tidak mengembalikan balok')
    await p.locator('.foot .btn').focus(); await p.keyboard.press('Enter'); await o.kaki('fit'); await o.tenang(); R.harus(await aktif('.foot .btn'), 'papan: fokus hilang setelah benar')
    await o.lagi('a1-4-artikel'); const x = await R.soal(o, 'a1-4'); await x.benar(); await p.locator('.foot .btn').focus(); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.activeElement.closest('.soal'), undefined, { timeout: 3000 }).catch(() => R.lapor('papan: fokus tidak pindah ke soal berikutnya'))
  }),
  // Balok diseret: masuk rel di tempat yang ditunjuk, ditukar, dan ditarik keluar lagi
  tugas(R, 'papan: seret balok', HP, async o => {
    const { p } = o; await o.ke('a1-4-satz'); const s = await R.soal(o, 'a1-4'), t = s.x.orders[0].map(i => s.x.chunks[i].t), rel = async () => (await p.locator('.rail .pc').allTextContents()).map(x => x.toLowerCase()), kotak = async l => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b] }, seret = async (dari, x, y) => { const [a, b] = await kotak(dari); await p.mouse.move(a, b); await p.mouse.down(); await p.mouse.move((a + x) / 2, (b + y) / 2, { steps: 4 }); await p.mouse.move(x, y, { steps: 4 }); await p.mouse.up(); await o.tenang() }, baki = w => p.locator('.tray button').filter({ hasText: new RegExp(`^${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).first()
    const [rx, ry] = await kotak(p.locator('.rail')); await seret(baki(t[1]), rx, ry); R.harus((await rel()).join() === t[1].toLowerCase(), 'seret: balok tidak masuk rel'); const [, , b] = await kotak(p.locator('.rail button')); await seret(baki(t[0]), b.x + 4, b.y + b.height / 2); R.harus((await rel()).join() === [t[0], t[1]].map(x => x.toLowerCase()).join(), `seret: balok tidak masuk di depan: ${await rel()}`)
    const [bx, by] = await kotak(p.locator('.tray')); await seret(p.locator('.rail button').first(), bx, by + 20); R.harus((await rel()).join() === t[1].toLowerCase(), 'seret: balok tidak bisa ditarik keluar')
  }),
  ...['', 'kota', 'kata', 'cari', 'main', 'ulang', 'tes', 'sumber', 'a1-1', 'c1-2', 'a1-1-kata', 'a1-1-kenal', 'a1-1-regel', 'a1-1-artikel', 'a1-1-jamak', 'a1-1-satz', 'a1-1-endung', 'a1-1-hoeren', 'a1-1-werk', 'a1-1-fehler', 'a1-1-gespraech', 'a1-1-lesen', 'a1-1-schreiben', 'a1-1-tes', 'perbaiki', 'tes-a1'].map(h => tugas(R, `papan: #${h}`, { ...HP, colorScheme: /[aeiou]$/.test(h) ? 'dark' : 'light', simpanan: simpanan({ bricks: Object.fromEntries(R.units.flatMap(u => u.words.map(w => [`${u.id}/${w.de}`, balok(2, h === 'perbaiki' ? -1 : 2)]))) }) }, async o => {
    const { p } = o; await o.ke(h); await o.ada('main h1, main h2, main b, main .soal'); await tidur(150); await o.lebar()
    const r = await p.evaluate(() => {
      const L = c => { const v = c.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }, rgb = s => (s.startsWith('color(srgb') ? s.match(/[\d.]+/g).map((x, i) => (i < 3 ? x * 255 : +x)) : s.match(/[\d.]+/g).map(Number)), out = []
      for (const e of document.querySelectorAll('button,a[href],input,textarea,[role=button]')) {
        const b = e.getBoundingClientRect(), n = (e.getAttribute('aria-label') ?? '') + e.textContent + (e.labels?.[0]?.textContent ?? '') + (e.getAttribute('title') ?? ''); if (!b.width) continue
        if (!n.trim()) out.push('tanpa nama: ' + e.outerHTML.slice(0, 80))
        const a = getComputedStyle(e, '::after'), lebih = a.content !== 'none' && a.position === 'absolute' ? -Math.min(0, parseFloat(a.top) || 0) * 2 : 0, luas = e.closest('label')?.getBoundingClientRect().height ?? b.height
        if (Math.max(b.height, luas) + lebih < 43.5 && !e.closest('p,small,svg,.srcs') && !e.matches('.sent,[tabindex="-1"]')) out.push(`tinggi ${Math.round(b.height)}: ${n.trim().slice(0, 40)}`)
      }
      for (const e of document.querySelectorAll('.k-m,.k-f,.k-n,.k-p,.k-v,.k-x,.t-m,.t-f,.t-n')) { if (e.closest('svg') || !e.textContent.trim()) continue; const s = getComputedStyle(e); if (rgb(s.backgroundColor)[3] === 0) continue; const f = L(rgb(s.color)), b = L(rgb(s.backgroundColor)), k = (Math.max(f, b) + 0.05) / (Math.min(f, b) + 0.05); if (k < 4.5) out.push(`kontras ${k.toFixed(2)}: ${e.className} ${e.textContent.slice(0, 20)}`) }
      return [...new Set(out)]
    }); R.harus(!r.length, `${o.nama}: ${r.slice(0, 4).join(' | ')}`)
  })),
]

/** Rekam suara sendiri dengan mikrofon palsu, dan mikrofon yang ditolak. */
export const rekam = R => {
  const kebicara = async o => { await o.ke('tes-a1'); await o.ketuk('.fbtn.isi'); await o.tenang(); const e = R.pack['a1-tes']; for (let i = 0; i < e.parts.length + e.out.findIndex(x => x.skill === 'sprechen'); i++) { await o.ketuk('.frow .fbtn'); await o.tenang() } }, opsi = { cepat: 1, permissions: ['microphone'] }
  return [
    tugas(R, 'rekam', opsi, async o => {
      const { p } = o; await kebicara(o); R.harus(/tidak disimpan dan tidak dikirim/.test(await o.teks('.rekam')), 'rekam: penjelasan sebelum izin tidak ada'); await o.tombol('Rekam suaraku'); await o.ada('.rekam .mik.nyala'); await p.waitForTimeout(1300); await o.ketuk('.mik-henti'); await o.tombol('Suaraku'); R.harus(await o.jumlah('.rekam [aria-pressed=true]') === 1, 'rekam: tidak diputar'); await p.waitForFunction(() => !document.querySelector('.rekam [aria-pressed=true]')); await o.lebar()
      const s = JSON.stringify(await p.evaluate(() => ({ ...localStorage }))); R.harus(!/blob:|audio\//.test(s), 'rekam: rekaman ikut tersimpan'); await p.reload(); await o.ketuk('.sela .fbtn'); await o.ada('.rekam'); R.harus(await p.getByRole('button', { name: 'Rekam suaraku' }).count() === 1, 'rekam: rekaman masih ada setelah halaman dimuat ulang')
    }),
    tugas(R, 'rekam di soal', { ...opsi, ...HP }, async o => { await o.ke('a1-4-satz'); const s = await R.soal(o, 'a1-4'); await s.benar(); await o.kaki('fit'); await o.tombol('Rekam suaraku'); await o.ada('.mik.nyala'); await o.p.waitForTimeout(500); await o.ketuk('.mik-henti'); await o.ada('.rekam [aria-pressed]'); R.harus(await o.p.getByRole('button', { name: 'Suaraku' }).count() === 1, 'rekam di soal: rekamannya tidak bisa diputar'); await o.foot(); await o.ada('.soal') }),
    tugas(R, 'rekam ditolak', { cepat: 1 }, async o => { const { p } = o; await p.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('ditolak', 'NotAllowedError') } }); await kebicara(o); await o.tombol('Rekam suaraku'); await p.waitForFunction(() => /Izin mikrofon ditolak/.test(document.querySelector('.rekam')?.textContent)); await o.ketuk('.frow .fbtn'); await o.ada('.verdict') }),
    tugas(R, 'rekam: keluar saat merekam', opsi, async o => { const { p } = o; await p.addInitScript(() => { const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async x => (window.__s = await asli(x)) }); await kebicara(o); await o.tombol('Rekam suaraku'); await o.ada('.mik.nyala'); await o.ketuk('.frow .fbtn'); await p.waitForFunction(() => window.__s.getTracks().every(t => t.readyState === 'ended')).catch(() => R.lapor('rekam: mikrofon masih menyala setelah pindah layar')) }),
  ]
}

/** Suara: semua yang diucapkan punya rekaman, dan ucapan tidak pernah terpotong oleh ucapan berikutnya. Berjalan dengan lama yang sebenarnya. */
export const suara = R => {
  /** Catat tiap pemutaran: kalimat mana, seharusnya berapa lama, dan berapa lama sampai berhenti. */
  const sadap = async (o, peta) => {
    await o.p.addInitScript(() => { const log = (window.__log = []), P = HTMLMediaElement.prototype, main = P.play, henti = P.pause, S = window.speechSynthesis; P.play = function () { log.push({ t: performance.now(), src: this.src, at: this.currentTime }); return main.call(this) }; P.pause = function () { if (!this.paused && log.length) log.at(-1).henti ??= performance.now(); return henti.call(this) }; if (S) S.speak = u => { log.push({ t: performance.now(), mesin: u.text }) } })
    return async () => (await o.p.evaluate(() => window.__log)).map(x => { if (x.mesin) return { teks: x.mesin, mesin: true }; const u = x.src.match(/([a-c]\d-\w+)\.mp3/)?.[1], m = Object.entries(peta[u] ?? {}).find(([, [a]]) => Math.abs(a - x.at) < 0.02); return { teks: m?.[0] ?? '?', lama: m?.[1][1] ?? 0, main: x.henti ? (x.henti - x.t) / 1000 : null } })
  }
  const utuh = (o, log, kecuali = 0) => { for (const [i, x] of log.entries()) { if (x.mesin) R.lapor(`${o.nama}: "${x.teks}" memakai suara perangkat`); else if (x.main !== null && i !== log.length - kecuali) R.harus(x.main >= x.lama - 0.12, `${o.nama}: "${x.teks}" terpotong di ${x.main.toFixed(1)} dari ${x.lama.toFixed(1)} detik`) } }
  const peta = l => R.ambil('suara-' + l), diam = o => o.p.waitForFunction(() => window.__log.length && window.__log.at(-1).henti, undefined, { timeout: 15000 })
  return [
    ...LEVEL.map(l => tugas(R, `rekaman ${l}`, {}, async o => {
      const S = await peta(l), ada = (u, de, apa) => R.harus(S[u]?.[de], `rekaman ${u}: ${apa} "${de.slice(0, 60)}" belum direkam`), us = R.units.filter(u => u.level === l), e = R.pack[`${l}-tes`]
      for (const u of us) {
        for (const w of u.words) { ada(u.id, w.de, 'kata'); ada(u.id, full(w), 'kata'); if (w.pl?.length > 1 && w.k !== 'p') ada(u.id, 'die ' + w.pl, 'jamak') } for (const x of u.satz) for (const a of x.orders) ada(u.id, kalimatSatz(x, a), 'susun kalimat'); for (const x of u.endung) ada(u.id, kalimatEndung(x), 'pilih bentuk'); for (const x of u.hoeren) ada(u.id, x.de, 'dengar'); for (const x of u.fehler) ada(u.id, kalimatFehler(x), 'cari yang salah'); for (const x of u.werk) ada(u.id, full(x), 'gabung kata'); for (const x of u.rule.show) ada(u.id, x.de, 'aturan'); for (const x of u.gespraech.turns) ada(u.id, x.de, 'ngobrol')
        const f = u.lesen.paras.flat(); for (const q of u.lesen.qs) if (q.ev >= 0) ada(u.id, f[q.ev], 'bacaan'); if (u.schreiben.model.split(/\s+/).length < 90) ada(u.id, u.schreiben.model, 'contoh tulisan')
      }
      for (const q of e.parts) for (const x of q.audio ?? []) ada(e.level ? `${l}-tes` : l, x.de, 'tes level'); for (const x of e.out) if (x.skill === 'sprechen') ada(`${l}-tes`, x.model, 'contoh berbicara')
      // Potongannya ada di dalam berkasnya
      await o.ke('tes'); const lama = await o.p.evaluate(ids => Promise.all(ids.map(id => new Promise(r => { const a = new Audio(`./audio/${id}.mp3`); a.onloadedmetadata = () => r(a.duration); a.onerror = () => r(0) }))), Object.keys(S)); Object.keys(S).forEach((id, i) => { const akhir = Math.max(...Object.values(S[id]).map(([a, b]) => a + b)); R.harus(lama[i] >= akhir - 0.3, `rekaman ${id}.mp3: ${lama[i].toFixed(1)} detik, petanya sampai ${akhir.toFixed(1)}`) })
    })),
    // Obrolan terpendek tiap level: tiap giliran terdengar utuh dan berurutan, walaupun pemain langsung membalas
    ...LEVEL.map(l => tugas(R, `ucapan ngobrol ${l}`, { cepat: 1 }, async o => {
      const S = await peta(l), lama = u => u.gespraech.turns.reduce((a, t) => a + S[u.id][t.de][1], 0), u = R.units.filter(x => x.level === l && x.gespraech.turns.at(-1).who === 'du').sort((a, b) => lama(a) - lama(b))[0], T = u.gespraech.turns, baca = await sadap(o, S); await o.ke(`${u.id}-gespraech`)
      for (const [i, t] of T.entries()) { if (t.who !== 'du') { await o.p.waitForFunction(n => document.querySelectorAll('.log .line:not(.nanti)').length === n && window.__log.length === n && window.__log.at(-1).henti, i + 1, { timeout: 15000 }); await o.foot() } else if (t.pick) await o.ketuk('.reply', { teks: t.de }); else { await o.ada('.want'); await o.lay(strip(t.de).split(/\s+/)); await o.foot(); await o.kaki('fit'); await o.foot() } }
      await diam(o); const d = await baca(); R.harus(d.map(x => x.teks).join('|') === T.map(t => t.de).join('|'), `${o.nama}: terdengar ${d.length} dari ${T.length} giliran, atau urutannya lain`); utuh(o, d)
      // Penutupnya mengucapkan kalimat untuk diingat
      await o.foot(); await o.ada('.ptp-ingat'); const k = await o.teks('.ptp-ingat b'); await o.p.waitForFunction(n => window.__log.length > n && window.__log.at(-1).henti, T.length, { timeout: 15000 }); const e = await baca(); R.harus(e.at(-1).teks === k, `${o.nama}: penutup mengucapkan "${e.at(-1).teks}", yang tertulis "${k}"`); utuh(o, e)
    })),
    // Tiap permainan: jawaban yang tepat dan jawaban yang ditunjukkan sama-sama diucapkan sampai habis
    ...['artikel', 'satz', 'endung', 'hoeren', 'jamak', 'werk', 'fehler'].map(g => tugas(R, `ucapan ${g}`, { cepat: 1 }, async o => {
      const S = await peta('a1'), baca = await sadap(o, S), jawab = x => ({ artikel: () => full(x), satz: () => kalimatSatz(x), endung: () => kalimatEndung(x), hoeren: () => x.de, jamak: () => 'die ' + x.pl, werk: () => full(x), fehler: () => kalimatFehler(x) })[g](); await o.ke(`a1-2-${g}`); let s = await R.soal(o, 'a1-2')
      if (g === 'hoeren') { await diam(o); const d = await baca(); R.harus(d[0].teks === s.x.de, `${o.nama}: soalnya tidak berbunyi sendiri`); utuh(o, d) }
      await s.benar(); await o.kaki('fit'); await diam(o); let d = await baca(); R.harus(d.at(-1).teks === jawab(s.x), `${o.nama}: jawaban tepat mengucapkan "${d.at(-1).teks}"`); R.harus(d.at(-1).main >= d.at(-1).lama - 0.12, `${o.nama}: "${d.at(-1).teks}" terpotong`)
      await o.lagi(`b1-1-regel`); await o.lagi(`a1-2-${g}`); s = await R.soal(o, 'a1-2'); await s.salah(); await o.kaki('miss'); const n = (await baca()).length; await s.salah(); await o.kaki('shown'); await o.p.waitForFunction(n => window.__log.length > n && window.__log.at(-1).henti, n, { timeout: 15000 }); d = await baca(); R.harus(d.at(-1).teks === jawab(s.x) && d.at(-1).main >= d.at(-1).lama - 0.12, `${o.nama}: jawaban yang ditunjukkan mengucapkan "${d.at(-1).teks}" ${d.at(-1).main?.toFixed(1)} dari ${d.at(-1).lama} detik`)
      // Lanjut di tengah ucapan: suara soal lama tidak ikut ke soal berikutnya
      await o.ketuk('.icon[aria-label^=Dengarkan]', -1); await o.p.waitForFunction(() => window.__log.length && !window.__log.at(-1).henti); await o.ketuk('.foot .btn', -1); await o.p.waitForFunction(() => window.__log.every((x, i, a) => x.henti || i === a.length - 1)); await tidur(30); const e = await o.p.evaluate(() => window.__log.at(-1)); R.harus(e.henti || (await baca()).at(-1).teks !== jawab(s.x), `${o.nama}: ucapan soal lama terus berbunyi di soal berikutnya`)
    })),
  ]
}

/** Kota 3D dengan WebGL perangkat lunak: termuat, tergambar, bisa digeser dan diketuk, dan satu kanvas dipakai bergantian. Semua jalur lain berjalan dengan gambar datarnya. */
export const kota = R => {
  /** Banyaknya warna berbeda di sebuah bagian layar: kanvas yang gagal digambar hanya punya satu dua. */
  const warna = async (o, s) => { const b = (await o.p.locator(s).first().screenshot({ timeout: 20000 })).toString('base64'); return o.p.evaluate(async b => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, i.height * 0.25, i.width, i.height * 0.35).data, w = new Set(); for (let k = 0; k < d.length; k += 4) w.add((d[k] >> 3) << 10 | (d[k + 1] >> 3) << 5 | d[k + 2] >> 3); return w.size }, b) }
  const siap = o => o.p.waitForSelector('.adegan.ya canvas', { timeout: 40000, state: 'attached' }), opsi = { webgl: true, cepat: 1, viewport: { width: 360, height: 640 } }
  return [tugas(R, 'kota 3D', { ...opsi, simpanan: sampai('a1-3') }, async o => {
    const { p } = o, galat = []; p.on('console', m => { if (m.type() === 'error' || /Kota 3D/.test(m.text())) galat.push(m.text()) })
    await o.ke('a1'); await siap(o); await o.ada('.now h1'); const w = await warna(o, '.adegan'); R.harus(w > 60, `kota 3D: kanvasnya hanya ${w} warna`); R.harus(await o.jumlah('.adg-datar') === 0 && await o.jumlah('.adg-no') === 9, 'kota 3D: penandanya tidak lengkap')
    const kini = () => p.evaluate(() => [...document.querySelectorAll('.adg-no')].findIndex(e => e.getAttribute('aria-pressed') === 'true')), a = await kini(); R.harus(a === 2, `kota 3D: mulai di gedung ${a + 1}, harusnya 3`)
    await o.ketuk('.pnh.kanan'); await p.waitForFunction(a => [...document.querySelectorAll('.adg-no')][a + 1].getAttribute('aria-pressed') === 'true', a)
    // Usapan ke kanan membawa ke gedung sebelumnya
    const k = await p.locator('.adegan').boundingBox(), y = k.y + k.height * 0.3; await p.mouse.move(80, y); await p.mouse.down(); for (let x = 100; x <= 300; x += 20) { await p.mouse.move(x, y); await tidur(16) } await p.mouse.up(); await p.waitForFunction(a => [...document.querySelectorAll('.adg-no')].findIndex(e => e.getAttribute('aria-pressed') === 'true') <= a, a, { timeout: 5000 }).catch(() => R.lapor('kota 3D: usapan tidak memindahkan gedung'))
    // Gedung dari dekat: baloknya bisa diketuk, kanvasnya yang itu juga
    await p.evaluate(() => { document.querySelector('canvas').dataset.sama = 1 }); await o.ke('a1-3'); await siap(o); await o.ada('.works'); await tidur(600); R.harus(await o.jumlah('canvas') === 1 && await o.jumlah('canvas[data-sama]') === 1, 'kota 3D: kanvasnya tidak dipakai ulang'); const g = await p.locator('.hs-adegan').boundingBox(); let kartu = 0; for (const [u, v] of [[0.5, 0.55], [0.45, 0.65], [0.55, 0.45], [0.5, 0.75], [0.4, 0.5]]) { await p.mouse.click(g.x + g.width * u, g.y + g.height * v); await tidur(120); if (kartu = await o.jumlah('.card h2')) break } R.harus(kartu === 1, 'kota 3D: balok di gedung tidak bisa diketuk')
    R.harus(!galat.length, `kota 3D: ${galat[0]}`)
  }),
  tugas(R, 'kota 3D, layar pertama dan penutup', { ...opsi, simpanan: null }, async o => { await o.ke(''); await siap(o); R.harus(await warna(o, '.adegan') > 60, 'layar pertama: kanvasnya kosong'); await o.p.evaluate(s => localStorage.setItem('baukasten.v1', s), JSON.stringify(simpanan())); await o.p.reload(); await o.ke('a1-1-hoeren'); await R.ronde(o, { unit: 'a1-1' }); await siap(o); await tidur(500); R.harus(await warna(o, '.ptp-adegan') > 60, 'penutup: kanvasnya kosong') })]
}

/** Dua ukuran HP, terang dan gelap: tidak melebar, yang bisa ditekan tidak tertutup, dan tidak bisa digulir padahal isinya muat. */
export const muat = R => {
  const layar = ['', 'a1', 'c2', 'main', 'ulang', 'tes', 'kota', 'kata', 'sumber', 'a1-3', 'b2-1', 'c2-4', 'b2-1-kata', 'a1-3-kenal', 'b2-1-kenal', 'a1-3-regel', 'a1-3-lesen', 'a1-3-schreiben', 'c1-3-schreiben', 'a1-3-tes', 'cari', 'tes-b1', 'campur', 'a1-3-artikel', 'c1-6-gespraech']
  return [[360, 640], [390, 844]].flatMap(([width, height]) => ['light', 'dark'].map(colorScheme => tugas(R, `muat ${width}x${height} ${colorScheme}`, { viewport: { width, height }, colorScheme }, async o => {
    for (const h of layar) {
      await o.lagi(h); await o.ada('main h1, main h2, main b, main .soal'); await o.tenang(); await tidur(60); R.hitung.periksa++
      const x = await o.p.evaluate(() => {
        // Deretan pita mendatar yang berisi sesuatu; sela lebih dari 40px dihitung kosong
        const pita = [], isi = [...document.querySelectorAll('main *')].filter(e => e.checkVisibility?.({ checkOpacity: false }) !== false && !e.closest('.sr,.nav,.hs-bar,.foot') && (e.matches('button,input,textarea,svg,canvas,img,.adegan,.kartu') || [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())))
        for (const e of isi) { const b = e.getBoundingClientRect(); if (b.height && b.width) pita.push([b.top + scrollY, b.bottom + scrollY]) } pita.sort((a, b) => a[0] - b[0]); let habis = 0, kosong = 0; for (const [a, b] of pita) { if (a - habis > 40) kosong += a - habis - 24; habis = Math.max(habis, b) }
        const r = robot.periksa(), nav = document.querySelector('.nav'), akhir = nav && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().height : 0; return { ...r, kosong: Math.round(kosong), akhir }
      })
      if (x.lebar > 1) R.lapor(`${o.nama} #${h}: melebar ${x.lebar}px`); if (x.gulir > 1 && x.gulir <= x.kosong) R.lapor(`${o.nama} #${h}: bisa digulir ${x.gulir}px padahal ada ${x.kosong}px kosong`); if (process.env.RINCI) console.log(o.nama, '#' + h, JSON.stringify(x))
    }
  })))
}
