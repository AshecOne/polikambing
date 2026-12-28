/* Server "Tanya kambing". Key DeepSeek hanya ada di sini, tidak pernah di aplikasi.

   Yang menjaga supaya tidak disalahgunakan, dari luar ke dalam:
   1. Hanya halaman Polikambing yang diterima (Origin), dan bentuk permintaannya diperiksa ketat. Petunjuk, model, dan panjang jawaban tidak bisa diatur dari luar.
   2. Batas per jaringan di Vercel Firewall, lalu batas per menit, per perangkat, per jaringan, dan seluruh server per hari di memori.
   3. Jawaban lama yang dikirim balik sebagai obrolan harus bertanda tangan server ini, jadi tidak bisa dikarang untuk memancing model.
   4. Model menandai dulu [ok], [ruang] (bahasa ruang sebelah), atau [luar]. Tanpa [ok], tidak satu huruf pun jawabannya diteruskan.
   5. Jawabannya disaring selagi mengalir: tautan dibuang, blok kode dan petunjuk yang bocor menghentikannya. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { hitung } from './hitung.mjs';
import { ADEGAN, bocor, petunjuk, RUANG } from './petunjuk.mjs';

const angka = (n, d) => { const x = Number(process.env[n]); return process.env[n] && x >= 0 ? x : d; };
/** Bisa diganti lewat environment variable tanpa mengubah kode. */
const batas = () => ({ menit: angka('KAMBING_MENIT', 6), orang: angka('KAMBING_ORANG', 20), jaringan: angka('KAMBING_JARINGAN', 100), semua: angka('KAMBING_SEMUA', 300), luar: angka('KAMBING_LUAR', 8), lapor: 10 });
/** riwayat = tanya jawab terakhir yang diingat, paling banyak `ingat` huruf. Sama dengan di src/bersama/tanya.ts. */
export const MAKS = { pesan: 300, bahas: 160, riwayat: 6, ingat: 4000, badan: 32_000, jawab: 2400, token: 2500 };
const HARI = 86_400, ASAL = [/^https:\/\/localhost$/, /^https:\/\/polikambing\.ashecone\.page$/], LOKAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const KATA = {
  luar: r => `Di sini aku cuma bisa bantu soal bahasa ${r.bahasa} dan cara memakai aplikasi ini. Coba tanya kata atau kalimat yang sedang kamu pelajari.`,
  ruang: r => `Di ${r.nama} aku cuma membahas bahasa ${r.bahasa}. Untuk bahasa ${RUANG[r.lain].bahasa}, tanya aku di ${RUANG[r.lain].nama}, ya.`,
  gawat: () => 'Aku cuma kambing pemandu belajar, tapi aku khawatir membaca itu. Tolong bicara sekarang juga dengan orang yang kamu percaya. Di Indonesia, layanan kesehatan jiwa bisa ditelepon di 119 lalu tekan 8, dan nomor darurat 112. Kamu tidak harus menghadapinya sendirian.',
  rusak: 'Kambingnya sedang tidak bisa menjawab. Coba lagi sebentar lagi.', tutup: 'Tanya kambing sedang ditutup dulu. Bagian lain aplikasi tetap bisa dipakai.',
  menit: 'Pelan-pelan, aku masih mengunyah. Coba lagi satu menit lagi.', orang: 'Pertanyaanmu untuk hari ini sudah habis. Besok boleh tanya lagi.', semua: 'Hari ini kambingnya sudah menjawab terlalu banyak orang. Coba lagi besok.',
  bentuk: 'Pertanyaannya tidak terbaca. Muat ulang halamannya, lalu coba lagi.', lama: 'Pertanyaannya terlalu panjang.',
};

/* ── Tanda tangan dan nama samaran ── */
const rahasia = () => process.env.KAMBING_RAHASIA || createHmac('sha256', process.env.DEEPSEEK_API_KEY ?? 'lokal').update('polikambing: tanda tangan').digest('hex');
const sandi = (...x) => createHmac('sha256', rahasia()).update(JSON.stringify(x)).digest('base64url').slice(0, 27);
const tanda = (b, t, j) => sandi('jawaban', b.id, b.ruang, b.mode, t, j);
const cocok = (a, b) => typeof a === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
/** Tanggal di Indonesia barat: jatahnya kembali tengah malam WIB. */
const tanggal = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

