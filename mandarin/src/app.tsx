import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { pasangHP } from './inti/android';
import { diam } from './inti/bunyi';
import { nomorPunya, nomorTempo, sudahTutor, useSimpan } from './inti/simpan';
import { KabarSuara } from './ui/KabarSuara';
import { Pulpen, TINTA, type Bagian } from './ui/Pulpen';
import { Awal, AWAL } from './halaman/Awal';
import { Belajar } from './halaman/Belajar';
import { Main } from './halaman/Main';
import { Ulang } from './halaman/Ulang';
import { Tes } from './halaman/Tes';
import { Rapor } from './halaman/Rapor';
import { SumberHal } from './halaman/Sumber';

export type Rute = Bagian | 'rapor' | 'sumber';
const RUTE: Rute[] = ['belajar', 'main', 'ulang', 'tes', 'rapor', 'sumber'];
const dariHash = (): Rute => { const h = location.hash.slice(1).split('-')[0] as Rute; return RUTE.includes(h) ? h : 'belajar'; };

export function App() {
  const [r, setR] = useState<Rute>(dariHash);
  const [fokus, setFokus] = useState(() => location.hash.includes('-'));   // sedang di dalam lembar/permainan: pulpen disimpan dulu
  const s = useSimpan();
  const tempo = nomorTempo().length;
  useEffect(() => { document.documentElement.dataset.kontras = s.atur.kontras ? 'tinggi' : 'biasa'; }, [s.atur.kontras]);
  /* Pindah halaman lewat tombol selalu mulai dari atas; kembali lewat riwayat browser pulang ke letak gulir semula. */
  const kini = useRef<Rute>(r), gulir = useRef(new Map<Rute, number>()), maju = useRef(false);
  const ke = (x: Rute) => { setFokus(false); if (dariHash() === x) setR(x); else { gulir.current.set(kini.current, scrollY); maju.current = true; location.hash = x; } scrollTo(0, 0); };
  useLayoutEffect(() => {   // sebelum layarnya digambar: alamat yang berganti tepat saat aplikasinya dibuka tidak terlewat
    history.scrollRestoration = 'manual';
    const f = () => {
      const x = dariHash(), y = maju.current ? 0 : gulir.current.get(x) ?? 0;
      if (!maju.current) gulir.current.set(kini.current, scrollY);
      maju.current = false; kini.current = x; setFokus(location.hash.includes('-')); setR(x); requestAnimationFrame(() => scrollTo(0, y));
    };
    addEventListener('hashchange', f); if (dariHash() !== kini.current) f(); return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => pasangHP({ jeda: diam, naik: () => { const x = dariHash(); if (x !== 'belajar') ke(x === 'sumber' ? 'rapor' : 'belajar'); return x !== 'belajar'; } }), []);
  const tinta = r === 'rapor' || r === 'sumber' ? 'hitam' : TINTA[r];
  useEffect(() => { document.documentElement.dataset.tinta = tinta; }, [tinta]);
  const p = { fokus: setFokus, ke };
  /* Buku masih kosong: tanya dulu mau mulai dari mana. Tes, Rapor (untuk memulihkan cadangan), dan Sumber tetap bisa dibuka. */
  const awal = (r === 'belajar' || r === 'main' || r === 'ulang') && !sudahTutor(AWAL) && !s.tes.length && !nomorPunya().length;
  return <>
    {/* pulpennya melayang di tepi bawah, tetapi ditulis lebih dulu supaya Tab dan pembaca layar tidak harus melewati isi halaman */}
    {!fokus && !awal && <Pulpen kini={r === 'rapor' || r === 'sumber' ? null : r} ganti={ke} tempo={tempo} />}
    {awal ? <Awal ke={ke} /> : r === 'belajar' ? <Belajar {...p} /> : r === 'main' ? <Main {...p} /> : r === 'ulang' ? <Ulang {...p} /> : r === 'tes' ? <Tes {...p} /> : r === 'rapor' ? <Rapor {...p} /> : <SumberHal {...p} />}
    <KabarSuara />
  </>;
}
export interface PropsHal { fokus: (b: boolean) => void; ke: (r: Rute) => void }
