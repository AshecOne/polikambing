import './lembar.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Bab, HasilMain, Kalimat, Kata } from '../inti/tipe';
import { contohKata, kataDari, muatLevel } from '../inti/data';
import { soalArti, soalDengarKata, soalDengarMakna, soalHanzi, type Soal } from '../inti/soal';
import { catatPelajaran, tinta } from '../inti/simpan';
import { acak, pecahPinyin } from '../inti/util';
import { sfx, siapkan } from '../inti/bunyi';
import { Bilah, Dengar, fokuskan, Kaki, KalimatKetuk } from '../ui/Dasar';
import { Gagal } from '../ui/Gagal';
import { Hanzi } from '../ui/Hanzi';
import { KuisSoal } from '../ui/Kuis';
import { Hasil } from '../ui/Hasil';

type Langkah = { j: 'kenal'; k: Kata } | { j: 'soal'; s: Soal; k: Kata; ulang?: number };
const BARIS = 5;
/** Paling banyak sekian kata baru sekali duduk. Bab yang panjang dibagi rata, jadi tidak pernah tersisa satu dua kata. */
const DUDUK = 10;
const jatah = (sisa: number) => Math.ceil(sisa / Math.ceil(sisa / DUDUK));

/** Satu dudukan dari sebuah bab: tiap baris lima kata dikenalkan (hanzi menulis dirinya), lalu langsung diuji. Setelah itu berhenti, dan pembaca memilih lanjut atau cukup. */
export function LembarKata({ bab, keluar }: { bab: Bab; keluar: () => void }) {
  const kata = useMemo(() => bab.kata.map(i => kataDari(i)!).filter(Boolean), [bab]);
  const [antre, setA] = useState<Langkah[] | null>(null);
  const [ke, setKe] = useState(0);
  const [total, setT] = useState(1);
  const [h, setH] = useState<HasilMain | null>(null);
  const [galat, setG] = useState(false);
  const benar = useRef<Kata[]>([]), salah = useRef<Kata[]>([]);
  const kolam = useRef<Kata[]>([]);

  const mulai = () => {
    setG(false);
    muatLevel(bab.l).then(d => {
      kolam.current = d.kata;
      const baru = kata.filter(k => !tinta(k.i)), pakai = baru.length ? baru.slice(0, jatah(baru.length)) : acak(kata).slice(0, 12), L: Langkah[] = [];
      const soal = (k: Kata, n: number): Soal => {
        const m = k.au ? n % 4 : n % 2;
        return m === 0 ? soalArti(k, d.kata) : m === 1 ? soalHanzi(k, d.kata) : m === 2 ? soalDengarKata(k, d.kata) : soalDengarMakna(k, d.kata);
      };
      const nBaris = Math.max(1, Math.round(pakai.length / BARIS)), q = Math.ceil(pakai.length / nBaris);
      for (let i = 0; i < pakai.length; i += q) {
        const b = pakai.slice(i, i + q);
        if (baru.length) L.push(...b.map(k => ({ j: 'kenal' as const, k })));
        L.push(...acak(b).map((k, n) => ({ j: 'soal' as const, k, s: soal(k, n + i) })));
      }
      benar.current = []; salah.current = [];
      pakai.forEach(k => siapkan(k.au));
      setA(L); setT(L.length); setKe(0); setH(null);
    }).catch(() => setG(true));
  };
  useEffect(mulai, [bab]);

  if (galat) return <><Bilah keluar={keluar} /><main class="kertas"><Gagal ulangi={mulai} /></main></>;
  if (h) {
    const sisa = kata.filter(k => !tinta(k.i)).length;
    return <Hasil h={h} selesai={keluar} ulangi={mulai} labelUlang={sisa ? `Lanjut ${jatah(sisa)} kata lagi` : 'Uji lagi'} labelSelesai={sisa ? 'Cukup dulu' : 'Selesai'}>
      <div class="cat"><p>{kata.length - sisa} dari {kata.length} kata di bab ini sudah dipelajari.{sisa > 0 && ' Boleh berhenti di sini; lanjutannya menunggu di Belajar.'}</p>
        <span class="refil"><i style={{ width: `calc((100% - 6px)*${(kata.length - sisa) / kata.length})` }} /></span></div>
    </Hasil>;
  }
  if (!antre) return <p class="muat" role="status">Menyiapkan lembar…</p>;
  const x = antre[ke];
  const maju = (b = antre) => {
    scrollTo(0, 0);
    if (ke + 1 < b.length) { setKe(ke + 1); return; }
    const s = [...new Set(salah.current)], habis = kata.every(k => tinta(k.i));
    setH({
      judul: habis ? (s.length ? 'Bab ini sudah bertinta semua' : 'Bersih tanpa coretan') : 'Satu dudukan selesai', skor: benar.current.length, satuan: 'kata tepat', benar: benar.current, salah: s,
      catatan: s.length ? 'Kata yang dilingkari akan muncul lebih cepat di Ulang.' : 'Semua katanya masuk jadwal Ulang.',
    });
  };
  return <><Bilah keluar={keluar} maju={ke / total} hitung={`${ke + 1}/${antre.length}`} />
    <main class="kertas lmb">
      {x.j === 'kenal' ? <Kenal key={x.k.i} k={x.k} maju={() => { sfx.gores(); maju(); }} />
        : <KuisSoal key={ke} s={x.s} catatan={false} jawab={ok => { if (!x.ulang) { catatPelajaran(x.k.i, ok, x.s.b === 'dengar' ? 'dengar' : 'arti'); (ok ? benar : salah).current.push(x.k); } }} saat={ok => {
          let b = antre;
          // salah: kata yang sama kembali di akhir dengan bentuk soal lain, paling banyak dua kali
          const n = (x.ulang ?? 0) + 1;
          if (!ok && n <= 2) { b = [...antre, { j: 'soal', k: x.k, ulang: n, s: n % 2 ? soalHanzi(x.k, kolam.current) : soalArti(x.k, kolam.current) }]; setA(b); setT(b.length); }
          maju(b);
        }} />}
    </main></>;
}

