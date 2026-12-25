/* Cetak soal acak untuk dibaca manusia.
   node mandarin/tes/permainan-soal.mjs jalur|sisip|jebakan|rakit [level 1-6 | 0 = semua] [banyak=50] [benih=1] [lain]
   Jalur: tiap soal beserta semua urutan yang diterima ("lain" = hanya soal yang punya urutan lain). Jebakan: urutan salah yang ditanam di papan Jalur. Sisip: kalimat berceruk (‸ ditandai di layar, □ harus dicari, ◇ celah lain yang juga diterima), kunci, dan pengecohnya.
   Rakit: semua hanzi yang boleh keluar beserta dua bagiannya, dan pemeriksaan jumlah goresan memakai sumber/hanzi-writer-data kalau foldernya ada. */
import { existsSync, readFileSync } from 'node:fs';
import { akar, benih, muat } from './permainan-muat.mjs';
const [apa = 'jalur', lv = '0', banyak = '50', b = '1', lain = ''] = process.argv.slice(2);
const M = await muat({ D: 'inti/data', J: 'permainan/jalur/buat', S: 'permainan/sisip/susun', R: 'permainan/rakit/susun' });
const semua = []; for (const l of [1, 2, 3, 4, 5, 6]) semua.push(await M.D.muatLevel(l));
const kocok = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
for (const l of +lv ? [+lv] : [1, 2, 3, 4, 5, 6]) {
  Math.random = benih(+b * 100 + l); const r = benih(+b * 1000 + l), kal = semua[l - 1].kalimat;
  if (apa === 'rakit') {
    globalThis.komp ??= M.R.rapikan(await M.D.muatKomponen()); globalThis.sudah ??= new Set();
    const gor = c => { const f = `${akar}/sumber/hanzi-writer-data/package/${c}.json`; return existsSync(f) ? JSON.parse(readFileSync(f)).strokes.length : 0; };
    const o = {}, beda = []; let n = 0, semuaA = 0;
    for (const c of new Set(semua[l - 1].kata.flatMap(k => [...k.h]))) {
      if (sudah.has(c) || !komp[c]) continue; sudah.add(c); semuaA++;
      if (!await M.R.sah(c, komp[c])) continue;
      n++; (o[komp[c].s] ??= []).push(`${c}=${komp[c].b.join('')}`);
      const [x, a, z] = [c, ...komp[c].b].map(gor); if (x && a && z && a + z !== x) beda.push(`${c} ${x} ≠ ${a}+${z}`);
    }
    console.log(`\n== Rakit HSK ${l}: ${n} dari ${semuaA} hanzi baru boleh keluar; jumlah goresan tidak cocok: ${beda.join(', ') || 'tidak ada'}`);
    for (const s in o) console.log(`${s} ${o[s].join(' ')}`);
    continue;
  }
  if (apa === 'jalur' || apa === 'jebakan') {
    const s = M.J.stokSoal(kal, l, M.D.kataHanzi);
    console.log(`\n== Jalur HSK ${l}: ${s.length} soal dari ${kal.length} kalimat (${s.filter(x => x.kal.au).length} bersuara); ${s.filter(x => x.terima.length > 1).length} punya urutan lain`);
    for (const x of kocok(lain ? s.filter(x => x.terima.length > 1) : s, r).slice(0, +banyak)) {
      console.log(`${x.kata.map(t => t.h).join(' ')}  | ${x.kal.a}`);
      for (const u of apa === 'jebakan' ? M.J.jebakanUrutan(x, M.D.kataHanzi).slice(0, 4) : x.terima.slice(1)) console.log(`      ${u.join(' ')}`);
    }
  } else {
    const c = M.S.calon(kal), jml = [...c].map(([k, v]) => `${k} ${v.length} (letaknya bisa ditanya ${v.filter(x => x.cari).length})`).join(', ');
    console.log(`\n== Sisip HSK ${l}: ${jml}`);
    const o = []; while (o.length < +banyak) o.push(...M.S.susunPutaran(kal, l));
    for (const x of o.slice(0, +banyak)) {
      const u = x.unit.map((t, i) => `${i === x.target ? x.mode === 'tandai' ? '‸' : '□' : x.terima.includes(i) ? '◇' : ''}${t.h}`).join(' ');
      console.log(`${x.mode.padEnd(6)} ${x.target === x.unit.length ? u + (x.mode === 'tandai' ? '‸' : '□') : u}  ⟶ ${x.jawab || '(utuh)'}   [${x.pilih.map(p => p.h).filter(h => h !== x.jawab).join(' ')}]  | ${x.s.a}`);
    }
  }
}
