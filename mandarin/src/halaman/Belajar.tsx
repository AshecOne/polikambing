import './belajar.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { DataLevel, Kata, Level, Sambung } from '../inti/tipe';
import { useKembali } from '../inti/kembali';
import { useBahan, useLevelAman } from '../inti/data';
import { ditunggu, idIsi, judulIsi, jalur, letakKini, susunLompat, terbuka, tuntasIsi, type Isi } from '../inti/lompat';
import { atur, baca, bukaLevel, dilewati, jatuhTempo, lewati, nomorPunya, sudahTutor, tandaiTutor, tinta, useSimpan } from '../inti/simpan';
import { sfx } from '../inti/bunyi';
import { angka, NAMA_LEVEL } from '../inti/util';
import { fokuskan, Gembok, Tanda } from '../ui/Dasar';
import { Gagal } from '../ui/Gagal';
import { Ingatkan } from '../ui/Ingatkan';
import { Kambing } from '../ui/Kambing';
import { Kepala } from '../ui/Kepala';
import { Tunjuk } from '../ui/Peraga';
import { AWAL } from './Awal';
import { DaftarKata } from './DaftarKata';
import { Gerbang } from './Gerbang';
import { LembarKata } from './LembarKata';
import { LembarPola } from './LembarPola';
import { LembarCerita } from './LembarCerita';
import { Lompat } from './Lompat';

/** Bulatkan tinggi blok teks ke kelipatan kotak, supaya hanzi di bawahnya jatuh tepat di garis kertas. */
const pas = (e: HTMLElement | null) => {
  if (!e) return;
  const u = parseFloat(getComputedStyle(e).getPropertyValue('--u')), a = e.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(document.body).paddingTop);   // garis kertas mulai di bawah jam
  e.style.minHeight = ''; e.style.minHeight = `${Math.ceil((a + e.offsetHeight) / u) * u - a}px`;
};

/** Yang menutupi jalurnya: sebuah bagian, daftar kata satu bab, atau tes lompat ke sebuah bagian. */
type Buka = { j: 'isi' | 'daftar' | 'lompat'; x: Isi };
const tombolIsi = (id: string, j: Buka['j'] = 'isi') => document.querySelector<HTMLElement>(`[data-buka="${CSS.escape(`${j === 'daftar' ? 'd' : 'b'}:${id}`)}"]`);
/** Yang belum digambar (content-visibility, kanvas) tingginya baru perkiraan, jadi letaknya dibetulkan lagi selama beberapa bingkai. */
const tenangkan = (f: () => void, n = 6) => { f(); if (n > 1) requestAnimationFrame(() => tenangkan(f, n - 1)); };
/** Gulir sampai tombol bagian ini berada `atas` piksel dari tepi atas layar. */
const gulirKe = (id: string, j?: Buka['j'], atas = Math.min(200, innerHeight * 0.3)) => tenangkan(() => { const e = tombolIsi(id, j), beda = e ? e.getBoundingClientRect().top - atas : 0; if (Math.abs(beda) > 2) scrollBy(0, beda); });
/**
 * Level di atas `buka` hanya bisa dilihat. Level di bawahnya sudah terbukti dikuasai, jadi semua bagiannya terbuka.
 * Di level yang sedang dijalani, bagiannya terbuka satu per satu.
 */
const bisa = (l: number, x: Isi, i: number, kini: number) => { const b = baca().atur.buka; return l < b || (l === b && terbuka(x, i, kini)); };

