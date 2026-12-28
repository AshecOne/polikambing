// Baca jawaban kambing yang dilaporkan dari `npm run dev` dan emulator di komputer ini. Laporan dari aplikasi yang tayang masuk ke channel Discord pengurus.
//   node alat/laporan.mjs
import { readFileSync } from 'node:fs';
import { LAPORAN } from './kambing.mjs';

const ALASAN = { salah: 'KELIRU', kasar: 'TIDAK PANTAS', lain: 'LAINNYA' }; let isi = [];
try { isi = readFileSync(LAPORAN, 'utf8').split('\n').filter(Boolean).map(b => JSON.parse(b)).reverse(); } catch { /* belum ada laporan */ }
for (const x of isi) console.log(`${x.kapan.slice(0, 16).replace('T', ' ')} UTC · ${ALASAN[x.alasan] ?? x.alasan} · ${[x.ruang, x.level, x.mode].filter(Boolean).join(', ')}${x.bahas ? `\nSoal: ${x.bahas}` : ''}\nTanya: ${x.t || '(mulai adegan)'}\nJawab: ${x.j}\n`);
console.log(`${isi.length} laporan di komputer ini.`);
