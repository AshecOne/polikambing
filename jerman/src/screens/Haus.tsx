import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { LangkahId, Unit } from '../lib/types'
import { loadUnit, useLoad } from '../lib/content'
import { caraOf, KOKOH, kuatOf, sudahTutor, tandaiTutor, useSave, type Save } from '../lib/store'
import { bahanLompat, berikutnya, gedungKini, gedungTerbuka, GEDUNG, jalanTerbuka, kemajuan, langkahSelesai, langkahTerbuka, levelOf, lolos, NAMA_TES, nomorOf, siapTes } from '../lib/jalur'
import { jumlahSoal, SATU } from '../lib/lompat'
import { say, sfx } from '../lib/audio'
import { go } from '../lib/util'
import { KINDNAME } from '../lib/gender'
import { workOf } from '../games/meta'
import { terpotong } from '../games/ronde'
import { full } from '../games/Artikel'
import { Adegan } from '../kota3d/Adegan'
import { planOf } from '../buildings'
import { From, Gagal, Say } from '../ui/bits'
import { Back, Centang, Close, Gembok, Kanan, Lembar } from '../ui/icons'
import { Glyph } from '../ui/Glyph'
import { Kambing } from '../ui/Kambing'
import { LembarKunci, syaratLevel } from '../ui/Gerbang'
import { Tunjuk } from '../ui/Peraga'
import { slotsOf } from './Stadt'

