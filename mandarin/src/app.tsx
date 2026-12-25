import { useEffect, useState } from 'preact/hooks';
import { pasangHP } from './inti/android';
import { diam } from './inti/bunyi';
import { nomorTempo, useSimpan } from './inti/simpan';
import { KabarSuara } from './ui/KabarSuara';
import { Pulpen, TINTA, type Bagian } from './ui/Pulpen';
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
  useEffect(() => { const f = () => { setFokus(location.hash.includes('-')); setR(dariHash()); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const ke = (x: Rute) => { setFokus(false); if (dariHash() === x) setR(x); else location.hash = x; scrollTo(0, 0); };
  useEffect(() => pasangHP({ jeda: diam, naik: () => { const x = dariHash(); if (x !== 'belajar') ke(x === 'sumber' ? 'rapor' : 'belajar'); return x !== 'belajar'; } }), []);
  const tinta = r === 'rapor' || r === 'sumber' ? 'hitam' : TINTA[r];
  useEffect(() => { document.documentElement.dataset.tinta = tinta; }, [tinta]);
  const p = { fokus: setFokus, ke };
  return <>
    {/* pulpennya melayang di tepi bawah, tetapi ditulis lebih dulu supaya Tab dan pembaca layar tidak harus melewati isi halaman */}
    {!fokus && <Pulpen kini={r === 'rapor' || r === 'sumber' ? null : r} ganti={ke} tempo={tempo} />}
    {r === 'belajar' ? <Belajar {...p} /> : r === 'main' ? <Main {...p} /> : r === 'ulang' ? <Ulang {...p} /> : r === 'tes' ? <Tes {...p} /> : r === 'rapor' ? <Rapor {...p} /> : <SumberHal {...p} />}
    <KabarSuara />
  </>;
}
export interface PropsHal { fokus: (b: boolean) => void; ke: (r: Rute) => void }
