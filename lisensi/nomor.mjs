// Nomor semua kalimat Tatoeba yang dipakai materi Jerman, dan sidiknya untuk tahu apakah daftar penulis sudah tertinggal.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
const materi = new URL('../jerman/materi/', import.meta.url).pathname;
export function nomorJerman() {
  const n = new Set();
  for (const f of readdirSync(materi).filter(f => f.endsWith('.json'))) {
    const t = readFileSync(materi + f, 'utf8');
    for (const m of t.matchAll(/tatoeba:(\d+)|tatoeba\.org\/\w+\/sentences\/show\/(\d+)/g)) n.add(m[1] ?? m[2]);
    if (f.startsWith('src-')) for (const s of Object.values(JSON.parse(t))) if (/tatoeba/i.test(s.title)) for (const m of s.title.matchAll(/#(\d+)/g)) n.add(m[1]);
  }
  return n;
}
export const sidikNomor = n => createHash('sha256').update([...n].sort().join()).digest('hex').slice(0, 16);
