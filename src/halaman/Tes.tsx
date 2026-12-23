import './tes.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { Level, Lingkup } from '../inti/tipe';
import { useKembali } from '../inti/android';
import { muatBahan } from '../inti/data';
import { atur, catat, simpanTes, useSimpan, type HasilTes } from '../inti/simpan';
import { HANZI_BAGIAN, NAMA_BAGIAN, rakitTes, UJIAN, type Butir } from '../inti/tes';
import type { BagianTes } from '../inti/soal';
import { angka, NAMA_LEVEL } from '../inti/util';
import { diam, putarKalimat, putarKata, sfx } from '../inti/bunyi';
import { Tanda } from '../ui/Dasar';
import { Hanzi } from '../ui/Hanzi';
import { Kepala } from '../ui/Kepala';
import { TeksSoal } from '../ui/Kuis';
import { Susun } from '../ui/Susun';

type Jawab = { i?: number; urut?: number[]; teks?: string; ok: boolean };
type Mode = 'kilat' | 'penuh' | 'penempatan';
const NAMA_MODE: Record<Mode, string> = { kilat: 'Tes kilat', penuh: 'Ukuran ujian', penempatan: 'Tes penempatan' };
const BAGIAN: BagianTes[] = ['dengar', 'baca', 'tulis'];

export function Tes({ fokus, ke }: PropsHal) {
  const s = useSimpan(), l = s.atur.lingkup;
  const [lari, setL] = useState<{ b: Butir[]; m: Mode; menit: number; l: Lingkup } | null>(null);
  const [hasil, setH] = useState<{ j: (Jawab | undefined)[]; b: Butir[]; h: HasilTes; saran?: Level } | null>(null);
  const [muat, setM] = useState(false), [galat, setG] = useState('');
  const mulai = async (m: Mode) => {
    setM(true); setG('');
    try {
      let b: Butir[], menit: number;
      if (m === 'penempatan') { b = []; for (const x of [1, 2, 3, 4, 5, 6] as Level[]) b.push(...rakitTes(await muatBahan(x), x, { dengar: 2, baca: 3, tulis: 0 })); menit = 20; }
      else { const x = l as Level, u = UJIAN[x]; const tulis = x >= 5 ? 6 : u.tulis; b = rakitTes(await muatBahan(x), x, m === 'penuh' ? { ...u, tulis } : x === 1 ? { dengar: 7, baca: 8, tulis: 0 } : { dengar: 6, baca: 6, tulis: 3 }); menit = m === 'penuh' ? u.menit : 10; }
      setL({ b, m, menit, l }); fokus(true); scrollTo(0, 0);
    } catch { setG('Soal gagal dimuat. Periksa koneksi, lalu coba lagi.'); }
    setM(false);
  };
  const tutup = () => { setL(null); setH(null); fokus(false); scrollTo(0, 0); };
  useKembali(hasil && tutup);
  if (hasil) return <Nilai {...hasil} selesai={tutup} ke={x => { tutup(); ke(x); }} />;
  if (lari) return <Kertas {...lari} batal={tutup} kumpul={j => {
    const b = lari.b, per: HasilTes['b'] = BAGIAN.map((x): [string, number, number] => [x, b.filter((y, i) => y.s.b === x && j[i]?.ok).length, b.filter(y => y.s.b === x).length]).filter(x => x[2]);
    const maks = lari.m === 'penempatan' ? 30 : per.length * 100, n = lari.m === 'penempatan' ? j.filter(x => x?.ok).length : Math.round(per.reduce((a, x) => a + (x[1] / x[2]) * 100, 0));
    b.forEach((y, i) => { if (y.s.ref.length === 1 && j[i]) catat(y.s.ref[0], j[i]!.ok, y.s.b === 'dengar' ? 'dengar' : y.s.b === 'tulis' ? 'tulis' : 'baca'); });
    let saran: Level | undefined;
    if (lari.m === 'penempatan') { saran = 1; for (const x of [1, 2, 3, 4, 5, 6] as Level[]) { if (b.filter((y, i) => y.l === x && j[i]?.ok).length < 4) { saran = x; break; } saran = Math.min(6, x + 1) as Level; } }
    const h: HasilTes = { w: Date.now(), l: lari.l, m: lari.m, n, maks, b: per };
    simpanTes(h); setH({ j, b, h, saran }); setL(null); sfx.tuntas(); scrollTo(0, 0);
  }} />;
  const u = l ? UJIAN[l] : null, lama = s.tes.filter(t => t.l === l);
  return <main class="kertas tsh">
    <Kepala ke={ke} />
    <h1 class="t1">{l ? `Tes ${NAMA_LEVEL[l]}` : 'Levelmu yang mana?'}</h1>
    {u ? <>
      <table><tbody>{BAGIAN.filter(b => u[b] || (b === 'tulis' && l >= 5)).map(b => <tr key={b}><th><span class="han" lang="zh-CN">{HANZI_BAGIAN[b]}</span> {NAMA_BAGIAN[b]}</th><td>{b === 'tulis' && l >= 5 ? '6 susun kalimat' : `${u[b]} soal`}</td></tr>)}
        <tr><th>Waktu</th><td>{u.menit} menit</td></tr><tr><th>Lulus</th><td>{u.lulus ? `${u.lulus} dari ${u.maks}` : `maks. ${u.maks}`}</td></tr></tbody></table>
      <div class="pilihan"><button class="tbl" disabled={muat} onClick={() => void mulai('kilat')}>Kilat, 15 soal</button><button class="tbl garis" disabled={muat} onClick={() => void mulai('penuh')}>Ukuran ujian, {u.dengar + u.baca + (l >= 5 ? 6 : u.tulis)} soal</button></div>
      <p class="kecil ct">Jumlah soal dan waktu mengikuti HSK 3.0 (chinesetest.cn). Soalnya disusun dari materi buku ini, bukan soal resmi; {l >= 5 ? 'dua karangan bebas diganti menyusun kalimat, dan HSK tidak mencantumkan batas lulus untuk level ini.' : 'soal bergambar diganti pilihan arti.'}</p></>
      : <><p class="ket">Tiga puluh soal, naik dari HSK 1 ke HSK 6. Berhenti menebak kalau sudah tidak kenal: lewati saja. Hasilnya menyarankan level mulai.</p><div class="pilihan"><button class="tbl" disabled={muat} onClick={() => void mulai('penempatan')}>Mulai tes penempatan</button></div></>}
    {galat && <p class="ket" style={{ color: 'var(--merah)' }}>{galat}</p>}
    {lama.length > 0 && <><h2 class="t2">Kertas lama</h2><ul class="lama">{lama.slice(0, 8).map(t => <li key={t.w}><span>{new Date(t.w).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}<br /><small>{NAMA_MODE[t.m as Mode]}, {t.b.map(b => `${NAMA_BAGIAN[b[0] as BagianTes].toLowerCase()} ${b[1]}/${b[2]}`).join(', ')}</small></span><b class="han">{t.n}<i>/{t.maks}</i></b></li>)}</ul></>}
  </main>;
}

