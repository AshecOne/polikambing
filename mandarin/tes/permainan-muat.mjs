/* Memuat logika permainan (TypeScript, tanpa layar) ke Node supaya soalnya bisa diperiksa tanpa membuka browser. */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

export const akar = resolve(import.meta.dirname, '../..');
const data = join(akar, 'public/mandarin');

/* pengganti secukupnya untuk hal yang hanya ada di browser */
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.addEventListener ??= () => {};
globalThis.window ??= globalThis;
globalThis.document ??= { addEventListener() {}, documentElement: {}, hidden: false };
globalThis.location ??= { hash: '' };
const fetchAsli = globalThis.fetch;
globalThis.fetch = async (u, o) => /^\.\//.test(String(u)) ? new Response(readFileSync(join(data, String(u)))) : fetchAsli(u, o);

/** Undian yang bisa diulang: benih sama, soal sama. */
export function benih(n) { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Gabungkan beberapa berkas sumber jadi satu modul. masukan: { nama: 'permainan/jalur/buat' } */
export async function muat(masukan) {
  const isi = Object.entries(masukan).map(([n, p]) => `export * as ${n} from ${JSON.stringify(p.startsWith('/') ? p : join(akar, 'mandarin/src', p))};`).join('\n');
  const b = await rolldown({ input: 'masuk', platform: 'node', logLevel: 'silent', resolve: { extensions: ['.ts', '.tsx', '.mjs', '.js'] },
    plugins: [{ name: 'masuk', resolveId: i => (i === 'masuk' ? i : i.endsWith('.css') ? '\0css' : null), load: i => (i === 'masuk' ? isi : i === '\0css' ? '' : null) }] });
  const d = mkdtempSync(join(tmpdir(), 'permainan-')), f = join(d, 'm.mjs');
  await b.write({ file: f, format: 'esm', codeSplitting: false }); await b.close();
  try { return await import(pathToFileURL(f).href); } finally { rmSync(d, { recursive: true, force: true }); }
}
