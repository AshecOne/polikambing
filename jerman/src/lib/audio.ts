import { loadVoice } from './content'
import { get } from './store'
import { adaSuaraHP, diamHP, native, ucapHP } from './native'
/** Bunyi balok dibuat dengan WebAudio; ucapan Jerman dari berkas MP3 per unit, cadangan: suara perangkat. */
let ctx: AudioContext | null = null
const ac = () => (ctx ??= new AudioContext())
function knock(freq: number, t = 0, vol = 0.5, dur = 0.09) {
  const c = ac(), o = c.createOscillator(), g = c.createGain(), n = c.createBufferSource(), ng = c.createGain(), at = c.currentTime + t
  o.type = 'triangle'; o.frequency.setValueAtTime(freq * 1.6, at); o.frequency.exponentialRampToValueAtTime(freq, at + 0.02)
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur)
  const b = c.createBuffer(1, 400, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < 400; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / 400)
  n.buffer = b; ng.gain.value = vol * 0.35
  o.connect(g).connect(c.destination); n.connect(ng).connect(c.destination); o.start(at); o.stop(at + dur); n.start(at)
}
export const sfx = (k: 'tap' | 'fit' | 'miss' | 'win' | 'stamp') => {
  if (get().mute) return
  try {
    if (k === 'tap') knock(520, 0, 0.18, 0.05)
    if (k === 'fit') { knock(330, 0, 0.5); knock(495, 0.06, 0.35) }
    if (k === 'miss') { knock(120, 0, 0.5, 0.14); knock(96, 0.09, 0.4, 0.16) }
    if (k === 'win') [262, 330, 392, 523].forEach((f, i) => knock(f, i * 0.1, 0.45, 0.16))
    if (k === 'stamp') knock(70, 0, 0.9, 0.22)
  } catch { /* audio diblokir */ }
}

let el: HTMLAudioElement | null = null, stopT = 0, nomor = 0, henti = 0, bicara = false, tamat: (() => void)[] = []
const sprite = (u: string) => loadVoice(u.slice(0, 2)).then(m => m[u] ?? {}, () => ({} as Record<string, [number, number]>))
export const preloadAudio = (u: string) => { sprite(u) }
/** Ada rekamannya, jadi pasti bisa diputar tanpa suara perangkat. */
export const adaRekaman = (de: string, unit: string) => sprite(unit).then(m => de in m)
const selesai = () => { const f = tamat; tamat = []; bicara = false; f.forEach(x => x()) }
const diam = () => { nomor++; clearTimeout(stopT); el?.pause(); window.speechSynthesis?.cancel(); diamHP(); selesai() }

/** Daftar suara peramban sering baru terisi sesaat setelah diminta pertama kali. */
const suaraDe = async (): Promise<SpeechSynthesisVoice[]> => {
  const S = window.speechSynthesis, de = () => S.getVoices().filter(x => /^de([-_]|$)/i.test(x.lang))
  if (!S) return []
  if (!S.getVoices().length) await new Promise<void>(r => { S.addEventListener?.('voiceschanged', () => r(), { once: true }); setTimeout(r, 700) })
  return de()
}
/** Bisa terdengar di perangkat ini: ada rekamannya, atau perangkatnya punya suara Jerman. */
export const bisaUcap = async (de: string, unit: string) => (await adaRekaman(de, unit)) || (native ? adaSuaraHP() : !!(await suaraDe()).length)
export type Said = 'mp3' | 'device' | 'none'
/** Ucapkan teks Jerman. unit = berkas suara tempat kalimat itu direkam. Tanpa rekaman dipakai suara perangkat.
 * onEnd dipanggil tepat sekali: saat habis, dihentikan, atau tidak bisa berbunyi. jeda = milidetik sebelum mulai; suara lain atau hush() membatalkannya. */
export async function say(de: string, unit?: string, onEnd?: () => void, jeda = 0): Promise<Said> {
  diam()
  const slow = get().slow, ini = nomor, batal = () => ini !== nomor
  bicara = true; if (onEnd) tamat.push(onEnd)
  if (jeda) { await new Promise(r => setTimeout(r, jeda)); if (batal()) return 'mp3' }
  if (unit) {
    const at = (await sprite(unit))[de]
    if (batal()) return 'mp3'
    if (at) {
      const src = `./audio/${unit}.mp3`
      if (!el || el.error || !el.src.endsWith(src.slice(1))) { el = new Audio(src); el.preload = 'auto' }
      const a = el; a.playbackRate = slow ? 0.75 : 1; (a as any).preservesPitch = true
      if (a.readyState < 1) await new Promise<void>(r => { a.onloadedmetadata = () => r(); a.onerror = () => r(); a.load() })
      if (batal()) return 'mp3'
      try { a.currentTime = at[0]; await a.play(); if (batal()) return 'mp3'; stopT = window.setTimeout(() => { a.pause(); selesai() }, (at[1] / a.playbackRate) * 1000 + 60); return 'mp3' } catch { if (batal()) return 'mp3' /* lanjut ke cadangan */ }
    }
  }
  if (native) {
    const ok = await ucapHP(de, slow ? 0.7 : 0.95)
    if (!batal()) selesai()
    return ok ? 'device' : 'none'
  }
  const v = await suaraDe()
  if (batal()) return 'device'
  if (!v.length) { selesai(); return 'none' }
  const u = new SpeechSynthesisUtterance(de); u.lang = 'de-DE'; u.voice = v.find(x => x.localService) ?? v[0]; u.rate = slow ? 0.7 : 0.95; u.onend = u.onerror = () => { if (!batal()) selesai() }
  window.speechSynthesis.speak(u); return 'device'
}
export const sedangBicara = () => bicara
/** Tunggu ucapan yang sedang berbunyi. true = habis sampai akhir; false = dipotong (suara lain diputar, layar ditinggalkan), jadi jangan disambung. */
export const setelahHabis = () => { const ini = nomor; return bicara ? new Promise<boolean>(r => { tamat.push(() => r(ini === nomor)) }) : Promise.resolve(true) }
/** Hentikan semua suara: pindah soal, pindah layar, mulai merekam, atau aplikasi dijeda. */
export function hush() { henti++; diam() }
/** Berubah setiap kali suara dihentikan dari luar. Rangkaian rekaman memakainya untuk tahu bahwa ia tidak boleh lanjut. */
export const hentiKe = () => henti