export function Belajar({ fokus, ke }: PropsHal) {
  const s = useSimpan(), lingkup = s.atur.lingkup;
  const { d, galat, ulangi } = useLevelAman((lingkup || 1) as Level);
  const isi = useMemo(() => (d ? jalur(d) : []), [d]);
  const [buka, setB] = useState<Buka | null>(null), [kunci, setK] = useState<Isi | null>(null);
  const [dinding, setDD] = useState(false);   // levelnya dibuka dari Seluruh buku
  const [senang, setSenang] = useState(false);
  const [versi, setV] = useState(0);   // pasangkan lagi ke garis kertas saat lebar layar berubah atau yang di atasnya ditutup
  const atas = useRef(0), gulirBuku = useRef(0), asal = useRef<Buka | null>(null), semula = useRef(''), pernahGulir = useRef(false), tm = useRef(0);

  const tertutup = lingkup > s.atur.buka;   // levelnya belum boleh dimulai
  const idKini = () => { const x = tertutup ? undefined : isi[letakKini(isi)]; return x ? idIsi(x) : ''; };
  /** Gulir ke bagian yang sedang dikerjakan, dan kambingnya melompat di sana. */
  const tuju = (id = idKini()) => {
    if (!id) return;
    gulirKe(id); tombolIsi(id)?.focus({ preventScroll: true });
    setSenang(true); clearTimeout(tm.current); tm.current = window.setTimeout(() => setSenang(false), 1200);
  };
  const b = (x: Buka | null) => {
    if (x && !buka) { atas.current = tombolIsi(idIsi(x.x), x.j)?.getBoundingClientRect().top ?? 0; asal.current = x; semula.current = idKini(); }
    if (x?.j === 'isi') { tandaiTutor('belajar'); tandaiTutor(AWAL); }
    setB(x); setK(null); fokus(!!x);
    requestAnimationFrame(() => {
      if (x) { scrollTo(0, 0); return; }
      const kini = idKini();
      if (kini && kini !== semula.current) { tuju(kini); return; }   // ada yang baru tuntas: langsung ke bagian berikutnya
      const a = asal.current; if (!a) return;
      gulirKe(idIsi(a.x), a.j, atas.current); tombolIsi(idIsi(a.x), a.j)?.focus({ preventScroll: true });   // pulang ke tombol yang tadi ditekan, di letak semula
    });
  };
  useKembali(dinding && lingkup !== 0 ? () => { setDD(false); atur({ lingkup: 0 }); requestAnimationFrame(() => tenangkan(() => scrollTo(0, gulirBuku.current))); } : null);
  useKembali(buka && (() => b(null)));
  const tutupKunci = () => { const id = kunci && idIsi(kunci); setK(null); requestAnimationFrame(() => { if (id) tombolIsi(id)?.focus({ preventScroll: true }); }); };
  useKembali(kunci && tutupKunci);
  useEffect(() => { const f = () => setV(v => v + 1); addEventListener('resize', f); return () => { removeEventListener('resize', f); clearTimeout(tm.current); }; }, []);
  useEffect(() => { if (d && lingkup === s.atur.buka && letakKini(isi) < 0) bukaLevel(lingkup + 1); });   // levelnya selesai: yang berikutnya terbuka
  /** Kembali ke atas, ke keterangan mengapa level ini terkunci. */
  const keGerbang = () => {
    setB(null); setK(null); fokus(false); sfx.klik(); setSenang(true); clearTimeout(tm.current); tm.current = window.setTimeout(() => setSenang(false), 1200);
    requestAnimationFrame(() => { scrollTo(0, 0); document.getElementById('grb-j')?.focus({ preventScroll: true }); });
  };
  const naik = (l: Level) => { bukaLevel(l); atur({ lingkup: l }); setB(null); fokus(false); pernahGulir.current = false; requestAnimationFrame(() => scrollTo(0, 0)); };
  // Sekali saat halamannya dibuka. Kalau sudah tergulir, letaknya baru saja dipulihkan oleh tombol kembali browser.
  useEffect(() => {
    if (!d || !lingkup || buka || pernahGulir.current) return;
    pernahGulir.current = true;
    const id = idKini(), r = id && tombolIsi(id)?.getBoundingClientRect();
    if (r && scrollY < 4 && r.bottom > innerHeight - 90) gulirKe(id);
  }, [d, lingkup]);

  if (buka && d) {
    const { x } = buka, id = idIsi(x), keluar = () => b(null), i = isi.findIndex(y => idIsi(y) === id);
    if (buka.j === 'lompat') return <Lompat key={id} d={d} isi={isi} tujuan={i} keluar={keluar} mulai={y => b({ j: 'isi', x: y })} />;
    const berikut = ditunggu(isi).find(y => idIsi(y) !== id), atasnya = (lingkup + 1) as Level;
    const lanjut: Sambung | undefined = berikut ? { judul: judulIsi(berikut), buka: () => b({ j: 'isi', x: berikut }) } : lingkup && lingkup < 6 ? { judul: NAMA_LEVEL[atasnya], buka: () => naik(atasnya) } : undefined;
    if (buka.j === 'daftar' && x.j === 'bab') {
      const tutup = !bisa(lingkup, x, i, letakKini(isi)), bisaTes = tutup && susunLompat(isi, i, new Map(d.kata.map(k => [k.i, k]))).butir.length > 0;
      return <DaftarKata bab={x.b} terkunci={tutup} keluar={keluar} mulai={() => { if (tertutup) keGerbang(); else if (tutup && !bisaTes) { b(null); setK(x); } else b({ j: tutup ? 'lompat' : 'isi', x }); }} />;
    }
    return x.j === 'bab' ? <LembarKata key={id} bab={x.b} keluar={keluar} lanjut={lanjut} /> : x.j === 'pola' ? <LembarPola key={id} pola={x.p} keluar={keluar} lanjut={lanjut} /> : <LembarCerita key={id} cerita={x.c} keluar={keluar} lanjut={lanjut} />;
  }
  return <main class="kertas bel">
    <Kepala ke={ke} kunci />
    <Ingatkan ke={ke} saatTutup={() => setV(versi + 1)} />
    {lingkup === 0 ? <Dinding versi={versi} pilih={l => { gulirBuku.current = scrollY; pernahGulir.current = false; setDD(true); atur({ lingkup: l }); scrollTo(0, 0); }} />
      : galat ? <Gagal pesan={`${NAMA_LEVEL[lingkup]} gagal dibuka.`} ulangi={ulangi} />
        : !d ? <p class="muat" role="status">Membuka {NAMA_LEVEL[lingkup]}…</p>
          : <Halaman l={lingkup} d={d} isi={isi} buka={b} terkunci={x => { if (tertutup) keGerbang(); else setK(x); }} tuju={() => tuju()} naik={naik} ke={ke} tertutup={tertutup} senang={senang} tunjuk={!sudahTutor('belajar')} versi={versi} />}
    {kunci && d && <Terkunci x={kunci} d={d} isi={isi} tutup={tutupKunci} tuju={() => { setK(null); requestAnimationFrame(() => tuju()); }} tes={() => b({ j: 'lompat', x: kunci })} buka={y => b({ j: 'isi', x: y })} />}
  </main>;
}

