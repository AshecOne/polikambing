// Jalankan semua tes, beberapa sekaligus. Dipakai sama persis di komputer sendiri dan di GitHub Actions.
//   node tes/semua.mjs                          semuanya, dari kode yang ada sekarang (membangun situsnya dulu)
//   node tes/semua.mjs data gabungan            grup atau nama tertentu saja; lihat daftarnya dengan --daftar
//   node tes/semua.mjs --situs dist             pakai hasil build yang sudah ada
//   node tes/semua.mjs --proses 2               batas tes yang berjalan bersamaan
// Tes ditemukan dari berkas yang ada. Yang belum ada dilewati dengan pesan, bukan diam-diam dianggap lulus.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { layani } from './server.mjs';

const akar = resolve(import.meta.dirname, '..'), hasil = join(akar, 'tes/hasil'), arg = process.argv.slice(2);
const opsi = (n, d) => { const i = arg.indexOf('--' + n); return i < 0 ? d : arg.splice(i, 2)[1]; }, tanda = n => { const i = arg.indexOf('--' + n); return i >= 0 && !!arg.splice(i, 1); };
const proses = +opsi('proses', Math.max(2, Math.min(4, availableParallelism() - 1))), situsAda = opsi('situs', ''), daftarSaja = tanda('daftar');
const isi = d => existsSync(join(akar, d)) ? readdirSync(join(akar, d)).filter(f => /\.(mjs|py)$/.test(f)) : [];
const jalankan = f => f.endsWith('.py') ? ['python3', f] : [process.execPath, f];

/* ── Daftar tes ── */
const semua = [], dilewati = [], dipakai = new Set();
const tambah = (grup, nama, berkas, ...a) => { dipakai.add(berkas); if (existsSync(join(akar, berkas))) semua.push({ grup, nama, cmd: s => [...jalankan(berkas), ...a.map(x => typeof x === 'function' ? x(s) : x)] }); else if (!dilewati.some(d => d[1] === berkas)) dilewati.push([grup, berkas]); };
semua.push({ grup: 'tipe', nama: 'tipe', cmd: () => [join(akar, 'node_modules/.bin/tsc'), '--noEmit'] });
{
  const data = isi('mandarin/tes').filter(f => /^data/.test(f)); for (const f of data) tambah('data', 'mandarin-' + f.replace(/\.\w+$/, ''), 'mandarin/tes/' + f);
  if (!data.length) dilewati.push(['data', 'mandarin/tes/data*']);
}
for (const m of ['nada', 'embus', 'jalur', 'lima', 'sisip', 'tulis', 'rakit', 'dikte']) tambah('mandarin', 'mandarin-' + m, 'mandarin/tes/permainan.mjs', m, '--alamat', s => s.alamat);
for (const l of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) tambah('jerman', 'jerman-' + l, 'jerman/tes/main.mjs', s => s.alamat + 'jerman/index.html', l);
if (existsSync(join(akar, 'jerman/tes/jalur.mjs'))) for (const [, j] of readFileSync(join(akar, 'jerman/tes/jalur.mjs'), 'utf8').matchAll(/^export const (\w+) = R =>/gm)) tambah('jalur', 'jerman-' + j, 'jerman/tes/main.mjs', s => s.alamat + 'jerman/index.html', j);
tambah('gabungan', 'gabungan', 'tes/gabungan.mjs', s => s.akar); tambah('gabungan', 'luring', 'tes/luring.mjs', s => s.akar);
/* Berkas pembantu, bukan tes. Berkas lain yang tidak dikenal dilaporkan supaya tidak terlupa. */
const pembantu = new Set(['tes/server.mjs', 'tes/potret.mjs', 'tes/semua.mjs', 'jerman/tes/alat.mjs', 'jerman/tes/jalur.mjs', 'mandarin/tes/muat-ts.mjs', 'mandarin/tes/permainan-muat.mjs', 'mandarin/tes/permainan-soal.mjs']);
const ruang = readdirSync(akar).filter(d => existsSync(join(akar, d, 'index.html')) && existsSync(join(akar, d, 'tes')));   // tiap folder bahasa yang punya tes
for (const d of ['tes', ...ruang.map(r => r + '/tes')]) for (const f of isi(d)) if (!dipakai.has(`${d}/${f}`) && !pembantu.has(`${d}/${f}`)) { if (f.endsWith('.mjs')) tambah(d.split('/')[0] === 'tes' ? 'gabungan' : d.split('/')[0], `${d.split('/')[0]}-${f.slice(0, -4)}`, `${d}/${f}`); }

