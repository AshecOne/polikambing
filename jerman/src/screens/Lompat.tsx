import { useEffect, useMemo, useState } from 'preact/hooks'
import type { Kind, Level, Unit, Word } from '../lib/types'
import { loadIndex, loadUnit, useLoad, type Brief } from '../lib/content'
import { get, mark } from '../lib/store'
import { ambil, buang, simpan } from '../lib/sesi'
import { gedungKini, gedungTerbuka, langkahTerbuka, levelOf, loloskan, NAMA_TES, nomorOf } from '../lib/jalur'
import { BERUNTUN, jumlahSoal, nilaiTes, saranUlang, susunTes, syarat, type SoalTes } from '../lib/lompat'
import { preloadAudio, sfx } from '../lib/audio'
import { isNoun } from '../lib/gender'
import { cap, go } from '../lib/util'
import { WORK } from '../games/meta'
import { full } from '../games/Artikel'
import { Meja } from '../games/Round'
import { Adegan, type Bangunan } from '../kota3d/Adegan'
import { planOf } from '../buildings'
import { Gagal, Piece } from '../ui/bits'
import { Glyph } from '../ui/Glyph'
import { BukaHalaman, DaftarUcap } from '../ui/Halaman'
import { Kambing } from '../ui/Kambing'
import { Kanan, Maju } from '../ui/icons'
import { Butir } from './Cari'
import { useRuangPenutup } from './Feierabend'
import { useUkuran } from './Haus'
import { muat, panjang } from './Kenal'
import { slotsOf } from './Stadt'

/** Tempat berhenti yang disimpan: hanya posisi soal. Hasilnya baru dicatat di akhir, jadi keluar di tengah tidak mengubah apa pun. */
interface Posisi { benih: number; ok: boolean[]; sunyi: number | null; bahan: string }
interface Hasil { k: number; ok: boolean[]; salah: SoalTes[]; naik: Level | null; baru: boolean }
const LV = (l: string) => l.slice(0, 2).toUpperCase()

