import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Kind, Level, Unit, Word } from '../lib/types'
import { loadUnit, useLoad } from '../lib/content'
import { finish, sudahTutor, tandaiTutor } from '../lib/store'
import { ambil, buang, simpan } from '../lib/sesi'
import { useKembali } from '../lib/kembali'
import { preloadAudio, say, sfx } from '../lib/audio'
import { hint } from '../lib/gender'
import { shuffle } from '../lib/util'
import { WORK } from '../games/meta'
import { full } from '../games/Artikel'
import { Meja } from '../games/Round'
import { Gagal, Piece, Say } from '../ui/bits'
import { Kambing, TutorCtx } from '../ui/Kambing'
import { Centang, Kiri, Maju } from '../ui/icons'
import { bahasKata, TombolTanya } from '../ui/Tanya'
import { Feierabend } from './Feierabend'

/* Pelajaran pertama tiap gedung, bukan ujian: 16 kata dikenalkan empat-empat, lalu dicek sebentar. Baloknya belum dicat di sini; catnya didapat di langkah "der, die, das". */
const PER = 4, langkah = WORK.find(w => w.id === 'kenal')!
/** i = 0 sampai 3: kartu kata di kelompok ini; 4: ceknya. lulus = kelompok yang sudah dicek. antre = nomor kata yang masih akan ditanyakan. */
interface Posisi { kel: number; i: number; lulus: number; antre: number[] }
const AWAL: Posisi = { kel: 0, i: 0, lulus: 0, antre: [] }
const sah = (p: Posisi | null, n: number) => !!p && p.kel >= 0 && p.kel * PER < n && p.i >= 0 && p.i <= PER && Array.isArray(p.antre) && (p.i < PER || p.antre.length > 0) && p.antre.every(x => x >= 0 && x < n)

/** Perkiraan lebar tulisan balok besar dalam em, supaya kata terpanjang pun muat sebaris. Dipakai .kn-kata di kenal.css. */
export const muat = (t: string) => `--e:${(t.length * (t.length > 14 ? 0.54 : 0.68)).toFixed(2)}`
export const panjang = (t: string) => (t.length > 14 ? ' panjang' : '')

export function Kenal({ unit }: { unit: string }) {
  const [u, err, ulangi] = useLoad(() => loadUnit(unit), unit)
  useEffect(() => preloadAudio(unit), [unit])
  return u ? <Isi u={u} /> : <Meja sky={unit.slice(0, 2) as Level} title={langkah.name} back={unit}><div class="ask">{err && <Gagal apa="Katanya" ulang={ulangi} />}</div></Meja>
}

