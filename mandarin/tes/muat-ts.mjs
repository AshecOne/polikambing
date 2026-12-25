/* Supaya node bisa memuat src/inti/*.ts langsung: tambahkan .ts pada impor tanpa akhiran, dan sediakan tiruan kecil dari browser. */
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) {
  if (/^\\.\\.?\\//.test(s) && !/\\.(ts|tsx|mjs|js|json|css)$/.test(s)) try { return await n(s + '.ts', c); } catch { /* bukan .ts */ }
  return n(s, c);
}`));
const isi = new Map();
globalThis.localStorage = { getItem: k => isi.get(k) ?? null, setItem: (k, v) => { isi.set(k, String(v)); }, removeItem: k => { isi.delete(k); }, clear: () => isi.clear() };
globalThis.addEventListener = () => {}; globalThis.window = globalThis; globalThis.document = { addEventListener() {}, hidden: false };
