import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { CONTOH } from '../games/contoh'
import { hush } from '../lib/audio'
import { useKembali } from '../lib/kembali'
import { get, sudahTutor, tandaiTutor } from '../lib/store'
import { LEVELS, type LangkahId, type Level } from '../lib/types'
import { go } from '../lib/util'
import { TutorCtx } from './Kambing'
import { Tutor } from './Peraga'

const alamat = () => location.hash.slice(1).split('-')
const levelAlamat = () => LEVELS.find(l => alamat().includes(l)) ?? get().level
/** Satu tingkat di atas alamat sekarang, sama dengan `up` di app.tsx. Dihitung di sini supaya kedua berkas tidak saling mengimpor. */
function atas(): string {
  const [a, b, c] = alamat()
  if (a === 'main' || a === 'campur') return 'main'
  if (a === 'perbaiki') return 'ulang'
  return LEVELS.includes(a as Level) && c ? `${a}-${b}` : levelAlamat()
}

/** Pertama kali sebuah permainan dibuka, peragaannya diputar dulu dan permainannya belum dipasang, supaya suaranya tidak saling menimpa.
 * Sesudahnya peragaan dibuka lagi lewat tombol kambing, di atas permainan yang sedang berjalan. Langkah tanpa adegan lewat begitu saja. */
export function Pemandu({ langkah, children }: { langkah: LangkahId | 'ingat'; children: ComponentChildren }) {
  const c = CONTOH[langkah], id = `main:${langkah}`, dalam = useRef<HTMLDivElement>(null), asal = useRef<Element | null>(null), dulu = useRef('')
  /** 'awal' = pertama kali; 'lagi' = dibuka dari tombol kambing di tengah permainan. */
  const [buka, setBuka] = useState<'' | 'awal' | 'lagi'>(() => (c && !sudahTutor(id) ? 'awal' : '')), [sky, setSky] = useState<Level>(levelAlamat)
  const tutup = () => { hush(); setBuka('') }, keluar = () => { hush(); go(atas()) }
  useKembali(buka === 'lagi' ? tutup : null)
  // Peragaan pertama bukan lapis di atas permainan, jadi Escape-nya diurus di sini: sama dengan tombol tutupnya
  useEffect(() => {
    if (buka !== 'awal') return
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.repeat && !e.defaultPrevented) { e.preventDefault(); keluar() } }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  }, [buka])
  // Setelah ditutup, fokus papan ketik kembali ke tombol kambing, atau ke soalnya kalau baru mulai. Kotak isian yang sudah mengambil fokus dibiarkan.
  useEffect(() => {
    const dari = dulu.current; dulu.current = buka
    if (buka || !dari || document.activeElement !== document.body) return
    const e = dari === 'awal' ? dalam.current?.querySelector('.soal') : asal.current?.isConnected ? asal.current : dalam.current?.querySelector('.tkb')
    if (e instanceof HTMLElement) e.focus({ preventScroll: true })
  }, [buka])
  if (!c) return <>{children}</>
  if (buka === 'awal') return <Tutor key="awal" {...c} sky={sky} keluar={keluar} gagal={tutup} mulai={() => { tandaiTutor(id); tutup() }} />
  const lagi = () => { hush(); asal.current = document.activeElement; setSky((dalam.current?.querySelector<HTMLElement>('[data-sky]')?.dataset.sky as Level | undefined) ?? sky); setBuka('lagi') }
  return <TutorCtx.Provider value={lagi}><div class="pmd" ref={dalam} inert={buka === 'lagi'}>{children}</div>
    {buka === 'lagi' && <Tutor key="lagi" {...c} sky={sky} label="Lanjut main" keluar={tutup} mulai={tutup} />}</TutorCtx.Provider>
}
