import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { App } from '@capacitor/app'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { pulang } from '../../../src/bersama/halaman'
import { go } from './util'

/** Semua yang hanya berlaku di aplikasi Android ada di berkas ini. Di peramban, semuanya diam. */
export const native = Capacitor.isNativePlatform()

/** Layar yang bisa kehilangan jawaban memasang penjaga di sini; `false` = jangan keluar. */
export const leave: { ask: (() => boolean) | null } = { ask: null }

/** Tombol/gestur kembali Android: naik satu tingkat (soal → gedung → jalan), dan dari jalan pulang ke pilihan bahasa. */
export function onBack(up: (hash: string) => string | null, tutup: () => boolean) {
  if (native) App.addListener('backButton', () => {
    if (tutup()) return
    if (leave.ask && !leave.ask()) return
    const to = up(location.hash)
    if (to) go(to); else pulang()
  })
}

/** Telepon masuk, layar mati, atau pindah aplikasi. */
export function onJeda(f: () => void) {
  if (native) App.addListener('pause', f)
  document.addEventListener('visibilitychange', () => { if (document.hidden) f() })
}

/* WebView Android tidak punya speechSynthesis, jadi cadangannya suara milik HP. */
let ucapan = 0
export function diamHP() { ucapan++; if (native) TextToSpeech.stop().catch(() => {}) }
/** Selesai saat ucapannya habis; false = HP ini tidak punya suara Jerman atau sedang tidak bisa berbunyi. */
export async function ucapHP(teks: string, laju: number): Promise<boolean> {
  const ini = ++ucapan
  // Mesin suara HP baru siap sesaat setelah aplikasi dibuka
  for (let sisa = 10; ini === ucapan; sisa--) {
    try {
      await Promise.race([TextToSpeech.speak({ text: teks, lang: 'de-DE', rate: laju }), new Promise((_, gagal) => setTimeout(gagal, 8000 + teks.length * 200))])
      return true
    } catch (e: any) { if (ini !== ucapan) return true; if (e?.code !== 'UNAVAILABLE' || !sisa) return false; await new Promise(r => setTimeout(r, 300)) }
  }
  return true
}

/** HP ini punya suara Jerman. Kalau mesin suaranya belum bisa ditanya, dianggap punya: ucapannya sendiri nanti yang memberi tahu. */
export const adaSuaraHP = () => TextToSpeech.isLanguageSupported({ lang: 'de-DE' }).then(r => r.supported, () => true)

// Sebelum WebView 140, halaman tidak digambar di belakang status bar, jadi warna ikonnya biar ikut tema HP.
const edge = native && +(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0) >= 140
/** Jam dan baterai di status bar: putih di atas layar gelap, hitam di atas layar terang. */
export function paintBars(dark: boolean) {
  if (edge) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light, bar: SystemBarType.StatusBar }).catch(() => {})
}

/** sepi = tidak ada suara yang tertangkap · gagal = sedang terganggu, boleh dicoba lagi · tolak = izinnya ditolak · no = perangkat ini tidak punya pengenal suara · batal = ditinggalkan */
export type Heard = string[] | 'sepi' | 'gagal' | 'tolak' | 'no' | 'batal'
/** siap = mikrofon sedang dinyalakan, jangan bicara dulu · mulai = sudah merekam, silakan bicara · suara = suaranya terdengar · olah = sedang dicocokkan */
export type TahapMik = 'siap' | 'mulai' | 'suara' | 'olah'
export interface Dengar { hasil: Promise<Heard>; henti: () => void; batal: () => void }
const URUT: TahapMik[] = ['siap', 'mulai', 'suara', 'olah'], LAMA = 20000
const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
export const canHear = native || !!SR
let mendengar: Dengar | null = null
onJeda(() => mendengar?.batal())
/** Dengarkan satu ucapan Jerman. `kabar` dipanggil tiap tahapnya berganti, `nyaring` dengan kerasnya suara (0 sampai 1) bila perangkatnya memberi tahu. */
export function hear(kabar: (t: TahapMik) => void, nyaring?: (v: number) => void): Dengar {
  let kini: TahapMik = 'siap', usai = false, diminta = false, tutup = () => {}, stop = () => {}, jawab!: (h: Heard) => void
  const jam: number[] = [], nanti = (f: () => void, ms: number) => { jam.push(window.setTimeout(f, ms)) }
  const hasil = new Promise<Heard>(r => { jawab = h => { if (usai) return; usai = true; jam.forEach(clearTimeout); if (mendengar === ini) mendengar = null; tutup(); r(h) } })
  const ke = (t: TahapMik) => { if (!usai && URUT.indexOf(t) > URUT.indexOf(kini)) { kini = t; kabar(t) } }
  const ini: Dengar = {
    hasil,
    henti: () => { if (usai || diminta) return; diminta = true; ke('olah'); stop(); nanti(() => jawab('sepi'), 6000) },
    batal: () => { if (usai) return; stop(); jawab('batal') },
  }
  const mulai = () => { mendengar?.batal(); mendengar = ini; nanti(ini.henti, LAMA) }
  const hp = async () => {
    if (!(await SpeechRecognition.available()).available) return jawab('no')
    if ((await SpeechRecognition.requestPermissions()).speechRecognition !== 'granted') return jawab('tolak')
    if (usai) return
    mulai()   // sesudah izinnya: pertanyaan izin Android ikut dihitung sebagai jeda
    // 'ready' dan 'level' ditambahkan ke plugin ini oleh alat/apk.mjs
    const pasang = SpeechRecognition.addListener as unknown as (n: string, f: (x: any) => void) => Promise<{ remove: () => Promise<void> }>
    const kait = await Promise.all([
      pasang.call(SpeechRecognition, 'listeningState', x => ke(x.status === 'ready' ? 'mulai' : x.status === 'started' ? 'suara' : 'olah')),
      pasang.call(SpeechRecognition, 'level', x => nyaring?.(Math.max(0, Math.min(1, (x.rms + 2) / 12)))),
    ])
    const lepas = () => kait.forEach(k => { void k.remove() })
    if (usai) return lepas()
    tutup = lepas; stop = () => { SpeechRecognition.stop().catch(() => {}) }
    nanti(() => ke('mulai'), 3000)   // kalau kabar siapnya tidak pernah datang
    const x = await SpeechRecognition.start({ language: 'de-DE', maxResults: 3, partialResults: false, popup: false })
    jawab(x.matches?.length ? x.matches : 'sepi')
  }
  const web = () => {
    const r = new SR(); r.lang = 'de-DE'; r.maxAlternatives = 3
    r.onaudiostart = () => ke('mulai'); r.onspeechstart = () => ke('suara'); r.onspeechend = () => ke('olah')
    r.onresult = (e: any) => jawab(Array.from(e.results[0] as ArrayLike<{ transcript: string }>).map(a => a.transcript))
    r.onerror = (e: any) => jawab(e.error === 'no-speech' || e.error === 'aborted' ? 'sepi' : e.error === 'not-allowed' ? 'tolak' : e.error === 'network' ? 'gagal' : 'no')
    r.onend = () => jawab('sepi'); stop = () => { try { r.stop() } catch { /* belum mulai */ } }; mulai(); r.start()
  }
  if (native) hp().catch((e: any) => { const m = String(e?.message ?? ''); jawab(diminta || /no match|no speech/i.test(m) ? 'sepi' : /permission/i.test(m) ? 'tolak' : 'gagal') })
  else try { web() } catch { jawab('no') }
  return ini
}
