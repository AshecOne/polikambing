import './ingatkan.css';
import { useMemo, useState } from 'preact/hooks';
import { perluCadangan, tundaCadangan } from '../../../src/bersama/cadangan';

/** Pengingat cadangan: satu baris, muncul setelah seratus kata baru sejak cadangan terakhir. "Nanti" menundanya seratus kata lagi. */
export function Ingatkan({ ke, saatTutup }: { ke: (r: 'rapor') => void; saatTutup: () => void }) {
  const perlu = useMemo(() => { try { return perluCadangan(); } catch { return false; } }, []);
  const [tutup, setT] = useState(false);
  if (!perlu || tutup) return null;
  return <aside class="igt" aria-label="Pengingat cadangan"><p>Sudah lebih dari seratus kata sejak cadangan terakhir. Progres hanya ada di perangkat ini.</p>
    <span><button class="taut" onClick={() => ke('rapor')}>Buat cadangan</button><button class="taut" onClick={() => { tundaCadangan(); setT(true); saatTutup(); }}>Nanti</button></span></aside>;
}
