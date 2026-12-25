import './belajar.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { Bab, Cerita, DataLevel, Kata, Level, Pola } from '../inti/tipe';
import { useKembali } from '../inti/android';
import { useBahan, useLevelAman } from '../inti/data';
import { atur, baca, jatuhTempo, nomorPunya, sudah, tinta, useSimpan } from '../inti/simpan';
import { angka, NAMA_LEVEL } from '../inti/util';
import { Gagal } from '../ui/Gagal';
import { Ingatkan } from '../ui/Ingatkan';
import { Kepala } from '../ui/Kepala';
import { DaftarKata } from './DaftarKata';
import { LembarKata } from './LembarKata';
import { LembarPola } from './LembarPola';
import { LembarCerita } from './LembarCerita';

/** Bulatkan tinggi blok teks ke kelipatan kotak, supaya hanzi di bawahnya jatuh tepat di garis kertas. */
const pas = (e: HTMLElement | null) => {
  if (!e) return;
  const u = parseFloat(getComputedStyle(e).getPropertyValue('--u')), a = e.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(document.body).paddingTop);   // garis kertas mulai di bawah jam
  e.style.minHeight = ''; e.style.minHeight = `${Math.ceil((a + e.offsetHeight) / u) * u - a}px`;
};

type Isi = { j: 'bab'; b: Bab; daftar?: boolean } | { j: 'pola'; p: Pola } | { j: 'cerita'; c: Cerita };
/** Selang-seling: beberapa bab kata, lalu satu pola, lalu sesekali bacaan. */
function jalur(d: DataLevel): Isi[] {
  const o: Isi[] = [], nb = d.bab.length;
  let ip = 0, ic = 0;
  d.bab.forEach((b, i) => {
    o.push({ j: 'bab', b });
    while (ip < Math.round(((i + 1) / nb) * d.pola.length)) o.push({ j: 'pola', p: d.pola[ip++] });
    while (ic < Math.floor(((i + 1) / nb) * d.cerita.length)) o.push({ j: 'cerita', c: d.cerita[ic++] });
  });
  return o;
}
const idIsi = (x: Isi) => x.j === 'bab' ? x.b.id : x.j === 'pola' ? x.p.id : x.c.id;

