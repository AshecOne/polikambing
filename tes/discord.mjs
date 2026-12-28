// Uji alat/discord.mjs terhadap Discord tiruan di komputer ini: tidak ada yang dikirim ke Discord sungguhan.
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

let gagal = 0; const cek = (n, ok, x = '') => { if (!ok) gagal++; console.log(`${ok ? 'ok   ' : 'GAGAL'} ${n}${x !== '' && !ok ? `  [${x}]` : ''}`); };
const map = mkdtempSync(tmpdir() + '/discord-'), RAHASIA = 'token-uji.rahasia'; writeFileSync(map + '/discord-token', RAHASIA + '\n');
let no = 1000n, isi, tulis, tolakForum, batasi, server; const id = () => String(100000000000000000n + no++);
const kosong = () => { no = 1000n; tulis = []; tolakForum = false; batasi = 0; server = [{ id: '200000000000000001', name: 'Polikambing' }]; isi = { info: { name: 'Polikambing', verification_level: 0, default_message_notifications: 0, explicit_content_filter: 0, icon: null }, channels: [{ id: id(), type: 0, name: 'general' }], roles: [], rules: [], pesan: [], hook: [], undang: [] }; };
const s = createServer(async (q, r) => {
  let b = ''; for await (const x of q) b += x; b = b ? JSON.parse(b) : null; const p = q.url.split('?')[0], jawab = (j, k = 200, h = {}) => { r.writeHead(k, { 'content-type': 'application/json', ...h }); r.end(JSON.stringify(j)); };
  if (q.headers.authorization !== `Bot ${RAHASIA}`) return jawab({ message: '401: Unauthorized' }, 401);
  if (batasi-- > 0) return jawab({ message: 'rate limited' }, 429, { 'retry-after': '0.05' });
  if (q.method !== 'GET') tulis.push([q.method, p, b]);
  if (p === '/users/@me') return jawab({ id: '300000000000000001', username: 'uji' }); if (p === '/oauth2/applications/@me') return jawab({ id: '300000000000000001' });
  if (p === '/users/@me/guilds') return jawab(server);
  const g = /^\/guilds\/\d+(?:\/(.+))?$/.exec(p), c = /^\/channels\/(\d+)\/(messages|webhooks|invites)(?:\/(\d+))?$/.exec(p);
  if (g) { const n = { channels: 'channels', roles: 'roles', 'auto-moderation/rules': 'rules' }[g[1]]; if (!n) { if (q.method === 'PATCH') Object.assign(isi.info, b); return jawab(isi.info); }
    if (q.method === 'GET') return jawab(isi[n]); if (b.type === 15 && tolakForum) return jawab({ message: 'Invalid Form Body', errors: { type: {} } }, 400); const x = { ...b, id: id() }; isi[n].push(x); return jawab(x, 201); }
  const n = { messages: 'pesan', webhooks: 'hook', invites: 'undang' }[c[2]]; if (q.method === 'GET') return jawab(isi[n].filter(x => x.ch === c[1])); if (c[3]) { const x = isi[n].find(x => x.id === c[3]); Object.assign(x, b); return jawab(x); }
  const x = { ...b, id: id(), ch: c[1], author: { id: '300000000000000001' }, inviter: { id: '300000000000000001' }, token: 'kunci-webhook', code: 'abc' }; isi[n].push(x); jawab(x);
});
await new Promise(r => s.listen(0, '127.0.0.1', r));
const jalan = (...a) => new Promise(ok => execFile('node', ['alat/discord.mjs', ...a], { env: { ...process.env, POLIKAMBING_CONFIG: map, DISCORD_API: `http://127.0.0.1:${s.address().port}` } }, (e, o, g) => ok({ kode: e?.code ?? 0, teks: o + g })));

