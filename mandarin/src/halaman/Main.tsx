import './main.css';
import type { ComponentType } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { HasilMain, PropsMain } from '../inti/tipe';
import { useKembali } from '../inti/android';
import { rekor, useSimpan } from '../inti/simpan';
import { NAMA_LEVEL } from '../inti/util';
import { PERMAINAN, type IdMain, type MetaMain } from '../permainan/daftar';
import { Gambar } from '../permainan/Gambar';
import { Bilah } from '../ui/Dasar';
import { Gagal } from '../ui/Gagal';
import { Hasil } from '../ui/Hasil';
import { Kepala } from '../ui/Kepala';

const dariAlamat = () => PERMAINAN.find(p => p.id === (location.hash.split('-')[1] as IdMain)) ?? null;

export function Main({ fokus, ke }: PropsHal) {
  const s = useSimpan();
  const [m, setM] = useState<MetaMain | null>(dariAlamat);
  const [K, setK] = useState<ComponentType<PropsMain> | null>(null);
  const [h, setH] = useState<HasilMain | null>(null);
  const [putaran, setP] = useState(0);
  const [galat, setG] = useState('');
  useEffect(() => {
    fokus(!!m); setK(null); setH(null); setG('');
    let hidup = true;
    m?.muat().then(x => hidup && setK(() => x.default), () => hidup && setG('Permainan ini gagal dibuka.'));
    return () => { hidup = false; };
  }, [m]);
  const asal = useRef('');
  const keluar = () => { asal.current = m?.id ?? ''; setM(null); setH(null); requestAnimationFrame(() => document.getElementById(`mn-${asal.current}`)?.focus({ preventScroll: true })); if (location.hash.includes('-')) history.replaceState(null, '', '#main'); };
  useKembali(m && keluar);
  if (m) {
    if (galat) return <><Bilah keluar={keluar} /><main class="kertas"><Gagal pesan={galat} label="Muat ulang halaman" ulangi={() => { location.hash = `main-${m.id}`; location.reload(); }} /></main></>;   // browser mengingat modul yang gagal, jadi halamannya harus dibuka ulang
    if (h) return <Hasil h={h} selesai={keluar} ulangi={() => { setH(null); setP(putaran + 1); }} />;
    if (!K) return <><Bilah keluar={keluar} /><p class="muat" role="status">Menggaris kertas…</p></>;
    return <K key={putaran} lingkup={s.atur.lingkup} onKeluar={keluar} onSelesai={x => {
      if (rekor(`${m.id}:${s.atur.lingkup}`, x.skor)) x = { ...x, catatan: `${x.catatan ? x.catatan + ' ' : ''}Rekor baru untuk ${NAMA_LEVEL[s.atur.lingkup]}.` };
      setH(x);
    }} />;
  }
  return <main class="kertas mn">
    <Kepala ke={ke} />
    <ol>{PERMAINAN.map(p => {
      const r = s.rekor[`${p.id}:${s.atur.lingkup}`];
      return <li key={p.id}><button id={`mn-${p.id}`} onClick={() => { setM(p); scrollTo(0, 0); }}>
        <Gambar id={p.id} />
        <span class="tx"><b class="han">{p.nama}</b><span class="lt">Melatih {p.latih}</span><span>{p.cara}</span>{r ? <span class="lt">Rekormu di {NAMA_LEVEL[s.atur.lingkup]}: {r}</span> : null}</span>
      </button></li>;
    })}</ol>
  </main>;
}
