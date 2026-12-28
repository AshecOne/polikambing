import { Component, type ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useState } from 'preact/hooks'
import { LEVELS, type GameId, type Level } from './lib/types'
import { hush } from './lib/audio'
import { get } from './lib/store'
import { loadIndex, useLoad } from './lib/content'
import { onBack, onJeda, paintBars } from './lib/native'
import { tutupAtas } from './lib/kembali'
import { Stadt } from './screens/Stadt'
import { Kota } from './screens/Kota'
import { Haus } from './screens/Haus'
import { Spiel } from './screens/Spiel'
import { Mix } from './screens/Mix'
import { Cari } from './screens/Cari'
import { Tes } from './screens/Tes'
import { Kata } from './screens/Kata'
import { KataGedung } from './screens/KataGedung'
import { Sumber } from './screens/Sumber'
import { Awal } from './screens/Awal'
import { DaftarTes } from './screens/DaftarTes'
import { Kenal } from './screens/Kenal'
import { Lompat } from './screens/Lompat'
import { Ulang } from './screens/Ulang'
import { Main, MainSatu } from './screens/Main'
import { bahanLompat, GEDUNG, gedungTerbuka, idOf, jalanTerbuka, masihBaru, siapTes, urut } from './lib/jalur'

/** Alamat: #a1 jalan · #a1-3 gedung · #a1-3-satz langkah · #a1-3-kata daftar katanya · #a1-3-tes tes gedung · #lompat-a1-5 tes lompat · #kota
 * #main · #main-a1-satz satu permainan dari semua gedung yang terbuka · #ulang · #perbaiki · #campur-a1 · #tes daftar tes · #tes-a1 tes level · #cari tes penempatan · #kata · #sumber. Tanpa alamat: pengguna baru ditanya mulai dari mana. */
