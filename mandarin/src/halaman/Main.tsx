import './main.css';
import type { ComponentType } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { HasilMain, PropsMain } from '../inti/tipe';
import { useKembali } from '../inti/kembali';
import { rekor, sudahTutor, tandaiTutor, useSimpan } from '../inti/simpan';
import { diam } from '../inti/bunyi';
import { NAMA_LEVEL } from '../inti/util';
import { PERMAINAN, type IdMain, type MetaMain } from '../permainan/daftar';
import { Gambar } from '../permainan/Gambar';
import { Bilah } from '../ui/Dasar';
import { Gerbang, levelTertutup } from './Gerbang';
import { Gagal } from '../ui/Gagal';
import { Hasil } from '../ui/Hasil';
import { TutorCtx } from '../ui/Kambing';
import { Kepala } from '../ui/Kepala';
import { Tutor } from '../ui/Peraga';

const idTutor = (m: MetaMain) => `main:${m.id}`;
const dariAlamat = () => PERMAINAN.find(p => p.id === (location.hash.split('-')[1] as IdMain)) ?? null;

export function Main({ fokus, ke }: PropsHal) {
  const s = useSimpan();
  const [m, setM] = useState<MetaMain | null>(() => (levelTertutup(s.atur.lingkup) ? null : dariAlamat()));
  const [K, setK] = useState<ComponentType<PropsMain> | null>(null);
  const [h, setH] = useState<HasilMain | null>(null);
  const [putaran, setP] = useState(0);
  const [galat, setG] = useState('');
  /** 'awal' = baru pertama kali membuka permainan ini, jadi diperagakan sebelum mulai; 'lagi' = dibuka dari tombol kambing di tengah permainan. */
  const [tutor, setT] = useState<'' | 'awal' | 'lagi'>(() => (m && !sudahTutor(idTutor(m)) ? 'awal' : ''));
  useEffect(() => {
    fokus(!!m); setK(null); setH(null); setG('');
    let hidup = true;
    m?.muat().then(x => hidup && setK(() => x.default), () => hidup && setG('Permainan ini gagal dibuka.'));
    return () => { hidup = false; };
  }, [m]);
  useLayoutEffect(() => { if (location.hash.includes('-')) history.replaceState(history.state, '', '#main'); }, []);   // #main-nada hanya pintu masuk; sesudah itu riwayatnya diurus useKembali
  const asal = useRef(''), gulir = useRef(0);
  const keluar = () => { asal.current = m?.id ?? ''; setM(null); setH(null); requestAnimationFrame(() => { scrollTo(0, gulir.current); document.getElementById(`mn-${asal.current}`)?.focus({ preventScroll: true }); }); };
  useKembali(m && keluar);
  useKembali(tutor === 'lagi' ? () => setT('') : null);
  if (m) {
    if (tutor === 'awal') return <Tutor key={m.id} nama={m.nama} cara={m.cara} muat={m.contoh} keluar={keluar} mulai={() => { tandaiTutor(idTutor(m)); setT(''); scrollTo(0, 0); }} />;
    if (galat) return <><Bilah keluar={keluar} /><main class="kertas"><Gagal pesan={galat} label="Muat ulang halaman" ulangi={() => { location.hash = `main-${m.id}`; location.reload(); }} /></main></>;   // browser mengingat modul yang gagal, jadi halamannya harus dibuka ulang
    if (h) return <Hasil h={h} selesai={keluar} ulangi={() => { setH(null); setP(putaran + 1); }} />;
    if (!K) return <><Bilah keluar={keluar} /><p class="muat" role="status">Menggaris kertas…</p></>;
    return <TutorCtx.Provider value={() => { diam(); setT('lagi'); }}><div inert={tutor === 'lagi'}><K key={putaran} lingkup={s.atur.lingkup} onKeluar={keluar} onSelesai={x => {
      if (rekor(`${m.id}:${s.atur.lingkup}`, x.skor)) x = { ...x, catatan: `${x.catatan ? x.catatan + ' ' : ''}Rekor baru untuk ${NAMA_LEVEL[s.atur.lingkup]}.` };
      setT(''); setH(x);
    }} /></div>
      {tutor === 'lagi' && <Tutor nama={m.nama} cara={m.cara} muat={m.contoh} label="Lanjut main" keluar={() => setT('')} mulai={() => setT('')} />}</TutorCtx.Provider>;
  }
  return <main class="kertas mn">
    <Kepala ke={ke} kunci />
    {levelTertutup(s.atur.lingkup) ? <Gerbang l={s.atur.lingkup} ke={ke} /> : <ol>{PERMAINAN.map(p => {
      const r = s.rekor[`${p.id}:${s.atur.lingkup}`];
      return <li key={p.id}><button id={`mn-${p.id}`} onClick={() => { gulir.current = scrollY; setT(sudahTutor(idTutor(p)) ? '' : 'awal'); setM(p); scrollTo(0, 0); }}>
        <Gambar id={p.id} />
        <span class="tx"><b class="han">{p.nama}</b><span class="lt">Melatih {p.latih}</span>{r ? <span class="lt">Rekormu di {NAMA_LEVEL[s.atur.lingkup]}: {r}</span> : null}</span>
      </button></li>;
    })}</ol>}
  </main>;
}
