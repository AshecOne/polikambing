import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useState } from 'preact/hooks'
import type { LangkahId, Unit } from '../lib/types'
import type { Brief } from '../lib/content'
import type { Slot } from '../ui/Building'
import { get } from '../lib/store'
import { berikutnya } from '../lib/jalur'
import { cap, go, shuffle } from '../lib/util'
import { workOf } from '../games/meta'
import { Adegan } from '../kota3d/Adegan'
import { planOf } from '../buildings'
import { Say } from '../ui/bits'
import { useUkuran } from './Haus'
import { slotsOf } from './Stadt'

/** Bagian adegan yang tertutup kartu penutup. Ukurannya mengikuti .ptp-kartu di haus.css. */
export function useRuangPenutup() {
  const { w, lebar } = useUkuran()
  return useMemo(() => (lebar ? { atas: 24, bawah: 24, kiri: 8, kanan: 460 + Math.max(28, w * 0.05) } : { atas: 12, bawah: 22 }), [w, lebar])
}
/** Layar penutup: gedungnya memenuhi layar dengan kambing yang melompat, kartu hasilnya di bawah (HP) atau di kanan (desktop). */
export function Penutup({ u, slots, senang = true, children }: { u: Brief; slots: Slot[]; senang?: boolean; children: ComponentChildren }) {
  const ruang = useRuangPenutup(), [loncat, setLoncat] = useState(0)
  const gedung = useMemo(() => [{ id: u.id, nama: `${u.idn}, gedung ${u.n}`, plan: planOf(u.level, u.n), slots }], [u, slots])
  useEffect(() => { if (!senang) return; const t = setTimeout(() => setLoncat(1), 500); return () => clearTimeout(t) }, [senang])
  return <main class="ptp feier" data-sky={u.level}><div class="ptp-adegan"><Adegan sky={u.level} gedung={gedung} pilih={0} jarak="dekat" senang={loncat} ruang={ruang} /></div><section class="ptp-kartu kartu end">{children}</section></main>
}

/** Kalimatnya diucapkan setelah bunyi selesai dan embikan kambingnya (di 0,5 detik) lewat, supaya tidak bertumpuk. */
const UCAP = 1500
/** Penutup satu langkah: gedungnya bertambah catnya, hasilnya, satu kalimat untuk diingat, lalu langkah berikutnya. */
export function Feierabend({ u, game, score, baru }: { u: Unit; game: LangkahId; score: number; baru: number }) {
  const s = get(), akhir = useMemo(() => slotsOf(u, s), []), nama = workOf(u).find(w => w.id === game)?.name ?? '', t = berikutnya(s, u)
  // Mulai dari keadaan sebelum langkah ini, lalu balok yang baru dicat berganti warna di depan mata
  const [slots, setSlots] = useState(() => { let n = baru; return n > 0 ? akhir.map(x => (x.b === 1 && n-- > 0 ? { ...x, b: 0 } : x)) : akhir })
  useEffect(() => { if (slots === akhir) return; const x = setTimeout(() => setSlots(akhir), 700); return () => clearTimeout(x) }, [])
  const ingat = useMemo(() => { const x = shuffle(u.satz)[0]; return { de: cap(x.orders[0].map(i => x.chunks[i].t).join(' ')) + x.end, id: x.id } }, [])
  return <Penutup u={u} slots={slots}>
    <div class="note"><h1>{nama} selesai</h1>
      <p>{baru > 0 ? `${baru} balok baru dicat. ` : ''}{game === 'kenal' ? `${u.words.length} kata sudah kamu kenal.${t.j === 'langkah' && t.id === 'artikel' ? ' Berikutnya, ingat warnanya.' : ''}` : game === 'schreiben' ? `Tulisanmu tersimpan. ${Math.round(score * u.schreiben.points.length)} dari ${u.schreiben.points.length} poin sudah ada.` : score >= 0.99 ? 'Semuanya tepat di percobaan pertama.' : `${Math.round(score * 100)}% tepat di percobaan pertama.`}</p></div>
    <div class="ptp-ingat"><small>Kalimat untuk diingat</small><p><b lang="de">{ingat.de}</b> <Say de={ingat.de} unit={u.id} otomatis={UCAP} /></p><span>{ingat.id}</span></div>
    <div class="ptp-aksi">{t.j === 'beres' ? <button class="btn" onClick={() => go(u.id)}>Kembali ke gedung</button>
      : <><button class="btn" onClick={() => go(t.j === 'tes' ? `${u.id}-tes` : `${u.id}-${t.id}`)}>{t.j === 'tes' ? 'Ambil tes gedung' : `Lanjut: ${t.name}`}</button><button class="btn alt" onClick={() => go(u.id)}>Kembali ke gedung</button></>}</div>
  </Penutup>
}
