import { PULANG } from './halaman';
/** Kepala kambing Polikambing. */
export const KepalaKambing = ({ lebar = 30 }: { lebar?: number }) => <svg viewBox="14 -8 98 104" width={lebar} height={lebar * 32 / 30} aria-hidden="true">
  <g fill="none" stroke="#e0a63a" stroke-width="10" stroke-linecap="round"><path d="M69 26C70 6 88-2 106 8" /><path d="M60 26C58 8 72-4 90-2" /></g>
  <g fill="#fffdf6" stroke="#1b1c20" stroke-width="4" stroke-linejoin="round"><path class="kmb-telinga" d="M33 71l16 3-9 20z" /><path d="M76 24H56q-8 0-13 7L21 58q-5 9 5 13l16 4q22 1 38-17z" /><path fill="#e7c9a4" d="M76 30q20 0 27 15-17 8-29-3z" /></g>
  <path class="kmb-mata" fill="#1b1c20" d="M50 40h12v7H50z" />
</svg>;
/** Tombol pulang ke pilihan bahasa, sama di semua ruang bahasa. Letak dan ukurannya diatur CSS tiap ruang (.pulang). */
export const Pulang = () => <a class="pulang" href={PULANG} aria-label="Ganti bahasa" title="Ganti bahasa"><KepalaKambing /></a>;
