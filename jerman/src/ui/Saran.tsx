import { useMemo } from 'preact/hooks'
import { loadIndex, useLoad } from '../lib/content'
import { jumlahKata, kamusOf, periksaTulisan, targetKata, type Usul } from '../lib/tulisan'
import { Centang } from './icons'

const MAKS = 4
/** Hasil pemeriksaan tulisan, sebagai saran. Tidak pernah memengaruhi nilai. `poin` = [dicentang, semuanya], kalau daftarnya tidak terlihat bersamaan. */
export function Saran({ teks, soal, poin }: { teks: string; soal: string; poin?: [number, number] }) {
  const [ix] = useLoad(loadIndex, 0), kamus = useMemo(() => (ix ? kamusOf(ix.flatMap(u => u.words)) : null), [ix]), n = jumlahKata(teks), t = targetKata(soal)
  const u = useMemo(() => (kamus ? periksaTulisan(teks, kamus) : null), [kamus, teks]), pas = !t || (n >= t.min && n <= t.maks)
  const baris = (ok: boolean, judul: string, isi?: Usul[]) => <li class={ok ? 'ok' : ''}>{ok ? <Centang /> : <i aria-hidden="true" />}<div><b>{judul}</b>{!!isi?.length && <p>{isi.slice(0, MAKS).map(x => <span key={x.tulis} lang="de">{x.tulis} → <b>{x.harap}</b></span>)}{isi.length > MAKS && <span>dan {isi.length - MAKS} lagi</span>}</p>}</div></li>
  return <ul class="saran" aria-live="polite">
    {t && baris(pas && n > 0, `${n} kata, diminta ${t.teks}${pas ? '' : n < t.min ? '. Masih kurang panjang' : '. Lebih panjang dari yang diminta'}`)}
    {poin && baris(poin[0] === poin[1], `${poin[0]} dari ${poin[1]} poin tugas kamu centang`)}
    {n > 0 && u && <>{!!u.besar.length && baris(false, 'Kata benda ditulis dengan huruf besar', u.besar)}{!!u.titik.length && baris(false, 'Pakai huruf ä, ö, ü, dan ß', u.titik)}
      {!u.besar.length && !u.titik.length && baris(true, 'Huruf besar dan ä ö ü ß sudah rapi')}</>}
    <li class="ket">Hanya saran dan tidak mengubah nilai. Yang diperiksa hanya kata yang ada di aplikasi ini.</li>
  </ul>
}
