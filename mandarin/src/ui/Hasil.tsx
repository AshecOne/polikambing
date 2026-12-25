import './hasil.css';
import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import type { HasilMain, Level, Sambung } from '../inti/tipe';
import { sfx } from '../inti/bunyi';
import { NAMA_LEVEL } from '../inti/util';
import { Dengar, fokuskan, Kaki, Tanda } from './Dasar';
import { Kambing } from './Kambing';

/** Kaki layar akhir sebuah bagian Belajar yang sudah tuntas: maju ke bagian berikutnya, atau kembali ke daftar. Tanpa `lanjut` = bagian terakhir di levelnya. */
export const KakiSambung = ({ lanjut, level, keluar }: { lanjut?: Sambung; level: Level; keluar: () => void }) => <Kaki><div class="kks">
  {lanjut ? <button class="tbl penuh" onClick={lanjut.buka}><span>Lanjut: {lanjut.judul}</span></button>
    : <p>{NAMA_LEVEL[level]} sudah habis. {level < 6 ? 'Pilih level berikutnya di atas daftar.' : 'Kamu sampai di ujung buku ini.'}</p>}
  <button class={`tbl penuh ${lanjut ? 'garis' : ''}`} onClick={keluar}>Kembali ke daftar</button>
</div></Kaki>;

/** Lembar hasil: dinilai pulpen merah guru. Kata yang meleset ditulis ulang di sini; masuk atau tidaknya ke Ulang diurus layar yang mengirimnya. `kaki` menggantikan kedua tombolnya; `kambing` = satu bagian tuntas, kambingnya melompat. */
export function Hasil({ h, ulangi, selesai, labelUlang = 'Main lagi', labelSelesai = 'Selesai', kambing, kaki, children }: { h: HasilMain; ulangi?: () => void; selesai: () => void; labelUlang?: string; labelSelesai?: string; kambing?: boolean; kaki?: ComponentChildren; children?: ComponentChildren }) {
  useEffect(() => { sfx.tuntas(); scrollTo(0, 0); }, []);
  const unik = (a: HasilMain['benar']) => [...new Map(a.map(k => [k.i, k])).values()];
  const salah = unik(h.salah), benar = unik(h.benar).filter(k => !salah.some(s => s.i === k.i));
  return <main class="kertas hsl">
    <div class="nilai"><span class="angka han">{h.skor}</span><svg viewBox="0 0 120 16" class="td" aria-hidden="true"><path pathLength={1} d="M3 6C40 2 80 8 117 3" /><path pathLength={1} d="M9 13C46 9 78 14 110 10" /></svg><span class="satuan">{h.satuan}</span></div>
    {kambing && <div class="akh"><Kambing lebar={64} senang /></div>}
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>{h.judul}</h1>
    {h.catatan && <p class="cat">{h.catatan}</p>}
    {children}
    {salah.length > 0 && <section><h2 class="t2">Tulis ulang yang ini</h2><ul class="dk">{salah.map(k => <li key={k.i}><Dengar kata={k} /><span class="h han" lang="zh-CN">{k.h}<Tanda jenis="lingkar" /></span><span><span class="py">{k.p}</span><br />{k.a}</span></li>)}</ul></section>}
    {benar.length > 0 && <section><h2 class="t2">Sudah tepat</h2><p class="ok han" lang="zh-CN">{benar.map(k => <span key={k.i} title={`${k.p}: ${k.a}`}>{k.h}</span>)}</p></section>}
    {kaki ?? <div class="kaki dua">{ulangi && <button class="tbl" onClick={ulangi}>{labelUlang}</button>}<button class={`tbl ${ulangi ? 'garis' : ''}`} onClick={selesai}>{labelSelesai}</button></div>}
  </main>;
}