const pilih = arg.length ? semua.filter(t => arg.includes(t.grup) || arg.includes(t.nama)) : semua, asing = arg.filter(a => !semua.some(t => t.grup === a || t.nama === a) && !dilewati.some(d => d[0] === a));
if (asing.length) { console.error(`Tidak dikenal: ${asing.join(', ')}. Lihat --daftar.`); process.exit(2); }
if (daftarSaja) { for (const g of new Set(semua.map(t => t.grup))) console.log(`${g}: ${semua.filter(t => t.grup === g).map(t => t.nama).join(' ')}`); for (const [g, f] of dilewati) console.log(`dilewati (${g}): ${f} belum ada`); process.exit(0); }

/* ── Jalankan ── */
const jalan = (cmd, env = {}) => new Promise(r => { const t = Date.now(), p = spawn(cmd[0], cmd.slice(1), { cwd: akar, env: { ...process.env, ...env } }); let o = ''; p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); p.on('error', e => r({ kode: 1, o: String(e), d: 0 })); p.on('close', kode => r({ kode: kode ?? 1, o: o.trim(), d: (Date.now() - t) / 1000 })); });
mkdirSync(hasil, { recursive: true });
let situs = situsAda && resolve(situsAda);
if (!situs && pilih.some(t => !['tipe', 'data'].includes(t.grup))) {
  situs = join(hasil, 'situs');
  for (const c of [[process.execPath, 'jerman/alat/index.mjs'], [process.execPath, 'node_modules/vite/bin/vite.js', 'build', '--outDir', situs, '--emptyOutDir']]) { const r = await jalan(c); if (r.kode) { console.error(`GAGAL membangun situs\n${r.o}`); process.exit(1); } }
  console.log('situs dibangun');
}
const s = situs ? await layani(situs) : {}, antre = [...pilih], gagal = [], t0 = Date.now(); if (situs) s.akar = situs;
await Promise.all(Array.from({ length: Math.min(proses, antre.length) }, async () => {
  for (let t; (t = antre.shift());) {
    const r = await jalan(t.cmd(s)); writeFileSync(join(hasil, t.nama + '.log'), r.o + '\n');
    const lewat = /^DILEWATI/m.exec(r.o); if (r.kode) gagal.push(t.nama); if (lewat) dilewati.push([t.grup, t.nama, r.o.split('\n').find(b => b.startsWith('DILEWATI'))]);
    const ringkas = r.kode ? '\n' + r.o.split('\n').slice(-60).map(b => '    ' + b).join('\n') : ' ' + (r.o.split('\n').filter(Boolean).at(-1) ?? '').slice(0, 150);
    console.log(`${r.kode ? 'GAGAL' : lewat ? 'lewat' : 'ok   '} ${t.nama.padEnd(18)} ${r.d.toFixed(0).padStart(3)} dtk ${ringkas}`);
    for (const b of r.o.split('\n')) if (b.startsWith('PERINGATAN')) console.log('      ' + b);
  }
}));
await s.tutup?.();
const lewat = dilewati.filter(([g, f]) => !arg.length || arg.includes(g) || arg.includes(f)); for (const [, f, sebab] of lewat) console.log(`DILEWATI ${f}: ${sebab?.replace('DILEWATI: ', '') ?? 'berkasnya belum ada'}`);
console.log(`\n${pilih.length} tes, ${gagal.length} gagal${gagal.length ? ` (${gagal.join(', ')})` : ''}, ${lewat.length} dilewati, ${((Date.now() - t0) / 1000).toFixed(0)} detik. Catatan lengkap di tes/hasil/`);
process.exit(gagal.length ? 1 : 0);
