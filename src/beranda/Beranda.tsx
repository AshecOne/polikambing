import { BAHASA, baca } from '../bahasa';
import { Kambing } from '../depan/Kambing';
import { TANDA } from '../depan/Tanda';

const REPO = 'https://github.com/AshecOne/tutor-mandarin';
const CARA: [string, string][] = [
  ['Kenali katanya', 'Lihat bentuknya, dengar bunyinya, baca artinya, lalu lihat contoh kalimatnya.'],
  ['Pakai lewat permainan', 'Tulis hanzi dengan jari, gambar nadanya, cat balok menurut der, die, das, atau susun kalimat.'],
  ['Ulang sebelum lupa', 'Kata yang hampir terlupa muncul lagi sendiri. Yang sudah kuat makin jarang ditanya.'],
  ['Ukur levelmu', 'Ada tes penempatan untuk tahu mulai dari mana, dan tes di tiap level.'],
];

/** Beranda situs web: menjelaskan Polikambing kepada yang baru datang, lalu mengantar ke halaman pilih bahasa. */
export function Beranda() {
  const lanjut = BAHASA.some(b => b.ringkas(baca(b.kunci)).kata > 0);
  const Mulai = () => <a class="tbl mulai" href="./belajar.html">{lanjut ? 'Lanjut belajar' : 'Mulai belajar'}</a>;
  return <>
    <header class="atas"><span class="merek">Polikambing</span>
      <nav aria-label="Isi halaman"><a href="#bahasa">Bahasa</a><a href="#cara">Cara belajar</a><a href="#tentang">Tentang</a></nav></header>
    <main>
      <section class="buka-utama">
        <div><h1>Belajar Mandarin dan Jerman dalam bahasa Indonesia</h1>
          <p class="antar">Satu situs, dua ruang belajar, dan tiap bahasa punya cara mainnya sendiri. Gratis, tanpa iklan, dan tanpa akun.</p>
          <Mulai /></div>
        <div class="tumpuk"><Kambing /><div class="alas">{BAHASA.map(b => { const T = TANDA[b.id]; return T && <div key={b.id} class={`papan r-${b.id}`}><T /></div>; })}</div></div>
      </section>

      <section id="bahasa"><h2>Pilihan bahasa</h2>
        <ul class="ruang">{BAHASA.map(b => <li key={b.id} class={`r-${b.id}`}>
          <h3>{b.nama}</h3><p class="buku">{b.buku}, {b.level.replace(/ /g, '\u00a0')}</p><p>{b.isi}</p>
          <ul>{b.fakta.map(f => <li key={f}>{f}</li>)}</ul>
          <a class="masuk" href={b.href}>Buka ruang {b.nama}</a></li>)}</ul></section>

      <section id="cara" class="pita-cara"><h2>Cara belajarnya</h2>
        <ol>{CARA.map(([j, t]) => <li key={j}><h3>{j}</h3><p>{t}</p></li>)}</ol></section>

      <section id="tentang" class="tentang"><h2>Tentang Polikambing</h2>
        <div><p>Polikambing adalah situs belajar bahasa untuk penutur bahasa Indonesia. Namanya gabungan dari poliglot, sebutan untuk orang yang menguasai banyak bahasa, dan kambing.</p>
          <p>Arti kata, penjelasan tata bahasa, dan petunjuknya ditulis langsung dalam bahasa Indonesia, termasuk kesalahan yang sering dibuat orang Indonesia.</p>
          <p>Situs ini dibuat oleh <a href="https://ashecone.page" target="_blank" rel="noopener">AshecOne</a>. Progres belajarmu hanya tersimpan di perangkatmu, dan cadangannya bisa kamu salin kapan saja. Halaman yang pernah dibuka tetap bisa dipakai tanpa internet.</p>
          <p>Materinya berasal dari sumber terbuka yang dicantumkan di tiap ruang. Terjemahan dan penjelasannya dibantu AI dan belum diperiksa penutur asli, jadi kalau ada yang janggal, <a href={`${REPO}/issues`} target="_blank" rel="noopener">laporkan di GitHub</a>. Tes di dalamnya bukan soal resmi HSK atau Goethe.</p>
          <Mulai /></div></section>
    </main>
    <footer class="bawah"><a href="./privasi.html">Kebijakan privasi</a><a href="./lisensi/index.html">Lisensi dan sumber</a><a href={REPO} target="_blank" rel="noopener">Kode sumber</a></footer>
  </>;
}
