// Siapkan server Discord komunitas lewat bot. Aman diulang: hanya menambah yang belum ada, tidak pernah menghapus atau mengubah nama.
//   node alat/discord.mjs token      simpan token bot (tidak tampil di layar), lalu tampilkan tautan undangannya
//   node alat/discord.mjs            periksa dan tampilkan yang akan dibuat
//   node alat/discord.mjs pasang     buat semuanya, dan simpan alamat webhook laporan
//   node alat/discord.mjs coba       kirim satu laporan contoh ke channel pengurus
// Rahasia hanya ada di ~/.config/polikambing: discord-token dan discord-laporan.env.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

const MAP = (process.env.POLIKAMBING_CONFIG ?? homedir() + '/.config/polikambing') + '/', TOKEN = MAP + 'discord-token', LAPORAN = MAP + 'discord-laporan.env', API = process.env.DISCORD_API ?? 'https://discord.com/api/v10';
const simpan = (p, isi) => { mkdirSync(MAP, { recursive: true, mode: 0o700 }); writeFileSync(p, isi, { mode: 0o600 }); chmodSync(p, 0o600); };
const IZIN = { undang: 0n, channel: 4n, server: 5n, reaksi: 6n, lihat: 10n, tulis: 11n, pesan: 13n, sematTautan: 14n, berkas: 15n, riwayat: 16n, peran: 28n, webhook: 29n, utas: 34n, utasBaru: 35n, tulisUtas: 38n, bungkam: 40n };
const bit = (...n) => String(n.reduce((a, x) => a | (1n << IZIN[x]), 0n)), SEMUA = bit(...Object.keys(IZIN));

/* ── Isi server ── */
const TERJAWAB = { name: 'Terjawab', moderated: true }, BERES = { name: 'Sudah dibetulkan', moderated: true }, tag = (...n) => n.map(name => ({ name, moderated: false }));
const PERAN = [
  { name: 'Pengurus', hoist: true, color: 0xf0b43c, permissions: bit('pesan', 'utas', 'bungkam') },
  { name: 'Tester', hoist: false, color: 0x2f8f5b, permissions: '0' },
];
/* jenis: 0 = teks, 15 = forum. untuk: 'baca' = hanya pengurus yang menulis, selain itu daftar peran yang boleh melihat. */
const RUANG = [
  ['Mulai', null, [
    ['mulai-di-sini', 0, 'Isi server ini dan aturannya.', { untuk: 'baca' }],
    ['kabar', 0, 'Versi baru dan pengumuman.', { untuk: 'baca' }],
  ]],
  ['Ngobrol', null, [['ngobrol', 0, 'Kenalan, cerita, dan saling menyemangati belajar.', {}]]],
  ['Tanya bahasa', null, [
    ['tanya-mandarin', 15, 'Satu kiriman untuk satu pertanyaan. Tulis kata atau kalimatnya di judul, dan sebutkan level HSK-mu.', { tag: [...tag('Arti kata', 'Tata bahasa', 'Nada dan bunyi', 'Hanzi', 'HSK'), TERJAWAB] }],
    ['tanya-jerman', 15, 'Satu kiriman untuk satu pertanyaan. Tulis kata atau kalimatnya di judul, dan sebutkan levelmu.', { tag: [...tag('Arti kata', 'Artikel', 'Tata bahasa', 'Bunyi', 'Goethe'), TERJAWAB] }],
  ]],
  ['Aplikasi', null, [
    ['lapor-masalah', 15, 'Ada yang rusak, atau punya usul? Sebutkan HP-mu, layar yang dibuka, dan apa yang terjadi. Tangkapan layar sangat membantu.', { tag: [...tag('Empat Nada', 'Baukasten', 'Tanya kambing', 'Suara', 'Tampilan', 'Usul'), BERES] }],
    ['koreksi-materi', 15, 'Arti, kalimat, atau suara yang janggal. Sebutkan katanya, yang salah, dan yang benar menurutmu.', { tag: [...tag('Mandarin', 'Jerman', 'Terjemahan', 'Suara'), BERES] }],
  ]],
  ['Tester', ['Pengurus', 'Tester'], [['ruang-tester', 0, 'Untuk yang mencoba versi baru sebelum dirilis.', {}]]],
  ['Pengurus', ['Pengurus'], [
    ['laporan-kambing', 0, 'Jawaban Tanya kambing yang dilaporkan dari aplikasi masuk ke sini sendiri.', {}],
    ['catatan-pengurus', 0, 'Pesan yang ditahan saringan otomatis, dan obrolan pengurus.', {}],
  ]],
];
const SAMBUTAN = c => `**Selamat datang di Polikambing**
Tempat bertanya dan ngobrol soal belajar Mandarin (Empat Nada) dan Jerman (Baukasten).

**Mau ke mana?**
<#${c('tanya-mandarin')}> dan <#${c('tanya-jerman')}>: pertanyaan soal bahasanya.
<#${c('lapor-masalah')}>: aplikasinya bermasalah, atau kamu punya usul.
<#${c('koreksi-materi')}>: ada arti, kalimat, atau suara yang janggal.
<#${c('ngobrol')}>: selebihnya.

**Aturan**
1. Saling menghargai. Tidak ada pertanyaan yang terlalu mudah.
2. Satu kiriman untuk satu pertanyaan, dengan judul yang jelas.
3. Jangan menulis nama lengkap, alamat, nomor telepon, atau data pribadi lain.
4. Tanpa spam, promosi, hinaan, dan isi dewasa.
5. Discord hanya untuk yang berusia 13 tahun ke atas.

Aplikasinya: <https://polikambing.ashecone.page>`;
const SARINGAN = alarm => [
  { name: 'Kata kasar dan isi dewasa', event_type: 1, trigger_type: 4, trigger_metadata: { presets: [1, 2, 3], allow_list: [] }, actions: [{ type: 1, metadata: { custom_message: 'Pesanmu ditahan karena memuat kata yang tidak pantas.' } }, { type: 2, metadata: { channel_id: alarm } }], enabled: true },
  { name: 'Spam', event_type: 1, trigger_type: 3, actions: [{ type: 1 }, { type: 2, metadata: { channel_id: alarm } }], enabled: true },
  { name: 'Memanggil terlalu banyak orang', event_type: 1, trigger_type: 5, trigger_metadata: { mention_total_limit: 5 }, actions: [{ type: 1 }], enabled: true },
];

