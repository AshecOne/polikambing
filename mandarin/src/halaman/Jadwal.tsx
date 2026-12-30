import { useState } from 'preact/hooks';
import type { Kata } from '../inti/tipe';
import { sfx } from '../inti/bunyi';
import { jatuhTempo, tempoAwal } from '../inti/simpan';
import { angka } from '../inti/util';
import { Bilah, Dengar, fokuskan } from '../ui/Dasar';

const HARI = 864e5, SEMINGGU = 7, MUAT = 100;
export interface Hari { nama: string; kata: Kata[] }
/** Kata dikelompokkan menurut hari munculnya: sekarang, nanti hari ini, besok, enam hari berikutnya, lalu sisanya. Yang kosong tidak ikut. */
export function susunJadwal(punya: readonly Kata[], kini = Date.now()): Hari[] {
  const pagi = new Date(kini); pagi.setHours(0, 0, 0, 0);
  const tgl = (d: number) => { const t = new Date(pagi); t.setDate(t.getDate() + d); return t; };
  const wadah: Hari[] = ['Sekarang', 'Nanti hari ini', 'Besok', ...Array.from({ length: SEMINGGU - 1 }, (_, i) => tgl(i + 2).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })), 'Sesudah itu'].map(nama => ({ nama, kata: [] }));
  const batas = Array.from({ length: SEMINGGU + 1 }, (_, d) => +tgl(d + 1));   // awal hari berikutnya, dihitung dari kalender
  for (const k of [...punya].sort((a, b) => tempoAwal(a.i) - tempoAwal(b.i))) {
    const t = tempoAwal(k.i) * 60000, d = batas.findIndex(b => t < b);
    wadah[jatuhTempo(k.i, kini) ? 0 : d < 0 ? wadah.length - 1 : d + 1].kata.push(k);
  }
  return wadah.filter(h => h.kata.length);
}
/** "besok 8 kata", "Jumat 10 kata", "5 jam lagi": kapan kata berikutnya muncul, untuk satu baris pendek. */
export function berikutnya(punya: readonly Kata[], kini = Date.now()): string {
  const h = susunJadwal(punya, kini).find(x => x.nama !== 'Sekarang'); if (!h) return '';
  const t = tempoAwal(h.kata[0].i) * 60000, m = Math.max(1, Math.round((t - kini) / 60000));
  if (h.nama === 'Nanti hari ini') return m < 90 ? `${m} menit lagi` : `${Math.round(m / 60)} jam lagi`;
  return h.nama === 'Sesudah itu' ? `${Math.round((t - kini) / HARI)} hari lagi` : `${h.nama.split(',')[0].replace('Besok', 'besok')}, ${angka(h.kata.length)} kata`;
}

/** Halaman jadwal: tiap hari satu baris, dibuka untuk melihat katanya. */
export function Jadwal({ punya, keluar }: { punya: readonly Kata[]; keluar: () => void }) {
  const [hari] = useState(() => susunJadwal(punya)), [buka, setB] = useState(-1);
  return <><Bilah keluar={keluar} /><main class="kertas jwh">
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>Jadwal ulangan</h1>
    <p class="ket">Makin sering kamu ingat, makin jarang katanya muncul.</p>
    <ol>{hari.map((h, i) => <li key={h.nama}>
      <h2><button aria-expanded={i === buka} onClick={() => { sfx.klik(); setB(i === buka ? -1 : i); }}><span>{h.nama}</span><b>{angka(h.kata.length)} kata</b><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 7l6 6 6-6" /></svg></button></h2>
      {i === buka && <ul class="dk">{h.kata.slice(0, MUAT).map(k => <li key={k.i}><Dengar kata={k} label={`Dengarkan ${k.h}`} /><span class="h han" lang="zh-CN">{k.h}</span><span class="ar"><span class="py">{k.p}</span><br />{k.a}</span></li>)}
        {h.kata.length > MUAT && <li class="kecil">dan {angka(h.kata.length - MUAT)} kata lagi</li>}</ul>}
    </li>)}</ol>
  </main></>;
}
