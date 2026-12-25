import { useEffect, useRef, useState } from 'preact/hooks'
import { hush, say } from '../lib/audio'
import { onJeda } from '../lib/native'

export const bisaRekam = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
/** Yang sedang merekam atau memutar; satu saja dalam satu waktu, dan berhenti saat aplikasi dijeda. */
let aktif: (() => void) | null = null
const hentikan = () => { const f = aktif; aktif = null; f?.() }
onJeda(hentikan)

const BATAS = 180   // detik: cukup untuk tugas berbicara terpanjang
type Tahap = 'siap' | 'izin' | 'rekam' | 'ada' | 'ditolak' | 'gagal'
/** Rekam suara sendiri, lalu putar bergantian dengan contohnya. Rekaman hanya ada di memori layar ini dan hilang saat ditinggalkan. */
export function Rekam({ de, unit, jelas }: { de: string; unit?: string; jelas?: boolean }) {
  const [st, set] = useState<Tahap>('siap'), [putar, setPutar] = useState<'aku' | 'contoh' | null>(null), [detik, setDetik] = useState(0), [bisu, setBisu] = useState(false)
  const alat = useRef<{ r?: MediaRecorder; url?: string; el?: HTMLAudioElement; hidup: boolean }>({ hidup: true })
  useEffect(() => { alat.current.hidup = true; return () => { const a = alat.current; a.hidup = false; if (a.r?.state === 'recording') a.r.stop(); a.el?.pause(); if (a.url) URL.revokeObjectURL(a.url); a.url = undefined } }, [])
  useEffect(() => { if (st !== 'rekam') return; const t = setInterval(() => setDetik(d => d + 1), 1000); return () => clearInterval(t) }, [st])
  useEffect(() => { if (st === 'rekam' && detik >= BATAS) alat.current.r?.stop() }, [detik])
  const rekam = async () => {
    const a = alat.current; hentikan(); hush(); a.el?.pause(); setPutar(null); set('izin')
    let s: MediaStream
    try { s = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch (e: any) { if (a.hidup) set(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'ditolak' : 'gagal'); return }
    if (!a.hidup) { s.getTracks().forEach(t => t.stop()); return }
    try {
      const r = new MediaRecorder(s), isi: Blob[] = []
      r.ondataavailable = e => { if (e.data.size) isi.push(e.data) }
      r.onstop = () => { s.getTracks().forEach(t => t.stop()); if (aktif === henti) aktif = null; if (!a.hidup) return; if (!isi.length) { set('gagal'); return } if (a.url) URL.revokeObjectURL(a.url); a.url = URL.createObjectURL(new Blob(isi, { type: r.mimeType })); a.el = undefined; set('ada') }
      const henti = () => { if (r.state === 'recording') r.stop() }
      a.r = r; aktif = henti; setDetik(0); r.start(); set('rekam')
    } catch { s.getTracks().forEach(t => t.stop()); set('gagal') }
  }
  const aku = () => {
    const a = alat.current; if (!a.url) return
    hentikan(); hush()
    const el = (a.el ??= new Audio(a.url)); el.currentTime = 0; aktif = () => { el.pause(); setPutar(null) }
    el.onended = () => { aktif = null; setPutar(null) }; setPutar('aku'); el.play().catch(() => setPutar(null))
  }
  const contoh = async () => { hentikan(); setPutar('contoh'); setBisu(await say(de, unit, () => setPutar(p => (p === 'contoh' ? null : p))) === 'none') }
  if (!bisaRekam) return null
  const waktu = `${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, '0')}`
  return <span class={'rekam ' + st} role="group" aria-label="Rekam suara sendiri">
    {st === 'rekam' ? <button type="button" class="henti" onClick={() => alat.current.r?.stop()}><i aria-hidden="true" />Selesai merekam <time>{waktu}</time></button>
      : st === 'ada' ? <><button type="button" aria-pressed={putar === 'aku'} onClick={aku}>Suaraku</button><button type="button" aria-pressed={putar === 'contoh'} onClick={contoh}>Contoh</button><button type="button" class="lagi" onClick={rekam}>Rekam lagi</button></>
        : <button type="button" disabled={st === 'izin'} onClick={rekam}>{st === 'izin' ? 'Menunggu izin mikrofon' : 'Rekam suaraku'}</button>}
    <small role="status">{st === 'ditolak' ? 'Izin mikrofon ditolak, jadi belum bisa merekam. Izinnya bisa diubah di setelan aplikasi atau peramban.' : st === 'gagal' ? 'Mikrofon tidak bisa dipakai sekarang. Ucapkan saja keras-keras.' : bisu ? 'Perangkat ini tidak punya suara Jerman untuk contohnya.' : st === 'ada' ? 'Dengarkan bergantian. Rekaman ini tidak disimpan.' : st === 'izin' || (jelas && st !== 'rekam') ? 'Rekamannya hanya ada di layar ini, tidak disimpan dan tidak dikirim ke mana pun.' : ''}</small>
  </span>
}
