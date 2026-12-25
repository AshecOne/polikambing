import { useEffect, useRef, useState } from 'preact/hooks'
import { hush, say } from '../lib/audio'
import { onJeda } from '../lib/native'
import { Mik } from './icons'
import { PanelMik } from './PanelMik'

export const bisaRekam = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
/** Yang sedang merekam atau memutar; satu saja dalam satu waktu, dan berhenti saat aplikasi dijeda. */
let aktif: (() => void) | null = null
export const hentikan = () => { const f = aktif; aktif = null; f?.() }
onJeda(hentikan)

/** Kerasnya suara yang masuk, 0 sampai 1, selama merekam. */
function pantau(s: MediaStream, f: (v: number) => void) {
  try {
    const c = new AudioContext(), a = c.createAnalyser(), d = new Uint8Array(a.fftSize = 512); let r = 0
    c.createMediaStreamSource(s).connect(a); void c.resume()
    const ukur = () => { a.getByteTimeDomainData(d); let j = 0; for (const x of d) j += ((x - 128) / 128) ** 2; f(Math.min(1, Math.sqrt(j / d.length) * 5)); r = requestAnimationFrame(ukur) }
    ukur(); return () => { cancelAnimationFrame(r); void c.close() }
  } catch { return null }
}
const BATAS = 180   // detik: cukup untuk tugas berbicara terpanjang
type Tahap = 'siap' | 'izin' | 'rekam' | 'ada' | 'ditolak' | 'gagal'
/** Rekam suara sendiri, lalu putar bergantian dengan contohnya. Rekaman hanya ada di memori layar ini dan hilang saat ditinggalkan.
 * `saat` memberi tahu kapan sedang merekam; `sembunyi` = tidak ditampilkan dulu, rekamannya tetap ada. */
export function Rekam({ de, unit, jelas, saat, sembunyi }: { de: string; unit?: string; jelas?: boolean; saat?: (merekam: boolean) => void; sembunyi?: boolean }) {
  const [st, set] = useState<Tahap>('siap'), [putar, setPutar] = useState<'aku' | 'contoh' | null>(null), [detik, setDetik] = useState(0), [bisu, setBisu] = useState(false)
  const garis = useRef<HTMLSpanElement>(null), terdengar = useRef<boolean | null>(null)   // null = kerasnya suara tidak bisa diukur
  const alat = useRef<{ r?: MediaRecorder; url?: string; el?: HTMLAudioElement; hidup: boolean }>({ hidup: true })
  useEffect(() => { alat.current.hidup = true; return () => { const a = alat.current; a.hidup = false; if (a.r?.state === 'recording') a.r.stop(); a.el?.pause(); if (a.url) URL.revokeObjectURL(a.url); a.url = undefined } }, [])
  useEffect(() => { if (st !== 'rekam') return; const t = setInterval(() => setDetik(d => d + 1), 1000); return () => clearInterval(t) }, [st])
  useEffect(() => saat?.(st === 'izin' || st === 'rekam'), [st])
  useEffect(() => { if (st === 'rekam' && detik >= BATAS) alat.current.r?.stop() }, [detik])
  const rekam = async () => {
    const a = alat.current; hentikan(); hush(); a.el?.pause(); setPutar(null); set('izin')
    let s: MediaStream
    try { s = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch (e: any) { if (a.hidup) set(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'ditolak' : 'gagal'); return }
    if (!a.hidup) { s.getTracks().forEach(t => t.stop()); return }
    try {
      const r = new MediaRecorder(s), isi: Blob[] = [], lepas = pantau(s, v => { if (v > 0.06) terdengar.current = true; garis.current?.style.setProperty('--v', v.toFixed(2)) })
      terdengar.current = lepas ? false : null
      r.ondataavailable = e => { if (e.data.size) isi.push(e.data) }
      r.onstart = () => { if (a.hidup) set('rekam') }
      r.onstop = () => { lepas?.(); s.getTracks().forEach(t => t.stop()); if (aktif === henti) aktif = null; if (!a.hidup) return; if (!isi.length) { set('gagal'); return } if (a.url) URL.revokeObjectURL(a.url); a.url = URL.createObjectURL(new Blob(isi, { type: r.mimeType })); a.el = undefined; set('ada') }
      const henti = () => { if (r.state === 'recording') r.stop() }
      a.r = r; aktif = henti; setDetik(0); r.start()
    } catch { s.getTracks().forEach(t => t.stop()); set('gagal') }
  }
  const aku = () => {
    const a = alat.current; if (!a.url) return
    hentikan(); hush()
    const el = (a.el ??= new Audio(a.url)); el.currentTime = 0; aktif = () => { el.pause(); setPutar(null) }
    el.onended = () => { aktif = null; setPutar(null) }; setPutar('aku'); el.play().catch(() => setPutar(null))
  }
  const contoh = async () => { hentikan(); setPutar('contoh'); setBisu(await say(de, unit, () => setPutar(p => (p === 'contoh' ? null : p))) === 'none') }
  if (!bisaRekam || sembunyi) return null
  const waktu = `${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, '0')}`
  const sunyi = terdengar.current === false
  return <span class="rekam" role="group" aria-label="Rekam suara sendiri">
    {st === 'izin' ? <PanelMik st="siap" judul="Tunggu, mikrofon disiapkan">Kalau ada pertanyaan izin, pilih Izinkan.</PanelMik>
      : st === 'rekam' ? <PanelMik st="mulai" judul="Merekam. Bicara sekarang" duga={terdengar.current === null} garis={garis} henti={() => alat.current.r?.stop()} label={<>Selesai <time>{waktu}</time></>}>{sunyi && detik >= 4 ? 'Belum ada suara yang masuk. Dekatkan mulutmu ke mikrofon.' : 'Tekan Selesai kalau sudah.'}</PanelMik>
        : st === 'ada' ? <><button type="button" aria-pressed={putar === 'aku'} onClick={aku}>Suaraku</button><button type="button" aria-pressed={putar === 'contoh'} onClick={contoh}>Contoh</button><button type="button" class="lagi" onClick={rekam}>Rekam lagi</button></>
          : <button type="button" class="mik-mulai" onClick={rekam}><Mik />Rekam suaraku</button>}
    <small role="status">{st === 'ditolak' ? 'Izin mikrofon ditolak, jadi belum bisa merekam. Izinnya bisa diubah di setelan aplikasi atau peramban.' : st === 'gagal' ? 'Mikrofon tidak bisa dipakai sekarang. Ucapkan saja keras-keras.' : bisu ? 'Perangkat ini tidak punya suara Jerman untuk contohnya.' : st === 'ada' ? (sunyi ? 'Suaramu tidak terdengar di rekaman ini. Coba rekam lagi, lebih dekat ke mikrofon.' : 'Rekaman selesai. Dengarkan bergantian; rekaman ini tidak disimpan.') : st === 'siap' && jelas ? 'Rekamannya hanya ada di layar ini, tidak disimpan dan tidak dikirim ke mana pun.' : ''}</small>
  </span>
}
