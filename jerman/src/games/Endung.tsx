import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { EndItem } from '../lib/types'
import { Foot, Papan, Say, useTry } from '../ui/bits'
import { sfx } from '../lib/audio'
import { shuffle } from '../lib/util'
import type { PlayProps } from './Rail'

/** Isi celah di dalam kalimat dari pilihan di bawahnya. Bila celahnya dua, yang aktif disorot dan pindah sendiri setelah terisi. Tidak ada tanda benar atau salah sebelum diperiksa. */
export function Endung({ item, unit, done }: PlayProps<EndItem>) {
  const mix = useMemo(() => item.slots.map(s => shuffle(s.opts)), [item]), n = item.slots.length, pilihan = useRef<HTMLDivElement>(null)
  const [v, set] = useState<number[]>(item.slots.map(() => -1)), [out, setOut] = useState<Set<number>[]>(item.slots.map(() => new Set())), [aktif, setAktif] = useState(0)
  const t = useTry(done), right = item.slots.map(s => s.opts[s.a])
  const fullText = item.text.replace(/\{(\d)\}/g, (_, i) => right[+i])
  const isi = (j: number) => { sfx('tap'); const w = v.map((x, i) => (i === aktif ? j : x)), sisa = w.findIndex(x => x < 0); set(w); t.edit(); if (sisa >= 0) setAktif(sisa) }
  // Yang meleset dicoret dari pilihannya dan celahnya dikosongkan lagi; yang sudah pas tetap di tempatnya
  const commit = () => { const ok = v.map((x, i) => mix[i][x] === right[i]); if (t.commit(ok.every(Boolean), fullText, unit)) return; setOut(out.map((o, i) => (ok[i] ? o : new Set([...o, v[i]])))); set(v.map((x, i) => (ok[i] ? x : -1))); setAktif(ok.indexOf(false)) }
  useEffect(() => { const a = document.activeElement; if (t.ph === 'miss' && (!a || a === document.body || a.matches(':disabled'))) pilihan.current?.querySelector<HTMLElement>('.pilihan:not([disabled])')?.focus({ preventScroll: true }) }, [t.ph])
  return <>
    <Papan perintah="Pilih bentuk yang cocok" usai={t.over}>
      <div class="ask"><p class="say-id">{item.id}</p></div>
      <p class="gapline" lang="de">{item.text.split(/(\{\d\})/).map((x, i) => { const m = x.match(/\{(\d)\}/); if (!m) return <span key={i}>{x}</span>; const s = +m[1], kata = mix[s][v[s]]
        return t.over ? <b class="set" key={i}>{right[s]}</b> : <button type="button" key={i} class={`celah${kata ? ' isi' : ''}${aktif === s ? ' aktif' : ''}`} aria-pressed={n > 1 ? aktif === s : undefined} onClick={() => setAktif(s)}><span class="sr" lang="id">{n > 1 ? `Celah ${s + 1}: ` : 'Celah: '}{!kata && 'masih kosong'}</span>{kata}</button> })}</p>
      <div class="pilihans" ref={pilihan} role="group" aria-label={n > 1 ? `Pilihan untuk celah ${aktif + 1}` : 'Pilihan'}>{mix[aktif].map((o, j) => <button type="button" key={j} lang="de" class={`pilihan${out[aktif].has(j) ? ' salah' : ''}`} aria-pressed={v[aktif] === j} disabled={t.over || out[aktif].has(j)} onClick={() => isi(j)}>{o}</button>)}</div>
    </Papan>
    <Foot t={t} can={v.every(x => x >= 0)} onCommit={commit} src={item.src} hint={n > 1 ? `Celah ke-${aktif + 1} belum pas. Pilihan tadi sudah dicoret.` : 'Pilihan tadi sudah dicoret. Lihat kata di sekitarnya: siapa pelakunya, kata depannya apa?'}>
      {item.slots.map(s => s.why).join(' ')} <Say de={fullText} unit={unit} /></Foot>
  </>
}
