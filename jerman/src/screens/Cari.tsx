import { useEffect, useMemo, useState } from 'preact/hooks'
import { LEVELS, type Chunk, type EndItem, type HoerItem, type Level, type SatzItem, type Unit, type Word } from '../lib/types'
import { loadUnit, useLoad } from '../lib/content'
import { bukaJalan, gedungKini, masihBaru, nomorOf, urut } from '../lib/jalur'
import { get, patch } from '../lib/store'
import { ambil, buang, sidik, simpan } from '../lib/sesi'
import { isNoun } from '../lib/gender'
import { hush, sfx } from '../lib/audio'
import { go, norm, shuffle } from '../lib/util'
import { full } from '../games/Artikel'
import { Meja } from '../games/Round'
import { dengarBalok, RailBoard, urutanBenar } from '../games/Rail'
import { Gagal, Say } from '../ui/bits'
import { Gembok, Kanan } from '../ui/icons'
import { Kambing } from '../ui/Kambing'
import { mulaiNol } from './Awal'

/* Tes penempatan. Tiap level diuji dengan susunan yang persis sama, satu soal dari tiap gedung: dua kosakata, dua bentuk kata,
   dua urutan kalimat, dua mendengar. Berhenti di level pertama yang mulai banyak salah. */
export const SOAL = 8, GUGUR = 4   // salah keempat = level ini belum lolos
export type Jenis = 'kata' | 'bentuk' | 'susun' | 'dengar'
const POLA: Jenis[] = ['kata', 'bentuk', 'susun', 'dengar', 'kata', 'bentuk', 'susun', 'dengar']
export type Soal = { unit: string } & ({ j: 'kata'; item: Word; opsi: string[] } | { j: 'bentuk'; item: EndItem } | { j: 'susun'; item: SatzItem } | { j: 'dengar'; item: HoerItem })
export type Hasil = Partial<Record<Level, { ok: number; n: number; lolos: boolean }>>
interface Posisi { lv: Level; benih: number; i: number; ok: number; sunyi: boolean; hasil: Hasil }