kosong(); let x = await jalan(); cek('Melihat dulu tidak mengubah apa pun', x.kode === 0 && tulis.length === 0 && /akan dibuat/.test(x.teks), x.teks);
batasi = 2; x = await jalan('pasang'); cek('Pemasangan selesai walau sempat dibatasi Discord', x.kode === 0 && /discord\.gg\/abc/.test(x.teks), x.teks);
const ch = n => isi.channels.find(c => c.name === n), SEMUA = '200000000000000001', atur = n => ch(n).permission_overwrites?.find(o => o.id === SEMUA);
cek('Channel bawaan server dibiarkan', !!ch('general') && !tulis.some(t => t[0] === 'DELETE'));
cek('Channel pengurus dan tester tertutup untuk umum', ['Pengurus', 'laporan-kambing', 'catatan-pengurus', 'Tester', 'ruang-tester'].every(n => BigInt(atur(n)?.deny ?? 0) & (1n << 10n)));
cek('Channel umum terbuka', ['ngobrol', 'tanya-mandarin', 'tanya-jerman', 'lapor-masalah', 'koreksi-materi'].every(n => !ch(n).permission_overwrites)); cek('Pengumuman hanya ditulis pengurus', ['mulai-di-sini', 'kabar'].every(n => BigInt(atur(n).deny) & (1n << 11n) && !(BigInt(atur(n).deny) & (1n << 10n))));
cek('Tiap channel ada di kategorinya', isi.channels.filter(c => c.type !== 4 && c.name !== 'general').every(c => isi.channels.some(k => k.type === 4 && k.id === c.parent_id)));
cek('Label dan topik sesuai batas Discord', isi.channels.filter(c => c.type === 15).every(c => c.available_tags.length <= 20 && c.available_tags.every(t => t.name.length <= 20) && c.topic.length <= 1024));
cek('Sambutan menunjuk channel yang benar dan muat', isi.pesan.length === 1 && isi.pesan[0].content.length <= 2000 && isi.pesan[0].content.includes(`<#${ch('tanya-jerman').id}>`) && !/undefined/.test(isi.pesan[0].content));
cek('Saringan mengirim peringatan ke pengurus', isi.rules.length === 3 && isi.rules[0].actions[1].metadata.channel_id === ch('catatan-pengurus').id && isi.rules.every(r => r.actions.every(a => (a.metadata?.custom_message ?? '').length <= 150)));
const env = map + '/discord-laporan.env'; cek('Alamat laporan tersimpan, hanya bisa dibaca pemiliknya, dan tidak tampil di layar', readFileSync(env, 'utf8') === `DISCORD_LAPORAN=https://discord.com/api/webhooks/${isi.hook[0].id}/kunci-webhook\n` && (statSync(env).mode & 0o777) === 0o600 && !/kunci-webhook|rahasia\b.*uji|token-uji/.test(x.teks));
cek('Bot tidak pernah meminta izin Administrator', !isi.roles.some(r => BigInt(r.permissions) & 8n));
tulis = []; x = await jalan('pasang'); cek('Diulang: tidak ada yang dobel', x.kode === 0 && tulis.length === 0, JSON.stringify(tulis.map(t => t.slice(0, 2))));
kosong(); tolakForum = true; x = await jalan('pasang'); cek('Forum ditolak: diberi tahu harus apa, tanpa galat mentah', x.kode === 1 && /Komunitas/.test(x.teks) && !/ at .*\.mjs/.test(x.teks), x.teks); tolakForum = false; x = await jalan('pasang'); cek('Dilanjutkan setelah gagal di tengah, tanpa dobel', x.kode === 0 && new Set(isi.channels.map(c => c.type + c.name)).size === isi.channels.length && isi.roles.length === 2, x.teks);
kosong(); server = []; x = await jalan('pasang'); cek('Belum diundang: tautan undangannya ditampilkan', x.kode === 1 && /oauth2\/authorize\?client_id=\d+&scope=bot&permissions=\d+/.test(x.teks) && !(BigInt(/permissions=(\d+)/.exec(x.teks)[1]) & 8n));
server = [{ id: '1', name: 'A' }, { id: '2', name: 'B' }]; tulis = []; x = await jalan('pasang'); cek('Ada beberapa server lain: berhenti, tidak menebak', x.kode === 1 && !tulis.length);
writeFileSync(map + '/discord-token', 'salah\n'); x = await jalan(); cek('Token tidak berlaku: pesannya jelas', x.kode === 1 && /tidak berlaku/.test(x.teks) && !/ at .*\.mjs/.test(x.teks), x.teks);
s.close(); rmSync(map, { recursive: true }); console.log(gagal ? `${gagal} gagal` : 'Semua lolos'); process.exit(gagal ? 1 : 0);
