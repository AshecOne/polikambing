import './lembar.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Bab, HasilMain, Kalimat, Kata } from '../inti/tipe';
import { contohKata, kataDari, muatLevel } from '../inti/data';
import { soalArti, soalDengarKata, soalHanzi, type Soal } from '../inti/soal';
import { catat, tinta } from '../inti/simpan';
import { acak, pecahPinyin } from '../inti/util';
import { sfx, siapkan } from '../inti/bunyi';
import { Bilah, Dengar, Kaki, KalimatKetuk } from '../ui/Dasar';
import { Hanzi } from '../ui/Hanzi';
import { KuisSoal } from '../ui/Kuis';
import { Hasil } from '../ui/Hasil';

type Langkah = { j: 'kenal'; k: Kata } | { j: 'soal'; s: Soal; k: Kata; ulang?: number };
const BARIS = 5;

/** Satu bab kosakata: tiap baris 5 kata dikenalkan (hanzi menulis dirinya), lalu langsung diuji. */
export function LembarKata({ bab, keluar }: { bab: Bab; keluar: () => void }) {
  const kata = useMemo(() => bab.kata.map(i => kataDari(i)!).filter(Boolean), [bab]);
  const [antre, setA] = useState<Langkah[] | null>(null);
  const [ke, setKe] = useState(0);
  const [total, setT] = useState(1);
  const [h, setH] = useState<HasilMain | null>(null);
  const benar = useRef<Kata[]>([]), salah = useRef<Kata[]>([]);
  const kolam = useRef<Kata[]>([]);

  const mulai = () => {
    void muatLevel(bab.l).then(d => {
      kolam.current = d.kata;
      const baru = kata.filter(k => !tinta(k.i)), pakai = baru.length ? baru : acak(kata).slice(0, 12), L: Langkah[] = [];
      const soal = (k: Kata, n: number): Soal => {
        const m = k.au ? n % 3 : (n % 2) + 1;
        return m === 0 ? soalDengarKata(k, d.kata) : m === 1 ? soalArti(k, d.kata) : soalHanzi(k, d.kata);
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
    });
  };
  useEffect(mulai, [bab]);

  if (h) return <Hasil h={h} selesai={keluar} ulangi={mulai} labelUlang="Uji lagi" />;
  if (!antre) return <p class="muat">Menyiapkan lembar…</p>;
  const x = antre[ke];
  const maju = (b = antre) => {
    scrollTo(0, 0);
    if (ke + 1 < b.length) { setKe(ke + 1); return; }
    const s = [...new Set(salah.current)];
    setH({ judul: s.length ? 'Halaman ini sudah bertinta' : 'Bersih tanpa coretan', skor: benar.current.length, satuan: 'kata tepat', benar: benar.current, salah: s, catatan: s.length ? 'Kata yang dilingkari akan muncul lebih cepat di Ulang.' : 'Semua kata masuk jadwal Ulang. Besok ditanya lagi, sebentar saja.' });
  };
  return <><Bilah keluar={keluar} maju={ke / total} hitung={`${ke + 1}/${antre.length}`} />
    <main class="kertas lmb">
      {x.j === 'kenal' ? <Kenal key={x.k.i} k={x.k} maju={() => { sfx.gores(); maju(); }} />
        : <KuisSoal key={ke} s={x.s} catatan={false} saat={ok => {
          if (!x.ulang) { catat(x.k, ok, x.s.b === 'dengar' ? 'dengar' : 'arti'); (ok ? benar : salah).current.push(x.k); }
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
  const [aksi, setAksi] = useState(0);          // aksara ke berapa yang sedang menulis dirinya
  const [tulis, setTulis] = useState(false);
  const [c, setC] = useState<Kalimat | null>(null);
  const [arti, setArti] = useState('');
  useEffect(() => { let hidup = true; void contohKata(k).then(x => hidup && setC(x)); return () => { hidup = false; }; }, [k]);
  return <div class="kenal">
    <div class="huruf" style={{ '--s': `calc(var(--u)*${s})` }}>
      <div class="pyb">{h.map((_, i) => <span key={i}>{suku[i] ?? ''}</span>)}</div>
      <div class="bar">{h.map((x, i) => <Hanzi key={`${i}${tulis}`} c={x} mode={tulis ? (i === aksi ? 'kuis' : 'diam') : i <= aksi ? 'animasi' : 'diam'} saatSelesai={() => setAksi(a => Math.max(a, i + 1))} />)}</div>
    </div>
    <div class="arti"><Dengar kata={k} otomatis /><div><p class="a">{k.a}</p><p class="kecil">{k.k}</p></div>
      <button class="taut" onClick={() => { setTulis(!tulis); setAksi(0); }}>{tulis ? 'Lihat contoh' : 'Coba tulis'}</button></div>
    {c && <div class="contoh"><Dengar kalimat={c} label="Dengarkan kalimat contoh" /><div><KalimatKetuk t={c.t} sorot={k.h} saatKetuk={(t, a) => setArti(`${t.h} ${t.p}: ${a}`)} /><p>{c.a}</p>{arti && <p class="kecil gl">{arti}</p>}</div></div>}
    <Kaki><button class="tbl penuh" onClick={maju}>Lanjut</button></Kaki>
  </div>;
}