/* ── Bicara dengan Discord ── */
const berhenti = p => { console.error(p); process.exit(1); };
async function minta(cara, alamat, isi, token) {
  for (let ke = 0; ; ke++) {
    const r = await fetch(API + alamat, { method: cara, headers: { authorization: `Bot ${token}`, 'user-agent': 'DiscordBot (https://discord.com, 1.0)', ...(isi && { 'content-type': 'application/json' }) }, body: isi && JSON.stringify(isi), signal: AbortSignal.timeout(15_000) });
    if (r.status === 429 && ke < 5) { await new Promise(f => setTimeout(f, ((+r.headers.get('retry-after') || 1) + .2) * 1000)); continue; }
    const j = r.status === 204 ? null : await r.json().catch(() => null);
    if (!r.ok) throw Object.assign(new Error(`${cara} ${alamat.replace(/\d{15,}/g, '…')}: ${r.status} ${j?.message ?? ''}`), { kode: r.status, rinci: j?.errors });
    return j;
  }
}
const undangan = async t => { const a = await minta('GET', '/oauth2/applications/@me', null, t); return `https://discord.com/oauth2/authorize?client_id=${a.id}&scope=bot&permissions=${SEMUA}`; };
function ketikRahasia(tanya) {
  if (!process.stdin.isTTY) berhenti('Jalankan perintah ini langsung di terminal, supaya tokennya tidak tercatat di mana-mana.');
  return new Promise(ok => { let t = ''; process.stdin.setRawMode(true); process.stdin.setEncoding('utf8');   // disembunyikan dulu, baru meminta
    process.stdin.on('data', function f(x) { for (const c of x) { if (c === '\u0003') process.exit(130); if (c === '\r' || c === '\n') { process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off('data', f); process.stdout.write('\n'); return ok(t.trim()); } if (c === '\u007f') t = t.slice(0, -1); else t += c; } }); process.stdin.resume(); process.stdout.write(tanya); });
}

