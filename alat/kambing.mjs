// "Tanya kambing" di komputer sendiri: alamat yang sama dengan di Vercel, dipasang di `npm run dev` dan `npm run preview`.
//   node alat/kambing.mjs [port]     servernya saja, misalnya untuk aplikasi di emulator (lihat README)
// Key dibaca dari environment, atau dari ~/.config/polikambing/kambing.env. Tidak pernah masuk ke hasil build.
import { createServer } from 'node:http';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { lapor, OPTIONS, tanya } from '../server/kambing.mjs';

const BOLEH = /^(DEEPSEEK_API_KEY|KAMBING_\w+|DISCORD_LAPORAN)$/;   // isi lain di berkas itu diabaikan
export function siapkanKunci() {
  // discord-laporan.env dibuat oleh `node alat/discord.mjs pasang`: laporan dari emulator masuk ke channel yang sama dengan yang tayang
  if (!process.env.DEEPSEEK_API_KEY) for (const f of ['kambing.env', 'discord-laporan.env']) try { for (const b of readFileSync(`${homedir()}/.config/polikambing/${f}`, 'utf8').split('\n')) { const m = /^\s*(\w+)\s*=\s*(.*?)\s*$/.exec(b); if (m && BOLEH.test(m[1])) process.env[m[1]] ??= m[2].replace(/^(['"])(.*)\1$/, '$2'); } } catch { /* belum ada */ }
  return !!process.env.DEEPSEEK_API_KEY;
}
/** Laporan dari `npm run dev` dan emulator, selain yang dikirim ke Discord. Dibaca dengan `node alat/laporan.mjs`. */
export const LAPORAN = new URL('../tes/hasil/laporan-lokal.jsonl', import.meta.url);
const JALUR = { '/api/kambing/': tanya, '/api/lapor/': lapor };
export async function pasang(q, r, lanjut) {
  const f = JALUR[new URL(q.url, 'http://x').pathname.replace(/\/?$/, '/')];
  if (!f || !['POST', 'OPTIONS'].includes(q.method)) return lanjut();
  const henti = new AbortController(); r.on('close', () => henti.abort());
  const isi = []; for await (const p of q) isi.push(p);
  const h = await (q.method === 'OPTIONS' ? OPTIONS : f)(new Request('http://localhost' + q.url, { method: q.method, headers: q.headers, body: q.method === 'POST' ? Buffer.concat(isi) : undefined, signal: henti.signal }));
  if (f === lapor && q.method === 'POST' && h.status === 200) { const { ruang, level, mode, alasan, bahas, t, j } = JSON.parse(Buffer.concat(isi).toString()); mkdirSync(new URL('.', LAPORAN), { recursive: true }); appendFileSync(LAPORAN, JSON.stringify({ kapan: new Date().toISOString(), ruang, level, mode, alasan, bahas, t, j }) + '\n'); }
  r.writeHead(h.status, Object.fromEntries(h.headers));
  try { if (h.body) for await (const p of h.body) r.write(p); } catch { /* pembacanya pergi */ }
  r.end();
}
/** @returns {import('vite').Plugin} */
export const kambing = () => { const f = s => { siapkanKunci(); s.middlewares.use((q, r, l) => void pasang(q, r, l)); }; return { name: 'kambing', configureServer: f, configurePreviewServer: f }; };

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (!siapkanKunci()) { console.error('Key belum ada. Isi DEEPSEEK_API_KEY, atau buat ~/.config/polikambing/kambing.env.'); process.exit(1); }
  const port = +process.argv[2] || 5320;
  createServer((q, r) => void pasang(q, r, () => { r.writeHead(404); r.end(); })).listen(port, '127.0.0.1', () => console.log(`Tanya kambing siap di http://127.0.0.1:${port}/api/kambing/`));
}
