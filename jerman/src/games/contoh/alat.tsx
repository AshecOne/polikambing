import type { ComponentChildren } from 'preact'
import { useEffect } from 'preact/hooks'
import { preloadAudio, say, sfx } from '../../lib/audio'
import { Centang, Close } from '../../ui/icons'
import type { Sutradara } from '../../ui/Peraga'

/* Potongan yang dipakai beberapa adegan. Semua contohnya dari gedung pertama, dan yang diucapkan ada rekamannya di sana. */
const UNIT = 'a1-1'
export const useSuara = () => useEffect(() => { preloadAudio(UNIT) }, [])
export const ucap = (de: string) => () => say(de, UNIT)
export const tap = () => sfx('tap'), salah = () => sfx('miss')
/** Bunyi benar, lalu kalimatnya diucapkan, sama seperti di permainannya. */
export const benar = (de?: string) => () => { sfx('fit'); return de && say(de, UNIT) }

export const Nilai = ({ ok = true }: { ok?: boolean }) => <i class={'pg-nilai' + (ok ? '' : ' no')}>{ok ? <Centang /> : <Close />}</i>
/** Bagian bawah papan: tombolnya, lalu hasilnya di tempat yang sama. */
export const Bawah = ({ label = 'Periksa', siap, hasil, ok }: { label?: string; siap: boolean; hasil?: ComponentChildren; ok?: boolean }) => <div class="pg-bawah">{hasil ? <p class="pg-hasil"><Nilai ok={ok} /><span>{hasil}</span></p> : <span class={'pg-cek' + (siap ? '' : ' mati')} data-p="cek">{label}</span>}</div>
/** Huruf muncul satu per satu, seperti diketik. */
export async function ketik(p: Sutradara, teks: string, set: (t: string) => void, jeda = 90) { for (let i = 1; i <= teks.length; i++) { set(teks.slice(0, i)); await p.tunggu(jeda) } }
