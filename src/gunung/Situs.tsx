import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { BAHASA, TERAKHIR, baca, type Bahasa } from '../bahasa';
import { angka } from '../bersama/angka';
import { perluCadangan } from '../bersama/cadangan';
import { warnaJam } from '../bersama/layar';
import { Cadangan } from './Cadangan';
import { Jejak, Kepala, Panah, Setelan, Tutup } from './ikon';
import { aturSuara, bangunkan, bunyiMbek, siapkanSuara, suaraNyala } from './suara';
import { BERKAS, JUDUL, STASIUN, TERANG, stasiunBahasa, type Halaman, type NamaStasiun } from './stasiun';
import type { Cara, Dunia, Tata } from './dunia';
import diam from './aset/diam.webp?url';

const REPO = 'https://github.com/AshecOne/tutor-mandarin', HP = Capacitor.isNativePlatform();
const TENANG = matchMedia('(prefers-reduced-motion: reduce)').matches, LEBAR = matchMedia('(min-width: 700px) and (min-aspect-ratio: 1/1)');   // sama dengan di gunung.css
const LAYAR: Record<Halaman, NamaStasiun[]> = {
  utama: ['dasar', ...BAHASA.map(b => stasiunBahasa(b.id)).filter(n => n !== 'dasar'), 'puncak'],
  tentang: ['nama', 'cara', 'sumber'],
  belajar: BAHASA.map(b => stasiunBahasa(b.id)),
};
const NAMA: Partial<Record<NamaStasiun, string>> = { dasar: 'Kaki gunung', puncak: 'Puncak', nama: 'Namanya', cara: 'Cara belajar', sumber: 'Sumbernya', ...Object.fromEntries(BAHASA.map(b => [b.id, `${b.buku} (${b.nama})`])) };
const CARA: [string, string][] = [
  ['Kenali katanya', 'Lihat bentuknya, dengar bunyinya, baca artinya.'],
  ['Pakai lewat permainan', 'Tulis hanzi, gambar nada, cat balok der, die, das.'],
  ['Ulang sebelum lupa', 'Kata yang hampir terlupa muncul lagi sendiri.'],
  ['Ukur levelmu', 'Ada tes penempatan dan tes di tiap level.'],
];
const Lambang = ({ b }: { b: Bahasa }) => <img class="lambang" src={b.lambang} alt="" width={64} height={64} />;
const level = (b: Bahasa) => b.level.replace(/ /g, '\u00a0');
/** Urutan bahasa yang terakhir dibuka. */
function tempatBahasa() { let a = ''; try { a = localStorage.getItem(TERAKHIR) ?? ''; } catch { /* penyimpanan diblokir */ } return Math.max(0, BAHASA.findIndex(b => b.id === a)); }
export interface Tempat { hal: Halaman; i: number }
/** Halaman dan layar dari alamatnya. Di aplikasi Android, beranda situs diganti halaman pilih bahasa. */
export function tempatKini(): Tempat {
  const f = location.pathname.split('/').pop() ?? '', hal: Halaman = /^tentang/.test(f) ? 'tentang' : HP || /^belajar/.test(f) ? 'belajar' : 'utama';
  if (hal === 'belajar') return { hal, i: tempatBahasa() };
  return { hal, i: Math.max(0, LAYAR[hal].indexOf(decodeURIComponent(location.hash.slice(1)) as NamaStasiun)) };
}
const alamat = ({ hal, i }: Tempat) => BERKAS[hal] + (i && hal !== 'belajar' ? '#' + LAYAR[hal][i] : '');
const klikBiasa = (e: MouseEvent) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

