import type { ComponentProps } from 'preact'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Rule } from '../lib/types'
import { bisaUcap, hush, sfx } from '../lib/audio'
import { useKembali } from '../lib/kembali'
import { From, Say, usePanah } from '../ui/bits'
import { Halaman } from '../ui/Halaman'
import { Kambing } from '../ui/Kambing'
import { Centang, Close, Maju } from '../ui/icons'
import { bahasAturan, TombolTanya } from '../ui/Tanya'
import { Meja } from './Round'

/** Halaman terakhir yang dibuka, supaya bisa dilanjutkan. */
export interface Posisi { i: number }
type Bukti = number | 'tabel'
/** Satu halaman: langkah keberapa, dan yang ditunjukkan bersamanya. */
interface Hal { langkah: number; bukti: Bukti[]; tabel?: boolean }
/** Tabel mendapat halaman sendiri kalau langkahnya sudah punya contoh, atau kalau teks dan isi tabelnya bersama lebih dari sekian huruf: di HP kecil keduanya tidak muat. */
const PENUH = 400
function halaman(r: Rule): Hal[] {
  const semua: Bukti[] = [...r.show.keys(), ...(r.table ? ['tabel' as const] : [])], n = Math.max(semua.length, r.say.length), isi = r.table ? [r.table.head, ...r.table.rows].flat().join('').length : 0
  // Kalau pasangannya belum ditulis, contoh dan tabelnya dibagi berurutan
  const pasang = r.pasang?.length === r.say.length ? r.pasang : r.say.map((_, i) => semua.filter((_, j) => Math.floor((j * r.say.length) / n) === i))
  return pasang.flatMap((bukti, langkah): Hal[] => {
    const lain = bukti.filter(b => b !== 'tabel'), teks = r.say[langkah].length + (langkah ? 0 : 60)   // 60: judul di halaman pertama
    return lain.length < bukti.length && (lain.length || teks + isi > PENUH) ? [{ langkah, bukti: lain }, { langkah, bukti: ['tabel'], tabel: true }] : [{ langkah, bukti }]
  })
}

/** Kalimat dengan potongan yang disorot. */
const Hi = ({ de, hi }: { de: string; hi: string[] }) => {
  const parts: (string | { h: string })[] = [de]
  hi.forEach(h => { const i = h ? parts.findIndex(p => typeof p === 'string' && p.includes(h)) : -1; if (i < 0) return; const s = parts[i] as string, a = s.indexOf(h); parts.splice(i, 1, s.slice(0, a), { h }, s.slice(a + h.length)) })
  return <>{parts.map((p, i) => (typeof p === 'string' ? p : <mark key={i}>{p.h}</mark>))}</>
}

/** Hurufnya mengecil bertahap sampai halamannya muat: --t sampai tabelnya tidak melebar, lalu --k sampai layarnya tidak menggulir. Baru menggulir kalau yang terkecil pun tidak cukup. */
function useMuat(hal: number) {
  const ref = useRef<HTMLDivElement>(null)
  const ukur = () => {
    const e = ref.current, d = document.documentElement, t = e?.querySelector('.rg-tabel'); if (!e) return
    const kecilkan = (n: string, muat: () => boolean) => { for (let k = 100; k >= 55; k -= 5) { e.style.setProperty(n, `${k / 100}`); if (muat()) break } }
    e.style.setProperty('--k', '1'); kecilkan('--t', () => !t || t.scrollWidth <= t.clientWidth); kecilkan('--k', () => d.scrollHeight <= d.clientHeight)
  }
  useLayoutEffect(ukur, [hal])
  useEffect(() => { const o = new ResizeObserver(ukur); o.observe(ref.current!); o.observe(document.documentElement); return () => o.disconnect() }, [])
  return ref
}

/** Aturan tata bahasa gedung ini, satu langkah satu halaman: penjelasannya, lalu contoh atau tabel yang membuktikannya. Halaman terakhir: kesalahan yang sering terjadi dan yang benar. */
export function Regel({ r, unit, meja, awal, simpan, ulang, done }: { r: Rule; unit: string; meja: Omit<ComponentProps<typeof Meja>, 'children'>; awal?: Posisi | null; simpan: (p: Posisi) => void; ulang?: () => void; done: () => void }) {
  const [buka, setI] = useState(awal?.i ?? 0), hal = useMemo(() => halaman(r), [r]), akhir = hal.length, i = Math.min(buka, akhir), isi = useMuat(i)
  const ke = (n: number) => { hush(); simpan({ i: n }); setI(n) }, maju = () => (i < akhir ? ke(i + 1) : done()), mundur = () => ke(i - 1)
  useKembali(i ? mundur : null)
  usePanah(i < akhir ? maju : null, i ? mundur : null)
  const lama = useRef(i)
  useEffect(() => { if (lama.current === i) return; lama.current = i; scrollTo(0, 0); if (document.activeElement === document.body) isi.current?.focus({ preventScroll: true }) }, [i])
  return <Meja {...meja} mundur={i ? mundur : undefined} left={akhir + 1 - i} total={akhir + 1} ulang={ulang}>
    <div class="kn rg" ref={isi} tabIndex={-1} role="group" aria-label={i < akhir ? `Aturannya, halaman ${i + 1}` : 'Hati-hati'}>
      {i < akhir ? <Langkah key={i} r={r} h={hal[i]} unit={unit} /> : <Hati key={i} r={r} unit={unit} />}
      <footer class="kn-kaki"><TombolTanya kelas="btn alt kn-balik" level={meja.sky} bahas={bahasAturan(r)} /><button type="button" class="btn" onClick={maju}>{i < akhir ? <>Lanjut<Maju /></> : 'Paham'}</button></footer>
    </div>
  </Meja>
}

