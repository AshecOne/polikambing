/* Suara kambing: embikan dan bunyi pijakannya. Berkasnya dibuat alat/gunung/suara.py.
   Browser baru mengizinkan suara setelah halamannya disentuh atau diklik, jadi sebelum itu semuanya diam, bukan ditunda. */
import mbek1 from './aset/mbek1.mp3?url';
import mbek2 from './aset/mbek2.mp3?url';
import rumput from './aset/rumput.mp3?url';
import kertas from './aset/kertas.mp3?url';
import balok from './aset/balok.mp3?url';
import salju from './aset/salju.mp3?url';
import nada from './aset/nada.mp3?url';
import type { Bahan } from './stasiun';

const BERKAS = { mbek1, mbek2, rumput, kertas, balok, salju, nada }, KUNCI = 'polikambing-suara';
type Nama = keyof typeof BERKAS;
const isi: Partial<Record<Nama, AudioBuffer>> = {}, BUKA = { mbek1: 0.25, mbek2: 0.1 };   // BUKA: detik saat mulutnya mulai terbuka di rekaman
let c: AudioContext | undefined, keluar: GainNode | undefined, embikan: { s: AudioBufferSourceNode; g: GainNode } | undefined, pernah = false, dimuat = false;
let nyala = true; try { nyala = localStorage.getItem(KUNCI) !== 'mati'; } catch { /* penyimpanan diblokir */ }

export const suaraNyala = () => nyala;
export function aturSuara(n: boolean) {
  nyala = n; try { if (n) localStorage.removeItem(KUNCI); else localStorage.setItem(KUNCI, 'mati'); } catch { /* berlaku sampai halamannya ditutup */ }
  if (n) bangunkan(); else void c?.suspend();
}
/** Unduh dan urai berkasnya lebih dulu, supaya sentuhan pertama langsung berbunyi. */
export function siapkanSuara() {
  if (dimuat) return; dimuat = true;
  const o = new OfflineAudioContext(1, 1, 44100);
  for (const [n, u] of Object.entries(BERKAS) as [Nama, string][]) void fetch(u).then(r => r.arrayBuffer()).then(b => o.decodeAudioData(b)).then(b => { isi[n] = b; }).catch(() => { /* tanpa bunyi itu saja */ });
}
/** Dipanggil di setiap sentuhan, klik, atau tombol. */
export function bangunkan() {
  if (!nyala) return;
  if (!c) { try { c = new AudioContext(); } catch { return; } keluar = c.createGain(); keluar.gain.value = 0.8; keluar.connect(c.destination); }
  if (c.state !== 'running') void c.resume().catch(() => {});
}
function putar(n: Nama, keras: number, laju = 1) {
  const k = c, b = isi[n]; if (!k || !keluar || !b || !nyala || document.hidden) return;
  const s = k.createBufferSource(), g = k.createGain(), mulai = performance.now(); s.buffer = b; s.playbackRate.value = laju; g.gain.value = keras; s.connect(g).connect(keluar);
  if (k.state === 'running') s.start(); else void k.resume().then(() => { if (performance.now() - mulai < 250) s.start(); }).catch(() => {});   // yang sudah telat tidak dibunyikan
  return { s, g };
}
/** Mengembik. Hasilnya: detik saat mulutnya harus terbuka. */
export function bunyiMbek(keras: number) {
  const n = pernah && Math.random() < 0.35 ? 'mbek2' : 'mbek1', laju = 0.95 + Math.random() * 0.12; pernah = true;
  if (embikan && c) { embikan.g.gain.setTargetAtTime(0, c.currentTime, 0.015); embikan = undefined; }   // yang sebelumnya dipotong halus
  embikan = putar(n, keras, laju); return BUKA[n] / laju;
}
/** Kuku mendarat, ditambah satu nada marimba yang makin tinggi di pijakan yang makin tinggi. */
export function bunyiPijak(bahan: Bahan, nomor: number, keras: number) {
  putar(bahan, 0.6 * keras, 0.93 + Math.random() * 0.14);
  putar('nada', 0.17, 2 ** (([0, 2, 4, 7, 9][nomor % 5] + 12 * Math.floor(nomor / 5) - 12) / 12));
}
