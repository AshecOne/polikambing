// Server berkas kecil untuk tes: melayani hasil build seperti hosting aslinya (folder tanpa garis miring dialihkan, potongan audio, 404).
// Pakai: node tes/server.mjs <folder> <port>     atau  const s = await layani(folder)  → s.alamat, s.akar, s.tutup()
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const JENIS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };

/** `akar`, `mati`, dan `tunda` boleh diganti selagi jalan: tes mode tanpa internet memakainya untuk meniru rilis baru, internet putus, dan internet lambat. */
export function layani(akar, port = 0) {
  const o = { akar, alamat: '', mati: false, tunda: 0, catatan: [] };
  const s = createServer(async (q, r) => {
    o.catatan.push(q.url);
    if (o.mati) return void r.destroy();
    if (o.tunda) await new Promise(x => setTimeout(x, o.tunda));
    const kirim = (kode, kepala = {}, isi) => { r.writeHead(kode, kepala); r.end(q.method === 'HEAD' ? undefined : isi); };
    try {
      const jalan = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(o.akar, normalize(jalan));
      if (!f.startsWith(o.akar.replace(/\/$/, ''))) return kirim(403);
      const s = await stat(f);
      if (s.isDirectory() && !jalan.endsWith('/')) return kirim(308, { location: jalan + '/' });
      const b = await readFile(s.isDirectory() ? join(f, 'index.html') : f), etag = `"${createHash('sha1').update(b).digest('hex')}"`;
      const kepala = { 'content-type': JENIS[s.isDirectory() ? '.html' : extname(f)] ?? 'application/octet-stream', etag, 'accept-ranges': 'bytes', 'cache-control': jalan.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate' };
      if (q.headers['if-none-match'] === etag) return kirim(304, kepala);
      const p = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? '');
      if (p && (p[1] || p[2])) {
        const a = p[1] ? +p[1] : b.length - +p[2], z = Math.min(p[1] && p[2] ? +p[2] : b.length - 1, b.length - 1);
        return a > z ? kirim(416, { 'content-range': `bytes */${b.length}` }) : kirim(206, { ...kepala, 'content-range': `bytes ${a}-${z}/${b.length}`, 'content-length': z - a + 1 }, b.subarray(a, z + 1));
      }
      kirim(200, { ...kepala, 'content-length': b.length }, b);
    } catch { kirim(404, { 'content-type': 'text/plain; charset=utf-8' }, 'tidak ada'); }
  });
  return new Promise((jadi, gagal) => s.once('error', gagal).listen(port, '127.0.0.1', () => jadi(Object.assign(o, { alamat: `http://localhost:${s.address().port}/`, tutup: () => { s.closeAllConnections(); return new Promise(x => s.close(x)); } }))));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const [dir, port] = process.argv.slice(2); console.log((await layani(dir, +port || 0)).alamat); }
