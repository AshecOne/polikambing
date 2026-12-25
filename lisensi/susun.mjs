// Susun halaman lisensi yang dibuka dari dalam aplikasi: public/lisensi/index.html.
// Pakai: node lisensi/susun.mjs          tulis ulang halamannya
//        node lisensi/susun.mjs --cek    gagal bila halamannya tertinggal dari sumbernya (dipakai tes)
// Teks lisensi pihak ketiga ada di lisensi/teks (diunduh dari sumber resminya, jangan disunting) dan di node_modules.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { nomorJerman, sidikNomor } from './nomor.mjs';

const akar = new URL('..', import.meta.url).pathname, baca = f => readFileSync(akar + f, 'utf8').replaceAll('\r', '').trim();
const aman = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const a = (teks, url) => `<a href="${url}" target="_blank" rel="noopener">${teks}</a>`;
const teks = (judul, ...isi) => `<details><summary>${judul}</summary>${isi.map(t => `<pre lang="en">${aman(t)}</pre>`).join('')}</details>`;
const paket = p => baca(`node_modules/${p}/LICENSE`), CC = 'https://creativecommons.org/licenses/';

const mandarin = JSON.parse(baca('mandarin/materi/tatoeba.json')).filter(x => !x.buang), rekaman = JSON.parse(baca('mandarin/materi/rekaman-wiki.json')), jerman = JSON.parse(baca('lisensi/penulis-jerman.json'));
const urut = s => [...s].sort((x, y) => x.localeCompare(y, 'en')), nama = s => aman(urut(s).join(', ')), n = x => x.toLocaleString('id-ID');
const perekam = l => aman(urut(new Set(rekaman.filter(x => (x.lisensi === 'CC0') === l).map(x => x.oleh))).join(', '));
const tatoeba = urut(new Set(mandarin.flatMap(x => [x.cmn_user, x.ind_user]).filter(Boolean)));

