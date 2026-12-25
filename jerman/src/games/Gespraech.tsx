import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Gespraech as G, Turn } from '../lib/types'
import { From, Piece, Say } from '../ui/bits'
import { say, sfx } from '../lib/audio'
import { shuffle } from '../lib/util'
import { BuildLine } from './Rail'
import { pakaiKata } from './ronde'

export interface Posisi { i: number; good: number }

/** Orang dari balok: kepala bulat, badan lengkung. Raut mukanya adalah umpan baliknya. */
export function Figur({ mood, me }: { mood: 'biasa' | 'senang' | 'bingung'; me?: boolean }) {
  const m = { biasa: 'M42 47H58', senang: 'M41 45Q50 55 59 45', bingung: 'M42 50Q47 44 51 49T59 47' }[mood]
  return <svg class={'figur ' + mood} viewBox="0 0 100 130" aria-hidden="true">
    <path d="M14 130V104A36 36 0 0 1 86 104V130Z" fill={me ? '#17181c' : 'var(--raw)'} stroke="#0002" /><path d="M72 76A36 36 0 0 1 86 104V130H74V104A40 40 0 0 0 66 74Z" fill="#0002" />
    <circle cx="50" cy="36" r="29" fill={me ? 'var(--raw)' : '#c0966a'} /><path d="M50 7A29 29 0 0 1 50 65A24 29 0 0 0 50 7Z" fill="#0002" />
    <circle cx="40" cy="33" r="3.4" fill="#17181c" /><circle cx="60" cy={mood === 'bingung' ? 29 : 33} r="3.4" fill="#17181c" /><path d={m} fill="none" stroke="#17181c" stroke-width="3.4" stroke-linecap="square" />
  </svg>
}

/** Mulai giliran ke-duAb kedua orang ini sudah berganti dari Sie ke du. */
const pakaiSie = (g: G, i: number) => g.formal && !(g.duAb !== undefined && i >= g.duAb)

export function Gespraech({ g, unit, awal, simpan, done }: { g: G; unit: string; awal?: Posisi | null; simpan: (p: Posisi) => void; done: (score: number) => void }) {
  const [i, setI] = useState(awal?.i ?? 0), [mood, setMood] = useState<'biasa' | 'senang' | 'bingung'>('biasa'), [react, setReact] = useState(''), good = useRef(awal?.good ?? 0), clean = useRef(true)
  const t = g.turns[i] as Turn | undefined, mine = g.turns.filter(x => x.who === 'du').length, log = useRef<HTMLDivElement>(null)
  const opts = useMemo(() => (t?.pick ? shuffle([{ de: t.de, why: '' }, ...t.pick]) : []), [i]), [out, setOut] = useState<string[]>([])
  useEffect(() => { log.current?.lastElementChild?.scrollIntoView({ block: 'nearest' }); if (t && t.who !== 'du') say(t.de, unit) }, [i])
  const next = (first: boolean) => { if (first) { good.current++; void pakaiKata(t!.de) } clean.current = true; setReact(''); setOut([]); setMood(first ? 'senang' : 'biasa'); setI(i + 1) }
  const pick = (o: { de: string; why: string }) => { if (o.de === t!.de) { sfx('fit'); say(o.de, unit); next(clean.current) } else { clean.current = false; sfx('miss'); setMood('bingung'); setReact(o.why); setOut([...out, o.de]) } }
  useEffect(() => { if (i !== (awal?.i ?? 0)) simpan({ i, good: good.current }) }, [i])
  const past = g.turns.slice(0, t && t.who !== 'du' ? i + 1 : i)
  return <>
    <div class="scene"><Figur mood={mood} /><div><b>{g.with}</b><span>{g.place}. {pakaiSie(g, i) ? 'Pakai Sie.' : 'Pakai du.'}</span></div></div>
    <div class="log" ref={log} role="log" aria-label="Obrolan">{past.map((x, j) => <div key={j} class={'line ' + (x.who === 'du' ? 'me' : '')}><p lang="de">{x.de} <Say de={x.de} unit={unit} /></p><small>{x.id}</small></div>)}</div>
    {!t ? <footer class="foot fit"><div class="note"><b>Obrolan selesai.</b> <From src={[...new Set(g.turns.map(x => x.src ?? g.src))].slice(0, 6)} /></div><button class="btn inv" onClick={() => done(good.current / mine)}>Selesai</button></footer>
      : t.who !== 'du' ? <footer class="foot"><div class="note" /><button class="btn inv" onClick={() => { setMood('biasa'); setI(i + 1) }}>Jawab</button></footer>
        : <><p class="want">Kamu ingin bilang: <b>{t.id}</b></p>
          {t.pick ? <><div class="replies">{opts.map(o => <button key={o.de} class="reply" lang="de" disabled={out.includes(o.de)} onClick={() => pick(o)}><Piece>{o.de}</Piece></button>)}</div><footer class="foot miss" aria-live="polite"><div class="note">{react ? <><b>{g.with} bingung.</b> {react}</> : 'Pilih kalimat yang pas untuk orang dan suasana ini.'}</div></footer></>
            : <BuildLine key={i} turn={t} sopan={pakaiSie(g, i)} unit={unit} onFit={next} />}</>}
  </>
}
