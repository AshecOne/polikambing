import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Slot } from '../ui/Building'
import { amt, planOf } from '../buildings'
import { Adegan, type Bangunan } from '../kota3d/Adegan'
import { loadIndex, useLoad, type Brief } from '../lib/content'
import { berikutnya, GEDUNG, gedungKini, gedungTerbuka, idOf, jalanTerbuka, kemajuan, lolos, masihBaru, nomorOf, urut } from '../lib/jalur'
import { get, kuatOf, LULUS, patch, sudahTutor, tandaiTutor, useSave, type Save } from '../lib/store'
import { ambil } from '../lib/sesi'
import { LEVELS, type Level } from '../lib/types'
import { go } from '../lib/util'
import { sfx } from '../lib/audio'
import { terpotong } from '../games/ronde'
import { full } from '../games/Artikel'
import { Gagal } from '../ui/bits'
import { Centang, Gembok, Kanan, Kiri } from '../ui/icons'
import { syaratLevel } from '../ui/Gerbang'
import { Kepala } from '../ui/Kepala'
import { Tunjuk } from '../ui/Peraga'
import { PilihLevel } from '../ui/PilihLevel'
import { Awal, useRuang } from './Awal'

export const slotsOf = (u: Brief, s: Save): Slot[] => u.words.map(w => { const b = s.bricks[`${u.id}/${w.de}`]; return { k: w.k, b: b?.b ?? 0, due: !!b && b.due <= Date.now(), label: `${full(w)}, ${w.id}, ${kuatOf(b)}` } })

/** Satu hal yang sebaiknya dikerjakan sekarang di sebuah gedung: alamatnya dan tulisan tombolnya. */
export function tujuanOf(s: Save, u: Brief): { ke: string; label: string; langkah?: string } {
  const t = berikutnya(s, u)
  if (t.j === 'tes') return { ke: `${u.id}-tes`, label: 'Tes gedung ini' }
  if (t.j === 'beres') return { ke: u.id, label: 'Lihat isinya' }
  const ke = `${u.id}-${t.id}`; return kemajuan(s, u).n || terpotong(ke) ? { ke, label: `Lanjut: ${t.name}`, langkah: t.name } : { ke, label: 'Mulai' }
}
/** Beranda. Yang belum menjawab "sudah pernah belajar?" ditanya dulu, lewat alamat mana pun ia masuk. tes = gedung tesnya yang dipilih. */
export function Stadt({ level, tes }: { level?: Level; tes?: boolean }) {
  const [baru] = useState(() => !tes && masihBaru(get()))
  const s = get(); return baru ? <Awal /> : <Jalan lv={level ?? (jalanTerbuka(s, s.level) ? s.level : s.buka)} tes={tes} />
}

/** Gedung yang pertama diperlihatkan: yang terakhir dikerjakan kalau belum lolos, lalu yang sedang dibuka, lalu tes levelnya. */
function pertama(lv: Level): number {
  const s = get(), a = s.last && /-[1-8]$/.test(s.last) && s.last.startsWith(lv) && !lolos(s, s.last) ? s.last : gedungKini(s, lv)
  return a ? nomorOf(a) - 1 : jalanTerbuka(s, lv) ? GEDUNG : 0
}
/** Tulisan tombolnya, yang dikerjakannya, dan nama lengkapnya untuk pembaca layar bila tulisannya dipendekkan. */
type Aksi = [string, () => void, string?]

