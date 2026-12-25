import './pulpen.css';
import { sfx } from '../inti/bunyi';

export type Bagian = 'belajar' | 'main' | 'ulang' | 'tes';
export const TINTA: Record<Bagian, string> = { belajar: 'biru', main: 'hijau', ulang: 'hitam', tes: 'merah' };
const ISI: [Bagian, string][] = [['belajar', 'Belajar'], ['main', 'Main'], ['ulang', 'Ulang'], ['tes', 'Tes']];

/** Navigasi: pulpen empat warna yang tergeletak di tepi bawah kertas. Tekan satu tombol, yang lain naik. */
export function Pulpen({ kini, ganti, tempo }: { kini: Bagian | null; ganti: (b: Bagian) => void; tempo: number }) {
  return <nav class="pulpen" aria-label="Bagian utama">
    <span class="ujung" aria-hidden="true" />
    <span class="cincin" aria-hidden="true" />
    <div class="badan">{ISI.map(([b, n]) =>
      <button key={b} class={`g-${TINTA[b]}`} aria-current={kini === b ? 'page' : undefined} onClick={() => { if (kini !== b) sfx.klik(); ganti(b); }}>
        <i aria-hidden="true" /><span>{n}{b === 'ulang' && tempo > 0 && <b>{tempo > 99 ? '99+' : tempo}<span class="sr"> kata perlu diulang</span></b>}</span>
      </button>)}</div>
    <span class="topi" aria-hidden="true" />
  </nav>;
}
