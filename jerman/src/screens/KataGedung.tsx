import { useEffect, useState } from 'preact/hooks'
import { loadUnit, useLoad } from '../lib/content'
import { useSave } from '../lib/store'
import { levelOf } from '../lib/jalur'
import { preloadAudio, say, sfx } from '../lib/audio'
import { go } from '../lib/util'
import { full } from '../games/Artikel'
import { Gagal } from '../ui/bits'
import { Back } from '../ui/icons'
import { Kambing } from '../ui/Kambing'
import { aksiOf } from './Haus'
import { slotsOf } from './Stadt'

/** Kata yang tidak muat sebaris di setengah layar HP dengan huruf biasa. */
const panjang = (t: string) => t.split(/[\s-]/).some(x => x.length > 13)

/** 16 kata sebuah gedung sebagai dinding balok, satu layar tanpa digulir: kata, artinya, dan suaranya bila diketuk. Polos = belum dikenal, berwarna = sudah.
 * Tombol di bawahnya sama dengan di gedungnya, jadi dari sini bisa langsung belajar. */
export function KataGedung({ unit }: { unit: string }) {
  const s = useSave(), [u, err, ulangi] = useLoad(() => loadUnit(unit), unit), [bunyi, setBunyi] = useState<number | null>(null)
  useEffect(() => preloadAudio(unit), [unit])
  const slots = u && slotsOf(u, s), kenal = slots ? slots.filter(x => x.b).length : 0, aksi = u && aksiOf(u, s).aksi
  // Suaranya dulu, baru tandanya: memulai suara baru lebih dulu mematikan tanda yang lama
  const dengar = (i: number) => { void say(full(u!.words[i]), unit, () => setBunyi(x => (x === i ? null : x))); setBunyi(i) }
  return <main class="ktg" data-sky={levelOf(unit)}>
    <header class="hlm-atas"><button type="button" class="icon" aria-label="Kembali ke gedung" onClick={() => go(unit)}><Back /></button>
      <div><h1>16 kata</h1><p>{kenal ? `${kenal} sudah kamu kenal. ` : ''}Ketuk untuk mendengar.</p></div></header>
    {u && slots ? <ol class="ktg-isi">{u.words.map((w, i) => <li key={w.de}><button type="button" class={`ktg-b k-${slots[i].b ? w.k : 'raw'}${panjang(full(w)) ? ' pj' : ''}${bunyi === i ? ' on' : ''}`} onClick={() => dengar(i)}><b lang="de">{full(w)}</b><span>{w.id}</span></button></li>)}</ol>
      : <div class="ktg-isi">{err && <Gagal apa="Katanya" ulang={ulangi} />}</div>}
    {aksi && <div class="hs-bar"><Kambing lebar={44} /><button class="btn" onClick={() => { sfx('tap'); go(aksi.ke) }}>{aksi.label}{aksi.nama && `: ${aksi.nama}`}</button></div>}
  </main>
}
