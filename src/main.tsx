import './gaya.css';
import { render } from 'preact';
import { App } from './app';

/* Ukuran kotak: kertas selalu pas kelipatan kotak di layar apa pun. */
function ukur() {
  const w = document.documentElement.clientWidth;
  const n = w < 560 ? 10 : Math.min(24, Math.floor((w - 24) / 40 / 2) * 2);
  const u = w < 560 ? Math.floor(w / 10) : 40;
  const s = document.documentElement.style;
  s.setProperty('--n', String(n)); s.setProperty('--u', `${u}px`);
}
ukur(); addEventListener('resize', ukur);
const akar = document.getElementById('app')!;
akar.replaceChildren();
render(<App />, akar);