function Halaman({ l, d, isi, buka, terkunci, tuju, naik, ke, tertutup, senang, tunjuk, versi }: { naik: (l: Level) => void; ke: PropsHal['ke']; tertutup: boolean; l: Level; d: DataLevel; isi: Isi[]; buka: (x: Buka) => void; terkunci: (x: Isi) => void; tuju: () => void; senang: boolean; tunjuk: boolean; versi: number }) {
  const peta = useMemo(() => new Map(d.kata.map(k => [k.i, k])), [d]);
  const tunggu = new Set(ditunggu(isi)), kini = tertutup ? -1 : letakKini(isi), idKini = kini < 0 ? '' : idIsi(isi[kini]), n = d.kata.filter(k => tinta(k.i)).length, nTempo = d.kata.filter(k => jatuhTempo(k.i)).length, tempo = nTempo > 0;
  /** Bagian sekarang sedang di luar layar: di atas atau di bawahnya. */
  const [jauh, setJ] = useState<'' | 'atas' | 'bawah'>('');
  useEffect(() => {
    const e = idKini && tombolIsi(idKini); setJ('');
    if (!e) return;
    const o = new IntersectionObserver(([x]) => setJ(x.isIntersecting ? '' : x.boundingClientRect.top > 0 ? 'bawah' : 'atas'), { rootMargin: '-8px 0px -84px' });
    o.observe(e); return () => o.disconnect();
  }, [idKini, isi, versi]);
  return <>
    <div class="jdl" key={`${versi}${tempo}${kini < 0}${tertutup}${l}`} ref={pas}><h1 class="t1">{NAMA_LEVEL[l]}</h1>
      <p>{n ? `${angka(n)} dari ${angka(d.kata.length)} kata sudah dipelajari` : `${angka(d.kata.length)} kata`}</p>
      <ul class="lgd" aria-label="Arti warna hanzi">{(['belum', 'dihafal', 'kuat'] as const).map((x, i) => <li key={x}><span class="ktk" aria-hidden="true"><span class={`w s${i}`}><i lang="zh-CN">字</i></span></span>{x}</li>)}{tempo && <li><span class="ktk" aria-hidden="true"><span class="w s1 jt"><i lang="zh-CN">字</i></span></span><button class="taut" onClick={() => ke('ulang')}>ulangi {angka(nTempo)} kata</button></li>}</ul>
      {tertutup && <Gerbang l={l} ke={ke} senang={senang} />}
      {kini < 0 && !tertutup && <div class="tmt"><Kambing senang={senang} />{l < 6 ? <button class="tbl" onClick={() => naik((l + 1) as Level)}>Lanjut ke {NAMA_LEVEL[l + 1]}</button> : <p>Semua bagian selesai.</p>}</div>}</div>
    <ol class="jalur">{isi.map((x, i) => {
      const ini = i === kini, id = idIsi(x), sdh = x.j === 'bab' ? x.b.kata.filter(i => tinta(i)).length : 0, tuntas = tuntasIsi(x), tutup = !bisa(l, x, i, kini);
      const jumlah = x.j === 'bab' ? (sdh ? `${sdh} dari ${x.b.kata.length} kata` : `${x.b.kata.length} kata`) : x.j === 'pola' ? (tunggu.has(x) ? 'pola' : 'pola baru') : 'bacaan';   // yang tidak ditunggu: pola susulan di bagian yang sudah terlewati
      return <li key={id} class={`it ${x.j} ${ini ? 'ini' : ''} ${tutup ? 'kunci' : ''}`} aria-current={ini ? 'step' : undefined}>
        {ini && <Kambing lebar={34} senang={senang} />}
        <button class="kpit" data-buka={`b:${id}`} aria-haspopup={tutup && !tertutup ? 'dialog' : undefined} onClick={() => tutup ? terkunci(x) : buka({ j: 'isi', x })}>
          <span class="nm"><span>{judulIsi(x)}</span></span>
          <span class="st">{ini ? <b class="tbl">{sdh ? 'Lanjut' : 'Mulai'}{tunjuk && <Tunjuk />}</b> : tuntas ? (dilewati(id) && !(x.j === 'bab' && sdh === x.b.kata.length) ? 'dilewati' : <><Tanda jenis="centang" />selesai</>) : <>{jumlah}{tutup && <Gembok />}</>}</span>
        </button>
        {x.j === 'bab' && <button class="dft" data-buka={`d:${id}`} aria-label={`Daftar ${x.b.kata.length} kata: ${x.b.judul}`} onClick={() => buka({ j: 'daftar', x })}><Kotak kata={x.b.kata.map(i => peta.get(i)!)} /></button>}
        {x.j === 'pola' && <p class="slot" aria-hidden="true">{x.p.pola.map((q, i) => <span key={i} class={/[\u4e00-\u9fff]/.test(q) ? 'zh' : ''}>{q}</span>)}</p>}
        {x.j === 'cerita' && <p class="cuplik" aria-hidden="true" lang="zh-CN">{x.c.k.slice(0, 4).map(k => k.t.map(t => t.h).join('')).join('')}</p>}
      </li>;
    })}</ol>
    {jauh && <button class="kbl" onClick={() => { sfx.klik(); tuju(); }} aria-label={`Kembali ke bagianmu: ${judulIsi(isi[kini])}`}><Kambing lebar={28} /><span>{judulIsi(isi[kini])}</span><b aria-hidden="true">{jauh === 'atas' ? '↑' : '↓'}</b></button>}
  </>;
}

