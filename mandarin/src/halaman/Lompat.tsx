import './lompat.css';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { DataLevel } from '../inti/tipe';
import type { Jawab } from '../inti/tesjalan';
import { BERUNTUN, idIsi, judulIsi, letakKini, nilaiLompat, soalLompat, susunLompat, type Isi } from '../inti/lompat';
import { catatLompat, lewati } from '../inti/simpan';
import { diam, putarKata, sfx, siapkan } from '../inti/bunyi';
import { Bilah, fokuskan, Kaki } from '../ui/Dasar';
import { Kambing } from '../ui/Kambing';
import { IsiSoal } from './IsiSoal';

/** Rekaman tiap soal: sekali otomatis, sekali lagi kalau diminta. */
const PUTAR = 2;
/** Tes lompat: mengukur sampai mana jalurnya sudah dikuasai, tanpa pembahasan di tengah. Hasilnya baru dicatat di akhir, jadi keluar di tengah jalan tidak mengubah apa pun. */
export function Lompat({ d, isi, tujuan, keluar, mulai }: { d: DataLevel; isi: Isi[]; tujuan: number; keluar: () => void; mulai: (x: Isi) => void }) {
  const [r] = useState(() => susunLompat(isi, tujuan, new Map(d.kata.map(k => [k.i, k])))), [awal] = useState(() => Math.max(0, letakKini(isi)));
  const [ok, setOk] = useState<boolean[]>([]), [pilih, setP] = useState<Jawab | null>(null), [senyap, setD] = useState(false), [putar, setPutar] = useState(0);
  const [sampai, setS] = useState<number | null>(null);
  const no = ok.length, x = r.butir[no], n = r.butir.length;
  const soal = useMemo(() => (x ? soalLompat(x.k, d.kata, no, senyap) : null), [no, senyap]);
  const dengar = (ke = putar) => { if (!soal?.suara?.kata || ke >= PUTAR) return; setPutar(ke + 1); void putarKata(soal.suara.kata); };
  useEffect(() => { r.butir.forEach(b => siapkan(b.k.au)); }, []);
  const usai = sampai !== null;
  useEffect(() => { diam(); if (!usai) dengar(0); return diam; }, [soal, usai]);
  const jawab = (v: boolean) => {
    const o = [...ok, v]; setP(null); setPutar(0); scrollTo(0, 0);
    if (o.length < n && !(o.length >= BERUNTUN && o.slice(-BERUNTUN).every(y => !y))) { setOk(o); return; }
    const s = nilaiLompat(r, o, awal, tujuan);
    // Tepat di bab yang belum terjangkau tidak dicatat: kalau dicatat, bab itu ikut terbuka padahal jalurnya belum sampai.
    r.butir.forEach((b, i) => { if (b.ke <= s) catatLompat(b.k.i, !!o[i]); });
    if (s > awal) lewati(isi.slice(awal, s).map(idIsi));
    setOk(o); setS(s); sfx.tuntas();
  };

  if (sampai !== null) {
    const lolos = r.bab.filter(b => b < sampai).length, tepat = ok.filter(Boolean).length, tiba = sampai >= tujuan, persen = `${(tiba ? 1 : lolos / (r.bab.length || 1)) * 100}%`, tuju = isi[sampai];
    return <><Bilah keluar={keluar} maju={1} /><main class="kertas lmb"><div class="lpt-h">
      <div class="lpt-jln" aria-hidden="true"><i style={{ width: persen }} /><span style={{ left: persen }}><Kambing lebar={64} senang={lolos > 0} /></span><svg viewBox="0 0 26 44"><path d="M4 42V3l18 7-18 8" /></svg></div>
      <h1 class="t1" tabIndex={-1} ref={fokuskan}>{tiba ? 'Sampai!' : lolos ? 'Kamu sudah sampai sini' : 'Mulai dari sini dulu'}</h1>
      <p class="ket">{tepat} dari {ok.length} soal tepat.{lolos > 0 && ` ${lolos} bab dilewati, dan tetap bisa dibuka kapan saja.`}</p>
      <Kaki><button class="tbl penuh" onClick={() => mulai(tuju)}>Mulai dari {judulIsi(tuju)}</button></Kaki>
    </div></main></>;
  }
  if (!soal) return null;
  return <><Bilah keluar={keluar} maju={no / n} hitung={`${no + 1}/${n}`} /><main class="kertas lmb"><div class="lpt">
    <IsiSoal key={`${no}${senyap}`} x={soal} no={no + 1} j={pilih} isi={setP} sisa={PUTAR - putar} dengar={() => dengar()} />
    {soal.suara && <p class="lwt"><button class="taut" onClick={() => { setP(null); setPutar(0); setD(true); }}>Sedang tidak bisa mendengar</button></p>}
    <Kaki><div class="dua2"><button class={`tbl ${pilih ? 'garis' : ''}`} onClick={() => { sfx.gores(); jawab(false); }}>Tidak tahu</button>{pilih && <button class="tbl" onClick={() => jawab(pilih.ok)}>Berikutnya</button>}</div></Kaki>
  </div></main></>;
}
