import { useEffect, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { BAHASA, TERAKHIR, baca, type Bahasa } from '../bahasa';
import { angka } from './angka';
import { Cadangan } from './Cadangan';
import { Kambing } from './Kambing';
import { TANDA } from './Tanda';

function Kartu({ b, kambing }: { b: Bahasa; kambing: boolean }) {
  const { kata, tempo } = b.ringkas(baca(b.kunci)), T = TANDA[b.id];
  return <li class={`kartu ${b.id}`}>
    {kambing && <Kambing />}
    <a href={b.href}>
      {T && <T />}
      <span class="ket"><b class="nama">{b.nama}</b><span>{b.buku}, {b.level.replace(/ /g, '\u00a0')}</span><span class="isi">{b.isi}</span></span>
      <span class="prog">{kata ? <>{angka(kata)} kata dipelajari{tempo > 0 && <>, <b>{angka(tempo)} perlu diulang</b></>}</> : 'Mulai dari kata pertama'}</span>
    </a>
  </li>;
}
export function Depan() {
  const [, segar] = useState(0);
  useEffect(() => { const f = () => segar(n => n + 1); addEventListener('pageshow', f); return () => removeEventListener('pageshow', f); }, []);
  const akhir = (() => { try { return localStorage.getItem(TERAKHIR); } catch { return null; } })();
  const urut = [...BAHASA].sort((a, b) => +(b.id === akhir) - +(a.id === akhir));   // yang terakhir dibuka di atas
  return <main>
    <header><h1>Polikambing</h1><p>Pilih bahasa yang mau dipelajari.</p></header>
    <ul class="daftar">{urut.map((b, i) => <Kartu key={b.id} b={b} kambing={!i} />)}</ul>
    <Cadangan berubah={() => segar(n => n + 1)} />
    <footer>{!Capacitor.isNativePlatform() && <a href="./index.html">Tentang Polikambing</a>}<a href="./privasi.html">Kebijakan privasi</a><a href="./lisensi/index.html">Lisensi dan sumber</a></footer>
  </main>;
}
