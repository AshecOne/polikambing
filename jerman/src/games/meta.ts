import { jamakOf } from '../lib/kata'
import type { LangkahId, Word } from '../lib/types'
/** Langkah di satu gedung, berurutan. Namanya mengatakan apa yang dilakukan, bukan kiasan. */
export const WORK: { id: LangkahId; name: string; fn: string }[] = [
  { id: 'kenal', name: 'Kenalan kata', fn: 'Arti, bunyi, dan warna 16 kata' },
  { id: 'artikel', name: 'der, die, das', fn: 'Pilih warna yang cocok' },
  { id: 'regel', name: 'Aturannya', fn: 'Tata bahasa gedung ini' },
  { id: 'satz', name: 'Susun kalimat', fn: 'Urutan kata yang benar' },
  { id: 'endung', name: 'Pilih bentuk', fn: 'Akhiran dan bentuk yang pas' },
  { id: 'hoeren', name: 'Dengar', fn: 'Susun yang kamu dengar' },
  { id: 'jamak', name: 'Bentuk jamak', fn: 'Dari satu menjadi banyak' },
  { id: 'werk', name: 'Gabung kata', fn: 'Dua kata menjadi satu' },
  { id: 'fehler', name: 'Cari yang salah', fn: 'Temukan dan perbaiki' },
  { id: 'gespraech', name: 'Ngobrol', fn: 'Balas dengan nada yang tepat' },
  { id: 'lesen', name: 'Baca teks', fn: 'Tunjuk kalimat jawabannya' },
  { id: 'schreiben', name: 'Tulis sendiri', fn: 'Tambahan, tidak wajib' },
]
/** Langkah di satu gedung. "Bentuk jamak" hanya ada bila cukup banyak katanya yang punya jamak. */
export const workOf = (u: { words: Word[] }) => WORK.filter(w => w.id !== 'jamak' || u.words.filter(jamakOf).length >= 4)