process.on('uncaughtException', e => berhenti(e.kode === 403 ? `Botnya tidak diberi izin yang cukup (${e.message}). Undang lagi lewat tautan dari: node alat/discord.mjs token` : `Berhenti: ${e.message}`));
const perintah = process.argv[2] ?? 'lihat'; if (!['token', 'lihat', 'pasang', 'coba'].includes(perintah)) berhenti('Pilihannya: token, pasang, coba, atau kosong untuk melihat dulu.');
if (perintah === 'token') {
  const t = await ketikRahasia('Tempel token bot, lalu Enter (tidak akan tampil): ');
  let saya; try { saya = await minta('GET', '/users/@me', null, t); } catch (e) { berhenti(e.kode === 401 ? 'Token itu ditolak Discord. Salin lagi dari halaman Bot, tombol Reset Token.' : e.message); }
  simpan(TOKEN, t + '\n'); console.log(`Tersimpan. Botnya: ${saya.username}\n\nBuka tautan ini di browser, pilih servermu, lalu Authorize:\n${await undangan(t)}`); process.exit(0);
}
if (perintah === 'coba') {
  let ke; try { ke = /^DISCORD_LAPORAN=(.+)$/m.exec(readFileSync(LAPORAN, 'utf8'))[1]; } catch { berhenti('Alamat laporannya belum ada. Jalankan dulu: node alat/discord.mjs pasang'); }
  const r = await fetch(ke, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'Laporan kambing', allowed_mentions: { parse: [] }, embeds: [{ title: 'Contoh laporan', color: 0xf0b43c, description: 'Kalau ini terbaca, laporan dari aplikasi akan masuk ke channel ini.' }] }) });
  console.log(r.ok ? 'Contoh laporan terkirim.' : `Gagal: ${r.status}`); process.exit(r.ok ? 0 : 1);
}

let token; try { token = readFileSync(TOKEN, 'utf8').trim(); } catch { berhenti('Token bot belum ada. Jalankan dulu di terminal: node alat/discord.mjs token'); }
const d = (cara, alamat, isi) => minta(cara, alamat, isi, token), pasang = perintah === 'pasang', saya = await d('GET', '/users/@me').catch(e => berhenti(e.kode === 401 ? 'Token bot tidak berlaku lagi. Jalankan: node alat/discord.mjs token' : e.message));
const daftar = await d('GET', '/users/@me/guilds'), server = daftar.length === 1 ? daftar[0] : daftar.find(g => /polikambing/i.test(g.name));
if (!server) berhenti(daftar.length ? `Botnya ada di beberapa server (${daftar.map(g => g.name).join(', ')}), dan tidak ada yang bernama Polikambing.` : `Botnya belum masuk ke server mana pun. Buka tautan ini, pilih servermu, lalu Authorize:\n${await undangan(token)}`);
const G = `/guilds/${server.id}`, [info, channel, peran, aturan] = await Promise.all([d('GET', G), d('GET', `${G}/channels`), d('GET', `${G}/roles`), d('GET', `${G}/auto-moderation/rules`)]);
console.log(`Server: ${info.name} (${channel.length} channel sekarang)\n`);
let baru = 0; const catat = (ada, apa) => { if (!ada) baru++; console.log(`${ada ? 'sudah ada ' : pasang ? 'dibuat    ' : 'akan dibuat'} ${apa}`); };

/* ── Pasang ── */
const idPeran = {}; for (const p of PERAN) { let x = peran.find(r => r.name === p.name); catat(x, `peran ${p.name}`); if (!x && pasang) x = await d('POST', `${G}/roles`, p); idPeran[p.name] = x?.id; }
const bot = { id: saya.id, type: 1, allow: bit('lihat', 'tulis', 'riwayat', 'sematTautan', 'webhook', 'undang'), deny: '0' };
const batas = untuk => (!untuk ? undefined : untuk === 'baca'
  ? [{ id: server.id, type: 0, allow: '0', deny: bit('tulis', 'utasBaru') }, { id: idPeran.Pengurus, type: 0, allow: bit('tulis'), deny: '0' }, bot]
  : [{ id: server.id, type: 0, allow: '0', deny: bit('lihat') }, ...untuk.map(n => ({ id: idPeran[n], type: 0, allow: bit('lihat'), deny: '0' })), bot]);
