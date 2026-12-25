import { useState } from 'preact/hooks'
import type { Level } from '../lib/types'
import { loadUnit, useLoad } from '../lib/content'
import { caraOf, KOKOH, kuatOf, useSave } from '../lib/store'
import { terpotong } from '../games/ronde'
import { say } from '../lib/audio'
import { go } from '../lib/util'
import { KINDNAME } from '../lib/gender'
import { workOf } from '../games/meta'
import { full } from '../games/Artikel'
import { Building } from '../ui/Building'
import { planOf } from '../buildings'
import { From, Gagal, Say } from '../ui/bits'
import { Back } from '../ui/icons'
import { Glyph } from '../ui/Glyph'
import { Far, slotsOf } from './Stadt'

export function Haus({ unit }: { unit: string }) {
  const s = useSave(), [u, err, ulangi] = useLoad(() => loadUnit(unit), unit), [pick, setPick] = useState<number | null>(null), lv = unit.slice(0, 2) as Level
  if (!u) return <main class="haus" data-sky={lv}><section class="sky"><header class="top"><button class="icon" aria-label="Kembali" onClick={() => go(lv)}><Back /></button></header></section>{err && <section class="desk"><Gagal apa="Gedung ini" ulang={ulangi} /></section>}</main>
  const slots = slotsOf(u, s), w = pick === null ? null : u.words[pick], b = w ? s.bricks[`${u.id}/${w.de}`] : undefined, done = s.done[u.id] ?? {}
  const kerja = workOf(u), sela = kerja.find(x => terpotong(`${u.id}-${x.id}`)), next = sela ?? kerja.find(x => done[x.id] === undefined)
  return <main class="haus" data-sky={lv}>
    <section class="sky"><div class="sun" /><Far />
      <header class="top"><button class="icon" aria-label={`Kembali ke jalan ${lv.toUpperCase()}`} onClick={() => go(lv)}><Back /></button><b>{lv.toUpperCase()}</b></header>
      <div class="stage"><Building title={`Gedung ${u.de}, 16 balok. Pakai tombol panah untuk berpindah.`} plan={planOf(lv, u.n)} slots={slots} pick={pick} onPick={i => { setPick(i); say(full(u.words[i]), u.id) }} /></div>
      <div class="kerb" />
      <aside class="card" aria-live="polite">{w ? <><h2 lang="de" class={`t-${w.k}`}>{full(w)}</h2><p><b>{w.id}</b> <Say de={full(w)} unit={u.id} /></p><p class="meta">{KINDNAME[w.k]}{w.pl && w.pl !== '—' && w.pl !== '-' ? <>, jamak <span lang="de">{w.pl}</span></> : ''} · {kuatOf(b)}{b?.b === KOKOH - 1 && caraOf(b).length < 2 ? ', tinggal diingat dengan cara lain' : ''}</p>{w.note && <p class="meta">{w.note}</p>}<From src={w.src} /></>
        : <p>Ketuk balok mana pun untuk melihat dan mendengar katanya.</p>}</aside>
    </section>
    <section class="desk">
      <div class="now"><h1 lang="de">{u.de}</h1><p><strong>{u.idn}.</strong> {u.goal}</p>{next && <button class="btn" onClick={() => go(`${u.id}-${next.id}`)}>{sela ? 'Lanjutkan' : Object.keys(done).length ? 'Lanjut' : 'Mulai'}: {next.name}</button>}</div>
      <div class="works">{kerja.map(x => { const v = done[x.id]; return <button key={x.id} onClick={() => go(`${u.id}-${x.id}`)}><Glyph g={x.id} on={v !== undefined} /><span><b>{x.name}</b><small>{x.fn}</small></span><em>{terpotong(`${u.id}-${x.id}`) ? 'terpotong' : v === undefined ? '' : x.id === 'regel' ? 'dibaca' : `${Math.round(v * 100)}%`}</em></button> })}</div>
      <ol class="names">{u.words.map((x, i) => <li key={x.de}><button lang="de" aria-label={slots[i].label} aria-pressed={pick === i} class={slots[i].b ? `k-${x.k}` : ''} onClick={() => { setPick(i); say(full(x), u.id) }}>{full(x)}{pick === i && <small lang="id"> {x.id}</small>}</button></li>)}</ol>
    </section>
  </main>
}