function Isi({ u }: { u: Unit }) {
  const id = `${u.id}-kenal`, W = u.words, [awal] = useState(() => { const p = ambil<Posisi>(id); return sah(p, W.length) ? p : null })
  const [p, setP] = useState<Posisi>(awal ?? AWAL), [gerak, setGerak] = useState(false), [no, setNo] = useState(0), [selesai, setSelesai] = useState(false), [warna, setWarna] = useState<'' | 'awal' | 'lagi'>(() => (sudahTutor('warna') ? '' : 'awal')), isi = useRef<HTMLDivElement>(null)
  useKembali(warna === 'lagi' ? () => setWarna('') : null)
  const kelompok = useMemo(() => W.slice(p.kel * PER, (p.kel + 1) * PER), [W, p.kel]), cek = p.i >= kelompok.length, kata = W[cek ? p.antre[0] : p.kel * PER + p.i]
  const ke = (x: Posisi) => { simpan(id, { ...x }); setGerak(true); setNo(no + 1); setP(x) }
  const maju = () => {
    if (p.i < kelompok.length - 1) return ke({ ...p, i: p.i + 1 })
    if (p.kel < p.lulus) return ke({ ...p, kel: p.kel + 1, i: 0 })
    ke({ ...p, i: PER, antre: shuffle(kelompok.map((_, i) => p.kel * PER + i)) })
  }
  const mundur = () => ke(p.i ? { ...p, i: p.i - 1 } : { ...p, kel: p.kel - 1, i: PER - 1 }), bisaMundur = !cek && p.kel + p.i > 0
  /** Yang tadi meleset ditanya sekali lagi di akhir cek ini. */
  const beres = (langsung: boolean) => {
    const sisa = langsung ? p.antre.slice(1) : [...p.antre.slice(1), p.antre[0]]
    if (sisa.length) return ke({ ...p, antre: sisa })
    if ((p.kel + 1) * PER < W.length) return ke({ kel: p.kel + 1, i: 0, lulus: Math.max(p.lulus, p.kel + 1), antre: [] })
    buang(id); finish(u.id, 'kenal', 1); sfx('win'); setSelesai(true)
  }
  // Panah kiri dan kanan di papan ketik; Enter sudah dipegang tombol emasnya
  const tombol = useRef({ maju, mundur }); tombol.current = { maju, mundur }
  useEffect(() => {
    if (cek || warna || selesai) return
    const f = (e: KeyboardEvent) => { if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return; if (e.key === 'ArrowRight') tombol.current.maju(); if (e.key === 'ArrowLeft' && bisaMundur) tombol.current.mundur() }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  }, [cek, warna, selesai, bisaMundur])
  useEffect(() => { if (!warna && gerak && document.activeElement === document.body) isi.current?.focus({ preventScroll: true }) }, [no, warna])

  if (selesai) return <Feierabend u={u} game="kenal" score={1} baru={0} />
  const meja = { sky: u.level, title: langkah.name, back: u.id }
  if (warna) return <Meja {...meja} sub="Sebelum mulai"><Warna label={warna === 'awal' ? 'Mulai' : 'Lanjut'} mulai={() => { tandaiTutor('warna'); setWarna('') }} /></Meja>
  const sudah = p.kel * PER + Math.min(p.i, kelompok.length)
  return <TutorCtx.Provider value={() => setWarna('lagi')}><Meja {...meja} sub={cek ? 'Cek sebentar' : undefined} left={W.length - sudah + +cek} total={W.length} ulang={awal && !gerak ? () => { buang(id); setP(AWAL); setGerak(true); setNo(no + 1) } : undefined}>
    <div class="kn" ref={isi} tabIndex={-1} role="group" aria-label={cek ? 'Cek sebentar' : `Kata ${sudah + 1}`}>
      {cek ? <Cek key={no} w={kata} kelompok={kelompok} unit={u.id} beres={beres} /> : <><Kartu key={kata.de} w={kata} unit={u.id} />
        <footer class="kn-kaki">{bisaMundur && <button class="btn alt kn-balik" aria-label="Kata sebelumnya" onClick={mundur}><Kiri /></button>}<TombolTanya kelas="btn alt kn-balik" level={u.level} bahas={bahasKata(kata)} /><button class="btn" onClick={maju}>{p.i === kelompok.length - 1 && p.kel >= p.lulus ? `Cek ${kelompok.length} kata ini` : 'Lanjut'}<Maju /></button></footer></>}
    </div>
  </Meja></TutorCtx.Provider>
}

/** Arti warna sebuah kata, dalam kalimat biasa. */
const WARNA: Record<Kind, [warna: string, jenis: string]> = { m: ['Biru', 'der'], f: ['Merah', 'die'], n: ['Hijau', 'das'], p: ['Ungu', 'jamak, selalu die'], v: ['Hitam', 'kata kerja'], x: ['Cokelat', 'kata lain'] }

/** Satu kata, satu kartu: baloknya sudah berwarna, langsung terdengar, artinya besar. */
function Kartu({ w, unit }: { w: Word; unit: string }) {
  const t = full(w), tip = hint(w.de, w.k), jamak = w.k !== 'p' && w.pl && w.pl.length > 1 ? `die ${w.pl}` : ''
  useEffect(() => { void say(t, unit) }, [])
  return <article class="kartu kn-kartu">
    <div class="kn-kata" style={muat(t)}><div class={`drop${panjang(t)}`}><Piece big paint k={w.k} label={`Dengarkan: ${t}`} onClick={() => void say(t, unit)}>{t}</Piece></div><p class="kn-warna">{WARNA[w.k][0]} = {WARNA[w.k][1]}</p></div>
    <div class="kn-arti"><h1>{w.id}</h1><p class="kn-dengar"><Say de={t} unit={unit} /><span lang="de">{t}</span></p>
      {jamak ? <p class="kn-dengar"><Say de={jamak} unit={unit} /><span>jamak: <b lang="de">{jamak}</b></span></p> : w.pl === '—' && <p>Tidak punya bentuk jamak.</p>}
      {w.note && <p>{w.note}</p>}{tip && <p class="kn-tip"><Kambing lebar={38} /><span>{tip}</span></p>}</div>
  </article>
}