const buatChannel = isi => d('POST', `${G}/channels`, isi).catch(e => { if (isi.type === 15 && e.kode === 400) berhenti(`Discord menolak forum #${isi.name}. Nyalakan dulu Komunitas: Pengaturan Server, Aktifkan Komunitas, ikuti langkahnya, lalu jalankan perintah ini lagi. Yang sudah dibuat tidak akan dobel.`); throw e; });
const id = {};
for (const [nama, siapa, isi] of RUANG) {
  let k = channel.find(c => c.type === 4 && c.name.toLowerCase() === nama.toLowerCase()); catat(k, `kategori ${nama}${siapa ? ` (hanya ${siapa.join(' dan ')})` : ''}`);
  if (!k && pasang) k = await d('POST', `${G}/channels`, { name: nama, type: 4, permission_overwrites: batas(siapa) });
  for (const [n, jenis, topik, o] of isi) {
    let c = channel.find(c => c.type !== 4 && c.name === n); catat(c, `  ${jenis === 15 ? 'forum' : 'teks '} #${n}${o.untuk ? ' (hanya pengurus yang menulis)' : ''}`);
    if (!c && pasang) c = await buatChannel({ name: n, type: jenis, topic: topik, parent_id: k.id, permission_overwrites: batas(o.untuk ?? siapa), ...(jenis === 15 && { available_tags: o.tag, default_sort_order: 0, default_forum_layout: 1 }) });
    id[n] = c?.id;
  }
}
for (const s of SARINGAN(id['catatan-pengurus'])) { const ada = aturan.some(r => r.trigger_type === s.trigger_type); catat(ada, `saringan: ${s.name}`); if (!ada && pasang) await d('POST', `${G}/auto-moderation/rules`, s); }
const atur = { ...(info.verification_level < 2 && { verification_level: 2 }), ...(info.default_message_notifications !== 1 && { default_message_notifications: 1 }), ...(info.explicit_content_filter !== 2 && { explicit_content_filter: 2 }), ...(!info.icon && { icon: 'data:image/png;base64,' + readFileSync(new URL('../public/ikon-512.png', import.meta.url)).toString('base64') }) };
catat(!Object.keys(atur).length, `pengaturan: ${Object.keys(atur).map(k => ({ verification_level: 'akun baru menunggu 5 menit', default_message_notifications: 'notifikasi hanya kalau dipanggil', explicit_content_filter: 'gambar diperiksa', icon: 'ikon Polikambing' })[k]).join(', ') || 'keamanan dan ikon'}`);
if (pasang) {
  if (Object.keys(atur).length) await d('PATCH', G, atur);
  const teks = SAMBUTAN(n => id[n]), M = `/channels/${id['mulai-di-sini']}`, lama = (await d('GET', `${M}/messages?limit=20`)).find(m => m.author.id === saya.id);
  if (!lama) await d('POST', `${M}/messages`, { content: teks, allowed_mentions: { parse: [] } }); else if (lama.content !== teks) await d('PATCH', `${M}/messages/${lama.id}`, { content: teks });
  const W = `/channels/${id['laporan-kambing']}/webhooks`, w = (await d('GET', W)).find(x => x.name === 'Laporan kambing' && x.token) ?? await d('POST', W, { name: 'Laporan kambing' });
  simpan(LAPORAN, `DISCORD_LAPORAN=https://discord.com/api/webhooks/${w.id}/${w.token}\n`);
  const u = (await d('GET', `${M}/invites`)).find(x => x.inviter?.id === saya.id && !x.max_age) ?? await d('POST', `${M}/invites`, { max_age: 0, max_uses: 0, unique: true });
  console.log(`\nSelesai, ${baru} hal baru. Alamat laporan tersimpan di ${LAPORAN} (rahasia).\nTautan undangan untuk umum: https://discord.gg/${u.code}`);
} else console.log(baru ? `\n${baru} hal akan dibuat. Yang sudah ada tidak diubah. Lanjutkan dengan: node alat/discord.mjs pasang` : '\nSemuanya sudah ada.');
