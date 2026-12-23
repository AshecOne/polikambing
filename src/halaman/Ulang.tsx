import './ulang.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { HasilMain, Kata } from '../inti/tipe';
import { useKembali } from '../inti/android';
import { useBahan } from '../inti/data';
import { baca, catat, jatuhTempo, useSimpan } from '../inti/simpan';
import { acak, angka, NAMA_LEVEL } from '../inti/util';
import { putarKata, sfx, siapkan } from '../inti/bunyi';
import { Bilah } from '../ui/Dasar';
import { Hasil } from '../ui/Hasil';
import { Kepala } from '../ui/Kepala';

const HARI = 1440;
/** Ulang: kata yang jatuh tempo menurut FSRS, dijodohkan dengan garis pena, lima pasang sehalaman. */
export function Ulang({ fokus, ke }: PropsHal) {
  const s = useSimpan();
  const { bahan, galat } = useBahan(s.atur.lingkup);
  const [sesi, setS] = useState<Kata[] | null>(null);
  const [h, setH] = useState<HasilMain | null>(null);
  const tutup = () => { setS(null); setH(null); fokus(false); };
  useKembali(h || sesi ? tutup : null);
  if (h) return <Hasil h={h} selesai={tutup} />;
  if (sesi) return <Jodoh kata={sesi} keluar={tutup} selesai={setH} />;
  const mulai = (k: Kata[]) => { setS(k); fokus(true); scrollTo(0, 0); };

  const punya = bahan?.kata.filter(k => s.kartu[k.i]) ?? [];
  const tempo = punya.filter(k => jatuhTempo(k.i)).sort((a, b) => s.kartu[a.i][0] - s.kartu[b.i][0]);
  const lemah = [...punya].sort((a, b) => s.kartu[a.i][1] - s.kartu[b.i][1]).slice(0, 10);
  const kini = Date.now() / 60000, awal = new Date(); awal.setHours(0, 0, 0, 0);
  const jadwal = Array.from({ length: 8 }, () => 0);
  punya.forEach(k => { const d = Math.max(0, Math.floor((s.kartu[k.i][0] - +awal / 60000) / HARI)); if (d < 8) jadwal[d]++; });
  const maks = Math.max(5, ...jadwal), nama = (d: number) => d === 0 ? 'hari ini' : d === 1 ? 'besok' : new Date(+awal + d * 864e5).toLocaleDateString('id-ID', { weekday: 'short' });
  const dekat = punya.length ? Math.min(...punya.map(k => s.kartu[k.i][0])) - kini : 0;
  return <main class="kertas ulg">
    <Kepala ke={ke} />
    {galat ? <p class="muat">{galat}</p> : !bahan ? <p class="muat">Membuka catatan…</p> : !punya.length
      ? <div class="kosong"><h1 class="t1">Belum ada yang diulang</h1><p>Kata yang kamu pelajari di Belajar atau Main akan muncul di sini tepat sebelum terlupa.</p><button class="tbl" onClick={() => ke('belajar')}>Mulai belajar</button></div>
      : <>
        <h1 class="t1">{tempo.length ? `${angka(tempo.length)} kata mulai pudar` : 'Semua masih segar'}</h1>
        <p class="ket">{tempo.length ? 'Jodohkan sekarang, sebelum benar-benar hilang.' : `Ulangan berikutnya ${dekat < 90 ? `${Math.max(1, Math.round(dekat))} menit` : dekat < 2 * HARI ? `${Math.round(dekat / 60)} jam` : `${Math.round(dekat / HARI)} hari`} lagi.`}</p>
        {tempo.length > 0 ? <button class="tbl" onClick={() => mulai(tempo.slice(0, 20))}>{tempo.length > 20 ? 'Jodohkan 20 kata' : 'Mulai menjodohkan'}</button>
          : <button class="tbl garis" onClick={() => mulai(lemah)}>Latih {lemah.length} kata terlemah</button>}
        <h2 class="t2">Jadwal delapan hari</h2>
        <ol class="jdw" aria-label={`Jadwal ulangan ${NAMA_LEVEL[s.atur.lingkup]}`}>{jadwal.map((n, d) => <li key={d}><span class="n">{n || ''}</span><i style={{ height: `calc(var(--u)*${Math.max(n ? 0.25 : 0, Math.round((n / maks) * 16) / 4)})` }} class={d === 0 ? 'kini' : ''} /><span class="h">{nama(d)}</span></li>)}</ol>
      </>}
  </main>;
}

type Sisi = 'h' | 'a' | 's';
const POLA: [Sisi, Sisi][] = [['h', 'a'], ['a', 'h'], ['s', 'h']];
function Jodoh({ kata, keluar, selesai }: { kata: Kata[]; keluar: () => void; selesai: (h: HasilMain) => void }) {
  const hal = useMemo(() => { const n = Math.max(1, Math.ceil(kata.length / 5)); const a = acak(kata); return Array.from({ length: n }, (_, i) => a.filter((_, j) => j % n === i)); }, [kata]);
  const [ke, setKe] = useState(0);
  const benar = useRef<Kata[]>([]), salah = useRef<Set<Kata>>(new Set());
  const isi = hal[ke];
  return <><Bilah keluar={keluar} maju={ke / hal.length} hitung={`${ke + 1}/${hal.length}`} />
    <Halaman key={ke} kata={isi} pola={POLA[(ke % 3 === 2 && isi.some(k => !k.au)) ? 0 : ke % 3]} usai={x => {
      isi.forEach(k => { const ok = !x.has(k); catat(k, ok, 'arti'); ok ? benar.current.push(k) : salah.current.add(k); });
      if (ke + 1 < hal.length) setKe(ke + 1);
      else { const s = [...salah.current]; selesai({ judul: s.length ? 'Catatan sudah diperbarui' : 'Semua pasangannya ketemu', skor: benar.current.length, satuan: `dari ${kata.length} kata`, benar: benar.current, salah: s, catatan: s.length ? 'Yang dilingkari kembali lagi beberapa menit lagi. Yang tepat muncul lebih jarang.' : `Jarak ulangnya sekarang lebih panjang. Kata terkuatmu baru ditanya lagi ${Math.max(...kata.map(k => baca().kartu[k.i]?.[7] ?? 1))} hari ke depan.` }); }
    }} /></>;
}

