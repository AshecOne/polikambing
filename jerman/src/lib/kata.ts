import { unitsReady } from './content'
import { isNoun } from './gender'
import type { Kind, Word } from './types'

/* ---- kata unit di dalam kalimat ---- */
const PISAH = /^(ab|an|auf|aus|bei|dar|durch|ein|fest|her|heraus|herein|hin|los|mit|nach|statt|teil|um|vor|weg|weiter|wieder|zu|zurück|zusammen)(?=.{4})/
const BANTU = new Set(['sich', 'etwas', 'jemanden', 'jemandem'])
/** Bentuk teratur saja. Bentuk tak beraturan (geht → ging) memang terlewat: lebih baik kurang daripada salah menguatkan. */
function ada(w: Word, asli: Set<string>, kecil: Set<string>): boolean {
  if (isNoun(w.k)) return [w.de, w.de + 's', w.de + 'es', w.de + 'n', w.de + 'en', ...(w.pl && w.pl.length > 1 ? [w.pl, w.pl + 'n'] : [])].some(x => asli.has(x))
  const bagian = w.de.toLowerCase().split(/\s+/).filter(x => !BANTU.has(x)), inti = bagian.pop()!
  if (!bagian.every(x => kecil.has(x))) return false
  if (kecil.has(inti)) return true
  if (w.k === 'x') return ['e', 'en', 'er', 'es', 'em'].some(x => kecil.has(inti + x))
  const batang = (v: string) => { const b = v.replace(/e?n$/, ''); return b.length < 3 ? [] : ['e', 'st', 'est', 't', 'et', 'te', 'ten', 'test', 'tet', ''].map(x => b + x).concat('ge' + b + 't', 'ge' + b + 'en', 'ge' + b + 'et') }
  if (batang(inti).some(x => kecil.has(x))) return true
  const p = PISAH.exec(inti)?.[1], v = p && inti.slice(p.length)
  return !!v && ((kecil.has(p) && [v, ...batang(v)].some(x => kecil.has(x))) || batang(v).some(x => kecil.has(p + x)) || kecil.has(p + 'zu' + v))
}
/** Kata mana saja dari unit ini yang dipakai di sebuah kalimat. */
export function kataDi(teks: string, words: Word[]): Word[] {
  const t = teks.match(/[\p{L}-]+/gu) ?? [], asli = new Set(t), kecil = new Set(t.map(x => x.toLowerCase()))
  return words.filter(w => ada(w, asli, kecil))
}

/* ---- huruf awal kalimat ---- */
interface Huruf { kecil: Set<string>; benda: Set<string> }
const huruf = new Map<string, Huruf>()
/** Pembuka kalimat umum, karena belum tentu muncul dalam huruf kecil di levelnya. */
const LAIN = `ab aber abends ach alle alles als am an auch auf aus bei beim bis bisher bist bitte da danach danke dann darf das dass dein deine dem den denn der des deshalb die dies diese dieser dieses doch drücken du durch dürfte ein eine einen einer einige entschuldige er erinnern erst es etwas für ganz geben gegen gehen geht gerades gern gestern gib gibt gut guten hab habe haben habt hallo hast hat heute hier hin ich ihm ihn im in ist ja jede jeder jedes jemand jetzt kann kannst kein keine komm komme kommen kommst kommt können könnte könnten leider letztendlich los mach mache machen man manche manchmal mein meine mir mit morgens muss musst nach natürlich nein nicht nichts niemand noch nun nur ob oder oft ohne reicht schade schön schon sehr sei seine seit seitdem sind so sobald soll sollen soweit steig stimmt toll trotz tschüs über um und uns unser unsere verzeih versprochen viele vielen vielleicht vom von vor wann war waren warum was weder wegen weil weißt welche welcher welches wem wen wenn wer werden wie wieso willst wir wird wo woher wohin wollen zu zuerst zum zur zwar`.split(' ')
/** Bukti dari materi level itu sendiri: kata yang pernah ditulis kecil, dan semua kata bendanya. */
function hurufOf(level: string): Huruf {
  const jadi = huruf.get(level); if (jadi) return jadi
  const us = unitsReady(level), kecil = new Set(LAIN), benda = new Set(us.flatMap(u => u.words.flatMap(w => (isNoun(w.k) ? [w.de, w.pl ?? ''] : []))))
  const baca = (t: string) => { for (const x of t.match(/[\p{L}-]+/gu) ?? []) if (x[0] !== x[0].toUpperCase()) kecil.add(x) }
  us.forEach(u => {
    u.satz.forEach(x => x.chunks.forEach(c => baca(c.t))); u.endung.forEach(x => { baca(x.text); x.slots.forEach(s => s.opts.forEach(baca)) })
    ;[...u.hoeren, ...u.gespraech.turns, ...u.fehler, ...u.rule.show].forEach(x => baca(x.de)); u.lesen.paras.flat().forEach(baca); baca(u.schreiben.model)
  })
  const h = { kecil, benda }; if (us.length) huruf.set(level, h)
  return h
}
/** Huruf besar di balok membocorkan awal kalimat, jadi dikecilkan. Kata benda, nama, dan sapaan Sie memang selalu besar;
 * kata yang tidak dikenali juga dibiarkan besar, supaya tidak pernah mengajarkan ejaan yang salah. */
