import { diHP, hentikanUcap, ucapHP } from './android';
import { baca } from './simpan';
import type { Cakap, Kalimat, Kata, Potong, Token } from './tipe';
import { tunggu } from './util';

let ctx: AudioContext | null = null;
export function konteks(): AudioContext {
  if (!ctx) { tetapBunyi(); ctx = new AudioContext(); }
  if (ctx.state !== 'running') void ctx.resume().catch(() => { /* belum diizinkan: dicoba lagi di sentuhan berikutnya */ });   // bukan hanya 'suspended': Safari iOS memakai 'interrupted' setelah pindah aplikasi atau ada telepon
  return ctx;
}
/** Mode senyap iPhone membisukan Web Audio, tetapi tidak membisukan <audio>. Dengan 'playback' ucapannya tetap terdengar. Safari iOS lama dan kebanyakan browser lain tidak punya audioSession. */
function tetapBunyi() {
  const a = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (a) try { a.type = 'playback'; } catch { /* ikut mode senyap */ }
}
/* iOS & Chrome: audio baru boleh bunyi setelah disentuh. Tidak cukup sekali, karena iOS bisa mematikannya lagi di tengah jalan; menurut standar HTML, `pointerdown` dari jari belum dihitung sebagai izin, sedangkan `click` dihitung. */
for (const e of ['pointerdown', 'click']) addEventListener(e, () => { try { konteks(); } catch { /* tanpa audio */ } }, { capture: true, passive: true });

const paket = new Map<string, Promise<AudioBuffer>>();
function muatPaket(n: string): Promise<AudioBuffer> {
  let p = paket.get(n);
  if (p) { paket.delete(n); paket.set(n, p); return p; }
  p = fetch(`./audio/${n}.mp3`)
    .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
    .then(b => konteks().decodeAudioData(b));
  p.catch(() => paket.delete(n));
  paket.set(n, p);
  if (paket.size > 8) paket.delete(paket.keys().next().value!);
  return p;
}
/** Muat lebih awal supaya putar pertama tidak tersendat. */
export const siapkan = (au?: Potong) => { if (au) void muatPaket(au[0]).catch(() => {}); };