/** Bagian yang belum terbuka: tunjukkan dua jalannya, mengerjakan yang sekarang atau membuktikan sudah bisa. */
function Terkunci({ x, d, isi, tutup, tuju, tes, buka }: { x: Isi; d: DataLevel; isi: Isi[]; tutup: () => void; tuju: () => void; tes: () => void; buka: (x: Isi) => void }) {
  const i = isi.indexOf(x), r = useMemo(() => susunLompat(isi, i, new Map(d.kata.map(k => [k.i, k]))), [x]), kini = isi[letakKini(isi)], n = r.butir.length;
  // Escape dan tombol kembali HP (yang di Chrome menutup dialog lebih dulu) ditangani di sini, supaya tidak menutup dua lapis sekaligus
  return <dialog class="knc" ref={e => { if (e && !e.open) e.showModal(); }} aria-labelledby="knc-j" onCancel={e => { e.preventDefault(); tutup(); }} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); tutup(); } }} onClick={e => { if (e.target === e.currentTarget) tutup(); }}>
    <div><Kambing lebar={64} /><div><h2 class="t2" id="knc-j" tabIndex={-1} ref={fokuskan}>{judulIsi(x)}</h2>
      <p>{n ? `Sudah bisa ${r.bab.length > 1 ? `${r.bab.length} bab` : 'bab'} sebelum ini? Buktikan dengan ${n} soal.` : `Terbuka setelah “${judulIsi(kini)}” selesai.`}</p></div></div>
    {n ? <button class="tbl penuh" onClick={tes}>Tes singkat untuk lompat ke sini</button> : <button class="tbl penuh" onClick={() => buka(kini)}>Buka bagian itu</button>}
    {n ? <button class="tbl garis penuh" onClick={tuju}>Kembali ke bagianmu</button> : <button class="tbl garis penuh" onClick={() => { lewati(isi.slice(0, i).filter(y => !tuntasIsi(y)).map(idIsi)); tuju(); }}>Lewati</button>}
  </dialog>;
}