/** Ukuran layar. lebar = dua kolom, batasnya sama dengan 860px di haus.css. */
export function useUkuran() {
  const baca = () => ({ w: innerWidth, lebar: innerWidth >= 860 }), [u, set] = useState(baca)
  useEffect(() => { const f = () => set(baca()); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  return u
}
/** Lebar panel kanan di desktop, sama dengan --panel di haus.css. */
const panel = (w: number) => Math.min(500, Math.max(400, w * 0.35))

export function Haus({ unit }: { unit: string }) {
  const s = useSave(), [u, err, ulangi] = useLoad(() => loadUnit(unit), unit), lv = levelOf(unit), LV = lv.toUpperCase()
  return <main class="haus" data-sky={lv}>
    <header class="hs-top"><button class="hs-balik" onClick={() => go(lv)} aria-label={`Kembali ke level ${LV}`}><Back />Level {LV}</button><b>Gedung {nomorOf(unit)} dari {GEDUNG}</b></header>
    {u ? <Isi key={unit} u={u} s={s} /> : <><div class="hs-adegan" /><section class="hs-panel kartu" aria-busy={!err}>{err && <Gagal apa="Gedung ini" ulang={ulangi} />}</section></>}
  </main>
}

/** Langkah yang ditawarkan terakhir kali tiap gedung dilihat. Berbeda dari yang sekarang = baru saja ada yang tuntas. */
const terakhir = new Map<string, string>()
type Keadaan = 'selesai' | 'kini' | 'buka' | 'kunci'
/** Satu-satunya tombol emas di layar ini. j = langkah tempat tombolnya berada, kosong bila tombolnya bukan milik sebuah langkah. */
interface Aksi { j?: LangkahId | 'tes'; label: string; nama?: string; ke: string }

/** Langkah berikutnya di sebuah gedung, atau jalan membukanya kalau masih terkunci. */
export function aksiOf(u: Unit, s: Save) {
  const lv = u.level, buka = gedungTerbuka(s, u.id), maju = kemajuan(s, u), kini = gedungKini(s, s.buka), level = jalanTerbuka(s, lv) ? null : syaratLevel(lv, s.buka)
  const gedungKe = (id: string) => (levelOf(id) === lv ? '' : `${levelOf(id).toUpperCase()}, `) + `gedung ${nomorOf(id)}`
  const t = berikutnya(s, u)
  const aksi: Aksi = !buka ? (level ? { label: level.tes, ke: level.ke } : { label: 'Tes untuk lompat ke sini', ke: `lompat-${u.id}` })
    : t.j === 'langkah' ? { j: t.id, label: terpotong(`${u.id}-${t.id}`) ? 'Lanjutkan' : maju.n ? 'Lanjut' : 'Mulai', nama: t.name, ke: `${u.id}-${t.id}` }
      : t.j === 'tes' ? { j: 'tes', label: terpotong(`${u.id}-tes`) ? 'Lanjutkan tes' : 'Mulai tes', ke: `${u.id}-tes` }
        : kini && kini !== u.id ? { label: `Lanjut ke ${gedungKe(kini)}`, ke: kini } : { label: `Kembali ke level ${lv.toUpperCase()}`, ke: lv }
  return { aksi, buka, level, kini, gedungKe }
}

function Isi({ u, s }: { u: Unit; s: Save }) {
  const { w, lebar } = useUkuran(), [pick, setPick] = useState<number | null>(null), [tanya, setTanya] = useState<{ nama: string; tes?: boolean } | null>(null), [senang, setSenang] = useState(0)
  const lv = u.level, lulus = lolos(s, u.id), done = s.done[u.id] ?? {}, maju = kemajuan(s, u), { aksi, buka, level, kini, gedungKe } = aksiOf(u, s), bahan = buka ? [] : bahanLompat(s, u.id)
  const slots = useMemo(() => slotsOf(u, s), [u, s.bricks]), kata = pick === null ? null : u.words[pick], b = kata ? s.bricks[`${u.id}/${kata.de}`] : undefined
  const gedung = useMemo(() => [{ id: u.id, nama: `${u.idn}, gedung ${u.n}. 16 balok, satu balok satu kata.`, plan: planOf(lv, u.n), slots, kunci: !buka, lolos: lulus }], [u, slots, buka, lulus])
  const ruang = useMemo(() => (lebar ? { atas: 64, kanan: panel(w) + 40, bawah: 176, kiri: 8 } : { atas: 52, bawah: 20 }), [w, lebar])
  const lihat = (i: number) => { setPick(i); say(full(u.words[i]), u.id) }

  const jalan = () => { sfx('tap'); if (aksi.j) tandaiTutor('belajar'); go(aksi.ke) }
  const gerbang = level ? { judul: level.judul, teks: level.teks, balik: level.kembali } : { judul: 'Gedung ini masih terkunci', teks: `Sudah bisa ${bahan.length > 1 ? `${bahan.length} gedung` : 'gedung'} sebelum ini? Buktikan dengan ${jumlahSoal(bahan.length)} soal.`, balik: kini ? `Kembali ke ${gedungKe(kini)}` : `Kembali ke ${s.buka.toUpperCase()}` }
  const pulang = () => { sfx('tap'); go(level ? s.buka : kini ?? s.buka) }

  // Baru ada yang tuntas: langkah berikutnya langsung terlihat dan kambingnya melompat. Di desktop panelnya selalu digulir ke langkah yang sekarang.
  const pn = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const dulu = terakhir.get(u.id), maju = buka && !!dulu && dulu !== aksi.ke, p = pn.current!, k = p.querySelector<HTMLElement>('.hs-kini'); terakhir.set(u.id, aksi.ke)
    if (k && lebar) { const a = p.getBoundingClientRect(), c = k.getBoundingClientRect(); if (c.bottom > a.bottom - 20) p.scrollTop += c.top - a.top - a.height * 0.36 }
    if (!maju) return
    if (k && !lebar) k.scrollIntoView({ block: 'center' })
    const t = setTimeout(() => setSenang(1), 450); return () => clearTimeout(t)
  }, [])

  const keadaan = (g: LangkahId): Keadaan => (!buka ? 'kunci' : aksi.j === g ? 'kini' : langkahSelesai(s, u.id, g) ? 'selesai' : langkahTerbuka(s, u, g) ? 'buka' : 'kunci')
  const keadaanTes: Keadaan = !buka ? 'kunci' : aksi.j === 'tes' ? 'kini' : lulus ? 'selesai' : siapTes(s, u) ? 'buka' : 'kunci'
  const langkah = workOf(u).filter(x => x.id !== 'schreiben'), tulis = workOf(u).find(x => x.id === 'schreiben')

  const tunjuk = aksi.j && !sudahTutor('belajar') ? <Tunjuk /> : null
  const baris = (g: LangkahId | 'tes', name: string, fn: string, st: Keadaan, ikon: ComponentChildren) => {
    const v = g === 'tes' || g === 'kenal' || g === 'regel' ? undefined : done[g], isi = <>{ikon}<span><b>{name}</b><small>{fn}</small></span><em>{st === 'kunci' ? <Gembok /> : st === 'kini' ? !lebar && <Kambing lebar={38} senang={!!senang} /> : terpotong(`${u.id}-${g}`) ? 'Lanjutkan' : st === 'selesai' ? <><Centang /><span class="sr">selesai</span>{v !== undefined && `${Math.round(v * 100)}%`}</> : <Kanan />}</em></>
    return <li key={g} class={`hs-${st}`} aria-current={st === 'kini' ? 'step' : undefined}>
      {st === 'kini' && lebar ? <><div class="hs-isi" onClick={jalan}>{isi}</div><div class="hs-mulai"><Kambing lebar={46} senang={!!senang} /><button class="btn" onClick={jalan} aria-label={`${aksi.label}: ${name}`}>{aksi.label}{tunjuk}</button></div></>
        : <button class="hs-isi" aria-haspopup={st === 'kunci' ? 'dialog' : undefined} onClick={() => { sfx('tap'); if (st === 'kunci') setTanya({ nama: name, tes: g === 'tes' || g === 'schreiben' }); else { tandaiTutor('belajar'); go(`${u.id}-${g}`) } }}>{isi}</button>}
    </li>
  }

  return <>
    <div class="hs-adegan"><Adegan sky={lv} gedung={gedung} pilih={0} jarak="dekat" balok={pick} onBalok={lihat} ruang={ruang} senang={senang} /></div>
    <section class="hs-panel kartu" ref={pn}>
      <div class="hs-judul">{!lebar && <button class="hs-16" onClick={() => { sfx('tap'); go(`${u.id}-kata`) }}><span aria-hidden="true">{slots.map((x, i) => <i key={i} class={x.b ? `k-${x.k}` : ''} />)}</span>16 kata</button>}<h1>{u.idn}</h1><p class="hs-de" lang="de">{u.de}</p><p>{u.goal}</p></div>
      {!buka ? <div class="hs-gerbang"><h2><Gembok /> {gerbang.judul}</h2><p>{gerbang.teks}</p>
        {lebar && <div class="hs-mulai"><Kambing lebar={46} /><button class="btn" onClick={jalan}>{aksi.label}</button></div>}
        <button class="btn alt" onClick={pulang}>{gerbang.balik}</button></div>
        : <div class="hs-maju"><i aria-hidden="true"><b style={{ width: `${(maju.n / maju.dari) * 100}%` }} /></i><p>{lulus && <><Centang />Gedung ini lolos. </>}{maju.n} dari {maju.dari} langkah selesai</p>
          {lebar && !aksi.j && <div class="hs-mulai"><Kambing lebar={46} /><button class="btn" onClick={jalan}>{aksi.label}</button></div>}</div>}
      <ol class="works" aria-label="Langkah di gedung ini">
        {langkah.map(x => baris(x.id, x.name, x.fn, keadaan(x.id), <Glyph g={x.id} on={langkahSelesai(s, u.id, x.id)} />))}
        {baris('tes', NAMA_TES, lulus ? (s.lolos[u.id] === 2 ? 'Sudah dilewati lewat tes lain' : 'Lulus, boleh diulang kapan saja') : u.id === 'c2-8' ? `${SATU} soal, tes gedung yang terakhir` : `${SATU} soal untuk membuka ${u.n < GEDUNG ? 'gedung' : 'level'} berikutnya`, keadaanTes, <span class={`hs-tes${lulus ? ' on' : ''}`}><Lembar /></span>)}
      </ol>
      {tulis && <><h2 class="hs-sub">Tambahan</h2><ul class="works">{baris('schreiben', tulis.name, 'Tidak wajib untuk tes gedung', keadaan('schreiben'), <Glyph g="schreiben" on={langkahSelesai(s, u.id, 'schreiben')} />)}</ul></>}
      {lebar && <details class="hs-kata" open><summary><span><b>16 kata di gedung ini</b><small>Ketuk untuk mendengar dan melihat artinya</small></span><Kanan /></summary>
        <ol class="names">{u.words.map((x, i) => <li key={x.de}><button lang="de" aria-label={slots[i].label} aria-pressed={pick === i} class={slots[i].b ? `k-${x.k}` : ''} onClick={() => lihat(i)}>{full(x)}</button></li>)}</ol></details>}
    </section>
    <div class="hs-kaki">
      <aside class={`card${kata ? ' kartu' : ''}`} aria-live="polite">{kata ? <>
        <div class="hs-kt"><h2 lang="de" class={`t-${kata.k}`}>{full(kata)}</h2><Say key={kata.de} de={full(kata)} unit={u.id} /><button class="icon" aria-label="Tutup kartu kata" onClick={() => setPick(null)}><Close /></button></div>
        <p><b>{kata.id}</b></p>
        <p class="meta">{KINDNAME[kata.k]}{kata.pl && kata.pl !== '—' && kata.pl !== '-' ? <>, jamak <span lang="de">die {kata.pl}</span></> : ''} · {kuatOf(b)}{b?.b === KOKOH - 1 && caraOf(b).length < 2 ? ', tinggal diingat dengan cara lain' : ''}</p>
        {kata.note && <p class="meta">{kata.note}</p>}<From src={kata.src} /></> : lebar && <p class="hs-ajak">Ketuk balok mana pun untuk mendengar katanya</p>}</aside>
      {!lebar && <div class="hs-bar"><Kambing lebar={44} /><button class="btn" onClick={jalan}>{aksi.label}{aksi.nama && `: ${aksi.nama}`}{tunjuk}</button></div>}
    </div>
    {tanya && (buka ? <LembarKunci judul={tanya.nama} teks={tanya.tes ? `Terbuka setelah semua langkah selesai. Sekarang giliran “${aksi.nama}”.` : `Terbuka setelah “${aksi.nama}” selesai.`} tutup={() => setTanya(null)}>
      <button class="btn penuh" onClick={jalan}>Buka {aksi.nama}</button><button class="btn alt penuh" onClick={() => setTanya(null)}>Tutup</button></LembarKunci>
      : <LembarKunci judul={gerbang.judul} teks={gerbang.teks} tutup={() => setTanya(null)}><button class="btn penuh" onClick={jalan}>{aksi.label}</button><button class="btn alt penuh" onClick={pulang}>{gerbang.balik}</button></LembarKunci>)}
  </>
}
