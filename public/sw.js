/* Mode tanpa internet untuk situs web (aplikasi Android tidak memakainya: semua berkasnya sudah ada di HP).

   Aturannya: satu halaman hanya menerima berkas dari rilis yang sama dengan halaman itu.
   - Halaman diambil dari internet dulu; kalau tidak ada internet, dari simpanan.
   - Berkas lain diambil dari simpanan dulu. Yang belum ada diunduh, dicocokkan sidiknya, lalu disimpan.
   - Rilis baru dipasang diam-diam dan baru bertugas setelah semua tab situs ini ditutup. Sampai saat itu, halaman rilis baru langsung ke internet;
     tanpa internet, yang terbuka tetap rilis lama seutuhnya. Jangan tambahkan skipWaiting: mengganti service worker di tengah perpindahan halaman
     bisa membuat halaman rilis lama menerima data rilis baru, dan di Chromium kadang membuat halamannya menggantung (terjadi saat diuji).

   Baris VERSI di bawah diisi alat/luring.mjs saat build. Selama masih kosong, berkas ini tidak melakukan apa-apa. */
const VERSI = '', INTI = [], SIDIK = {};
const ISI = 'polikambing-isi', TAMU = 'polikambing-tamu', SABAR = 4000;
const AKAR = new URL('./', self.location.href);
const kenal = j => Object.hasOwn(SIDIK, j);
const kunci = j => new URL(`${j}?sidik=${j.endsWith('.html') ? VERSI : SIDIK[j]}`, AKAR).href;
const versiDari = t => /<meta name="versi" content="(\w+)">/.exec(t)?.[1];

async function sidikDari(b) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  return Array.from(d.slice(0, 8), x => x.toString(16).padStart(2, '0')).join('');
}
class Usang extends Error {}   // server sudah memakai rilis lain

/** Ambil dari simpanan, atau unduh lalu simpan. Melempar Usang bila isinya dari rilis lain. */
async function ambil(j) {
  const c = await caches.open(ISI), ada = await c.match(kunci(j));
  if (ada) return ada;
  const r = await fetch(AKAR.href + j, { cache: 'no-cache' });
  if (!r.ok) { if (r.status === 404) throw new Usang(j); throw new Error(`${j} ${r.status}`); }
  const b = await r.arrayBuffer();
  if ((j.endsWith('.html') ? versiDari(new TextDecoder().decode(b)) !== VERSI : await sidikDari(b) !== SIDIK[j])) throw new Usang(j);
  const jadi = () => new Response(b, { headers: { 'content-type': r.headers.get('content-type') ?? '', 'content-length': String(b.byteLength) } });
  await c.put(kunci(j), jadi()).catch(() => {});   // penyimpanan penuh: tetap jalan, hanya tidak tersimpan
  return jadi();
}

/* ── Tamu: halaman dari rilis lain yang dibuka selagi versi ini masih bertugas ── */
const tamu = new Map(), alamatTamu = id => AKAR.href + id;
/** Dicatat di penyimpanan, karena browser boleh mematikan dan menghidupkan lagi service worker kapan saja. */
async function catatTamu(id) { tamu.set(id, true); await (await caches.open(TAMU)).put(alamatTamu(id), new Response('')); }
async function adalahTamu(id) {
  if (!id) return false;
  if (!tamu.has(id)) tamu.set(id, !!await (await caches.open(TAMU)).match(alamatTamu(id)));
  return tamu.get(id);
}

async function halaman(e, j) {
  const nama = j === '' || j.endsWith('/') ? j + 'index.html' : j, punya = kenal(nama) && nama.endsWith('.html');
  const simpanan = async () => punya ? (await caches.open(ISI)).match(kunci(nama)) : undefined;
  const internet = fetch(e.request).catch(() => null);
  // internet yang sangat lambat dianggap tidak ada, asal halamannya sudah tersimpan
  const r = await Promise.race([internet, new Promise(x => setTimeout(x, SABAR))]) ?? await simpanan() ?? await internet;
  if (!r) return punya ? Response.error() : Response.redirect(new URL(kenal(`${j}/index.html`) ? `${j}/` : './', AKAR));   // alamat tak dikenal: ke halaman depan
  if (r.status >= 500) return await simpanan() ?? r;
  if (!r.ok || !/html/.test(r.headers.get('content-type') ?? '')) return r;
  const t = await r.text(), kepala = new Headers(r.headers); kepala.delete('content-encoding'); kepala.delete('content-length');
  if (versiDari(t) !== VERSI) {
    if (!e.resultingClientId) return await simpanan() ?? Response.error();   // browser lama tidak menyebut nomor tab: tetap di rilis ini
    await catatTamu(e.resultingClientId);
  }
  return new Response(t, { status: r.status, headers: kepala });
}

async function berkas(e, j) {
  if (await adalahTamu(e.clientId)) return fetch(e.request);   // jangan campuri, jangan simpan
  let r;
  try { r = await ambil(j); } catch (x) {
    if (!(x instanceof Usang)) return Response.error();
    (await self.clients.get(e.clientId))?.postMessage('usang');
    return new Response('Rilis baru sudah terbit. Muat ulang halamannya.', { status: 409 });
  }
  const p = /^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range') ?? '');
  if (!p) return r;
  // pemutar audio meminta sepotong-sepotong
  const b = await r.arrayBuffer(), a = +p[1], z = Math.min(p[2] ? +p[2] : b.byteLength - 1, b.byteLength - 1);
  if (a > z) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${b.byteLength}` } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'content-length': String(z - a + 1), 'content-range': `bytes ${a}-${z}/${b.byteLength}`, 'accept-ranges': 'bytes' } });
}

if (VERSI) {
  self.addEventListener('install', e => e.waitUntil(Promise.all(INTI.map(j => ambil(j)))));
  self.addEventListener('activate', e => e.waitUntil((async () => {
    const c = await caches.open(ISI), sah = new Set(Object.keys(SIDIK).map(kunci));
    for (const q of await c.keys()) if (!sah.has(q.url)) await c.delete(q);
    await caches.delete(TAMU);
  })()));
  self.addEventListener('fetch', e => {
    const u = new URL(e.request.url);
    if (e.request.method !== 'GET' || u.origin !== AKAR.origin || !u.pathname.startsWith(AKAR.pathname)) return;
    const j = decodeURIComponent(u.pathname.slice(AKAR.pathname.length));
    if (e.request.mode === 'navigate') e.respondWith(halaman(e, j));
    else if (kenal(j)) e.respondWith(berkas(e, j));
  });
}
