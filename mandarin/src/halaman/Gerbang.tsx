import './awal.css';
import type { PropsHal } from '../app';
import type { Level, Lingkup } from '../inti/tipe';
import { atur, baca } from '../inti/simpan';
import { NAMA_LEVEL } from '../inti/util';
import { Gembok } from '../ui/Dasar';
import { Kambing } from '../ui/Kambing';

/** Level ini belum boleh dimulai. 0 = campuran semua level: baru masuk akal setelah ada dua level yang terbuka. */
export const levelTertutup = (l: Lingkup) => (l ? l > baca().atur.buka : baca().atur.buka === 1);
/** Penjaga level: dua jalan membukanya, selesaikan level sebelumnya atau lulus tesnya. */
export function Gerbang({ l, ke, senang }: { l: Lingkup; ke: PropsHal['ke']; senang?: boolean }) {
  const kini = baca().atur.buka, syarat = (l ? l - 1 : 1) as Level;
  return <section class="grb" aria-labelledby="grb-j"><Kambing lebar={64} senang={senang} />
    <div><h2 class="t2" id="grb-j" tabIndex={-1}><Gembok /> {l ? NAMA_LEVEL[l] : 'Campuran'} masih terkunci</h2><p>Terbuka setelah {NAMA_LEVEL[syarat]} selesai, atau langsung kalau kamu lulus tesnya.</p></div>
    <div class="aksi"><button class="tbl" onClick={() => { atur({ lingkup: syarat }); ke('tes'); }}>Tes {NAMA_LEVEL[syarat]}</button>
      <button class="tbl garis" onClick={() => { atur({ lingkup: kini }); ke('belajar'); }}>Kembali ke {NAMA_LEVEL[kini]}</button></div>
  </section>;
}