/** Kalimat contoh di atas kertasnya sendiri. --n = panjangnya, untuk ukuran hurufnya. */
const Contoh = ({ x, unit, dulu }: { x: Rule['show'][number]; unit: string; dulu?: boolean }) => <div class="rg-kal" style={`--n:${x.de.length}`}><p lang="de"><Hi de={x.de} hi={x.hi} /></p><div class="rg-arti"><Say de={x.de} unit={unit} otomatis={dulu ? 0 : undefined} /><span>{x.id}</span></div></div>
const Tabel = ({ t }: { t: NonNullable<Rule['table']> }) => <div class="rg-tabel"><table><thead><tr>{t.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{t.rows.map((w, i) => <tr key={i}>{w.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>

/** Tanpa contoh, kambingnya yang bicara. Di halaman tabel, teks langkahnya diulang hanya di layar lebar (.rg-lagi). */
function Langkah({ r, h: { langkah, bukti, tabel }, unit }: { r: Rule; h: Hal; unit: string }) {
  const dulu = bukti.find(b => b !== 'tabel')
  return <article class={`kartu kn-kartu${bukti.length ? '' : ' rg-bicara'}${tabel ? ' rg-lembar' : ''}`}>
    <div class="rg-teks">{(!langkah || tabel) && <h1 lang="de">{r.title}</h1>}<p class={tabel ? 'rg-lagi' : undefined}>{r.say[langkah]}</p></div>
    <div class="rg-bukti">{bukti.map(b => (b === 'tabel' ? r.table && <Tabel key={b} t={r.table} /> : <Contoh key={b} x={r.show[b]} unit={unit} dulu={b === dulu} />))}{!bukti.length && <Kambing lebar={120} />}</div>
  </article>
}

/** Yang mau dikatakan, kalimat yang keliru dicoret, yang tepat di bawahnya, lalu alasannya. Artinya di atas: kadang kalimat yang keliru itu benar bahasanya, hanya maksudnya lain. */
function Hati({ r, unit }: { r: Rule; unit: string }) {
  const k = r.kasus, [bunyi, setBunyi] = useState(false)
  useEffect(() => { let ada = true; if (k) void bisaUcap(k.benar, unit).then(x => ada && setBunyi(x)); return () => { ada = false } }, [])
  const judul = <div class="rg-judul"><h1>Hati-hati</h1><Rujukan r={r} /></div>
  if (!k) return <article class="kartu kn-kartu rg-bicara"><div class="rg-teks">{judul}<p>{r.trap}</p></div><div class="rg-bukti"><Kambing lebar={120} /></div></article>
  return <article class="kartu kn-kartu rg-hati">
    <div class="rg-bukti">{judul}<p class="rg-mau">Mau bilang: <b>{k.id}</b></p>
      <div class="rg-kal salah" style={`--n:${k.salah.length}`}><i><Close /></i><small>Bukan begini</small><p lang="de"><s><Hi de={k.salah} hi={[k.tanda[0]]} /></s></p></div>
      <div class="rg-kal benar" style={`--n:${k.benar.length}`}><i><Centang /></i><small>Begini</small><p lang="de"><Hi de={k.benar} hi={[k.tanda[1]]} />{bunyi && <> <Say de={k.benar} unit={unit} /></>}</p></div></div>
    <div class="rg-teks rg-alasan"><Kambing lebar={56} /><p>{k.kenapa}</p></div>
  </article>
}

/** Rujukan aturannya dan sumber kalimat contohnya, di halaman sendiri supaya kartunya tetap lega. */
function Rujukan({ r }: { r: Rule }) {
  const [buka, setBuka] = useState(false)
  return <><button type="button" class="quiet rg-sumber" aria-haspopup="dialog" onClick={() => { sfx('tap'); setBuka(true) }}>Sumber</button>
    {buka && <Halaman judul="Sumber" tutup={() => setBuka(false)}><div class="rg-asal"><h3>Aturannya</h3><From src={r.refs} /><h3>Kalimat contohnya</h3>{r.show.map(x => <p key={x.de}><b lang="de">{x.de}</b><From src={x.src} /></p>)}</div></Halaman>}</>
}
