import type { Word } from './types'

/* Pemeriksaan tulisan bebas yang pasti, tanpa menebak: hanya huruf besar kata benda dan ä ö ü ß, dan hanya untuk kata yang ada di gudang kata.
   Hasilnya saran saja. Lebih baik diam daripada menyalahkan yang benar, jadi yang bisa berarti lain dilewati. */
export interface Kamus { benda: Map<string, string>; titik: Map<string, string> }
export interface Usul { tulis: string; harap: string }

/** Kata umum yang belum tentu ada di gudang kata. */
const LAZIM = 'für über Tür müssen muss können könnte könnten möchte möchten würde würden wäre wären hätte hätten während zurück natürlich vielleicht später früher schön schöne schönen schöner größer größte groß große großen großer großes heiße heißt heißen weiß Grüße Grüßen Straße draußen außerdem Mädchen Österreich fünf zwölf dreißig Tschüss nächste nächsten nächster nächstes nämlich gegenüber ungefähr'.split(' ')
/* Kata benda yang tulisan kecilnya juga kata biasa, dihitung dari 615 ribu kalimat Tatoeba. Yang pertama selalu dilewati ("ein paar", "meine rechte Hand").
   Yang kedua hanya disarankan sesudah kata yang pasti diikuti kata benda: "eine reise" ya, "ich reise" tidak. Dengan kedua daftar ini hanya 36 dari 615 ribu kalimat itu yang mendapat saran keliru. */
const LEWATI = new Set('paar recht rechte rechten liebe lieben fest feste festen sprachen krieg kriege kriegen dürren'.split(' '))
const PERLU_PENENTU = new Set('stolz abend vertrauen zuhause schloss reisen rechts abends feiern träumen verhalten frühstücken träume reise bescheiden mieten klang vorkommen gerät fischen betrieben regeln regen frühstücke berufen berufe vermögen verfahren schmerzen aufstand rollen rolle ruhe scheren tags gebieten gebiete nachweisen vergnügen flugs hinweisen grenzen tagen fische schere sonnen sonne verrissen köpfen miete betrieb schiffen quellen betten abkommen erbe aufsehen vertrag paaren verriss schule schulen eile feier'.split(' '))
const PENENTU = /(?:^|[^\p{L}])(?:eine?|einen|einem|einer|eines|(?:mein|dein|sein|kein|unser)(?:e[nmrs]?)?|zum|zur|im|am|beim|vom|dem|des) $/iu
/** Tulisan ss dan ue yang memang kata lain: die Masse, die Busse. */
const KATA_LAIN = new Set(['masse', 'massen', 'busse', 'bussen', 'neue', 'neuen'])
const kecil = (s: string) => s.toLowerCase(), tanpa = (s: string) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')

/** Bentuk yang lazim dari satu kata: jamak, akhiran kata sifat, dan akhiran kata kerja. */
function bentuk({ de, k, pl }: Pick<Word, 'de' | 'k' | 'pl'>): string[] {
  if (de.includes(' ')) return []
  if ('mfnp'.includes(k)) return [de, ...(pl && pl.length > 1 ? [pl, ...(/[ns]$/.test(pl) ? [] : [pl + 'n'])] : []), ...('mn'.includes(k) && !/[sßxz]$/.test(de) ? [de + 's'] : [])]
  if (k === 'v') { const a = de.replace(/e?n$/, ''); return [de, ...['e', 'st', 't', 'te', 'ten'].map(x => a + x)] }
  return [de, ...['e', 'en', 'em', 'er', 'es'].map(x => de + x)]
}
export function kamusOf(kata: Pick<Word, 'de' | 'k' | 'pl'>[]): Kamus {
  const benda = new Map<string, string>(), titik = new Map<string, string>(), biasa = new Set(kata.filter(w => !'mfnp'.includes(w.k)).flatMap(bentuk).map(kecil))
  for (const w of kata) for (const b of bentuk(w)) {
    if ('mfnp'.includes(w.k) && !biasa.has(kecil(b)) && !LEWATI.has(kecil(b))) benda.set(kecil(b), b)
    if (tanpa(b) !== b && !KATA_LAIN.has(kecil(tanpa(b)))) titik.set(kecil(tanpa(b)), b)
  }
  for (const b of LAZIM) if (tanpa(b) !== b) titik.set(kecil(tanpa(b)), b)
  return { benda, titik }
}
/** Yang perlu dilihat lagi, sekali untuk tiap kata, menurut urutan di tulisan. */
export function periksaTulisan(teks: string, { benda, titik }: Kamus): { besar: Usul[]; titik: Usul[] } {
  const besar = new Map<string, Usul>(), huruf = new Map<string, Usul>()
  for (const m of teks.matchAll(/[\p{L}\p{M}]+/gu)) {
    const w = m[0], sebelum = teks.slice(0, m.index), sesudah = teks[m.index + w.length] ?? ''
    if (/[-‑'’]$/.test(sebelum) || /[-'’]/.test(sesudah) || (/["„‚»]$/.test(sebelum) && /["“”‘«]/.test(sesudah))) continue   // potongan kata (Lederhose und -jacke) atau satu kata yang dikutip
    const t = titik.get(kecil(w)), b = benda.get(kecil(t ?? w)), awal = w[0] === w[0].toUpperCase()
    if (t && t !== w) huruf.set(kecil(w), { tulis: w, harap: b ?? (awal ? t[0].toUpperCase() + t.slice(1) : t) })
    else if (b && !awal && (!PERLU_PENENTU.has(kecil(w)) || PENENTU.test(sebelum))) besar.set(kecil(w), { tulis: w, harap: b })
  }
  return { besar: [...besar.values()], titik: [...huruf.values()] }
}

/** Jumlah kata yang diminta soalnya: "sekitar 80 kata", "30–40 kata", "200 sampai 250 kata". Yang berlaku di sini disebut terakhir. */
export function targetKata(soal: string): { min: number; maks: number; teks: string } | null {
  const m = [...soal.matchAll(/(\d+)(?:\s*(?:–|-|sampai)\s*(\d+))?\s+kata\b/g)].at(-1)
  if (!m || /di ujian sekitar $/i.test(soal.slice(0, m.index))) return null
  const a = +m[1], b = m[2] ? +m[2] : a
  return { min: Math.round(a * 0.8), maks: Math.round(b * 1.4), teks: m[2] ? `${a}–${b}` : `sekitar ${a}` }
}
export const jumlahKata = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0)
