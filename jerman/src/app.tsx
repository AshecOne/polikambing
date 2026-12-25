import { Component, type ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { LEVELS, type GameId, type Level } from './lib/types'
import { hush } from './lib/audio'
import { get } from './lib/store'
import { onBack, onJeda, paintBars } from './lib/native'
import { Stadt } from './screens/Stadt'
import { Kota } from './screens/Kota'
import { Haus } from './screens/Haus'
import { Spiel } from './screens/Spiel'
import { Mix } from './screens/Mix'
import { Cari } from './screens/Cari'
import { Tes } from './screens/Tes'
import { Kata } from './screens/Kata'
import { Sumber } from './screens/Sumber'

/** Alamat: #a1 · #kota · #a1-3 · #a1-3-satz · #tes-a1 · #perbaiki · #campur-a1 · #cari · #kata · #sumber */
function route(h: string) {
  const p = h.replace(/^#/, '').split('-')
  const lv = p[0] as Level
  if (p[0] === 'kota') return <Kota />
  if (p[0] === 'kata') return <Kata />
  if (p[0] === 'sumber') return <Sumber />
  if (p[0] === 'cari') return <Cari />
  if (p[0] === 'tes' && LEVELS.includes(p[1] as Level)) return <Tes key={h} level={p[1] as Level} />
  if (p[0] === 'perbaiki') return <Mix key={h} mode="perbaiki" scope={p.slice(1).join('-')} />
  if (p[0] === 'campur') return <Mix key={h} mode="campur" scope={p.slice(1).join('-')} />
  if (LEVELS.includes(lv) && p[1] === 'tes') return <Tes key={h} level={lv} />
  if (p[1] && !/^[1-8]$/.test(p[1])) return <Stadt level={LEVELS.includes(lv) ? lv : undefined} />
  if (LEVELS.includes(lv) && p[1] && p[2]) return <Spiel key={h} unit={`${lv}-${p[1]}`} game={p[2] as GameId | 'regel'} />
  if (LEVELS.includes(lv) && p[1]) return <Haus key={h} unit={`${lv}-${p[1]}`} />
  return <Stadt level={LEVELS.includes(lv) ? lv : undefined} />
}
/** Satu tingkat di atas sebuah alamat; null = sudah di jalan, tingkat paling atas. */
export function up(h: string): string | null {
  const p = h.replace(/^#/, '').split('-'), lv = LEVELS.includes(p[0] as Level)
  if (!p[0] || (lv && !p[1])) return null
  if (lv) return p[2] && /^[1-8]$/.test(p[1]) ? `${p[0]}-${p[1]}` : p[0]
  return LEVELS.includes(p[1] as Level) ? p[1] : get().level
}
/** Formulir tes selalu putih; langit C1 dan C2 selalu gelap; sisanya ikut tema HP. */
function dark(h: string) {
  const p = h.replace(/^#/, '').split('-')
  if (p.includes('tes')) return false
  const lv = ['kota', 'kata', 'sumber'].includes(p[0]) ? '' : p.find(x => LEVELS.includes(x as Level)) ?? get().level
  return lv === 'c1' || lv === 'c2' || matchMedia('(prefers-color-scheme:dark)').matches
}
/** Bila satu layar gagal digambar, tawarkan jalan kembali, bukan layar kosong. */
class Jaring extends Component<{ children: ComponentChildren }, { e: string }> {
  state = { e: '' }
  static getDerivedStateFromError(e: Error) { return { e: e.message } }
  render() { return this.state.e ? <main class="page"><div class="plain"><h1>Ada balok yang lepas</h1><p>Layar ini gagal dibuka ({this.state.e}). Progresmu tetap tersimpan.</p><a class="btn" href="#kota">Kembali ke kota</a></div></main> : this.props.children }
}
export function App() {
  const [h, set] = useState(location.hash)
  useEffect(() => {
    const f = () => { hush(); set(location.hash); scrollTo(0, 0) }
    addEventListener('hashchange', f); onBack(up); onJeda(hush); return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => paintBars(dark(h)), [h])
  return <Jaring key={h}>{route(h)}</Jaring>
}