/** Kata mengisi kotak kertas, satu aksara satu kotak: pucat untuk dijiplak, bertinta kalau sudah dipelajari. */
function Kotak({ kata }: { kata: Kata[] }) {
  return <span class="ktk" lang="zh-CN" aria-hidden="true">{kata.map(k => {
    const h = [...k.h], t = tinta(k.i);
    return <span key={k.i} class={`w s${t} ${t && jatuhTempo(k.i) ? 'jt' : ''}`} style={{ gridColumn: `span ${h.length}` }}>{h.map((c, i) => <i key={i}>{c}</i>)}</span>;
  })}</span>;
}

/** Semua level sekaligus: 5.400 kata, satu kotak kecil per kata. */
function Dinding({ versi, pilih }: { versi: number; pilih: (l: Level) => void }) {
  const { bahan, galat, ulangi } = useBahan(0);
  useSimpan();
  if (galat) return <Gagal pesan="Sebagian level gagal dibuka." ulangi={ulangi} />;
  if (!bahan) return <p class="muat" role="status">Menggelar semua halaman…</p>;
  const n = bahan.kata.filter(k => tinta(k.i)).length;
  return <><div class="jdl" key={versi} ref={pas}><h1 class="t1">Seluruh buku</h1><p>{angka(n)} dari {angka(bahan.kata.length)} kata HSK 1 sampai 6. Satu kotak kecil adalah satu kata; ketuk levelnya untuk membuka.</p></div>
    {([1, 2, 3, 4, 5, 6] as Level[]).map(l => <Petakecil key={l} l={l} kata={bahan.kata.filter(k => k.l === l)} versi={nomorPunya().length} pilih={pilih} />)}</>;
}
function Petakecil({ l, kata, versi, pilih }: { l: Level; kata: Kata[]; versi: number; pilih: (l: Level) => void }) {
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
      kata.forEach((q, i) => { const t = tinta(q.i); x.fillStyle = t && jatuhTempo(q.i) ? S : W[t]; x.fillRect((i % k) * u + 1, Math.floor(i / k) * u + 1, u - 1.5, u - 1.5); });
    };
    gambar(); const ro = new ResizeObserver(gambar); ro.observe(c.current!.parentElement!); return () => ro.disconnect();
  }, [kata, versi, baca().atur.kontras]);
  return <button class="pk" onClick={() => pilih(l)}><span class="kpit"><span class="nm">{NAMA_LEVEL[l]}</span><span class="st">{l > baca().atur.buka && <Gembok />}{angka(kata.filter(k => tinta(k.i)).length)} / {angka(kata.length)}</span></span><canvas ref={c} aria-hidden="true" /></button>;
}