/** Acak yang bisa diulang, supaya tes yang terpotong kembali ke soal yang sama. */
function acakan(benih: number) { let s = benih >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function susunSoal(us: Unit[], lv: Level, benih: number, sunyi: boolean): Soal[] {
  const r = acakan(benih ^ parseInt(sidik(lv), 36)), kocok = <T,>(a: readonly T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
  const kata = us.flatMap(u => u.words)
  return kocok(us).slice(0, SOAL).map((u, n): Soal => {
    const j = sunyi && POLA[n] === 'dengar' ? 'bentuk' : POLA[n], unit = u.id, satu = <T,>(a: T[], cocok: (x: T) => boolean) => { const b = kocok(a); return b.find(cocok) ?? b[0] }
    if (j === 'bentuk') return { j, unit, item: satu(u.endung, x => x.slots.length === 1 && x.slots[0].opts.length > 2) }
    if (j === 'susun') return { j, unit, item: satu(u.satz, x => x.chunks.length > 3 && x.chunks.length < 7) }
    if (j === 'dengar') return { j, unit, item: satu(u.hoeren, x => x.de.split(' ').length > 3 && x.de.split(' ').length < 9) }
    const item = satu(u.words, w => w.k !== 'x'), arti = (t: string): string[] => t.toLowerCase().match(/\p{L}{3,}/gu) ?? [], lain = kocok(kata.filter(w => isNoun(w.k) === isNoun(item.k) && !arti(w.id).some(x => arti(item.id).includes(x)))).slice(0, 3).map(w => w.id)
    return { j: 'kata', unit, item, opsi: kocok([item.id, ...lain]) }
  })
}
/** Level berikutnya yang perlu diuji, atau null bila sudah cukup. Naik selama lolos, turun selama belum. */
export function berikut(h: Hasil, lv: Level): Level | null {
  const i = LEVELS.indexOf(lv), l = LEVELS[h[lv]?.lolos ? i + 1 : i - 1]
  return !l || h[l] ? null : l
}
/** Level terendah yang belum lolos; semua lolos = C2. */
export const saran = (h: Hasil): Level => LEVELS.find(l => h[l] && !h[l]!.lolos) ?? 'c2'

export function Cari() {
  const [p, setP] = useState<Posisi | null>(() => ambil<Posisi>('cari')), [lanjutan, setLanjutan] = useState(() => !!ambil('cari')), [akhir, setAkhir] = useState<{ hasil: Hasil; dulu: Level } | null>(null)
  // Yang belum pernah menjawab pertanyaan pertama kembali ke sana, bukan ke beranda
  const [pulang] = useState(() => (masihBaru(get()) ? '' : 'tes')), [lv0] = useState(() => get().level)
  const [us, err, ulangi] = useLoad(() => (p ? Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(n => loadUnit(`${p.lv}-${n}`))) : Promise.resolve([] as Unit[])), p?.lv)
  const soal = useMemo(() => (p && us?.length && us[0].level === p.lv ? susunSoal(us, p.lv, p.benih, p.sunyi) : null), [us, p?.lv, p?.sunyi, p?.benih])
  const mulai = (lv: Level) => { sfx('tap'); setP({ lv, benih: Math.floor(Math.random() * 2 ** 31), i: 0, ok: 0, sunyi: false, hasil: {} }) }
  if (akhir) return <HasilCari {...akhir} />
  if (!p) return <Meja sky={lv0} title="Cek levelku" back={pulang}><div class="cr"><Kambing lebar={84} /><h1>Seberapa jauh bahasa Jermanmu?</h1><p>Soalnya makin sulit selama kamu bisa, dan berhenti begitu levelmu ketemu. Kalau tidak tahu, tekan “Belum tahu” saja.</p>
    <div class="cr-pilih">{([['Belum pernah belajar', 'Tanpa tes, mulai dari A1', mulaiNol], ['Tahu sedikit', 'Tesnya mulai dari soal A1', () => mulai('a1')], ['Sudah bisa mengobrol', 'Tesnya mulai dari soal B1, lalu naik atau turun', () => mulai('b1')]] as const).map(([a, b, f]) => <button key={a} class="pick kartu" onClick={f}><b>{a}</b><small>{b}</small><Kanan /></button>)}</div></div></Meja>
  if (err || !soal) return <Meja sky={p.lv} title="Cek levelku" back={pulang}><div class="ask">{err && <Gagal apa="Soalnya" ulang={ulangi} />}</div></Meja>
  const ubah = (x: Posisi) => { simpan('cari', x); setLanjutan(false); setP(x) }
  const jawab = (benar: boolean) => {
    sfx('tap'); const ok = p.ok + +benar, i = p.i + 1, salah = i - ok
    if (i < soal.length && salah < GUGUR) return ubah({ ...p, i, ok })
    const hasil: Hasil = { ...p.hasil, [p.lv]: { ok, n: i, lolos: salah < GUGUR } }, lanjut = berikut(hasil, p.lv)
    if (lanjut) return ubah({ ...p, lv: lanjut, i: 0, ok: 0, hasil })
    buang('cari'); sfx('win'); const l = saran(hasil), dulu = get().buka
    bukaJalan(l); patch(d => { d.mulai = { l, at: Date.now(), n: Object.values(hasil).reduce((a, x) => a + x!.n, 0) }; d.level = l }); setP(null); setAkhir({ hasil, dulu })
  }
  return <Meja sky={p.lv} title="Cek levelku" sub={`Soal ${p.lv.toUpperCase()}, nomor ${p.i + 1}`} back={pulang} left={soal.length - p.i} total={soal.length} ulang={lanjutan ? () => { buang('cari'); setLanjutan(false); setP(null) } : undefined}>
    <Butir key={`${p.lv}${p.i}${p.sunyi}`} s={soal[p.i]} jawab={jawab} sunyi={() => ubah({ ...p, sunyi: true })} /></Meja>
}
/** Hasil tes penempatan dan akibatnya: apa yang terbuka, mulai di mana, dan yang masih terkunci. Tidak pernah menutup yang sudah terbuka. */
function HasilCari({ hasil, dulu }: { hasil: Hasil; dulu: Level }) {
  const s = get(), l = saran(hasil), L = l.toUpperCase(), buka = s.buka, n = Object.values(hasil).reduce((a, x) => a + x!.n, 0), bawah = LEVELS[urut(l) - 1], kini = gedungKini(s, l), g = kini ? nomorOf(kini) : 1, turun = urut(l) < urut(dulu)
  return <Meja sky={l} title="Cek levelku" back={l}><div class="cr"><Kambing lebar={84} senang /><h1>{turun ? `Hasil kali ini ${L}` : `Kamu mulai di ${L}`}</h1>
    <ol class="cr-jejak">{LEVELS.map(x => <li key={x} class={x === l ? 'kini' : urut(x) <= urut(buka) ? 'buka' : ''}>{x.toUpperCase()}{x === l ? <small>di sini</small> : urut(x) <= urut(buka) ? <small>terbuka</small> : <Gembok />}</li>)}</ol>
    <p>{turun ? <>{dulu.toUpperCase()} dan semua yang sudah terbuka tetap terbuka. Kalau mau menguatkan dasarnya, mulai dari {L}, gedung {g}.</>
      : <>{bawah && `${bawah === 'a1' ? 'A1' : `A1 sampai ${bawah.toUpperCase()}`} terbuka semua. `}Kamu mulai di {L}, gedung {g}.{buka !== 'c2' && ' Level di atasnya masih terkunci dan bisa dibuka dengan tes.'}</>}</p>
    <p>Ini perkiraan dari {n} soal, jadi boleh dicek lagi kapan saja.</p>
    <button class="btn" onClick={() => go(l)}>{turun ? `Ke ${L}` : `Mulai di ${L}`}</button></div></Meja>
}

/** Satu soal, satu kali jawab, tanpa tanda benar atau salah. "Belum tahu" sama jujurnya dengan jawaban salah, tetapi tidak perlu menebak. */
export function Butir({ s, jawab, sunyi }: { s: Soal; jawab: (benar: boolean) => void; sunyi: () => void }) {
  const [pasang, setPasang] = useState<number[]>([]), balok = useMemo<Chunk[]>(() => (s.j === 'susun' ? s.item.chunks : s.j === 'dengar' ? dengarBalok(s.item, s.unit) : []), [s])
  const opsi = useMemo(() => (s.j === 'bentuk' ? shuffle(s.item.slots[0].opts) : []), [s])
  useEffect(() => { document.querySelector<HTMLElement>('.cari')?.focus({ preventScroll: true }); return hush }, [])
  const kirim = () => { if (s.j === 'susun') jawab(urutanBenar(s.item, pasang)); if (s.j === 'dengar') jawab(norm(pasang.map(i => balok[i].t).join(' ')) === norm(s.item.de)) }
  const rakit = s.j === 'susun' || s.j === 'dengar'
  return <div class="soal cari" tabIndex={-1} role="group" aria-label="Soal">
    {s.j === 'kata' ? <><div class="ask center"><p class="say-id" lang="de">{full(s.item)}</p><p class="soft-on">Apa artinya?</p></div><div class="picks">{s.opsi.map(o => <button key={o} class="pick" onClick={() => jawab(o === s.item.id)}>{o}</button>)}</div></>
      : s.j === 'bentuk' ? <><div class="ask center"><p class="say-id" lang="de">{s.item.text.split(/(\{\d\})/).map((x, i) => { const m = x.match(/\{(\d)\}/); return m ? (+m[1] ? <span key={i}>{s.item.slots[+m[1]].opts[s.item.slots[+m[1]].a]}</span> : <span key={i} class="kosong" role="img" aria-label="titik-titik" />) : <span key={i}>{x}</span> })}</p><p>{s.item.id}</p></div><div class="picks dua">{opsi.map(o => <button key={o} class="pick" lang="de" onClick={() => jawab(o === s.item.slots[0].opts[s.item.slots[0].a])}>{o}</button>)}</div></>
        : <>{s.j === 'dengar' ? <div class="ask radio"><p>Susun kalimat yang kamu dengar.</p><Say de={s.item.de} unit={s.unit} big otomatis={350} /><button class="quiet" onClick={sunyi}>Sedang tidak bisa mendengar? Lewati soal suara</button></div> : <div class="ask"><p class="say-id">{s.item.id}</p></div>}
          <RailBoard pieces={balok} placed={pasang} set={setPasang} paint={false} /></>}
    <footer class="foot dua"><button class="btn alt" onClick={() => jawab(false)}>Belum tahu</button>{rakit && <button class="btn" disabled={s.j === 'susun' ? pasang.length < balok.length : !pasang.length} onClick={kirim}>Berikutnya</button>}</footer>
  </div>
}
