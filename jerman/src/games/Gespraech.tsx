import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Gespraech as G, Turn } from '../lib/types'
import { From, Kaki, Papan, Say } from '../ui/bits'
import { say, sedangBicara, setelahHabis, sfx } from '../lib/audio'
import { shuffle } from '../lib/util'
import { BuildLine } from './Rail'
import { pakaiKata } from './ronde'

export interface Posisi { i: number; good: number }

/** Lawan bicara: kepala bulat, badan lengkung. Raut mukanya ikut menjadi umpan balik. */
export function Figur({ mood }: { mood: 'biasa' | 'senang' | 'bingung' }) {
  const m = { biasa: 'M42 47H58', senang: 'M41 45Q50 55 59 45', bingung: 'M42 50Q47 44 51 49T59 47' }[mood]
  return <svg class={'figur ' + mood} viewBox="8 2 84 84" aria-hidden="true">
    <path d="M14 130V104A36 36 0 0 1 86 104V130Z" fill="#fff8f0" /><circle cx="50" cy="40" r="30" fill="#c0966a" /><path d="M50 10A30 30 0 0 1 50 70A25 30 0 0 0 50 10Z" fill="#0002" />
    <circle cx="40" cy="36" r="3.6" fill="#17181c" /><circle cx="60" cy={mood === 'bingung' ? 31 : 36} r="3.6" fill="#17181c" /><path d={m} transform="translate(0 4)" fill="none" stroke="#17181c" stroke-width="3.8" stroke-linecap="round" />
  </svg>
}

/** Mulai giliran ke-duAb kedua orang ini sudah berganti dari Sie ke du. */
const pakaiSie = (g: G, i: number) => g.formal && !(g.duAb !== undefined && i >= g.duAb)

export function Gespraech({ g, unit, awal, simpan, done }: { g: G; unit: string; awal?: Posisi | null; simpan: (p: Posisi) => void; done: (score: number) => void }) {
  const [i, setI] = useState(awal?.i ?? 0), [mood, setMood] = useState<'biasa' | 'senang' | 'bingung'>('biasa'), [react, setReact] = useState(''), good = useRef(awal?.good ?? 0), clean = useRef(true)
  /** Balasanmu masih diucapkan: lawan bicara menunggu sampai habis, baru gelembung dan suaranya muncul. */
  const [tunda, setTunda] = useState(false)
  const t = g.turns[i] as Turn | undefined, lawan = !!t && t.who !== 'du', mine = g.turns.filter(x => x.who === 'du').length, log = useRef<HTMLDivElement>(null)
  const opts = useMemo(() => (t?.pick ? shuffle([{ de: t.de, why: '' }, ...t.pick]) : []), [i]), [out, setOut] = useState<string[]>([])
  useEffect(() => { const e = log.current; e?.scrollTo({ top: e.scrollHeight }) }, [i, tunda])
  useEffect(() => {
    if (!lawan) return
    if (!tunda) return void say(t!.de, unit)
    // Batas waktunya hanya untuk perangkat yang tidak pernah mengabari bahwa suaranya sudah habis
    let hidup = true; const batas = setTimeout(() => sambung(true), 2500 + g.turns[i - 1].de.length * 110)
    const sambung = (utuh: boolean) => { if (!hidup) return; hidup = false; clearTimeout(batas); setTunda(false); if (utuh) void say(t!.de, unit, undefined, 300) }
    void setelahHabis().then(sambung); return () => { hidup = false; clearTimeout(batas) }
  }, [i])
  // Pilihan dan umpan balik mengubah tinggi obrolannya: ucapan terakhir harus tetap terlihat
  useEffect(() => { const e = log.current!, o = new ResizeObserver(() => e.scrollTo({ top: e.scrollHeight, behavior: 'instant' })); o.observe(e); return () => o.disconnect() }, [])
  const next = (first: boolean) => { if (first) { good.current++; void pakaiKata(t!.de) } clean.current = true; setReact(''); setOut([]); setMood(first ? 'senang' : 'biasa'); setTunda(sedangBicara() && i + 1 < g.turns.length && g.turns[i + 1].who !== 'du'); setI(i + 1) }
  const pick = (o: { de: string; why: string }) => { if (o.de === t!.de) { sfx('fit'); void say(o.de, unit); next(clean.current) } else { clean.current = false; sfx('miss'); setMood('bingung'); setReact(o.why); setOut([...out, o.de]) } }
  useEffect(() => { if (i !== (awal?.i ?? 0)) simpan({ i, good: good.current }) }, [i])
  const past = g.turns.slice(0, lawan && !tunda ? i + 1 : i), sie = pakaiSie(g, i)
  return <Papan kelas="obrol" perintah={!t ? 'Obrolan selesai' : tunda ? 'Dengarkan balasanmu' : lawan ? 'Baca ucapannya' : t.pick ? 'Pilih balasan yang pas' : 'Susun balasanmu'}>
    <div class="scene"><div class="avatar"><Figur mood={mood} /></div><div class="siapa"><b>{g.with}</b><small>{g.place}</small></div><span key={String(sie)} class="sapaan">{sie ? 'Pakai Sie, sopan' : 'Pakai du, akrab'}</span></div>
    <div class="log" ref={log} role="log" aria-label="Obrolan" tabIndex={0}>{past.map((x, j) => <div key={j} class={'line ' + (x.who === 'du' ? 'me' : '')}><p lang="de">{x.de} <Say de={x.de} unit={unit} /></p><small>{x.id}</small></div>)}{tunda && <div class="line nanti" aria-hidden="true"><i /><i /><i /></div>}</div>
    {!t ? <Kaki ph="fit" judul={`${good.current} dari ${mine} balasan langsung pas`} aksi={<button type="button" class="btn" onClick={() => done(good.current / mine)}>Selesai</button>}><From src={[...new Set(g.turns.map(x => x.src ?? g.src))].slice(0, 6)} /></Kaki>
      : lawan ? <Kaki aksi={<button type="button" class="btn" disabled={tunda} onClick={() => { setMood('biasa'); setI(i + 1) }}>{i + 1 < g.turns.length ? 'Balas' : 'Lanjut'}</button>} />
        : <><p class="want">Kamu ingin bilang: <b>{t.id}</b></p>
          {t.pick ? <><div class="replies" role="group" aria-label="Pilihan balasan">{opts.map(o => <button type="button" key={o.de} class="reply" lang="de" disabled={out.includes(o.de)} onClick={() => pick(o)}>{o.de}</button>)}</div><Kaki ph={react ? 'miss' : 'try'} judul={react ? 'Belum pas' : undefined}>{react || undefined}</Kaki></>
            : <BuildLine key={i} turn={t} sopan={sie} unit={unit} onFit={next} />}</>}
  </Papan>
}