const isi = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Lisensi Polikambing</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1f6b45">
<link rel="icon" href="../ikon.svg" type="image/svg+xml">
<!-- Dibuat oleh lisensi/susun.mjs. Jangan disunting di sini. -->
<style>
@font-face{font-family:Anybody;font-display:swap;font-weight:100 900;font-stretch:50% 150%;src:url(anybody.woff2) format("woff2")}
@font-face{font-family:Onest;src:url(../mandarin/font/onest.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{color-scheme:light dark;--padang:light-dark(#1f6b45,#12402a);--rumput:light-dark(#185a39,#0d3421);--terang:#f4fbf1;--samar:#c5e3cf}
*{box-sizing:border-box}
html{background:var(--padang);-webkit-text-size-adjust:100%}
body{margin:0;color:var(--terang);font:400 16px/1.55 Onest,system-ui,sans-serif;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}
main{max-width:760px;margin:auto;padding:12px 20px 48px}
h1{font:900 clamp(32px,9vw,56px)/1.05 Anybody,"Arial Black",sans-serif;font-stretch:104%;letter-spacing:-.02em;margin:14px 0 18px}
h2{font:850 23px/1.2 Anybody,"Arial Black",sans-serif;font-stretch:100%;margin:34px 0 10px}
p,ul,dl{margin:0 0 12px;max-width:62ch}ul{padding-left:20px}
a{color:inherit;text-underline-offset:3px}a[href*=creativecommons]{white-space:nowrap}
:focus-visible{outline:3px solid var(--terang);outline-offset:3px}
.pulang{display:inline-flex;align-items:center;min-height:44px}
dt{font-weight:650;margin-top:14px}dd{margin:2px 0 0;color:var(--samar)}
details{border-top:2px solid var(--rumput)}details:last-of-type{border-bottom:2px solid var(--rumput)}
summary{min-height:48px;padding:12px 0;font-weight:600;cursor:pointer}
pre{margin:0 0 16px;padding:12px;background:var(--rumput);font:400 13px/1.5 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.nama{overflow-wrap:anywhere;color:var(--samar);max-width:none}
</style>
</head>
<body><main>
<a class="pulang" href="../belajar.html">Kembali ke Polikambing</a>
<h1>Lisensi</h1>
<p>Polikambing gratis, tanpa iklan, dan kodenya terbuka. Materinya dikumpulkan dari banyak orang, dan masing-masing tetap memakai lisensi dari sumbernya.</p>
<p>Daftar sumber yang lebih rinci ada di halaman Sumber materi di ruang bahasanya: ${'<a href="../mandarin/index.html#sumber">Mandarin</a> dan <a href="../jerman/index.html#sumber">Jerman</a>'}.</p>

<h2>Materi Mandarin</h2>
<dl>
<dt>Arti kata, kalimat berjenjang, dan rekaman suara</dt><dd>Dari CC-CEDICT, hsk-sentences-audio, dan Audio-CMN (Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, 2015). Diterjemahkan ke bahasa Indonesia, dipotong, dan disusun ulang. ${a('CC BY-SA 4.0', CC + 'by-sa/4.0/deed.id')}: boleh dipakai dan diubah asal sumbernya disebut dan hasilnya berlisensi sama.</dd>
<dt>Rekaman ${rekaman.length} kata lain</dt><dd>${a('Lingua Libre', 'https://lingualibre.org/')} lewat Wikimedia Commons, dipotong dan disamakan kerasnya. ${perekam(false)}: ${a('CC BY-SA 4.0', CC + 'by-sa/4.0/deed.id')}. ${perekam(true)}: CC0. Berkas asalnya disebut satu per satu di halaman Sumber materi.</dd>
<dt>Penjelasan pola kalimat</dt><dd>Sebagian besar ditulis ulang dengan rujukan ${a('AllSet Learning Chinese Grammar Wiki', 'https://resources.allsetlearning.com/chinese/grammar/')}. ${a('CC BY-NC-SA 3.0', CC + 'by-nc-sa/3.0/deed.id')}: sama seperti di atas, tetapi tidak boleh untuk tujuan komersial. Rujukan tiap pola ada di bawah polanya. Bagian ini berdiri sendiri dan tidak dilebur dengan materi CC BY-SA.</dd>
<dt>Bacaan</dt><dd>HSK 3.0 Graded Reader Corpus, Alvaro Serrano. Diterjemahkan ke bahasa Indonesia. ${a('CC BY 4.0', CC + 'by/4.0/deed.id')}.</dd>
<dt>Kalimat Tatoeba</dt><dd>${n(mandarin.length)} kalimat Mandarin dengan terjemahan Indonesia; sebagian terjemahannya disunting atau dibuat dengan bantuan AI. ${a('CC BY 2.0 FR', CC + 'by/2.0/fr/deed.id')}. Nama penulisnya ada di bawah.</dd>
<dt>Suara sintetis Mandarin</dt><dd>Kata, bacaan, contoh pola, dan kalimat yang tidak punya rekaman dibuat dengan ${a('Kokoro-82M v1.1-zh', 'https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh')} oleh hexgrad, dengan data suara Mandarin dari LongMaoData. Apache 2.0. Diperiksa komputer, belum diperiksa penutur asli.</dd>
<dt>Gambar di tes</dt><dd>175 gambar dari ${a('OpenMoji', 'https://openmoji.org/')}, versi garis hitam, dirapikan dan dipotong pas ke gambarnya. ${a('CC BY-SA 4.0', CC + 'by-sa/4.0/deed.id')}.</dd>
<dt>Goresan dan bagian hanzi</dt><dd>${a('Make Me a Hanzi', 'https://github.com/skishore/makemeahanzi')}. Bentuk goresannya Arphic Public License, uraian bagiannya LGPL 3 atau yang lebih baru. Dipaket ulang tanpa mengubah goresannya.</dd>
</dl>

<h2>Materi Jerman</h2>
<dl>
<dt>Kalimat latihan</dt><dd>${n(jerman.kalimat)} kalimat Tatoeba dari ${n(jerman.penulis.length)} penulis. ${a('CC BY 2.0 FR', CC + 'by/2.0/fr/deed.id')}. Tiap soal menautkan ke halaman kalimatnya.</dd>
<dt>Teks bacaan dan data kata</dt><dd>Klexikon, Wikipedia, Wikibooks, dan Wiktionary, sebagian dipotong atau disesuaikan. ${a('CC BY-SA 4.0', CC + 'by-sa/4.0/deed.id')}. Wikinews ${a('CC BY 2.5', CC + 'by/2.5/deed.id')}. Grimm Grammar dari COERLL ${a('CC BY 4.0', CC + 'by/4.0/deed.id')}. Karya Kafka, Tucholsky, dan Zweig serta teks undang-undang bebas hak cipta.</dd>
<dt>Suara</dt><dd>Suara buatan Piper: ${a('Thorsten', 'https://github.com/thorstenMueller/Thorsten-Voice')} dan Kerstin, dilatih dari rekaman CC0. Lawan bicara laki-laki memakai suara Thorsten yang dibuat lebih dalam. Model Kerstin berangkat dari data ${a('Hi-Fi TTS', 'https://www.openslr.org/109/')} (CC BY 4.0).</dd>
</dl>

<h2>Suara kambing</h2>
<dl>
<dt>Embikan</dt><dd>${a('Single Goat Bleating 2x', 'https://freesound.org/s/581240/')} oleh Kinoton di Freesound, dipotong. CC0. Bunyi pijakannya dibuat sendiri.</dd>
</dl>

<h2>Terjemahan, penjelasan, dan soal</h2>
<p>Yang disusun untuk aplikasi ini dan tidak diturunkan dari sumber lain memakai ${a('CC BY-SA 4.0', CC + 'by-sa/4.0/deed.id')}. Yang diturunkan dari sebuah sumber mengikuti lisensi sumber itu.</p>

<h2>Nama penulis di Tatoeba</h2>
<details><summary>Mandarin dan Indonesia, ${n(tatoeba.length)} orang</summary><p class="nama">${nama(tatoeba)}</p></details>
<details><summary>Jerman, ${n(jerman.penulis.length)} orang</summary><p class="nama">${nama(jerman.penulis)}</p></details>

<h2>Teks lisensi lengkap</h2>
${[
  teks('Polikambing (MIT)', baca('LICENSE')),
  teks('Hanzi Writer, ts-fsrs, dan hsk30 (MIT)', paket('hanzi-writer'), paket('ts-fsrs'), baca('lisensi/teks/mit-hsk30.txt')),
  teks('Preact, three.js, dan Capacitor (MIT)', paket('preact'), paket('three'), paket('@capacitor/core'), paket('@capacitor/app'), paket('@capacitor-community/speech-recognition'), paket('@capacitor-community/text-to-speech')),
  teks('AndroidX, Kotlin, dan Cordova di aplikasi Android (Apache 2.0)', baca('lisensi/teks/cordova-notice.txt'), baca('lisensi/teks/apache-2.0.txt')),
  teks('Huruf Onest, LXGW WenKai, Anybody, dan Fira Sans (SIL OFL 1.1)', baca('lisensi/teks/ofl-1.1.txt')),
  teks('Goresan hanzi, juga bentuk timbulnya di gunung 3D (Arphic Public License)', baca('lisensi/teks/arphic.txt')),
  teks('Bagian hanzi (LGPL 3 dan GPL 3)', baca('lisensi/teks/lgpl-3.0.txt'), baca('lisensi/teks/gpl-3.0.txt')),
].join('\n')}
</main></body>
</html>
`;

const ke = akar + 'public/lisensi/index.html';
if (process.argv.includes('--cek')) {
  if (sidikNomor(nomorJerman()) !== jerman.sidik) { console.error('Kalimat Tatoeba di materi Jerman berubah, jadi daftar penulisnya tertinggal. Jalankan: node lisensi/penulis.mjs && node lisensi/susun.mjs'); process.exit(1); }
  let kini = ''; try { kini = readFileSync(ke, 'utf8'); } catch { /* belum ada */ }
  if (kini !== isi) { console.error('public/lisensi/index.html tertinggal. Jalankan: node lisensi/susun.mjs'); process.exit(1); }
  console.log('halaman lisensi sesuai sumbernya');
} else {
  mkdirSync(akar + 'public/lisensi', { recursive: true }); writeFileSync(ke, isi);
  copyFileSync(akar + 'node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2', akar + 'public/lisensi/anybody.woff2');
  console.log(`${ke} (${Math.round(isi.length / 1024)} KB)`);
}
