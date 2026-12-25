import './awal.css';
import type { PropsHal } from '../app';
import { atur, tandaiTutor } from '../inti/simpan';
import { sfx } from '../inti/bunyi';
import { fokuskan } from '../ui/Dasar';
import { Kambing } from '../ui/Kambing';
import { Kepala } from '../ui/Kepala';

export const AWAL = 'belajar:awal';   // sudah memilih mulai dari mana
/** Layar pertama untuk buku yang masih kosong: satu pertanyaan, dua jalan. Muncul lagi kalau tes penempatannya ditinggalkan sebelum selesai. */
export function Awal({ ke }: Pick<PropsHal, 'ke'>) {
  const nol = () => { sfx.klik(); tandaiTutor(AWAL); atur({ lingkup: 1 }); ke('belajar'); };
  const sudah = () => { sfx.klik(); atur({ lingkup: 0 }); ke('tes'); };
  return <main class="kertas awl"><Kepala ke={ke} level={false} />
    <div class="awl-isi"><Kambing lebar={104} />
      <h1 class="t1" tabIndex={-1} ref={fokuskan}>Pernah belajar Mandarin?</h1>
      <button class="tbl penuh" onClick={nol}><b>Belum, mulai dari nol</b><small>HSK 1, dari bab pertama</small></button>
      <button class="tbl garis penuh" onClick={sudah}><b>Sudah, tes dulu</b><small>Sekitar 15 soal, lalu mulai dari levelmu</small></button>
    </div></main>;
}