/** Satu halaman menjodohkan: tarik garis dari kiri ke kanan, atau ketuk dua sisinya. */
function Halaman({ kata, pola, usai }: { kata: Kata[]; pola: [Sisi, Sisi]; usai: (salah: Set<Kata>) => void }) {
  const kanan = useMemo(() => acak(kata), [kata]);
  const [jadi, setJ] = useState<Set<Kata>>(new Set());
  const [pilih, setP] = useState<Kata | null>(null);
  const [ujung, setU] = useState<[number, number] | null>(null);
  const [keliru, setK] = useState<[Kata, Kata] | null>(null);
  const salah = useRef(new Set<Kata>());
  const papan = useRef<HTMLDivElement>(null);
  const tm = useRef(0);
  useEffect(() => { kata.forEach(k => siapkan(k.au)); return () => clearTimeout(tm.current); }, []);
  const titik = (sisi: 'ki' | 'ka', k: Kata): [number, number] => {
    const e = papan.current?.querySelector(`[data-${sisi}="${k.i}"]`), r = papan.current!.getBoundingClientRect(), q = e!.getBoundingClientRect();
    return [(sisi === 'ki' ? q.right : q.left) - r.left, q.top + q.height / 2 - r.top];
  };
  const coba = (a: Kata, b: Kata) => {
    setP(null); setU(null);
    if (a === b) {
      sfx.benar(); if (pola[0] !== 's') void putarKata(a);
      const j = new Set(jadi).add(a); setJ(j);
      if (j.size === kata.length) tm.current = window.setTimeout(() => usai(salah.current), 1100);
    } else { sfx.salah(); salah.current.add(a); setK([a, b]); clearTimeout(tm.current); tm.current = window.setTimeout(() => setK(null), 900); }
  };
  const turun = (e: PointerEvent, k: Kata) => {
    if (jadi.has(k)) return;
    if (pola[0] === 's') void putarKata(k);
    sfx.gores(); setP(k); (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
  };
  const gerak = (e: PointerEvent) => { if (pilih && e.buttons) { const r = papan.current!.getBoundingClientRect(); setU([e.clientX - r.left, e.clientY - r.top]); } };
  const naik = (e: PointerEvent) => {
    if (!pilih || !ujung) return;
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-ka]'); const b = t && kata.find(k => String(k.i) === t.getAttribute('data-ka'));
    setU(null); if (b && !jadi.has(b)) coba(pilih, b);
  };
  const [versi, setV] = useState(0);
  useEffect(() => { const f = () => setV(v => v + 1); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const garis = (a: [number, number], b: [number, number]) => `M${a[0]} ${a[1]}C${a[0] + (b[0] - a[0]) * 0.45} ${a[1]} ${b[0] - (b[0] - a[0]) * 0.45} ${b[1]} ${b[0]} ${b[1]}`;
  const muka = (k: Kata, s: Sisi) => s === 'h' ? <span class="han" lang="zh-CN">{k.h}</span> : s === 'a' ? <span class="ar">{k.a}</span> : <svg class="gl" viewBox="0 0 26 26" aria-label="Dengarkan"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg>;
  return <main class="kertas jdh"><h1 class="t2">{pola[0] === 's' ? 'Tarik dari bunyi ke hanzinya' : pola[0] === 'h' ? 'Tarik dari hanzi ke artinya' : 'Tarik dari arti ke hanzinya'}</h1>
    <div class="papan" ref={papan} onPointerMove={gerak} onPointerUp={naik} onPointerCancel={() => setU(null)}>
      <div class="kol ki">{kata.map(k => <button key={k.i} data-ki={k.i} class={`${pola[0]} ${pilih === k ? 'pl' : ''} ${jadi.has(k) ? 'ok' : ''}`} onPointerDown={e => turun(e, k)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!jadi.has(k)) { setP(k); if (pola[0] === 's') void putarKata(k); } } }}>{muka(k, pola[0])}<b /></button>)}</div>
      <div class="kol ka">{kanan.map(k => <button key={k.i} data-ka={k.i} class={`${pola[1]} ${jadi.has(k) ? 'ok' : ''}`} onClick={() => pilih && !jadi.has(k) && coba(pilih, k)}><b />{muka(k, pola[1])}{jadi.has(k) && pola[1] === 'h' && <small class="py">{k.p}</small>}</button>)}</div>
      <svg class="grs" aria-hidden="true" data-v={versi}>{papan.current && <>
        {[...jadi].map(k => <path key={k.i} class="ya" pathLength={1} d={garis(titik('ki', k), titik('ka', k))} />)}
        {keliru && <path class="no" pathLength={1} d={garis(titik('ki', keliru[0]), titik('ka', keliru[1]))} />}
        {pilih && ujung && <path class="tr" d={`M${titik('ki', pilih).join(' ')}L${ujung.join(' ')}`} />}</>}</svg>
    </div>
  </main>;
}
