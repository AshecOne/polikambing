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
export function onBack(up: (hash: string) => string | null) {
  if (native) App.addListener('backButton', () => {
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

// Sebelum WebView 140, halaman tidak digambar di belakang status bar, jadi warna ikonnya biar ikut tema HP.
const edge = native && +(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0) >= 140
/** Jam dan baterai di status bar: putih di atas layar gelap, hitam di atas layar terang. */
export function paintBars(dark: boolean) {
  if (edge) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light, bar: SystemBarType.StatusBar }).catch(() => {})
}

export type Heard = string[] | 'idle' | 'no'
const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
export const canHear = native || !!SR
/** Dengarkan satu ucapan Jerman. 'idle' = tidak ada suara, 'no' = mikrofon atau pengenal suara tidak tersedia. */
export async function hear(): Promise<Heard> {
  if (native) {
    try {
      if (!(await SpeechRecognition.available()).available) return 'no'
      if ((await SpeechRecognition.requestPermissions()).speechRecognition !== 'granted') return 'no'
      return (await SpeechRecognition.start({ language: 'de-DE', maxResults: 3, partialResults: false, popup: false })).matches ?? 'idle'
    } catch (e: any) { return /no match|no speech/i.test(e?.message ?? '') ? 'idle' : 'no' }
  }
  return new Promise(done => {
    try {
      const r = new SR(); r.lang = 'de-DE'; r.maxAlternatives = 3
      r.onresult = (e: any) => done(Array.from(e.results[0] as ArrayLike<{ transcript: string }>).map(a => a.transcript))
      r.onerror = (e: any) => done(e.error === 'no-speech' || e.error === 'aborted' ? 'idle' : 'no'); r.onend = () => done('idle'); r.start()
    } catch { done('no') }
  })
}
