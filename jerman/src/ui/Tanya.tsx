import { useState } from 'preact/hooks'
import { DiBadan, Obrolan } from '../../../src/bersama/Obrolan'
import type { Bahas } from '../../../src/bersama/tanya'
import { hush, say, sfx } from '../lib/audio'
import { useKembali } from '../lib/kembali'
import type { Level, Rule, Word } from '../lib/types'
import { full } from '../games/Artikel'
import { Obrol } from './icons'

const SARAN: Record<Level, string[]> = {
  a1: ['Kapan pakai der, die, das?', 'Kenapa der Tisch jadi den Tisch?', 'Cara membaca ä, ö, dan ü'],
  a2: ['Bedanya seit dan vor', 'Kapan pakai sein dan haben di Perfekt?', 'Bedanya wissen dan kennen'],
  b1: ['Bedanya als dan wenn', 'Urutan kata setelah weil', 'Bedanya obwohl dan trotzdem'],
  b2: ['Cara membentuk Passiv', 'Kapan pakai Konjunktiv II?', 'Bedanya Genitiv dan Dativ setelah wegen'],
  c1: ['Kapan pakai Konjunktiv I?', 'Bedanya scheinbar dan anscheinend', 'Cara membuat kalimat lebih resmi'],
  c2: ['Kapan Nominalstil lebih cocok?', 'Bedanya derselbe dan der gleiche', 'Arti halus kata doch dan eben'],
}
const SARAN_KATA = ['Jelaskan dengan contoh', 'Apa bedanya dengan kata yang mirip?', 'Kapan kata ini dipakai?'], SARAN_ATURAN = ['Jelaskan lebih sederhana', 'Beri contoh lain', 'Kesalahan yang sering terjadi']
export const bahasKata = (w: Word): Bahas => ({ nama: full(w), isi: `kata ${full(w)}: ${w.id}` })
export const bahasAturan = (r: Rule): Bahas => ({ nama: 'aturan ini', isi: `aturan ${r.title}. ${r.say.join(' ')}` })

function Tanya({ level, bahas, tutup }: { level: Level; bahas?: Bahas; tutup: () => void }) {
  const [bisu, setBisu] = useState(false)
  return <Obrolan ruang="jerman" bahasa="Jerman" level={level.toUpperCase()} langit={level} bahas={bahas} saran={bahas ? (bahas.isi.startsWith('kata') ? SARAN_KATA : SARAN_ATURAN) : SARAN[level]} ucap={t => void say(t).then(r => setBisu(r === 'none'))} diam={hush} tutup={tutup} useKembali={useKembali}>
    {bisu && <p class="tka-bisu" role="status">Perangkat ini tidak punya suara Jerman.</p>}
  </Obrolan>
}
/** Tombol yang membuka Tanya kambing. Tidak dipasang di tes. */
export function TombolTanya({ level, bahas, kelas = 'icon' }: { level: Level; bahas?: Bahas; kelas?: string }) {
  const [buka, setBuka] = useState(false)
  return <><button type="button" class={kelas} aria-haspopup="dialog" aria-label={bahas ? `Tanya kambing soal ${bahas.nama}` : 'Tanya kambing'} title="Tanya kambing" onClick={() => { hush(); sfx('tap'); setBuka(true) }}><Obrol /></button>
    {buka && <DiBadan><Tanya level={level} bahas={bahas} tutup={() => setBuka(false)} /></DiBadan>}</>
}