/** Cek ringan: baca dan dengar, lalu pilih artinya. Salah boleh langsung dicoba lagi, tanpa nilai. */
function Cek({ w, kelompok, unit, beres }: { w: Word; kelompok: Word[]; unit: string; beres: (langsung: boolean) => void }) {
  const t = full(w), opsi = useMemo(() => shuffle(kelompok.map(x => x.id)), []), [salah, setSalah] = useState<string[]>([]), [ok, setOk] = useState(false), lanjut = useRef<HTMLButtonElement>(null)
  useEffect(() => { void say(t, unit) }, [])
  // Tepat di percobaan pertama: langsung ke kata berikutnya. Kalau tadi meleset, pemain membaca jawabannya dulu.
  useEffect(() => { if (!ok) return; if (salah.length) { lanjut.current?.focus({ preventScroll: true }); return } const x = setTimeout(() => beres(true), 950); return () => clearTimeout(x) }, [ok])
  const pilih = (o: string) => { if (o === w.id) { sfx('fit'); setOk(true) } else { sfx('miss'); setSalah([...salah, o]) } if (o !== w.id || salah.length) void say(t, unit) }
  return <>
    <div class="kn-tanya" style={muat(t)}><div class={panjang(t)}><Piece big paint k={w.k} label={`Dengarkan: ${t}`} onClick={() => void say(t, unit)}>{t}</Piece></div><p>Apa artinya?</p></div>
    <div class="picks kn-pilih">{opsi.map(o => <button key={o} class={`pick${ok && o === w.id ? ' kn-tepat' : ''}`} disabled={salah.includes(o) || (ok && o !== w.id)} aria-pressed={ok && o === w.id ? true : undefined} onClick={() => !ok && pilih(o)}>{o}{ok && o === w.id && <Centang />}</button>)}</div>
    <footer class="kn-kaki" aria-live="polite"><Kambing lebar={48} senang={ok} /><p>{!ok ? (salah.length ? 'Bukan itu. Coba yang lain.' : 'Pilih artinya. Salah juga tidak apa-apa.') : salah.length ? <><b lang="de">{t}</b> artinya {w.id}. Nanti ditanya sekali lagi.</> : 'Betul!'}</p>{ok && !!salah.length && <button class="btn" ref={lanjut} onClick={() => beres(false)}>Lanjut</button>}</footer>
  </>
}

const CONTOH: { k: Kind; de: string; id: string }[] = [{ k: 'm', de: 'der Name', id: 'nama' }, { k: 'f', de: 'die Frau', id: 'perempuan' }, { k: 'n', de: 'das Kind', id: 'anak' }]
/** Sekali saja, sebelum kata pertama: mengapa baloknya berwarna. */
function Warna({ mulai, label }: { mulai: () => void; label: string }) {
  useEffect(() => { preloadAudio('a1-1'); const t = CONTOH.map((_, i) => setTimeout(() => sfx('fit'), 620 + i * 450)); return () => t.forEach(clearTimeout) }, [])
  return <div class="kn">
    <div class="kn-buka"><div class="kn-bicara"><Kambing lebar={104} /><div class="kartu"><h1>Setiap kata benda Jerman punya salah satu dari tiga artikel</h1><p>Artikel dihafal bersama katanya. Warna baloknya membantumu mengingat.</p></div></div>
      <ul class="kn-tiga">{CONTOH.map((c, i) => <li key={c.k} class="kartu" style={`--i:${i}`}><Piece big paint k={c.k} label={`Dengarkan: ${c.de}`} onClick={() => void say(c.de, 'a1-1')}>{c.de}</Piece><p><b>{WARNA[c.k][0]} = {WARNA[c.k][1]}</b><span>{c.id}</span></p></li>)}</ul>
      <p class="kn-lain">Ketuk baloknya untuk mendengar. Kata kerja hitam, kata lain cokelat.</p></div>
    <footer class="kn-kaki"><button class="btn" onClick={mulai}>{label}<Maju /></button></footer>
  </div>
}
