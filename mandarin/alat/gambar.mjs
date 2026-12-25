/* Gambar soal: OpenMoji 17 garis hitam -> SVG kecil di public/mandarin/gambar/.
   Pakai: node mandarin/alat/gambar.mjs <folder openmoji/black/svg> <gambar.ts> <folder hasil>
   Yang dilakukan: buang pembungkus, id, dan atribut kosong; warna jadi currentColor (dipakai sebagai topeng, jadi ikut tema); angka dua desimal; kotak dipotong pas ke gambarnya.
   Tiap hasil dibandingkan dengan aslinya per piksel. */
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.cwd() + '/')('playwright');
const [dari, peta, ke] = process.argv.slice(2);
const kode = [...new Set([...readFileSync(peta, 'utf8').matchAll(/\['([0-9A-F]{4,5}(?:-[0-9A-F]{4,5})*)',/g)].map(m => m[1]))];
mkdirSync(ke, { recursive: true });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 400, height: 400 } });
await p.setContent('<body style="margin:0"></body>');
let total = 0; const beda = [];
for (const k of kode) {
  const asli = readFileSync(`${dari}/${k}.svg`, 'utf8');
  const h = await p.evaluate(async asli => {
    const ns = 'http://www.w3.org/2000/svg', doc = new DOMParser().parseFromString(asli, 'image/svg+xml'), sumber = document.importNode(doc.documentElement, true);
    document.body.replaceChildren(sumber); sumber.setAttribute('width', 720); sumber.setAttribute('height', 720);
    const bulat = x => { const s = String(Math.round(x * 100) / 100); return s.replace(/^(-?)0\./, '$1.'); };
    const jalur = d => { // pecah menurut perintah; bendera busur boleh menempel
      const t = []; let i = 0, c = '', n = 0; const angka = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy;
      while (i < d.length) { const z = d[i]; if (/[\s,]/.test(z)) { i++; continue; } if (/[a-z]/i.test(z)) { c = z; n = 0; t.push(z); i++; continue; }
        if (/a/i.test(c) && (n % 7 === 3 || n % 7 === 4)) { t.push(z); i++; n++; continue; }
        angka.lastIndex = i; const m = angka.exec(d); if (!m) throw new Error('jalur ' + d.slice(i, i + 20)); t.push(bulat(+m[0])); i = angka.lastIndex; n++; }
      return t.reduce((s, x) => s + (s && !/[a-z]$/i.test(s) && !/^[a-z-]/i.test(x) ? ' ' : '') + x, '');
    };
    const POKOK = { fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2' };
    const AWAL = { fill: 'rgb(0, 0, 0)', stroke: 'none', 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'stroke-width': '1px', 'stroke-miterlimit': '4', opacity: '1', 'fill-rule': 'nonzero', 'stroke-dasharray': 'none' };
    const isi = []; let ada = null; const balik = sumber.getScreenCTM().inverse();
    for (const e of sumber.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon')) {
      if (e.closest('defs,clipPath,mask,symbol')) throw new Error('pakai defs');
      const g = getComputedStyle(e), nilai = n => { const v = g.getPropertyValue(n); return n === 'stroke-width' ? String(parseFloat(v)) : v; };
      if (g.display === 'none' || (g.fill === 'none' && g.stroke === 'none') || g.opacity === '0') continue;
      const s = document.createElementNS(ns, e.tagName);
      for (const a of ['d', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height']) if (e.hasAttribute(a)) { const v = e.getAttribute(a); s.setAttribute(a, a === 'd' ? jalur(v) : v.trim().split(/[\s,]+/).map(x => bulat(+x)).join(' ')); }
      const m = balik.multiply(e.getScreenCTM()), id = [m.a - 1, m.b, m.c, m.d - 1, m.e, m.f].every(x => Math.abs(x) < 1e-3);
      if (!id) s.setAttribute('transform', `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map(x => +x.toFixed(4)).join(' ')})`);
      const warna = v => (v === 'none' ? 'none' : 'currentColor');
      if (warna(nilai('fill')) !== POKOK.fill) s.setAttribute('fill', warna(nilai('fill')));
      if (warna(nilai('stroke')) !== POKOK.stroke) s.setAttribute('stroke', warna(nilai('stroke')));
      else for (const n of ['stroke-linecap', 'stroke-linejoin', 'stroke-width']) if (nilai(n) !== POKOK[n]) s.setAttribute(n, nilai(n));
      for (const n of ['opacity', 'fill-rule', 'stroke-dasharray']) if (nilai(n) !== AWAL[n]) s.setAttribute(n, nilai(n));
      isi.push(s.outerHTML.replace(' xmlns="' + ns + '"', '').replace(/><\/\w+>$/, '/>'));
    }
    const gambar = (svg, vb) => new Promise((ya, tidak) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 288; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 288, 288); ya(x.getImageData(0, 0, 288, 288).data); }; im.onerror = tidak;
      im.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/<svg[^>]*>/, m => m.replace(/ (width|height|viewBox)="[^"]*"/g, '').replace(/>$/, ` width="288" height="288" viewBox="${vb}">`))); });
    const buka = vb => `<svg xmlns="${ns}" viewBox="${vb}" ${Object.entries(POKOK).map(([a, v]) => `${a}="${v}"`).join(' ')}>`;
    const A = await gambar(asli, '0 0 72 72'), B = await gambar(buka('0 0 72 72') + isi.join('') + '</svg>', '0 0 72 72');
    let n = 0, tinta = 0; let x0 = 288, y0 = 288, x1 = 0, y1 = 0;
    for (let i = 3; i < A.length; i += 4) { if (A[i] > 40) { tinta++; const q = (i - 3) / 4, x = q % 288, y = (q / 288) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (Math.abs(A[i] - B[i]) > 90) n++; }
    const w = (x1 - x0 + 1) / 4, t = (y1 - y0 + 1) / 4, sisi = Math.min(72, Math.ceil(Math.max(w, t, 44) + 1)), kotak = [x0 / 4 - (sisi - w) / 2, y0 / 4 - (sisi - t) / 2].map(v => +v.toFixed(1));
    return { svg: buka(`${kotak.join(' ')} ${sisi} ${sisi}`) + isi.join('') + '</svg>\n', beda: n / tinta };
  }, asli).catch(e => { throw new Error(k + ': ' + e.message); });
  writeFileSync(`${ke}/${k}.svg`, h.svg); total += h.svg.length; if (h.beda > 0.01) beda.push(`${k} ${(h.beda * 100).toFixed(1)}%`);
}
for (const f of readdirSync(ke)) if (!kode.includes(f.replace('.svg', ''))) unlinkSync(`${ke}/${f}`);
await b.close();
console.log(`${kode.length} gambar, ${(total / 1024).toFixed(0)} kB. Berbeda dari aslinya: ${beda.join(', ') || 'tidak ada'}`);