export function Situs({ awal }: { awal: Tempat }) {
  const [t, setT] = useState(awal), [arah, setArah] = useState<'naik' | 'turun'>('naik'), [hidup, setHidup] = useState(false), [datar, setDatar] = useState(false);
  const [tirai, setTirai] = useState(''), [suara, setSuara] = useState(suaraNyala), [, segar] = useState(0);
  const akar = useRef<HTMLDivElement>(null), kanvas = useRef<HTMLCanvasElement>(null), dunia = useRef<Dunia | null>(null), lembar = useRef<HTMLDialogElement>(null), kini = useRef(t), sibuk = useRef(0);
  const nama = LAYAR[t.hal][t.i], bagian = LAYAR[t.hal];
  kini.current = t;

  /* ── Berpindah ── */
  const pindah = useCallback((ke: Tempat, catat: 'dorong' | 'ganti' | 'tidak' = 'ganti') => {
    const d = kini.current; if (d.hal === ke.hal && d.i === ke.i) return;
    setArah(d.hal === ke.hal && ke.i < d.i ? 'turun' : 'naik'); setT(ke); kini.current = ke;
    if (catat !== 'tidak') try { history[catat === 'dorong' ? 'pushState' : 'replaceState'](null, '', alamat(ke)); } catch { /* alamatnya saja yang tidak berubah */ }
    const cara: Cara = ke.hal === 'belajar' && d.hal === 'belajar' ? 'langsung' : 'daki';
    dunia.current?.ke(LAYAR[ke.hal][ke.i], cara);
  }, []);
  const langkah = useCallback((n: number) => { const { hal, i } = kini.current, j = Math.min(LAYAR[hal].length - 1, Math.max(0, i + n)); pindah({ hal, i: j }); }, [pindah]);
  const buka = (hal: Halaman, i = 0) => (e: MouseEvent) => {
    if (!klikBiasa(e)) return;
    e.preventDefault();
    const ke = hal === 'belajar' ? { hal, i: tempatBahasa() } : { hal, i };
    if (kini.current.hal === hal) pindah(ke); else { pindah(ke, 'dorong'); akar.current?.focus({ preventScroll: true }); }
  };
  /** Masuk ke ruang bahasa: kambingnya melompat ke sana dulu, lalu warna ruangnya menutup layar. */
  const masuk = (b: Bahasa) => (e: MouseEvent) => {
    if (!klikBiasa(e) || TENANG) return;
    e.preventDefault(); if (sibuk.current) return;
    const tuju = stasiunBahasa(b.id), jauh = LAYAR[kini.current.hal][kini.current.i] !== tuju && !!dunia.current && hidup;
    if (jauh) pindah({ hal: 'belajar', i: BAHASA.indexOf(b) }, 'tidak'); else dunia.current?.loncat();
    sibuk.current = window.setTimeout(() => { setTirai(b.id); sibuk.current = window.setTimeout(() => { location.href = b.href; }, 420); }, jauh ? 760 : 240);
  };

  /* ── Tata letak: beri tahu gunungnya di mana bidang yang kosong ── */
  const ukur = useCallback(() => {
    const a = akar.current, p = a?.querySelector<HTMLElement>('.panel.aktif'); if (!a || !p) return;
    const w = a.clientWidth, h = a.clientHeight, atas = (a.querySelector<HTMLElement>('.atas')?.offsetHeight ?? 60), j = a.querySelector<HTMLElement>('.judul')!, dasar = kini.current.hal === 'utama' && kini.current.i === 0;
    const hidung = j.offsetTop + j.offsetHeight - parseFloat(getComputedStyle(j).fontSize) * (LEBAR.matches ? 0.7 : 0.34);   // tanduknya sedikit menutupi judul
    const ujung = p.lastElementChild as HTMLElement; p.classList.toggle('panjang', ujung.offsetTop + ujung.offsetHeight > p.clientHeight + 2);   // hanya panel yang tidak muat yang boleh digulir
    let o: Tata;
    if (LEBAR.matches) {
      const k = p.offsetLeft + p.offsetWidth; o = { w, h, x0: dasar ? w * 0.44 : k + 56, x1: w - Math.max(20, w * 0.035), y0: dasar ? hidung : atas, y1: h - Math.max(16, h * 0.05), pudar: ['kiri', k - 20, k + 80] };   // tulisannya bersih dari gunung
    } else { const b = p.offsetTop, [kl, kt] = STASIUN[LAYAR[kini.current.hal][kini.current.i]].kotak, sisa = dasar ? Math.max(0, b - 18 - hidung - (w - 28) * kt / kl) * 0.65 : 0;   // kambingnya dekat judul, sisanya untuk teras rumput
      o = { w, h, x0: 14, x1: w - 14, y0: dasar ? hidung : atas + 2, y1: b - 18 - sisa, pudar: ['bawah', b + 6, b - 84] }; }
    const s = a.style; s.setProperty('--px', `${(o.x0 + o.x1) / 2}px`); s.setProperty('--py', `${(o.y0 + o.y1) / 2}px`); s.setProperty('--pr', `${Math.min(o.x1 - o.x0, o.y1 - o.y0) * 1.06}px`);
    dunia.current?.atur(o);
  }, []);
  useLayoutEffect(() => { ukur(); }, [t, ukur]);

  useEffect(() => {
    document.title = JUDUL[t.hal];
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', STASIUN[nama].langit); document.documentElement.style.background = STASIUN[nama].langit;
    warnaJam(TERANG.has(nama) ? 'terang' : 'gelap');
  }, [t.hal, nama]);

  /* ── Gunungnya dimuat belakangan, supaya tulisan dan tombolnya langsung bisa dipakai ── */
  useEffect(() => {
    let batal = false;
    void (async () => {
      const { Dunia } = await import('./dunia'); if (batal || !kanvas.current) return;
      const d = new Dunia(kanvas.current, LAYAR[kini.current.hal][kini.current.i], TENANG, () => setHidup(true)); dunia.current = d; ukur(); await d.mulai(); siapkanSuara(); if (HP) bangunkan();
    })().catch(e => { console.warn('Gunung 3D tidak bisa ditampilkan:', e); dunia.current?.buang(); dunia.current = null; if (!batal) setDatar(true); });
    const u = new ResizeObserver(ukur); u.observe(akar.current!); void document.fonts?.ready.then(ukur);
    return () => { batal = true; u.disconnect(); dunia.current?.buang(); dunia.current = null; };
  }, [ukur]);

  /* ── Geser, gulir, papan ketik, dan tombol kembali ── */
  useEffect(() => {
    const a = akar.current!; let kunci = 0, tumpuk = 0, akhir = 0, mulai: { x: number; y: number; id: number; gerak: boolean } | null = null;
    /** Panel yang tidak muat (layar pendek, huruf diperbesar) tetap bisa digulir sebelum pindah layar. */
    const gulir = (e: Event, dy: number) => { const p = (e.target as Element).closest?.('.panel.panjang'); return !!p && (dy > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 2 : p.scrollTop > 1); };
    const roda = (e: WheelEvent) => {
      if (lembar.current?.open || e.ctrlKey || gulir(e, e.deltaY)) return;
      const k = performance.now(), jeda = k - akhir; akhir = k; if (jeda > 160) { tumpuk = 0; if (k > kunci - 500) kunci = 0; }   // sisa dorongan dari layar sentuh laptop diabaikan
      if (k < kunci) return;
      tumpuk += e.deltaMode ? e.deltaY * 30 : e.deltaY; if (Math.abs(tumpuk) < 36) return;
      langkah(Math.sign(tumpuk)); tumpuk = 0; kunci = k + 1000;
    };
    const turun = (e: PointerEvent) => { if (!lembar.current?.open && e.isPrimary) mulai = { x: e.clientX, y: e.clientY, id: e.pointerId, gerak: false }; };
    const gerak = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || mulai) dunia.current?.lihat(e.clientX, e.clientY);
      if (!mulai || e.pointerId !== mulai.id) return;
      const dx = e.clientX - mulai.x, dy = e.clientY - mulai.y; if (Math.hypot(dx, dy) > 9) mulai.gerak = true;
      if (Math.abs(dx) > Math.abs(dy)) dunia.current?.seret(dx);
    };
    const naik = (e: PointerEvent) => {
      const m = mulai; mulai = null; dunia.current?.seret(0); if (!m) return;
      const dx = e.clientX - m.x, dy = e.clientY - m.y, sentuh = e.pointerType !== 'mouse';
      if (sentuh && Math.abs(dy) > 44 && Math.abs(dy) > Math.abs(dx) * 1.15 && !gulir(e, -dy)) langkah(dy < 0 ? 1 : -1);
      else if (kini.current.hal === 'belajar' && sentuh && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) langkah(dx < 0 ? 1 : -1);
      else if (!m.gerak && !(e.target as Element).closest('a,button') && dunia.current?.kena(e.clientX, e.clientY)) dunia.current.mbek();
      if (sentuh) setTimeout(() => dunia.current?.lihat(null), 1400);
    };
    const batal = () => { mulai = null; dunia.current?.seret(0); }, pergi = () => dunia.current?.lihat(null);
    const tombol = (e: KeyboardEvent) => {
      if (lembar.current?.open || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.('textarea,input')) return;
      const n = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1, Home: -99, End: 99 }[e.key]; if (n) { e.preventDefault(); langkah(n); }
    };
    const mundur = () => { lembar.current?.close(); pindah(tempatKini(), 'tidak'); };
    const muncul = (e: PageTransitionEvent) => { segar(n => n + 1); if (e.persisted) { clearTimeout(sibuk.current); sibuk.current = 0; setTirai(''); } };
    addEventListener('pointerup', bangunkan, true); addEventListener('keydown', bangunkan, true);
    a.addEventListener('wheel', roda, { passive: true }); a.addEventListener('pointerdown', turun); addEventListener('pointermove', gerak); addEventListener('pointerup', naik); addEventListener('pointercancel', batal);
    document.documentElement.addEventListener('pointerleave', pergi); addEventListener('keydown', tombol); addEventListener('popstate', mundur); addEventListener('pageshow', muncul);
    const kembali = HP ? App.addListener('backButton', () => {
      if (lembar.current?.open) lembar.current.close(); else if (kini.current.hal !== 'belajar') pindah({ hal: 'belajar', i: tempatBahasa() }); else void App.minimizeApp();
    }) : null;
    return () => {
      removeEventListener('pointerup', bangunkan, true); removeEventListener('keydown', bangunkan, true);
      a.removeEventListener('wheel', roda); a.removeEventListener('pointerdown', turun); removeEventListener('pointermove', gerak); removeEventListener('pointerup', naik); removeEventListener('pointercancel', batal);
      document.documentElement.removeEventListener('pointerleave', pergi); removeEventListener('keydown', tombol); removeEventListener('popstate', mundur); removeEventListener('pageshow', muncul); void kembali?.then(k => k.remove());
    };
  }, [langkah, pindah]);

  const kelas = (hal: Halaman, i: number) => { const a = t.hal === hal && (hal === 'belajar' || t.i === i); return { class: `panel p-${hal === 'belajar' ? 'belajar' : LAYAR[hal][i]}${a ? ' aktif' : ''}`, inert: !a, 'aria-hidden': !a }; };
  const lanjut = BAHASA.some(b => b.ringkas(baca(b.kunci)).kata > 0), Mulai = () => <a class="balok" href={BERKAS.belajar} onClick={buka('belajar')}>{lanjut ? 'Lanjut belajar' : 'Mulai belajar'}<Panah /></a>;
  const perlu = perluCadangan(), utama: Halaman = HP ? 'belajar' : 'utama', dasar = t.hal === 'utama' && t.i === 0;
  const bukaLembar = () => { segar(n => n + 1); lembar.current?.showModal(); };

  return <div ref={akar} class={`situs s-${nama} h-${t.hal} ${TERANG.has(nama) ? 'terang' : 'gelap'}${hidup ? ' hidup' : ''}`} data-arah={arah} tabIndex={-1}>
    <div class="langit" aria-hidden="true"><i class="piringan" /></div>
    <h1 class={`judul${dasar ? ' aktif' : ''}`} aria-label="Polikambing" aria-hidden={!dasar}>{['Poli', 'kambing'].map((k, a) => <span key={k} aria-hidden="true">{[...k].map((h, j) => <b key={j} style={{ '--n': a * 4 + j }}>{h}</b>)}</span>)}</h1>
    {datar ? <img class="gambar" src={diam} alt="" /> : <canvas ref={kanvas} class="dunia" aria-hidden="true" />}

    <header class="atas">
      <a class="merek" href={BERKAS[utama]} onClick={buka(utama)} aria-label="Polikambing"><Kepala /><span>Polikambing</span></a>
      <nav aria-label="Halaman">
        <a href={BERKAS[utama]} aria-current={t.hal === utama ? 'page' : undefined} onClick={buka(utama)}>{HP ? 'Belajar' : 'Utama'}</a>
        <a href={BERKAS.tentang} aria-current={t.hal === 'tentang' ? 'page' : undefined} onClick={buka('tentang')}>Tentang</a>
        <button class="buka balok" type="button" aria-haspopup="dialog" aria-label={perlu ? 'Pengaturan. Sudah waktunya dicadangkan' : 'Pengaturan'} title="Pengaturan" onClick={bukaLembar}><Setelan />{perlu && <em>Sudah waktunya dicadangkan</em>}</button>
      </nav>
    </header>

    <main>
      {!HP && <>
        <section {...kelas('utama', 0)}><p class="antar">Belajar Mandarin dan Jerman, dijelaskan dalam bahasa Indonesia.</p><div class="aksi"><Mulai /></div></section>
        {BAHASA.map(b => { const i = LAYAR.utama.indexOf(b.id as NamaStasiun); return i > 0 && <section key={b.id} {...kelas('utama', i)}>
          <div class={`papan k-${b.id}`}><Lambang b={b} /><div><h2>{b.buku}</h2><p class="bahasa">Bahasa {b.nama}, {level(b)}</p></div></div><p class="buku">{b.isi}</p>
          <ul class="fakta">{b.fakta.map(f => <li key={f}>{f}</li>)}</ul>
          <div class="aksi"><a class={`balok k-${b.id}`} href={b.href} onClick={masuk(b)}>Buka {b.buku}<Panah /></a></div></section>; })}
        <section {...kelas('utama', LAYAR.utama.length - 1)}><h2>Gratis sampai puncak</h2><p class="antar">Tanpa iklan dan tanpa akun. Progres belajarmu hanya tersimpan di perangkatmu, dan halaman yang pernah dibuka tetap bisa dipakai tanpa internet.</p>
          <div class="aksi"><Mulai /><a class="taut" href={BERKAS.tentang} onClick={buka('tentang')}>Tentang Polikambing</a></div></section>
      </>}

      <section {...kelas('tentang', 0)}><h1>Poliglot, tapi kambing</h1><p class="antar">Poliglot adalah sebutan untuk orang yang menguasai banyak bahasa. Sisanya kambing.</p>
        <p>Arti kata, tata bahasa, dan petunjuknya ditulis langsung dalam bahasa Indonesia, termasuk kesalahan yang sering dibuat orang Indonesia. Dibuat oleh <a href="https://ashecone.page" target="_blank" rel="noopener">AshecOne</a>.</p></section>
      <section {...kelas('tentang', 1)}><h1>Empat pijakan</h1><ol class="langkah">{CARA.map(([j, k]) => <li key={j}><h2>{j}</h2><p>{k}</p></li>)}</ol></section>
      <section {...kelas('tentang', 2)}><h1>Berdiri di atas sumber terbuka</h1><p>Semua sumbernya dicantumkan di tiap ruang bahasa. Terjemahan dan penjelasannya dibantu AI dan belum diperiksa penutur asli, jadi <a href={`${REPO}/issues`} target="_blank" rel="noopener">laporkan yang janggal</a>. Tesnya bukan soal resmi HSK atau Goethe.</p>
        <ul class="tautan"><li><a href="./privasi.html">Kebijakan privasi</a></li><li><a href="./lisensi/index.html">Lisensi dan sumber</a></li><li><a href={REPO} target="_blank" rel="noopener">Kode sumber</a></li></ul></section>

      <section {...kelas('belajar', 0)}><h1>Mau mendaki yang mana?</h1>
        <ul class="daftar">{BAHASA.map((b, i) => { const { kata, tempo } = b.ringkas(baca(b.kunci)); return <li key={b.id} class={`kartu ${b.id}${t.i === i ? ' dipijak' : ''}`}>
          <a class={`k-${b.id}`} href={b.href} onClick={masuk(b)} onPointerEnter={e => { if (e.pointerType === 'mouse' && !sibuk.current && kini.current.hal === 'belajar') pindah({ hal: 'belajar', i }, 'tidak'); }}>
            <Lambang b={b} /><b class="nama">{b.buku}</b><span class="level">{b.nama}, {level(b)}</span>
            <span class="prog">{kata ? <>{angka(kata)} kata dipelajari{tempo > 0 && <>, <b>{angka(tempo)} perlu diulang</b></>}</> : 'Mulai dari kata pertama'}</span><Panah /></a></li>; })}</ul></section>
    </main>

    {t.hal !== 'belajar' && <nav class="rute" aria-label="Pendakian">
      <button type="button" class="turun" aria-label="Turun" title="Turun" disabled={t.i === 0} onClick={() => langkah(-1)}><Jejak turun /></button>
      <ol style={{ '--i': t.i }}>{bagian.map((n, i) => <li key={n} style={{ '--n': i }}><button type="button" aria-label={NAMA[n]} title={NAMA[n]} aria-current={i === t.i ? 'step' : undefined} onClick={() => pindah({ hal: t.hal, i })} /></li>)}<li class="penanda" aria-hidden="true"><Kepala u={30} /></li></ol>
      <button type="button" class="naik balok" disabled={t.i === bagian.length - 1} onClick={() => langkah(1)}>Naik<Jejak /></button>
    </nav>}

    <dialog ref={lembar} class="lembar" aria-label="Pengaturan" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div class="kepala-lembar"><h2>Pengaturan</h2><button type="button" class="tutup" aria-label="Tutup" onClick={() => lembar.current?.close()}><Tutup /></button></div>
      {!datar && <button type="button" class="saklar" role="switch" aria-checked={suara} onClick={() => { aturSuara(!suara); setSuara(!suara); if (!suara) bunyiMbek(0.8); }}><span><b>Suara kambing</b>Embikan dan bunyi pijakannya</span><i /></button>}
      <h3>Cadangan progres</h3>
      <Cadangan berubah={() => segar(n => n + 1)} />
    </dialog>
    <div class={`tirai${tirai ? ` buka k-${tirai}` : ''}`} aria-hidden="true" />
  </div>;
}