function Jalan({ lv, tes }: { lv: Level; tes?: boolean }) {
  const s = useSave(), [ix, err, ulangi] = useLoad(loadIndex, 0), [akar, ruang] = useRuang('.lvl', '.now')
  const [{ i, arah }, setPilih] = useState(() => ({ i: tes ? GEDUNG : pertama(lv), arah: '' })), judul = useRef<HTMLHeadingElement>(null), fokus = useRef(false)
  // Level terkunci hanya dilihat sebentar: yang diingat sebagai tempat belajar selalu yang terbuka
  useEffect(() => { if (lv !== s.level && jalanTerbuka(s, lv)) patch(d => { d.level = lv }) }, [lv])
  useEffect(() => { if (fokus.current) { fokus.current = false; judul.current?.focus({ preventScroll: true }) } }, [i])
  const L = lv.toUpperCase(), terbuka = jalanTerbuka(s, lv), kini = gedungKini(s, lv), nilai = s.exam[lv]?.score, lulus = (nilai ?? 0) >= LULUS, naik = LEVELS[urut(lv) + 1]
  const gedung = useMemo<Bangunan[]>(() => [
    ...Array.from({ length: GEDUNG }, (_, n): Bangunan => { const id = idOf(lv, n + 1), u = ix?.find(x => x.id === id); return { id, nama: `Gedung ${n + 1}${u ? ', ' + u.idn : ''}`, plan: planOf(lv, n + 1), slots: u && slotsOf(u, s), tanda: `${n + 1}`, kunci: !gedungTerbuka(s, id), lolos: lolos(s, id), lit: lulus } }),
    { id: `tes-${lv}`, nama: `Tes level ${L}`, plan: amt, dark: true, tanda: 'Tes', kunci: !terbuka, lolos: lulus, lit: lulus },
  ], [lv, ix, s])
  const geser = (n: number, dariPanel = false) => { if (n === i || n < 0 || n > GEDUNG) return; fokus.current = dariPanel; setPilih({ i: n, arah: n > i ? 'maju' : 'mundur' }) }
  const pindah = (n: number) => { sfx('tap'); geser(n) }, keGedung = (id: string) => () => { sfx('tap'); geser(nomorOf(id) - 1, true) }

  const id = i < GEDUNG ? idOf(lv, i + 1) : null, u = ix?.find(x => x.id === id), sudah = !!id && lolos(s, id), boleh = id ? gedungTerbuka(s, id) : terbuka
  /** Isi panel menurut keadaan gedungnya: keterangan, satu tombol emas, dan satu pilihan lain. */
  const isi = (): { ket: ComponentChildren; utama: Aksi; kedua?: Aksi } => {
    if (!boleh && !terbuka) { const x = syaratLevel(lv, s.buka); return { ket: <p><b>{x.judul}.</b> {x.teks}</p>, utama: [x.tes, () => go(x.ke)], kedua: ['Kembali', () => go(s.buka), x.kembali] } }
    if (!id) {
      const sela = !!ambil(`tes-${lv}`), balik: Aksi | undefined = kini ? ['Kembali', keGedung(kini), `Kembali ke gedung ${nomorOf(kini)}`] : undefined, bagian = 'Contoh ujian: membaca, mendengar, tata bahasa, menulis, dan berbicara.'
      if (sela) return { ket: <p>Tesnya belum selesai. Jawaban dan sisa waktumu masih tersimpan.</p>, utama: ['Lanjutkan tes', () => go(`tes-${lv}`)], kedua: balik }
      if (lulus) return { ket: <><p>{bagian}</p><p class="ttd"><Centang />Lulus dengan nilai {Math.round(nilai! * 100)} dari 100</p></>, utama: naik ? [`Lanjut ke ${naik.toUpperCase()}`, () => go(naik)] : ['Ulang kata', () => go('ulang')], kedua: ['Ulangi tes', () => go(`tes-${lv}`)] }
      return { ket: <p>{bagian} Lulus mulai dari nilai 60{naik && lv === s.buka ? `, dan ${naik.toUpperCase()} langsung terbuka` : ''}.{nilai !== undefined && ` Nilai terbaikmu ${Math.round(nilai * 100)}.`}</p>, utama: ['Buka tesnya', () => go(`tes-${lv}`)], kedua: balik }
    }
    const lihat = () => go(id)
    if (!boleh) { const k = ix?.find(x => x.id === kini); return { ket: <p><b>Masih terkunci.</b> Selesaikan {k ? <b>{k.idn}</b> : 'gedung sebelumnya'} dulu, atau buktikan kamu sudah bisa.</p>, utama: ['Ambil tesnya', () => go(`lompat-${id}`), 'Ambil tes untuk lompat ke sini'], kedua: kini ? ['Kembali', keGedung(kini), `Kembali ke gedung ${nomorOf(kini)}`] : undefined } }
    if (sudah) return { ket: <><p>{u!.goal}</p><p class="ttd"><Centang />{s.lolos[id] === 1 ? 'Selesai, tes gedungnya lulus' : 'Dilewati, karena kamu lulus tesnya'}</p></>, kedua: ['Buka lagi', lihat],
      utama: kini ? ['Ke gedung berikutnya', keGedung(kini)] : naik ? [`Lanjut ke ${naik.toUpperCase()}`, () => go(naik)] : [`Tes level ${L}`, () => { sfx('tap'); geser(GEDUNG, true) }] }
    const { n, dari } = kemajuan(s, u!), t = tujuanOf(s, u!)
    return { ket: <><p>{u!.goal}</p><div class="jl-maju"><span>{n < dari ? `${n} dari ${dari} langkah` : 'Semua langkah selesai, tinggal tesnya'}{t.langkah && <em>Berikutnya: {t.langkah}</em>}</span><i aria-hidden="true"><b style={`width:${(n / dari) * 100}%`} /></i></div></>, utama: t.langkah ? ['Lanjut', () => go(t.ke), t.label] : [t.label, () => go(t.ke)], kedua: ['Lihat isinya', lihat] }
  }
  const p = id && !u ? null : isi(), nama = gedung[i].nama, tunjuk = !!id && boleh && !sudah && !sudahTutor('belajar')

  return <main class="stadt ber-nav" data-sky={lv} ref={akar} style={`--kiri:${ruang.kiri}px`}>
    <Kepala kini="belajar" />
    <div class="lvl"><PilihLevel kini={lv} pilih={l => go(l)} semua={() => go('kota')} /></div>
    <section class="street" aria-label={`Gedung level ${L}`}>
      <Adegan sky={lv} gedung={gedung} pilih={i} ganti={geser} masuk={n => { if (n < GEDUNG || terbuka) go(gedung[n].id) }} ruang={ruang} />
      {i > 0 && <button class="pnh kiri" aria-label="Gedung sebelumnya" onClick={() => pindah(i - 1)}><Kiri /></button>}
      {i < GEDUNG && <button class="pnh kanan" aria-label={i === GEDUNG - 1 ? 'Ke tes level' : 'Gedung berikutnya'} onClick={() => pindah(i + 1)}><Kanan /></button>}
    </section>
    <section class="now kartu" aria-label="Gedung yang dipilih">
      <p class="sr" role="status">{nama}{!boleh ? ', terkunci' : sudah ? ', selesai' : ''}</p>
      <div class={`jl-isi ${arah}`} key={i}>
        <div class="jl-atas"><span>{id ? `Gedung ${i + 1} dari ${GEDUNG}` : `Sesudah ${GEDUNG} gedung`}</span>{!boleh ? <em><span aria-hidden="true"><Gembok /></span>Terkunci</em> : sudah || (!id && lulus) ? <em class="ya"><Centang />{id ? 'Selesai' : 'Lulus'}</em> : null}<span class="ttk" aria-hidden="true">{gedung.map((g, n) => <i key={g.id} class={n === i ? 'on' : ''} />)}</span></div>
        {p ? <><h1 ref={judul} tabIndex={-1}>{u?.idn ?? `Tes level ${L}`}</h1>{u && <p class="jl-de" lang="de">{u.de}</p>}
          {id && !boleh && <p class="lbr">{u!.goal}</p>}{p.ket}
          {id && !boleh && <a class="quiet" href={'#' + id}>Lihat isinya</a>}
          <div class="jl-aksi"><button class="btn" onClick={() => { tandaiTutor('belajar'); p.utama[1]() }} aria-label={p.utama[2]}>{p.utama[0]}{tunjuk && <Tunjuk />}</button>{p.kedua && <button class="btn alt" onClick={p.kedua[1]} aria-label={p.kedua[2]}>{p.kedua[0]}</button>}</div></>
          : err ? <Gagal ulang={ulangi} /> : <p class="sr">Memuat</p>}
      </div>
    </section>
  </main>
}