export function Belajar({ fokus, ke }: PropsHal) {
  const s = useSimpan();
  const [buka, setB] = useState<Isi | null>(null);
  const gulir = useRef(0), asal = useRef('');
  const b = (x: Isi | null) => {
    if (x && !buka) { gulir.current = scrollY; asal.current = `${x.j === 'bab' && x.daftar ? 'd' : 'b'}:${idIsi(x)}`; }
    setB(x); fokus(!!x);
    requestAnimationFrame(() => {
      scrollTo(0, x ? 0 : gulir.current);
      // kembali dari lembar: fokus pulang ke tombol yang tadi ditekan
      if (!x) document.querySelector<HTMLElement>(`[data-buka="${CSS.escape(asal.current)}"]`)?.focus({ preventScroll: true });
    });
  };
  useKembali(buka && (() => b(null)));
  const [versi, setV] = useState(0);   // pasangkan lagi ke garis kertas saat lebar layar berubah atau pengingat ditutup
  useEffect(() => { const f = () => setV(v => v + 1); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  if (buka) {
    const p = { keluar: () => b(null) };
    return buka.j === 'bab' ? (buka.daftar ? <DaftarKata bab={buka.b} mulai={() => b({ j: 'bab', b: buka.b })} {...p} /> : <LembarKata key={buka.b.id} bab={buka.b} {...p} />) : buka.j === 'pola' ? <LembarPola pola={buka.p} {...p} /> : <LembarCerita cerita={buka.c} {...p} />;
  }
  return <main class="kertas bel">
    <Kepala ke={ke} />
    <Ingatkan ke={ke} saatTutup={() => setV(versi + 1)} />
    {s.atur.lingkup === 0 ? <Dinding versi={versi} /> : <Halaman l={s.atur.lingkup as Level} buka={b} versi={versi} />}
  </main>;
}

function Halaman({ l, buka, versi }: { l: Level; buka: (x: Isi) => void; versi: number }) {
  const { d, galat, ulangi } = useLevelAman(l);
  const isi = useMemo(() => (d ? jalur(d) : []), [d]);
  if (galat) return <Gagal pesan={`${NAMA_LEVEL[l]} gagal dibuka.`} ulangi={ulangi} />;
  if (!d) return <p class="muat" role="status">Membuka {NAMA_LEVEL[l]}…</p>;
  const peta = new Map(d.kata.map(k => [k.i, k]));
  const tuntasX = (x: Isi) => x.j === 'bab' ? x.b.kata.every(i => tinta(i) > 0) : sudah(idIsi(x));
  const lanjut = isi.find(x => !tuntasX(x));
  const n = d.kata.filter(k => tinta(k.i)).length;
  return <>
    <div class="jdl" key={versi} ref={pas}><h1 class="t1">{NAMA_LEVEL[l]}</h1>
      <p>{n ? `${angka(n)} dari ${angka(d.kata.length)} kata sudah bertinta.` : `${angka(d.kata.length)} kata menunggu ditulis.`} <span class="lgd">Ketuk hanzinya untuk melihat daftar kata. <i class="t0">Pucat</i> belum, <i class="t1x">bertinta</i> sedang dihafal, <i class="t2x">pekat</i> sudah kuat.</span></p></div>
    <ol class="jalur">{isi.map(x => {
      const ini = x === lanjut, id = idIsi(x), sdh = x.j === 'bab' ? x.b.kata.filter(i => tinta(i)).length : 0;
      return <li key={id} class={`it ${x.j} ${ini ? 'ini' : ''}`}>
        <button class="kpit" data-buka={`b:${id}`} onClick={() => buka(x)}>
          <span class="nm"><span>{x.j === 'bab' ? x.b.judul : x.j === 'pola' ? x.p.judul : `${x.c.j} ${x.c.ja}`}</span></span>
          <span class="st">{ini ? <b class="tbl">{sdh ? 'Lanjut' : 'Mulai'}</b> : tuntasX(x) ? 'selesai' : x.j === 'bab' ? (sdh ? `${sdh} dari ${x.b.kata.length} kata` : `${x.b.kata.length} kata`) : x.j === 'pola' ? 'pola' : `bacaan, ${x.c.k.length} kalimat`}</span>
        </button>
        {x.j === 'bab' && <button class="dft" data-buka={`d:${id}`} aria-label={`Daftar ${x.b.kata.length} kata: ${x.b.judul}`} onClick={() => buka({ ...x, daftar: true })}><Kotak kata={x.b.kata.map(i => peta.get(i)!)} /></button>}
        {x.j === 'pola' && <p class="slot" aria-hidden="true">{x.p.pola.map((q, i) => <span key={i} class={/[\u4e00-\u9fff]/.test(q) ? 'zh' : ''}>{q}</span>)}</p>}
        {x.j === 'cerita' && <p class="cuplik" aria-hidden="true" lang="zh-CN">{x.c.k.slice(0, 4).map(k => k.t.map(t => t.h).join('')).join('')}</p>}
      </li>;
    })}</ol>
  </>;
}
/** Kata mengisi kotak kertas, satu aksara satu kotak: pucat untuk dijiplak, bertinta kalau sudah dipelajari. */
function Kotak({ kata }: { kata: Kata[] }) {
  return <span class="ktk" lang="zh-CN" aria-hidden="true">{kata.map(k => {
    const h = [...k.h];
    return <span key={k.i} class={`w s${tinta(k.i)} ${jatuhTempo(k.i) ? 'jt' : ''}`} style={{ gridColumn: `span ${h.length}` }}>{h.map((c, i) => <i key={i}>{c}</i>)}</span>;
  })}</span>;
}

/** Semua level sekaligus: 5.400 kata, satu kotak kecil per kata. */
function Dinding({ versi }: { versi: number }) {
  const { bahan, galat, ulangi } = useBahan(0);
  useSimpan();
  if (galat) return <Gagal pesan="Sebagian level gagal dibuka." ulangi={ulangi} />;
  if (!bahan) return <p class="muat" role="status">Menggelar semua halaman…</p>;
  const n = bahan.kata.filter(k => tinta(k.i)).length;
  return <><div class="jdl" key={versi} ref={pas}><h1 class="t1">Seluruh buku</h1><p>{angka(n)} dari {angka(bahan.kata.length)} kata HSK 1 sampai 6. Satu kotak kecil adalah satu kata; ketuk levelnya untuk membuka.</p></div>
    {([1, 2, 3, 4, 5, 6] as Level[]).map(l => <Petakecil key={l} l={l} kata={bahan.kata.filter(k => k.l === l)} versi={nomorPunya().length} />)}</>;
}
function Petakecil({ l, kata, versi }: { l: Level; kata: Kata[]; versi: number }) {
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const gambar = () => {
      const e = c.current; if (!e) return;
      const g = getComputedStyle(e), u = parseFloat(g.getPropertyValue('--u')) / 4, w = e.parentElement!.clientWidth, k = Math.floor(w / u), r = Math.ceil(kata.length / k), d = devicePixelRatio;
      const hh = Math.ceil(r / 4) * 4 * u;
      e.style.height = `${hh}px`; e.width = w * d; e.height = hh * d;
      const x = e.getContext('2d')!; x.scale(d, d);
      const warna = (v: string) => { const t = document.createElement('i'); t.style.color = `var(${v})`; e.parentElement!.append(t); const w = getComputedStyle(t).color; t.remove(); return w; };   // elemen baru: tidak ikut transisi
      const W = [warna('--samar'), warna('--tin'), warna('--teks')], S = warna('--stabilo');
      kata.forEach((q, i) => { x.fillStyle = jatuhTempo(q.i) ? S : W[tinta(q.i)]; x.fillRect((i % k) * u + 1, Math.floor(i / k) * u + 1, u - 1.5, u - 1.5); });
    };
    gambar(); const ro = new ResizeObserver(gambar); ro.observe(c.current!.parentElement!); return () => ro.disconnect();
  }, [kata, versi, baca().atur.kontras]);
  return <button class="pk" onClick={() => { atur({ lingkup: l }); scrollTo(0, 0); }}><span class="kpit"><span class="nm">{NAMA_LEVEL[l]}</span><span class="st">{angka(kata.filter(k => tinta(k.i)).length)} / {angka(kata.length)}</span></span><canvas ref={c} aria-hidden="true" /></button>;
}
