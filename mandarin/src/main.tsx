import './gaya.css';
import { render } from 'preact';
import { App } from './app';
import { diHP } from './inti/android';
import { masuk } from '../../src/bersama/halaman';

/* Ukuran kotak: kertas selalu pas kelipatan kotak di layar apa pun. */
const akar = document.getElementById('app')!;
function ukur() {
  const w = akar.clientWidth;      // lebar layar tanpa tepi yang tertutup kamera
  const n = w < 560 ? 10 : Math.min(24, Math.floor((w - 24) / 40 / 2) * 2);
  const u = w < 560 ? Math.floor(w / 10) : 40;
  const s = document.documentElement.style;
  s.setProperty('--n', String(n)); s.setProperty('--u', `${u}px`);
}
ukur(); addEventListener('resize', ukur);
if (diHP) new ResizeObserver(ukur).observe(akar);   // tepi layar bisa berubah tanpa peristiwa resize
masuk('mandarin');
akar.replaceChildren();
render(<App />, akar);