/* ── Permintaan ── */
class Tolak extends Error { constructor(kode, pesan) { super(pesan); this.kode = kode; } }
const bersih = (s, maks) => { if (typeof s !== 'string') throw new Tolak(400, KATA.bentuk); const t = s.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}]+/gu, ' ').replace(/</g, '‹').replace(/>/g, '›').replace(/ {2,}/g, ' ').trim(); if (t.length > maks) throw new Tolak(400, KATA.lama); return t; };
function periksaAsal(q) {
  const asal = q.headers.get('origin') ?? '';
  if (!(ASAL.some(a => a.test(asal)) || (!process.env.VERCEL && LOKAL.test(asal)) || (process.env.VERCEL_ENV === 'preview' && asal === `https://${process.env.VERCEL_URL}`))) throw new Tolak(403, KATA.bentuk);
  return asal;
}
async function baca(q) {
  if (+(q.headers.get('content-length') ?? 0) > MAKS.badan) throw new Tolak(413, KATA.lama);
  const t = await q.text(); if (t.length > MAKS.badan) throw new Tolak(413, KATA.lama);
  let o; try { o = JSON.parse(t); } catch { throw new Tolak(400, KATA.bentuk); }
  if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.id !== 'string' || !/^[\w-]{16,40}$/.test(o.id) || !Object.hasOwn(RUANG, o.ruang)) throw new Tolak(400, KATA.bentuk);
  const mode = o.mode ?? 'tanya'; if (mode !== 'tanya' && !Object.hasOwn(ADEGAN, mode)) throw new Tolak(400, KATA.bentuk);
  return { id: o.id, ruang: o.ruang, mode, o };
}
/** Alamat IP dari Vercel; tidak bisa dipalsukan pemakainya. Yang disimpan hanya sidiknya, dan sidik itu berganti tiap hari. */
const jaringan = q => sandi('ip', (q.headers.get('x-vercel-forwarded-for') ?? q.headers.get('x-real-ip') ?? 'lokal').split(',')[0].trim(), tanggal());
function jatah(b, q) {
  const B = batas(), t = tanggal(), orang = sandi('orang', b.id), menit = Math.floor(Date.now() / 60_000);
  if (hitung.lihat(`luar:${t}:${orang}`) >= B.luar) throw new Tolak(429, KATA.orang);
  const [m, o, j] = hitung.naik([[`m:${orang}:${menit}`, 90], [`o:${t}:${orang}`, HARI], [`j:${t}:${jaringan(q)}`, HARI]]);
  if (m > B.menit) throw new Tolak(429, KATA.menit);
  if (o > B.orang || j > B.jaringan) throw new Tolak(429, KATA.orang);
  if (hitung.naik([[`s:${t}`, HARI]])[0] > B.semua) throw new Tolak(429, KATA.semua);   // dihitung terakhir, supaya yang sudah ditolak tidak menghabiskan jatah orang lain
  return { sisa: B.orang - o, orang };
}

/** Tanya jawab yang terbaru dulu, sampai batas banyak dan panjangnya; urutannya tetap. Yang tanda tangannya tidak cocok dibuang. */
export function ingatan(b, daftar) {
  const o = []; let n = 0;
  for (const x of (Array.isArray(daftar) ? daftar : []).slice(-MAKS.riwayat).reverse()) {
    if (!x || typeof x.t !== 'string' || typeof x.j !== 'string' || !cocok(x.s, tanda(b, x.t, x.j))) continue;
    n += x.t.length + x.j.length; if (n > MAKS.ingat) break; o.unshift(x);
  }
  return o;
}

