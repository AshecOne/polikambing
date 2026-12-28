import type { Jenis } from './soal';

/** Embusan: mulut dari samping dan kertas yang digantung di depannya. Lidah: rongga mulut dari samping, giginya di kanan. */
export const Sketsa = ({ jenis, sisi }: { jenis: Jenis; sisi: 0 | 1 }) => <svg class="embus-sk" viewBox="0 0 120 90" aria-hidden="true">
  {jenis === 'embus' ? <>
    <path class="d" d="M12 6C20 14 20 20 32 30C28 36 24 36 24 38L34 43L24 47L33 52C27 56 28 60 28 64C26 74 18 80 8 84" />
    <path class="d" d="M74 6H94" />
    {sisi ? <><path class="d" d="M44 44H58M44 53H64" /><path class="u" d="M84 7C82 34 92 54 114 64" /></> : <path class="u" d="M84 7V80" />}
  </> : <>
    <path class="d" d="M8 46C10 18 34 8 62 10C80 11 92 18 96 28L98 46L106 30" />
    {sisi ? <path class="u" d="M8 80C20 58 40 60 56 60C74 60 80 46 70 30" /> : <path class="u" d="M8 80C20 60 46 56 66 56C78 56 86 52 92 46" />}
  </>}
</svg>;
