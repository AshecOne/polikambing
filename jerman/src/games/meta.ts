import { jamakOf } from '../lib/kata'
import type { GameId, Word } from '../lib/types'
/** Tiap pekerjaan punya satu fungsi. Urutan = urutan yang disarankan, bukan kunci. */
export const WORK: { id: GameId | 'regel'; de: string; name: string; fn: string }[] = [
  { id: 'artikel', de: 'Farbe', name: 'Cat balok', fn: 'Arti kata dan der, die, das' },
  { id: 'regel', de: 'Bauplan', name: 'Baca denah', fn: 'Aturan tata bahasa unit ini' },
  { id: 'satz', de: 'Schiene', name: 'Rel kalimat', fn: 'Urutan kata, lalu bangun ulang' },
  { id: 'endung', de: 'Rolle', name: 'Gulungan', fn: 'Bentuk kata yang pas' },
  { id: 'hoeren', de: 'Radio', name: 'Radio tukang', fn: 'Menangkap bunyi dan ejaan' },
  { id: 'jamak', de: 'Mehrzahl', name: 'Gandakan balok', fn: 'Bentuk jamak' },
  { id: 'werk', de: 'Kupplung', name: 'Sambung kata', fn: 'Membentuk kata baru' },
  { id: 'fehler', de: 'Inspektion', name: 'Cari retakan', fn: 'Memperbaiki kesalahan khas' },
  { id: 'gespraech', de: 'Gespräch', name: 'Ngobrol', fn: 'Bicara dengan nada yang tepat' },
  { id: 'lesen', de: 'Aushang', name: 'Cari bukti', fn: 'Memahami teks asli' },
  { id: 'schreiben', de: 'Bautagebuch', name: 'Buku proyek', fn: 'Menulis bebas' },
]
/** Pekerjaan di satu gedung. "Gandakan balok" hanya ada bila cukup banyak katanya yang punya jamak. */
export const workOf = (u: { words: Word[] }) => WORK.filter(w => w.id !== 'jamak' || u.words.filter(jamakOf).length >= 4)
