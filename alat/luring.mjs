// Plugin Vite untuk mode tanpa internet di web: mencap sw.js dengan sidik (hash) semua berkas hasil build.
// Dengan sidik itu, sw.js bisa menolak data atau audio dari rilis lain walaupun nama berkasnya sama.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const LEWATI = /^sw\.js$|\.map$|^perbarui\.html$/;                                  // perbarui.html hanya untuk aplikasi Android
const INTI = /\.html$|\.webmanifest$|^assets\/|\/font\/|(^|\/)ikon[^/]*\.(svg|png)$/;   // disiapkan di awal; data dan audio menyusul saat dipakai
const META = /<meta name="versi" content="\w*">/;
const sidik = b => createHash('sha256').update(b).digest('hex').slice(0, 16);

/** Cap folder hasil build. Boleh diulang pada folder yang sama. */
export function cap(akar) {
  const sw = join(akar, 'sw.js');
  if (!existsSync(sw)) return null;
  const berkas = readdirSync(akar, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
    .map(f => join(f.parentPath, f.name).slice(akar.length + 1).replaceAll('\\', '/')).filter(f => !LEWATI.test(f)).sort();
  const html = new Map(), daftar = {};
  for (const f of berkas) {
    const b = readFileSync(join(akar, f));
    if (f.endsWith('.html')) html.set(f, b.toString().replace(META, ''));
    daftar[f] = sidik(html.get(f) ?? b);
  }
  const versi = sidik(JSON.stringify(daftar)), inti = berkas.filter(f => INTI.test(f));
  // versinya ditulis di tiap halaman, supaya sw.js tahu halaman itu dari rilis yang mana
  for (const [f, t] of html) writeFileSync(join(akar, f), t.replace(/<meta charset[^>]*>/i, `$&<meta name="versi" content="${versi}">`));
  const cap = `const VERSI = '${versi}', INTI = ${JSON.stringify(inti)}, SIDIK = ${JSON.stringify(daftar)};`;
  writeFileSync(sw, readFileSync(sw, 'utf8').replace(/^const VERSI = .*$/m, () => cap));
  return { versi, berkas: berkas.length, inti: inti.length };
}

export function luring() {
  let akar = '', gagal = false;
  return {
    name: 'luring', apply: 'build', enforce: 'post',
    configResolved(c) { akar = resolve(c.root, c.build.outDir); },
    buildEnd(e) { gagal = !!e; },
    closeBundle() {
      if (gagal) return;
      const t = performance.now(), h = cap(akar);
      if (h) console.log(`mode tanpa internet: versi ${h.versi}, ${h.berkas} berkas dicap, ${h.inti} disiapkan di awal (${Math.round(performance.now() - t)} ms)`);
    },
  };
}