function route(h: string) {
  const p = h.replace(/^#/, '').split('-')
  const lv = p[0] as Level
  if (!p[0] && masihBaru(get())) return <Awal />
  if (p[0] === 'kota') return <Kota />
  if (p[0] === 'ulang') return <Ulang />
  if (p[0] === 'main') return LEVELS.includes(p[1] as Level) && p[2] ? <MainSatu key={h} level={p[1] as Level} game={p[2]} /> : <Main />
  if (p[0] === 'tes' && !p[1]) return <DaftarTes />
  if (p[0] === 'lompat' && LEVELS.includes(p[1] as Level) && /^[1-8]$/.test(p[2] ?? '')) { const t = `${p[1]}-${p[2]}`, b = bahanLompat(get(), t); return b.length ? <Lompat key={h} bahan={b} tujuan={t} /> : <Haus key={h} unit={t} /> }
  if (p[0] === 'kata') return <Kata />
  if (p[0] === 'sumber') return <Sumber />
  if (p[0] === 'cari') return <Cari />
  if (p[0] === 'tes' && LEVELS.includes(p[1] as Level)) return <Tes key={h} level={p[1] as Level} />
  if (p[0] === 'perbaiki') return <Mix key={h} mode="perbaiki" scope={p.slice(1).join('-')} />
  if (p[0] === 'campur') return <Mix key={h} mode="campur" scope={p.slice(1).join('-')} />
  if (LEVELS.includes(lv) && p[1] === 'tes') return <Tes key={h} level={lv} />
  if (p[1] && !/^[1-8]$/.test(p[1])) return <Stadt level={LEVELS.includes(lv) ? lv : undefined} />
  if (LEVELS.includes(lv) && p[1] && p[2] === 'tes') { const u = `${lv}-${p[1]}`, n = +p[1], lanjut = n < GEDUNG ? idOf(lv, n + 1) : LEVELS[urut(lv) + 1] ? idOf(LEVELS[urut(lv) + 1], 1) : null; return gedungTerbuka(get(), u) ? <TesGedung key={h} unit={u} tujuan={lanjut} /> : <Haus key={h} unit={u} /> }
  if (LEVELS.includes(lv) && p[1] && p[2] === 'kenal') return gedungTerbuka(get(), `${lv}-${p[1]}`) ? <Kenal key={h} unit={`${lv}-${p[1]}`} /> : <Haus key={h} unit={`${lv}-${p[1]}`} />
  if (LEVELS.includes(lv) && p[1] && p[2] === 'kata') return <KataGedung key={h} unit={`${lv}-${p[1]}`} />
  if (LEVELS.includes(lv) && p[1] && p[2]) return <Spiel key={h} unit={`${lv}-${p[1]}`} game={p[2] as GameId | 'regel'} />
  if (LEVELS.includes(lv) && p[1]) return <Haus key={h} unit={`${lv}-${p[1]}`} />
  return <Stadt level={LEVELS.includes(lv) ? lv : undefined} />
}
/** Tes gedung hanya boleh dibuka setelah semua langkahnya selesai. Yang sudah bisa sebelum itu lewat tes lompat di gedung berikutnya. */
function TesGedung({ unit, tujuan }: { unit: string; tujuan: string | null }) {
  const [ix] = useLoad(loadIndex, 0), u = ix?.find(x => x.id === unit), [siap, set] = useState<boolean | null>(null)
  useEffect(() => { if (u) set(siapTes(get(), u) || !!get().lolos[unit]) }, [u])
  return siap === null ? null : siap ? <Lompat bahan={[unit]} tujuan={tujuan} /> : <Haus unit={unit} />
}
/** Satu tingkat di atas sebuah alamat; null = sudah di jalan, tingkat paling atas. */
export function up(h: string): string | null {
  const p = h.replace(/^#/, '').split('-'), lv = LEVELS.includes(p[0] as Level)
  if (!p[0] || (lv && !p[1])) return null
  if (p[0] === 'lompat') return p[1]
  if (p[0] === 'main' && p[1]) return 'main'
  if (p[0] === 'campur') return 'main'
  if (p[0] === 'perbaiki') return 'ulang'
  if ((p[0] === 'tes' && p[1]) || p[0] === 'cari') return 'tes'
  if (lv) return p[2] && /^[1-8]$/.test(p[1]) ? `${p[0]}-${p[1]}` : p[0]
  return LEVELS.includes(p[1] as Level) ? p[1] : get().level
}
/** Formulir tes level selalu putih; langit C1 dan C2 selalu gelap; sisanya ikut tema HP. */
function dark(h: string) {
  const p = h.replace(/^#/, '').split('-')
  if (p[0] === 'tes' && LEVELS.includes(p[1] as Level) && jalanTerbuka(get(), p[1] as Level)) return false
  const lv = ['kota', 'kata', 'sumber'].includes(p[0]) ? '' : p.find(x => LEVELS.includes(x as Level)) ?? get().level
  return lv === 'c1' || lv === 'c2' || matchMedia('(prefers-color-scheme:dark)').matches
}
/** Bila satu layar gagal digambar, tawarkan jalan kembali, bukan layar kosong. */
class Jaring extends Component<{ children: ComponentChildren }, { e: string }> {
  state = { e: '' }
  static getDerivedStateFromError(e: Error) { return { e: e.message } }
  render() { return this.state.e ? <main class="page"><div class="plain"><h1>Layar ini gagal dibuka</h1><p>Coba kembali dulu ({this.state.e}). Progresmu tetap tersimpan.</p><a class="btn" href="#">Kembali ke Belajar</a></div></main> : this.props.children }
}
export function App() {
  const [h, set] = useState(location.hash)
  useLayoutEffect(() => {   // sebelum layarnya digambar: alamat yang berganti tepat saat aplikasinya dibuka tidak terlewat
    const f = () => { hush(); set(location.hash); scrollTo(0, 0) }
    addEventListener('hashchange', f); if (location.hash !== h) f(); return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { onBack(up, tutupAtas); onJeda(hush) }, [])
  useEffect(() => paintBars(dark(h)), [h])
  return <Jaring key={h}>{route(h)}</Jaring>
}