export function awalKecil(w: string, level: string, sopan: boolean): string {
  const inti = w.replace(/[^\p{L}-]/gu, ''), k = inti.toLowerCase(), h = hurufOf(level)
  if (/^(sie|ihnen|ihr(e[mnrs]?)?)$/.test(k) ? sopan : h.benda.has(inti) || !h.kecil.has(k)) return w
  return w.charAt(0).toLowerCase() + w.slice(1)
}

/* ---- bentuk jamak ---- */
export type Akhir = '' | 'e' | 'en' | 'er' | 's'
export const AKHIR: Akhir[] = ['', 'e', 'en', 'er', 's']
const UJUD: Record<Akhir, string[]> = { '': [''], e: ['e', 'se'], en: ['n', 'en', 'nen'], er: ['er'], s: ['s'] }
/** Bentuk jamak lain yang juga dicatat Wiktionary dengan arti yang sama. */
const JUGA: Record<string, string[]> = { Balkon: ['Balkone'], Motor: ['Motore'], Denkmal: ['Denkmale'], Labor: ['Labors'], Aroma: ['Aromas'] }
const TITIK: Record<string, string> = { au: 'äu', a: 'ä', o: 'ö', u: 'ü', Au: 'Äu', A: 'Ä', O: 'Ö', U: 'Ü' }
/** Titik dua di atas vokal terakhir yang bisa menerimanya; null bila tidak ada. */
export function umlaut(de: string): string | null {
  const m = [...de.matchAll(/au|a|o|u/gi)].at(-1)
  return m && TITIK[m[0]] ? de.slice(0, m.index) + TITIK[m[0]] + de.slice(m.index + m[0].length) : null
}
/** Semua bentuk yang bisa lahir dari satu pilihan akhiran, yang paling umum di depan. */
function bentuk(de: string, titik: boolean, a: Akhir): string[] {
  const b = titik ? umlaut(de) : de; if (b === null) return []
  const utama = a === 'en' ? (/(e|er|el)$/.test(b) ? 'n' : /in$/.test(b) ? 'nen' : 'en') : a === 'e' && /nis$/.test(b) ? 'se' : a
  return [...new Set([b + utama, ...UJUD[a].map(x => b + x), ...(a === 'en' ? [b.replace(/(um|a|us|on)$/, '') + 'en'] : [])])]
}
export interface Jamak { titik: boolean; a: Akhir }
/** Pilihan yang benar untuk kata ini; null bila kata itu tidak punya jamak atau bentuknya di luar pola (Visum → Visa). */
export function jamakOf(w: Word): Jamak | null {
  if (!w.pl || w.pl.length < 2 || w.k === 'p' || !isNoun(w.k)) return null
  for (const titik of [false, true]) for (const a of AKHIR) if (bentuk(w.de, titik, a).includes(w.pl)) return { titik, a }
  return null
}
/** Kata yang terbentuk dari pilihan pemain. lain = benar, tetapi bukan bentuk yang paling lazim. */
export function rakitJamak(w: Word, p: Jamak): { teks: string; ok: boolean; lain: boolean } {
  const b = bentuk(w.de, p.titik, p.a), ok = b.includes(w.pl!), lain = ok ? undefined : (JUGA[w.de] ?? []).find(x => b.includes(x))
  return { teks: ok ? w.pl! : lain ?? b[0], ok: ok || !!lain, lain: !!lain }
}
/** Pola jamak yang bisa diandalkan. null = harus dihafal. */
const POLA: [RegExp, Kind[], Akhir, string][] = [
  [/(chen|lein)$/, ['n'], '', 'Kata berakhiran -chen dan -lein tidak berubah.'],
  [/in$/, ['f'], 'en', 'Orang perempuan berakhiran -in menjadi -innen.'],
  [/nis$/, ['n', 'f'], 'e', 'Akhiran -nis menjadi -nisse, dengan dua s.'],
  [/(heit|keit|schaft|ung|ion|tät|ik|enz|anz|ei)$/, ['f'], 'en', 'Kata die berakhiran -heit, -keit, -schaft, -ung, -ion, -tät, -ik, dan -ei ditambah -en.'],
  [/e$/, ['f'], 'en', 'Kata die berakhiran -e hampir selalu cukup ditambah -n.'],
  [/(er|el|en)$/, ['m', 'n'], '', 'Kata der dan das berakhiran -er, -el, -en biasanya tidak ditambah apa-apa.'],
  [/[aioy]$/, ['m', 'f', 'n'], 's', 'Kata yang berakhir dengan a, i, o, atau y biasanya ditambah -s.'],
]
export function polaJamak(w: Word): string | null {
  const j = jamakOf(w), p = POLA.find(([r, k]) => r.test(w.de) && k.includes(w.k))
  return j && p && p[2] === j.a ? p[3] + (j.titik ? ' Yang ini juga mendapat titik dua di atas vokalnya.' : '') : null
}