function Kenal({ k, maju }: { k: Kata; maju: () => void }) {
  const h = [...k.h], suku = pecahPinyin(k.p, h.length), s = Math.min(3.5, 8 / h.length);
  const [aksi, setAksi] = useState(0);          // aksara ke berapa yang sedang ditulis; yang sudah selesai tetap di modenya, supaya tintanya tidak hilang
  const [tulis, setTulis] = useState(false);
  const [c, setC] = useState<Kalimat | null>(null);
  const [arti, setArti] = useState('');
  useEffect(() => { let hidup = true; contohKata(k).then(x => hidup && setC(x), () => { /* tanpa contoh pun kartunya utuh */ }); return () => { hidup = false; }; }, [k]);
  return <div class="kenal">
    <h1 class="sr" tabIndex={-1} ref={fokuskan}>Kata baru: <span lang="zh-CN">{k.h}</span>, {k.p}, {k.a}</h1>
    <div class="huruf" style={{ '--s': `calc(var(--u)*${s})` }}>
      <div class="pyb" aria-hidden="true">{h.map((_, i) => <span key={i}>{suku[i] ?? ''}</span>)}</div>
      <div class="bar">{h.map((x, i) => <Hanzi key={`${i}${tulis}`} c={x} mode={i > aksi ? 'diam' : tulis ? 'kuis' : 'animasi'} saatSelesai={() => setAksi(a => Math.max(a, i + 1))} />)}</div>
    </div>
    <div class="arti"><div class="mkn"><Dengar kata={k} otomatis /><div><p class="a">{k.a.replaceAll('/', '/\u200b')}</p><p class="kecil">{k.k}</p></div></div>
      <button class="taut" onClick={() => { setTulis(!tulis); setAksi(0); }}>{tulis ? 'Lihat contoh' : 'Coba tulis'}</button></div>
    {c && <div class="contoh"><Dengar kalimat={c} label="Dengarkan kalimat contoh" /><div><KalimatKetuk t={c.t} sorot={k.h} saatKetuk={(t, a) => setArti(`${t.h} ${t.p}: ${a}`)} /><p>{c.a}</p><p class="kecil gl" role="status">{arti}</p></div></div>}
    <Kaki><button class="tbl penuh" onClick={maju}>Lanjut</button></Kaki>
  </div>;
}