/* ── Jawaban ── */
const TANDA = /^\s*\[(ok|ruang|luar|gawat)\]\s*/i, TAUTAN = /(?:https?:\/\/|www\.)\S+/gi;
/** Terima potongan teks dari model, keluarkan hanya yang boleh dibaca pemakai. */
export function saringan(ruang) {
  let mentah = '', status = '', keluar = '';
  return {
    get teks() { return keluar.trim(); },
    /** 'tunggu' = belum bertanda, 'ok' = `baru` boleh dikirim, 'lupa' = modelnya tidak menulis tanda, selain itu berhenti. */
    masuk(potong, habis = false) {
      mentah += potong;
      if (!status) {
        const m = TANDA.exec(mentah);
        if (!m) return { st: habis || mentah.trimStart().length > 12 ? 'lupa' : 'tunggu' };
        status = m[1].toLowerCase(); mentah = mentah.slice(m[0].length);
      }
      if (status !== 'ok') return { st: status };
      const ujung = habis ? mentah.length : Math.max(mentah.lastIndexOf(' '), mentah.lastIndexOf('\n')) + 1;   // kata yang belum utuh ditahan dulu
      const baru = mentah.slice(0, ujung).replace(TAUTAN, ''); mentah = mentah.slice(ujung); keluar += baru;
      if (ruang === 'jerman' && /\p{Script=Han}/u.test(keluar)) return { st: 'ruang' };
      if (/```|\[(ok|ruang|luar|gawat)\]|<\/?(pesan|bahasan)>/i.test(keluar) || bocor(keluar)) return { st: 'luar' };
      return { st: 'ok', baru };
    },
  };
}
async function* aliran(badan) {
  const d = new TextDecoder(); let sisa = '';
  for await (const p of badan) {
    sisa += d.decode(p, { stream: true });
    const baris = sisa.split('\n'); sisa = baris.pop();
    for (const b of baris) { if (!b.startsWith('data:')) continue; const x = b.slice(5).trim(); if (x === '[DONE]') return; try { yield JSON.parse(x).choices?.[0] ?? {}; } catch { /* baris rusak dilewati */ } }
  }
}
const kepala = asal => ({ 'access-control-allow-origin': asal, vary: 'Origin', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
const json = (kode, isi, asal) => new Response(JSON.stringify(isi), { status: kode, headers: { 'content-type': 'application/json; charset=utf-8', ...(asal ? kepala(asal) : {}) } });
const gagal = (e, asal) => { if (e instanceof Tolak) return json(e.kode, { pesan: e.message, ...(e.message === KATA.orang && { habis: true }) }, asal); console.error('kambing:', e?.name, String(e?.message ?? e).slice(0, 200)); return json(503, { pesan: KATA.rusak }, asal); };
export function OPTIONS(q) { try { const a = periksaAsal(q); return new Response(null, { status: 204, headers: { ...kepala(a), 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } }); } catch { return new Response(null, { status: 403 }); } }

/** Satu pertanyaan. Balasannya baris-baris JSON: {t} potongan teks, {ganti} ganti seluruh jawabannya, {s,sisa} penutup dengan tanda tangannya. */
export async function tanya(q) {
  let asal;
  try {
    asal = periksaAsal(q);
    const kunci = process.env.DEEPSEEK_API_KEY;
    if (!kunci || process.env.KAMBING_MATI === '1') throw new Tolak(503, KATA.tutup);
    const b = await baca(q), { o } = b, r = RUANG[b.ruang], level = r.level.test(o.level) ? o.level : r.awal, mulai = b.mode !== 'tanya' && o.tanya === '';
    const t = mulai ? '' : bersih(o.tanya, MAKS.pesan), bahas = o.bahas ? bersih(o.bahas, MAKS.bahas) : '';
    if (!t && !mulai) throw new Tolak(400, KATA.bentuk);
    const riwayat = ingatan(b, o.riwayat);
    const { sisa, orang } = jatah(b, q);
    const isi = x => x ? `<pesan>${x}</pesan>` : '(Mulai adegannya.)', ingat = '\n(Baris pertama jawabanmu hanya tandanya: [ok], [ruang], [luar], atau [gawat].)';
    const pesan = [{ role: 'system', content: petunjuk({ ruang: b.ruang, level, mode: b.mode }) }, ...riwayat.flatMap(x => [{ role: 'user', content: isi(x.t) }, { role: 'assistant', content: `[ok]\n${x.j}` }]), { role: 'user', content: `${bahas ? `<bahasan>${bahas}</bahasan>\n` : ''}${isi(t)}${ingat}` }];
    const henti = new AbortController(), jam = setTimeout(() => henti.abort(), 40_000);
    q.signal?.addEventListener('abort', () => henti.abort(), { once: true });
    const sekali = async () => { const u = await fetch(process.env.KAMBING_MODEL_URL ?? 'https://api.deepseek.com/chat/completions', {
      method: 'POST', signal: henti.signal, headers: { authorization: `Bearer ${kunci}`, 'content-type': 'application/json' },
      // user_id: nama samaran, supaya ulah satu orang tidak dianggap ulah seluruh akun
      body: JSON.stringify({ model: process.env.KAMBING_MODEL ?? 'deepseek-flash', messages: pesan, stream: true, max_tokens: MAKS.token, thinking: { type: 'enabled' }, reasoning_effort: 'low',   // berpikir sebentar: jauh lebih jarang salah tata bahasa, dan max_tokens ikut menghitung pikirannya
        user_id: `pk_${orang}` }),
    });
    if (!u.ok || !u.body) { await u.body?.cancel().catch(() => {}); throw Object.assign(new Error(`model ${u.status}`), { kode: u.status }); } return u.body; };
    // Gangguan sesaat di penyedia model dicoba sekali lagi; belum ada yang terkirim ke pemakai
    const minta = async () => { try { return await sekali(); } catch (e) { if (henti.signal.aborted || (e.kode && e.kode !== 429 && e.kode < 500)) throw e; await new Promise(f => setTimeout(f, 500)); return sekali(); } };
    let badan; try { badan = await minta(); } catch (e) { clearTimeout(jam); throw e; }
    const e = new TextEncoder();
    return new Response(new ReadableStream({
      async start(c) {
        const kirim = x => { try { c.enqueue(e.encode(JSON.stringify(x) + '\n')); } catch { henti.abort(); /* pembacanya sudah pergi */ } };
        const tolak = st => { if (st === 'luar') hitung.naik([[`luar:${tanggal()}:${orang}`, HARI]]); kirim({ ganti: KATA[st](r), sisa }); };
        try {
          let st, utuh, s;
          for (let ke = 0; ke < 2; ke++) {   // sesekali model lupa tandanya: ulangi sekali, belum ada yang terkirim
          if (ke) badan = await minta();
          st = 'tunggu'; utuh = true; s = saringan(b.ruang);
          for await (const x of aliran(badan)) {
            if (x.finish_reason === 'content_filter') st = 'luar';
            else { if (x.finish_reason && x.finish_reason !== 'stop') utuh = false; const m = s.masuk(x.delta?.content ?? ''); st = m.st; if (m.baru) kirim({ t: m.baru }); }
            if (st !== 'ok' && st !== 'tunggu') break;
            if (s.teks.length > MAKS.jawab) { utuh = false; break; }
          }
          if ((st === 'ok' || st === 'tunggu') && s.teks.length <= MAKS.jawab) { const m = s.masuk('', true); st = m.st; if (m.baru) kirim({ t: m.baru }); }
          if (st !== 'lupa') break;
          }
          if (st === 'lupa' || (st === 'ok' && !s.teks)) kirim({ galat: KATA.rusak });
          else if (st === 'ok') kirim({ teks: s.teks, s: tanda(b, t, s.teks), sisa, ...(utuh ? {} : { potong: true }) });
          else tolak(st);
        } catch (x) { if (!henti.signal.aborted) console.error('kambing:', x?.name); kirim({ galat: KATA.rusak }); } finally { clearTimeout(jam); henti.abort(); try { c.close(); } catch { /* sudah ditutup */ } }
      },
      cancel() { henti.abort(); },
    }), { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'x-accel-buffering': 'no', ...kepala(asal) } });
  } catch (e) { return gagal(e, asal); }
}

export const ALASAN = ['salah', 'kasar', 'lain'];
const NAMA_ALASAN = { salah: 'Jawabannya keliru', kasar: 'Tidak pantas', lain: 'Lainnya' }, polos = x => x.replace(/([\\*_`~|>#[\]()<@])/g, '\\$1');
/** Satu laporan menjadi satu pesan di channel pengurus. Alamat webhook-nya rahasia: siapa pun yang memilikinya bisa menulis di sana. */
async function keDiscord(x) {
  const ke = process.env.DISCORD_LAPORAN ?? '', lokal = !process.env.VERCEL;
  if (!ke && lokal) return;   // di komputer sendiri dicatat oleh alat/kambing.mjs
  if (!/^https:\/\/discord(app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(ke) && !(lokal && /^http:\/\/127\.0\.0\.1:\d+\/$/.test(ke))) throw new Tolak(503, 'Laporannya belum bisa dikirim. Coba lagi nanti.');
  const r = await fetch(ke, { method: 'POST', signal: AbortSignal.timeout(6000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    username: 'Laporan kambing', allowed_mentions: { parse: [] },
    embeds: [{ title: `${NAMA_ALASAN[x.alasan]} · ${RUANG[x.ruang].nama} ${x.level}`.trim(), color: x.alasan === 'kasar' ? 0xd3301c : 0xf0b43c, description: `**Tanya**\n${polos(x.t) || '(mulai adegan)'}\n\n**Jawab**\n${x.j}`.slice(0, 4000),
      fields: [x.bahas && { name: 'Yang sedang dibuka', value: polos(x.bahas) }, x.mode !== 'tanya' && { name: 'Latihan ngobrol', value: ADEGAN[x.mode].nama }].filter(Boolean) }] }) });
  if (!r.ok) throw new Error(`discord ${r.status}`);
}
/** Laporan jawaban. Hanya jawaban yang benar-benar keluar dari server ini yang diterima, jadi kotaknya tidak bisa diisi sampah. */
export async function lapor(q) {
  let asal;
  try {
    asal = periksaAsal(q);
    const b = await baca(q), { t, j, s, alasan, level, bahas } = b.o;
    if (typeof t !== 'string' || typeof j !== 'string' || !ALASAN.includes(alasan) || !cocok(s, tanda(b, t, j))) throw new Tolak(400, KATA.bentuk);
    if (hitung.naik([[`lapor:${tanggal()}:${sandi('orang', b.id)}`, HARI]])[0] > batas().lapor) throw new Tolak(429, 'Laporanmu hari ini sudah banyak. Terima kasih, yang lain besok saja.');
    await keDiscord({ ruang: b.ruang, level: RUANG[b.ruang].level.test(level) ? level : '', mode: b.mode, alasan, bahas: bersih(typeof bahas === 'string' ? bahas : '', MAKS.bahas), t, j });
    return json(200, { ok: true }, asal);
  } catch (e) { return gagal(e, asal); }
}