function Kertas({ b, m, menit, batal, kumpul }: { b: Butir[]; m: Mode; menit: number; batal: () => void; kumpul: (j: (Jawab | undefined)[]) => void }) {
  const [i, setI] = useState(0), [j, setJ] = useState<(Jawab | undefined)[]>(() => b.map(() => undefined));
  const [sisa, setS] = useState(menit * 60), [tanya, setT] = useState<'' | 'keluar' | 'kumpul'>('');
  const jr = useRef(j); jr.current = j;
  const putar = useRef<Record<number, number>>({}); const [, segar] = useState(0);
  const akhir = useRef(Date.now() + menit * 60000), beres = useRef(false);
  const serah = () => { if (beres.current) return; beres.current = true; diam(); kumpul(jr.current); };
  useEffect(() => {
    document.documentElement.dataset.tinta = 'hitam';
    const t = setInterval(() => { const x = Math.max(0, Math.round((akhir.current - Date.now()) / 1000)); setS(x); if (!x) serah(); }, 500);
    return () => { clearInterval(t); diam(); document.documentElement.dataset.tinta = 'merah'; };
  }, []);
  const x = b[i].s, bunyi = x.j === 'pilih' ? x.suara : undefined;
  const dengar = () => { if ((putar.current[i] ?? 0) >= 2 || !bunyi) return; putar.current[i] = (putar.current[i] ?? 0) + 1; segar(n => n + 1); void (bunyi.kata ? putarKata(bunyi.kata) : putarKalimat(bunyi.kalimat!)); };
  useEffect(() => { diam(); if (bunyi && !putar.current[i]) dengar(); }, [i]);
  const isi = (v: Jawab | undefined) => setJ(a => a.map((y, k) => k === i ? v : y));
  const pindah = (n: number) => { setT(''); setI(n); scrollTo(0, 0); };
  const keluar = () => { setT('keluar'); scrollTo(0, 0); };
  useKembali(tanya ? () => setT('') : keluar);
  const kosong = j.filter(y => !y).length, hal = BAGIAN.filter(q => b.some(y => y.s.b === q));
  return <><header class="bilah tsb"><div><button class="x" onClick={keluar} aria-label="Keluar"><svg viewBox="0 0 22 22" fill="none"><path d="M4 4l14 14M18 4L4 18" /></svg></button>
    <span class="nm">{NAMA_MODE[m]}</span><span class={`hit ${sisa < 60 ? 'gawat' : ''}`} role="timer">{Math.floor(sisa / 60)}.{String(sisa % 60).padStart(2, '0')}</span></div></header>
    <main class="kertas krt">
      {tanya && <div class="tny" role="alertdialog"><p>{tanya === 'keluar' ? 'Keluar sekarang? Jawabanmu tidak disimpan.' : kosong ? `Masih ada ${kosong} soal kosong. Kumpulkan?` : 'Kumpulkan kertasnya?'}</p><button class="tbl" onClick={() => tanya === 'keluar' ? batal() : serah()}>{tanya === 'keluar' ? 'Keluar' : 'Kumpulkan'}</button><button class="tbl garis" onClick={() => setT('')}>Kembali</button></div>}
      <div class="ljk" role="group" aria-label="Lembar jawaban">{hal.map(q => <span key={q} class="grp"><i class="han" aria-label={NAMA_BAGIAN[q]}>{HANZI_BAGIAN[q]}</i>{b.map((y, k) => y.s.b === q && <button key={k} class={`${j[k] ? 'isi' : ''} ${k === i ? 'kini' : ''}`} aria-label={`Soal ${k + 1}${j[k] ? ', terjawab' : ''}`} onClick={() => pindah(k)}>{k + 1}</button>)}</span>)}</div>
      <section class="kuis" key={i}><h1 class="t2">{i + 1}. {x.perintah}</h1>
        {bunyi && <div class="bigspk"><button class="spk" disabled={(putar.current[i] ?? 0) >= 2} onClick={dengar} aria-label="Dengarkan lagi"><svg viewBox="0 0 26 26"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg></button><small class="kecil">{(putar.current[i] ?? 0) >= 2 ? 'Sudah diputar dua kali' : 'Bisa diputar sekali lagi'}</small></div>}
        {x.j !== 'susun' && <TeksSoal s={x} isi={x.j === 'pilih' && x.kosong !== undefined && j[i]?.i !== undefined ? x.isi[j[i]!.i!].h : undefined} />}
        {x.j !== 'tulis' && x.tanya && (x.j === 'susun' || x.kosong === undefined) && <p class="tanya">{x.tanya}</p>}
        {x.j === 'pilih' && <div class={`pil ${x.dua ? 'dua' : ''}`} role="radiogroup">{x.isi.map((o, k) => <button key={k} role="radio" aria-checked={j[i]?.i === k} class={j[i]?.i === k ? 'kunci' : ''} onClick={() => { sfx.gores(); isi({ i: k, ok: k === x.kunci }); }}>{!x.dua && <span class="no" aria-hidden="true">{'甲乙丙丁'[k]}</span>}{o.h && <span class="h" lang="zh-CN">{o.h}</span>}{o.t && <span>{o.t}</span>}</button>)}</div>}
        {x.j === 'susun' && <Susun tes potong={x.potong} benar={x.benar} awal={j[i]?.urut} saatJawab={(ok, teks, urut) => isi({ ok, teks, urut })} />}
        {x.j === 'tulis' && (j[i] ? <p class="ket">Aksara ini sudah ditulis.</p> : <div class="ptulis" style={{ '--s': 'calc(var(--u)*6)' }}><Hanzi c={x.aksara} mode="kuis" jiplak={false} bantuan={false} saatSelesai={n => isi({ ok: n <= 3, teks: x.aksara })} /></div>)}
      </section>
      <div class="kaki dua">{i > 0 && <button class="tbl garis" onClick={() => pindah(i - 1)}>Sebelumnya</button>}{i + 1 < b.length ? <button class="tbl" onClick={() => pindah(i + 1)}>{j[i] ? 'Berikutnya' : 'Lewati'}</button> : <button class="tbl" onClick={() => { setT('kumpul'); scrollTo(0, 0); }}>Kumpulkan</button>}</div>
    </main></>;
}