/** Tes gedung dan tes lompat. bahan = gedung yang harus dibuktikan; tujuan = gedung yang terbuka kalau lulus, null = tidak ada lagi. */
export function Lompat({ bahan, tujuan }: { bahan: string[]; tujuan: string | null }) {
  const [tes] = useState(() => /^#\w\d-\d-tes$/.test(location.hash)), id = tes ? `${bahan[0]}-tes` : `lompat-${tujuan}`
  const [sisa, setSisa] = useState(bahan), kunci = sisa.join()   // yang sudah lolos di percobaan tadi tidak dites lagi
  const [p, setP] = useState<Posisi | null>(() => { const x = ambil<Posisi>(id); return x && x.bahan === kunci && Array.isArray(x.ok) && x.ok.length < jumlahSoal(sisa.length) ? x : null })
  const [jalan, setJalan] = useState(false), [hasil, setHasil] = useState<Hasil | null>(null)
  const [us, err, ulangi] = useLoad(() => Promise.all(sisa.map(loadUnit)), kunci), [ix] = useLoad(loadIndex, 0)
  const butir = useMemo(() => (us && p && us.map(u => u.id).join() === kunci ? susunTes(us, p.benih, p.sunyi) : null), [us, p?.benih, p?.sunyi])
  useEffect(() => { sisa.forEach(preloadAudio) }, [])
  const n = jumlahSoal(sisa.length), nama = (u: string) => ix?.find(x => x.id === u)?.idn ?? `gedung ${nomorOf(u)}`
  const meja = { sky: levelOf(sisa[0]), title: tes ? NAMA_TES : 'Tes lompat', back: tes ? bahan[0] : tujuan ?? levelOf(bahan[0]) }
  const mulai = (baru: boolean) => { sfx('tap'); if (baru || !p) setP({ benih: Math.floor(Math.random() * 2 ** 31), ok: [], sunyi: null, bahan: kunci }); setJalan(true) }
  const lagi = () => { sfx('tap'); if (hasil?.k) setSisa(sisa.slice(hasil.k)); setP(null); setHasil(null); setJalan(false); scrollTo(0, 0) }

  if (hasil) return hasil.k || !tes ? <Sampai h={hasil} sisa={sisa} tujuan={tujuan} tes={tes} ix={ix} lagi={lagi} /> : <Belum h={hasil} u={us![0]} n={n} meja={meja} lagi={lagi} />
  if (err) return <Meja {...meja}><div class="ask"><Gagal apa="Soalnya" ulang={ulangi} /></div></Meja>
  if (!jalan) return <Meja {...meja} sub={tes ? nama(bahan[0]) : undefined}><div class="kn">
    <div class="kn-buka"><div class="kn-bicara"><Kambing lebar={104} /><div class="kartu"><h1>{tujuan && !gedungTerbuka(get(), tujuan) ? `${n} soal untuk membuka “${nama(tujuan)}”` : `${n} soal dari “${nama(sisa[0])}”`}</h1>
      <ul class="lp-aturan"><li>Lulus mulai {syarat(n)} jawaban tepat.</li>{sisa.length > 1 && <li>Soalnya dari {sisa.length} gedung sebelum itu. Yang sudah kamu kuasai tetap dihitung.</li>}<li>Belum tahu? Lewati saja, tidak perlu menebak.</li><li>Jawabannya dibahas di akhir.</li></ul></div></div></div>
    <footer class="kn-kaki">{p && !!p.ok.length && <button class="btn alt" onClick={() => mulai(true)}>Dari awal</button>}<button class="btn" onClick={() => mulai(false)}>{p?.ok.length ? `Lanjutkan soal ${p.ok.length + 1}` : 'Mulai tes'}<Maju /></button></footer></div></Meja>
  if (!p || !butir) return <Meja {...meja}><div /></Meja>

  const no = p.ok.length, s = butir[no].s, ubah = (x: Posisi) => { simpan(id, x); setP(x); scrollTo(0, 0) }
  const jawab = (benar: boolean) => {
    sfx('tap'); const ok = [...p.ok, benar]
    if (ok.length < butir.length && !(sisa.length > 1 && ok.length >= BERUNTUN && ok.slice(-BERUNTUN).every(x => !x))) return ubah({ ...p, ok })
    const k = nilaiTes(butir, ok, sisa.length), dulu = get(), naik = k ? loloskan(sisa.slice(0, k), tes ? 1 : 2) : null
    // Yang dijawab tepat ikut mencatat katanya. Gedung yang belum terjangkau tidak dicatat: kalau dicatat, gedung itu ikut terbuka.
    butir.forEach(({ s: x, ke }, i) => { if (i < ok.length && (tes || ke < k) && (x.j === 'artikel' || (x.j === 'kata' && !isNoun(x.item.k)))) mark(`${x.unit}/${x.item.de}`, ok[i]) })
    buang(id); sfx(k ? 'win' : 'fit'); scrollTo(0, 0)
    setHasil({ k, ok, naik, salah: butir.filter((_, i) => i < ok.length && !ok[i]).map(x => x.s), baru: !!tujuan && !gedungTerbuka(dulu, tujuan) && gedungTerbuka(get(), tujuan) })
  }
  return <Meja {...meja} left={butir.length - no} total={butir.length}>
    {s.j === 'artikel' ? <Artikelnya key={no} item={s.item} jawab={jawab} /> : <Butir key={`${no}${p.sunyi}`} s={s} jawab={jawab} sunyi={() => ubah({ ...p, sunyi: no })} />}
  </Meja>
}

const POT: [Kind, string, string][] = [['m', 'der', 'biru'], ['f', 'die', 'merah'], ['n', 'das', 'hijau']]
/** Artikel sebuah kata, satu kali jawab. Bentuknya sama dengan langkah "der, die, das". */
function Artikelnya({ item, jawab }: { item: Word; jawab: (benar: boolean) => void }) {
  useEffect(() => { document.querySelector<HTMLElement>('.cari')?.focus({ preventScroll: true }) }, [])
  return <div class="soal cari" tabIndex={-1} role="group" aria-label="Soal">
    <div class="kn-tanya" style={muat(item.de)}><div class={panjang(item.de)}><Piece big>{item.de}</Piece></div><p>{item.id}. Artikelnya apa?</p></div>
    <div class="pots">{POT.map(([k, a, w]) => <button key={k} class={`pot k-${k}`} onClick={() => jawab(k === item.k)}><span lang="de">{a}</span><small>{w}</small></button>)}</div>
    <footer class="foot dua"><button class="btn alt" onClick={() => jawab(false)}>Belum tahu</button></footer>
  </div>
}

/** Kalimat lengkap yang seharusnya, untuk dibahas di akhir. */
function kunciOf(s: SoalTes): { de: string; id: string; k?: Kind } {
  if (s.j === 'kata' || s.j === 'artikel') return { de: full(s.item), id: s.item.id, k: s.item.k }
  if (s.j === 'bentuk') return { de: s.item.text.replace(/\{(\d)\}/g, (_, i) => s.item.slots[+i].opts[s.item.slots[+i].a]), id: s.item.id }
  if (s.j === 'susun') return { de: cap(s.item.orders[0].map(i => s.item.chunks[i].t).join(' ')) + s.item.end, id: s.item.id }
  return { de: s.item.de, id: s.item.id }
}
const Meleset = ({ salah }: { salah: SoalTes[] }) => <DaftarUcap isi={salah.map(s => ({ ...kunciOf(s), unit: s.unit }))} />
/** Dibuka di halamannya sendiri: daftarnya bisa panjang, sedangkan hasil dan tombolnya harus selalu terlihat. */
const BukaMeleset = ({ salah }: { salah: SoalTes[] }) => <BukaHalaman label={`Lihat ${salah.length} jawaban yang meleset`} judul="Jawaban yang tepat" ket={`${salah.length} soal yang tadi meleset`}><Meleset salah={salah} /></BukaHalaman>

/** Hasil yang membuka sesuatu, atau tes lompat yang belum sampai: kambingnya melompat dari gedung ke gedung dan berhenti di yang terbukti dikuasai. */
function Sampai({ h, sisa, tujuan, tes, ix, lagi }: { h: Hasil; sisa: string[]; tujuan: string | null; tes: boolean; ix: Brief[] | null; lagi: () => void }) {
  const s = get(), tiba = h.k >= sisa.length, tepat = h.ok.filter(Boolean).length
  // Tujuannya bisa saja masih terkunci (tes gedung 8, tetapi gedung lain di level itu belum lolos): arahkan ke yang sedang terbuka
  const ke = tiba ? (tujuan && gedungTerbuka(s, tujuan) ? tujuan : gedungKini(s, levelOf(sisa[sisa.length - 1]))) : sisa[h.k], deret = useMemo(() => [...sisa, ...(tujuan ? [tujuan] : [])], [])
  const akhir = tiba ? deret.length - 1 : h.k, [i, setI] = useState(0), [senang, setSenang] = useState(0), ruang = useRuangPenutup()
  useEffect(() => {
    const t = i < akhir ? setTimeout(() => setI(i + 1), i ? Math.max(620, Math.min(1000, 4200 / akhir)) : 900) : setTimeout(() => setSenang(h.k ? 1 : 0), akhir ? 1000 : 600)
    return () => clearTimeout(t)
  }, [i, akhir])
  const [lihat, setLihat] = useState<number | null>(null), pilih = lihat ?? i, sky = levelOf(deret[pilih])
  const gedung = useMemo(() => deret.map((id): Bangunan => { const u = ix?.find(x => x.id === id); return { id, nama: `${u?.idn ?? ''}, gedung ${nomorOf(id)}`, plan: planOf(levelOf(id), nomorOf(id)), slots: u && slotsOf(u, s), tanda: `${nomorOf(id)}`, kunci: !gedungTerbuka(s, id), lolos: !!s.lolos[id] } }), [ix])
  const nama = (id: string) => ix?.find(x => x.id === id)?.idn ?? `gedung ${nomorOf(id)}`
  return <main class="ptp feier" data-sky={sky}>
    <div class="ptp-adegan"><Adegan sky={sky} gedung={gedung} pilih={pilih} ganti={i === akhir ? setLihat : undefined} senang={senang} ruang={ruang} /></div>
    <section class="ptp-kartu kartu end"><div class="note"><h1>{tiba ? 'Lolos!' : h.k ? 'Kamu sudah sampai sini' : 'Mulai dari sini dulu'}</h1>
      <p>{tepat} dari {h.ok.length} soal tepat.{tiba ? `${h.baru && ke ? ` “${nama(ke)}” sekarang terbuka.` : ''}${h.naik ? ` Level ${LV(h.naik)} ikut terbuka.` : ''}` : h.k ? ` ${h.k} gedung lolos dan bisa dibuka kapan saja.` : ' Tidak apa-apa, tesnya boleh diulang kapan saja.'}</p></div>
      {!!h.salah.length && <BukaMeleset salah={h.salah} />}
      <div class="ptp-aksi">{ke ? <button class="btn" onClick={() => go(ke)}>{tiba ? 'Lanjut' : 'Mulai'}: {nama(ke)}</button> : <button class="btn" onClick={() => go(`tes-${levelOf(sisa[0])}`)}>Lanjut: tes level {LV(sisa[0])}</button>}
        {tiba ? <button class="btn alt" onClick={() => go(tes ? sisa[0] : levelOf(ke ?? sisa[0]))}>{tes ? 'Kembali ke gedung' : `Kembali ke level ${LV(ke ?? sisa[0])}`}</button> : <button class="btn alt" onClick={lagi}>Coba tesnya lagi</button>}</div></section>
  </main>
}

/** Tes gedung yang belum lulus: apa yang meleset, apa yang sebaiknya diulang, lalu coba lagi. */
function Belum({ h, u, n, meja, lagi }: { h: Hasil; u: Unit; n: number; meja: { sky: Level; title: string; back: string }; lagi: () => void }) {
  const { lebar } = useUkuran(), s = get(), tepat = h.ok.filter(Boolean).length, ulang = saranUlang(h.salah).filter(x => langkahTerbuka(s, u, x.g)).slice(0, 3)
  return <Meja {...meja} sub={u.idn}><div class="kn"><div class="lp-belum">
    <section class="lp-kiri"><div class="kn-bicara"><Kambing lebar={104} /><div class="kartu"><h1>{tepat >= syarat(n) - 2 ? 'Sedikit lagi!' : 'Belum, coba ulangi dulu'}</h1><p>{tepat} dari {n} soal tepat. Lulus mulai {syarat(n)}.</p></div></div>
      {!!ulang.length && <div class="kartu lp-ulang"><h2>Yang paling membantu</h2>{ulang.map(x => <a key={x.g} href={`#${x.unit}-${x.g}`}><Glyph g={x.g} on /><span><b>{WORK.find(w => w.id === x.g)!.name}</b><small>{x.n} soal meleset</small></span><Kanan /></a>)}</div>}</section>
    {lebar ? <section class="kartu lp-kunci"><h2>Jawaban yang tepat</h2><Meleset salah={h.salah} /></section> : <BukaMeleset salah={h.salah} />}</div>
    <footer class="kn-kaki"><button class="btn alt" onClick={() => go(u.id)}>Ke gedung</button><button class="btn" onClick={lagi}>Coba lagi</button></footer></div></Meja>
}
