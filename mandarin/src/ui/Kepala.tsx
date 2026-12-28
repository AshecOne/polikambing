import './kepala.css';
import type { Lingkup } from '../inti/tipe';
import { atur, useSimpan } from '../inti/simpan';
import { Pulang } from '../../../src/bersama/Pulang';
import { PilihLevel } from './Dasar';
import { TombolTanya } from './Tanya';

/** Em-pat Na-da: empat suku, empat nada, empat warna tinta. */
/** `kunci`: level yang belum boleh dimulai diberi gembok. */
export function Kepala({ ke, level = true, semua = true, kunci }: { ke: (r: 'rapor' | 'belajar') => void; level?: boolean; semua?: boolean; kunci?: boolean }) {
  const s = useSimpan();
  return <header class="kpl">
    <Pulang />
    <button class="logo" onClick={() => ke('belajar')} aria-label="Empat Nada, ke halaman Belajar"><span class="g-biru">Ēm</span><span class="g-hijau">pát</span> <span class="g-hitam">Nǎ</span><span class="g-merah">dà</span></button>
    <span class="kpl-k"><TombolTanya /><button class="taut" onClick={() => ke('rapor')}>Rapor</button></span>
    {level && <PilihLevel nilai={s.atur.lingkup} semua={semua} buka={kunci ? s.atur.buka : undefined} ganti={(l: Lingkup) => atur({ lingkup: l })} />}
  </header>;
}