let kini: AudioBufferSourceNode | null = null, urutan = 0, minta = 0;   // `urutan` berganti tiap kali bunyinya dihentikan atau diganti; `minta` tiap kali ada permintaan putar yang baru
export function diam() { urutan++; henti(); }
function henti() {
  try { kini?.stop(); } catch { /* sudah berhenti */ }
  kini = null;
  hentikanUcap();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
/** Putar potongan rekaman; selesai saat bunyi habis. */
export async function putar(au: Potong, laju = 1): Promise<void> {
  const n = ++minta, b = await muatPaket(au[0]);
  if (n !== minta) return;   // selagi dimuat sudah ada yang lain diputar: jangan memotongnya
  diam();
  return bunyikan(b, au, laju);
}
function bunyikan(b: AudioBuffer, au: Potong, laju = 1): Promise<void> {
  const c = konteks(), s = c.createBufferSource();
  s.buffer = b; s.playbackRate.value = laju; s.connect(c.destination);
  kini = s;
  return new Promise(r => { s.onended = () => r(); s.start(0, au[1], au[2]); });
}
/** Sampel mentah sebuah potongan, untuk analisis tinggi nada. */
export async function sampel(au: Potong): Promise<{ data: Float32Array; laju: number }> {
  const b = await muatPaket(au[0]);
  const a = Math.floor(au[1] * b.sampleRate);
  return { data: b.getChannelData(0).slice(a, a + Math.ceil(au[2] * b.sampleRate)), laju: b.sampleRate };
}

let suaraZh: SpeechSynthesisVoice | null | undefined;
function cariSuara() {
  if (!('speechSynthesis' in window)) return null;
  const v = speechSynthesis.getVoices().filter(x => /^(zh|cmn)[-_]?(CN|Hans)?/i.test(x.lang) && !/HK|TW|yue/i.test(x.lang));
  return v.find(x => /natural|premium|enhanced|Xiaoxiao|Tingting|Google/i.test(x.name)) ?? v[0] ?? null;
}
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => { suaraZh = cariSuara(); });
/** Suara sintetis perangkat, dipakai bila tidak ada rekaman. */
export function ucap(teks: string, laju = 0.9): Promise<void> { urutan++; minta++; return bicara(teks, laju); }
function bicara(teks: string, laju: number): Promise<void> {
  henti();
  if (diHP) return ucapHP(teks, laju);
  suaraZh ||= cariSuara();
  if (!('speechSynthesis' in window)) return Promise.resolve();
  return new Promise(r => {
    const u = new SpeechSynthesisUtterance(teks);
    u.lang = 'zh-CN'; u.rate = laju; if (suaraZh) u.voice = suaraZh;
    u.onend = u.onerror = () => r();
    setTimeout(r, 600 + teks.length * 450);
    speechSynthesis.speak(u);
  });
}
export const teksToken = (t: Token[]) => t.map(x => x.h).join('');
export async function putarKata(k: Kata, laju = 1) {
  if (k.au) { try { return await putar(k.au, laju); } catch { /* jatuh ke suara perangkat */ } }
  return ucap(k.h, 0.85 * laju);
}
export async function putarKalimat(k: Pick<Kalimat, 't' | 'au'>, laju = 1) {
  if (k.au) { try { return await putar(k.au, laju); } catch { /* jatuh ke suara perangkat */ } }
  return ucap(teksToken(k.t), 0.9 * laju);
}
type Bunyi = Pick<Kalimat, 't' | 'au'>;
/** Putar beberapa baris berurutan, dengan jeda (milidetik) sebelum tiap baris. `true` = terdengar sampai habis; `false` = dihentikan, dan baris berikutnya tidak pernah berbunyi. */
export async function putarUrut(baris: readonly (Bunyi & { jeda?: number })[], saat?: (i: number) => void): Promise<boolean> {
  diam(); minta++; const n = urutan, lanjut = () => n === urutan;
  baris.forEach(x => siapkan(x.au));
  for (const [i, x] of baris.entries()) {
    if (x.jeda) await tunggu(x.jeda);
    const b = x.au && await muatPaket(x.au[0]).catch(() => null);
    if (!lanjut()) return false;
    saat?.(i);
    if (b) { henti(); await bunyikan(b, x.au!); } else await bicara(teksToken(x.t), 0.9);
    if (!lanjut()) return false;
  }
  return true;
}
/** Dialog atau monolog, lalu pertanyaannya. Pergantian pembicara diberi jeda sedikit lebih panjang daripada sambungan kalimat orang yang sama. */
export const putarCakap = (d: Cakap, saat?: (tanya: boolean) => void) => putarUrut([...d.k.map((x, i) => ({ ...x, jeda: !i ? 0 : x.s === d.k[i - 1].s ? 250 : 450 })), { ...d.q, jeda: 1100 }], i => saat?.(i === d.k.length));

/* ── Bunyi antarmuka: pulpen, bukan game arcade ── */
function desis(lama: number, f: number, keras: number, q = 1) {
  const c = konteks(), n = Math.floor(c.sampleRate * lama), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; g.gain.value = keras;
  s.connect(fl).connect(g).connect(c.destination); s.start();
}
function nyanyi(dari: number, ke: number, lama: number, keras = 0.07) {
  const c = konteks(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
  o.type = 'triangle'; o.frequency.setValueAtTime(dari, t); o.frequency.exponentialRampToValueAtTime(ke, t + lama);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(keras, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + lama);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + lama);
}
const bila = (fn: () => void) => () => { if (baca().atur.suara) try { fn(); } catch { /* tanpa audio */ } };
export const sfx = {
  /** tombol pulpen ditekan */
  klik: bila(() => { desis(0.02, 3200, 0.35, 2); setTimeout(() => desis(0.02, 1900, 0.2, 2), 45); }),
  /** ujung pena menyentuh kertas */
  gores: bila(() => desis(0.09, 4200, 0.12)),
  /** naik seperti nada 2 */
  benar: bila(() => nyanyi(520, 780, 0.17)),
  /** turun seperti nada 4 */
  salah: bila(() => nyanyi(330, 190, 0.2)),
  /** empat nada berurutan: putaran selesai */
  tuntas: bila(() => { nyanyi(660, 660, 0.16); setTimeout(() => nyanyi(520, 740, 0.16), 160); setTimeout(() => nyanyi(430, 560, 0.2), 320); setTimeout(() => nyanyi(880, 500, 0.24), 520); }),
};
