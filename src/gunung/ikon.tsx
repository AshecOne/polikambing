/** Ikon digambar dengan bahasa bentuk yang sama: balok bersudut tumpul dan jejak kuku kambing. */
const Svg = ({ children, u = 22 }: { children: preact.ComponentChildren; u?: number }) => <svg class="ikon" viewBox="0 0 24 24" width={u} height={u} aria-hidden="true">{children}</svg>;
/** Jejak kuku kambing: dua belahan yang runcing ke arah jalannya. */
export const Jejak = ({ turun = false }: { turun?: boolean }) => <Svg><g fill="currentColor" transform={turun ? 'rotate(180 12 12)' : undefined}><path d="M10.9 2.2C6.6 5.2 4.3 10.4 4.6 16.2c.2 3.4 1.5 5.6 3.4 5.6 1.8 0 2.9-1.9 2.9-4.8z" /><path d="M13.1 2.2c4.3 3 6.6 8.2 6.3 14-.2 3.4-1.5 5.6-3.4 5.6-1.8 0-2.9-1.9-2.9-4.8z" /></g></Svg>;
export const Panah = () => <Svg><path fill="currentColor" d="M3 9.2h9.2V3.6L21.4 12l-9.2 8.4v-5.6H3z" /></Svg>;
export const Tutup = () => <Svg><path fill="none" stroke="currentColor" stroke-width="4" d="M5 5l14 14M19 5L5 19" /></Svg>;
/** Kepala kambing dari ikon aplikasi. */
export const Kepala = ({ u = 34 }: { u?: number }) => <svg class="kepala" viewBox="14 -8 98 104" width={u} height={u * 104 / 98} aria-hidden="true">
  <g fill="none" stroke="#e8ae38" stroke-width="10" stroke-linecap="round"><path d="M69 26C70 6 88-2 106 8" /><path d="M60 26C58 8 72-4 90-2" /></g>
  <g fill="#fffdf6" stroke="#1b1c20" stroke-width="4" stroke-linejoin="round"><path d="M33 71l16 3-9 20z" /><path d="M76 24H56q-8 0-13 7L21 58q-5 9 5 13l16 4q22 1 38-17z" /><path fill="#e7c9a4" d="M76 30q20 0 27 15-17 8-29-3z" /></g>
  <path fill="#1b1c20" d="M50 40h12v7H50z" /></svg>;
export const Setelan = () => <Svg><g fill="none" stroke="currentColor"><circle cx="12" cy="12" r="5.6" stroke-width="4.2" /><path stroke-width="4.4" d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2l2.9 2.9M16.9 16.9l2.9 2.9M4.2 19.8l2.9-2.9M16.9 7.1l2.9-2.9" /></g></Svg>;