const SARAN: Record<BagianTes, string> = { dengar: 'Latih dengan Dikte dan Garis Nada.', baca: 'Latih dengan Lima Sebaris dan bacaan di Belajar.', tulis: 'Latih dengan Tulis dan Jalur.' };
/** Kertas yang sudah diperiksa pulpen merah. */
function Nilai({ j, b, h, saran, selesai, ke }: { j: (Jawab | undefined)[]; b: Butir[]; h: HasilTes; saran?: Level; selesai: () => void; ke: (r: 'belajar' | 'main') => void }) {
  const [semua, setS] = useState(false);
  const u = h.l ? UJIAN[h.l] : null, batas = u ? 0.6 * h.maks : 0, lulus = h.n >= batas;
  const lemah = useMemo(() => [...h.b].sort((a, c) => a[1] / a[2] - c[1] / c[2])[0], [h]);
  const tampil = b.map((x, i) => ({ x, i, j: j[i] })).filter(q => semua || !q.j?.ok);
  return <main class="kertas nil">
    <div class="nilai"><span class="angka han">{h.n}</span><svg viewBox="0 0 120 16" class="td" aria-hidden="true"><path pathLength={1} d="M3 6C40 2 80 8 117 3" /><path pathLength={1} d="M9 13C46 9 78 14 110 10" /></svg><span class="satuan">dari {h.maks}</span></div>
    <h1 class="t1">{saran ? `Mulai dari ${NAMA_LEVEL[saran]}` : lulus ? 'Lulus' : 'Belum lulus'}</h1>
    <p class="ket">{saran ? `Kamu menguasai level di bawahnya. Di ${NAMA_LEVEL[saran]} mulai banyak yang asing, jadi di situlah tempat belajar yang pas.` : <>{u?.lulus ? `Batas lulus HSK ${h.l} adalah ${u.lulus} dari ${u.maks}.` : 'HSK tidak mencantumkan batas lulus level ini; garis di sini memakai 60%.'} {lemah[1] < lemah[2] && `Bagian terlemah: ${NAMA_BAGIAN[lemah[0] as BagianTes].toLowerCase()}. ${SARAN[lemah[0] as BagianTes]}`}</>}</p>
    <ul class="bgn">{h.b.map(x => <li key={x[0]}><span><span class="han" lang="zh-CN">{HANZI_BAGIAN[x[0] as BagianTes]}</span> {NAMA_BAGIAN[x[0] as BagianTes]}</span><span class="strip" aria-hidden="true">{Array.from({ length: x[2] }, (_, k) => <i key={k} class={k < x[1] ? 'y' : ''} />)}</span><b>{x[1]}/{x[2]}</b></li>)}</ul>
    <div class="jd"><h2 class="t2">{semua ? 'Semua jawaban' : tampil.length ? `${angka(tampil.length)} coretan` : 'Tidak ada coretan merah'}</h2><button class="taut" onClick={() => setS(!semua)}>{semua ? 'Hanya yang salah' : 'Lihat semua'}</button></div>
    <ol class="prs">{tampil.map(({ x: { s }, i, j: v }) => <li key={i}><span class="no">{i + 1}</span><div>
      {s.bahas ? <><p class="han hz1" lang="zh-CN">{s.bahas.t.map(t => t.h).join('')}</p><p>{s.bahas.a}</p></> : <><p class="han hz1" lang="zh-CN">{s.ref[0].h} <span class="py">{s.ref[0].p}</span></p><p>{s.ref[0].a}</p></>}
      {!v?.ok && <p class="slh">{!v ? 'Tidak dijawab.' : s.j === 'pilih' && v.i !== undefined ? <>Jawabanmu: <s>{s.isi[v.i].h ?? s.isi[v.i].t}</s>{s.kosong !== undefined && <>, seharusnya {s.isi[s.kunci].h}</>}</> : s.j === 'susun' ? <>Susunanmu: <s>{v.teks}</s></> : 'Terlalu banyak goresan meleset.'}</p>}
    </div><Tanda jenis={v?.ok ? 'centang' : 'silang'} /></li>)}</ol>
    <div class="kaki dua">{saran ? <button class="tbl" onClick={() => { atur({ lingkup: saran }); ke('belajar'); }}>Buka {NAMA_LEVEL[saran]}</button> : <button class="tbl" onClick={() => ke('main')}>Latih di Main</button>}<button class="tbl garis" onClick={selesai}>Selesai</button></div>
  </main>;
}
