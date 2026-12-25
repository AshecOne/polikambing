import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { LEVELS, type Exam, type ExamPart, type Level } from '../lib/types'
import { loadExam, loadIndex, useLoad } from '../lib/content'
import { get, patch, useSave } from '../lib/store'
import { ambil, buang, sidik, simpan } from '../lib/sesi'
import { hentiKe, hush, say, sfx, type Said } from '../lib/audio'
import { go } from '../lib/util'
import { jumlahKata } from '../lib/tulisan'
import { gedungKini, jalanTerbuka, setelahTesLevel, urut } from '../lib/jalur'
import { leave, paintBars } from '../lib/native'
import { From, Gagal, sisipkan, Umlaut } from '../ui/bits'
import { BukaHalaman } from '../ui/Halaman'
import { bisaRekam, Rekam } from '../ui/Rekam'
import { Saran } from '../ui/Saran'
import { Maju } from '../ui/icons'
import { Stadt } from './Stadt'
import '../style/tes.css'

const NAMA = { lesen: 'Lesen', hoeren: 'Hören', sprache: 'Sprachbausteine', schreiben: 'Schreiben', sprechen: 'Sprechen' }
const ARTI = { lesen: 'membaca', hoeren: 'mendengar', sprache: 'tata bahasa', schreiben: 'menulis', sprechen: 'berbicara' }

/** Tes yang belum selesai. sidik = penanda soalnya, supaya jawaban lama tidak pernah menempel di soal yang sudah berganti. */
interface Sela { sidik: string; step: number; ans: Record<string, number>; text: string; chk: Record<string, boolean>; left: number; plays: Record<number, number> }
const KOSONG = { ans: {}, text: '', chk: {}, plays: {} }
const sidikTes = (e: Exam) => sidik(JSON.stringify([e.parts.map(p => p.items.map(x => [x.q, x.opts, x.a])), e.out.map(o => o.points)]))
/** Berapa poin tugas menulis atau berbicara yang sudah dicentang. */
const centang = (o: Exam['out'][number], chk: Record<string, boolean>) => o.points.filter(p => chk[o.skill + p]).length
const jam = (d: number) => `${Math.max(0, Math.floor(d / 60))}:${String(Math.max(0, d % 60)).padStart(2, '0')}`

/** Alamat tes level yang masih terkunci diantar ke beranda level itu, yang menjelaskan cara membukanya. Dilihat sekali saja di awal: tes yang baru saja lulus tidak boleh menutup dirinya sendiri. */
export function Tes({ level }: { level: Level }) {
  const [buka] = useState(() => jalanTerbuka(get(), level)); return buka ? <Lembar level={level} /> : <Stadt level={level} tes />
}
/** Lembar ujian hitam putih. Tanpa petunjuk, tanpa bunyi, hasil baru keluar di akhir. Jawaban dan sisa waktu disimpan terus. */
function Lembar({ level }: { level: Level }) {
  const id = `tes-${level}`, [e, err, ulangi] = useLoad(() => loadExam(level), level), [step, setStep] = useState(-1), [isi, setIsi] = useState<Pick<Sela, 'ans' | 'text' | 'chk' | 'plays'>>(KOSONG), [left, setLeft] = useState(0), [habis, setHabis] = useState(false), [tanya, setTanya] = useState<'keluar' | 'ulang' | null>(null), [naik, setNaik] = useState<Level | null>(null), s = useSave(), old = s.exam[level], kertas = useRef<HTMLTextAreaElement>(null)
  const steps = e ? [...e.parts, ...e.out] : [], { ans, text, chk, plays } = isi, res = useMemo(() => (e && step >= steps.length ? grade(e, ans) : null), [step, e]), tanda = useMemo(() => (e ? sidikTes(e) : ''), [e])
  const run = !!e && step >= 0 && step < steps.length, ubah = (x: Partial<typeof isi>) => setIsi(y => ({ ...y, ...x }))
  const sela = useMemo(() => { const x = e && step < 0 ? ambil<Sela>(id) : null; return x && x.sidik === tanda && x.step >= 0 && x.step < steps.length ? x : null }, [e, step])
  // Jam berhenti selama layar tidak terlihat: telepon masuk tidak boleh memakan waktu tes
  useEffect(() => { if (!run) return; const t = setInterval(() => { if (!document.hidden) setLeft(x => x - 1) }, 1000); return () => clearInterval(t) }, [run])
  useEffect(() => { if (e && run && left <= 0 && step < e.parts.length) { setHabis(true); setStep(e.parts.length) } }, [left])
  const catat = useRef(() => {}); catat.current = () => { if (run) simpan(id, { sidik: tanda, step, left, ...isi } satisfies Sela) }
  useEffect(() => catat.current(), [step, isi, Math.floor(left / 5)])
  useEffect(() => { const f = () => catat.current(); addEventListener('pagehide', f); document.addEventListener('visibilitychange', f); return () => { f(); removeEventListener('pagehide', f); document.removeEventListener('visibilitychange', f) } }, [])
  useEffect(() => { if (!run) return; leave.ask = () => { setTanya(t => (t ? null : 'keluar')); return false }; return () => { leave.ask = null } }, [run])
  useEffect(() => { hush(); scrollTo(0, 0); paintBars(run) }, [step])
  useEffect(() => { if (!res) return; buang(id); sfx('stamp'); patch(d => { const o = d.exam[level]; if (!o || res.score >= o.score) d.exam[level] = { score: res.score, at: Date.now(), by: res.by, todo: res.todo } }); setNaik(setelahTesLevel(level, res.score)) }, [res])
  const L = level.toUpperCase()
  const mulai = () => { buang(id); setIsi(KOSONG); setHabis(false); setLeft(e!.minutes * 60); setTanya(null); setStep(0) }
  if (err) return <main class="tes"><div class="form"><h1>Tes level {L}</h1><Gagal apa="Tes ini" ulang={ulangi} /><button class="flink" onClick={() => go('tes')}>Kembali</button></div></main>
  if (!e) return <main class="tes" />
  if (res) return <Nilai e={e} res={res} ans={ans} chk={chk} naik={naik} again={() => { setIsi(KOSONG); setHabis(false); setStep(-1) }} />
  if (step < 0) return <main class="tes"><div class="form">
    <Kop l={L} /><h1>Tes level {L}</h1><p>{e.format}</p>{LEVELS[urut(level) + 1] && level === s.buka && <p><b>Lulus tes ini membuka {LEVELS[urut(level) + 1].toUpperCase()}.</b></p>}
    {sela && <div class="sela"><p><b>Tes ini belum selesai.</b> Berhenti di bagian {sela.step + 1} dari {steps.length}{sela.step < e.parts.length ? `, sisa waktu ${jam(sela.left)}` : ''}. Semua jawabanmu masih ada.</p><div class="frow"><button class="fbtn isi" onClick={() => { const { ans, text, chk, plays, left, step } = sela; setIsi({ ans, text, chk, plays }); setLeft(left); setHabis(false); setStep(step) }}>Lanjutkan tes</button><button class="flink" onClick={() => setTanya('ulang')}>Mulai dari awal</button></div></div>}
    <table><tbody>{[...e.parts.map(p => [NAMA[p.skill], p.title, `${p.items.length} soal`]), ...e.out.map(p => [NAMA[p.skill], p.title, 'nilai sendiri'])].map((r, i) => <tr key={i}><th>{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td></tr>)}<tr><th>Waktu</th><td colSpan={2}>{e.minutes} menit untuk bagian yang dinilai otomatis</td></tr><tr><th>Lulus</th><td colSpan={2}>mulai {Math.round(e.pass * 100)} dari 100</td></tr>{old && <tr><th>Nilaimu</th><td colSpan={2}>terbaik {Math.round(old.score * 100)} dari 100, {new Date(old.at).toLocaleDateString('id-ID')}</td></tr>}</tbody></table>
    <From src={e.refs} />
    <div class="frow">{!sela && <button class="fbtn isi" onClick={mulai}>Mulai tes</button>}<button class="flink" onClick={() => go('tes')}>{sela ? 'Kembali' : 'Nanti saja'}</button></div></div>
    <Tanya buka={tanya === 'ulang'} tutup={() => setTanya(null)} judul="Mulai dari awal?" isi="Jawaban dan sisa waktu yang tersimpan akan dihapus."><button class="fbtn" onClick={mulai}>Hapus dan mulai dari awal</button><button class="flink" onClick={() => setTanya(null)}>Tidak jadi</button></Tanya></main>
  const part = step < e.parts.length ? e.parts[step] : null, out = part ? null : e.out[step - e.parts.length], open = part ? part.items.filter((_, i) => ans[`${step}.${i}`] === undefined).length : 0, beres = out ? centang(out, chk) : 0
  return <main class="tes"><header class="tbar"><b>{L}</b><span>Bagian {step + 1} dari {steps.length}</span>{part && <time role="timer" aria-label={`Sisa waktu ${jam(left)}`} class={left < 60 ? 'low' : ''}>{jam(left)}</time>}<button class="flink" onClick={() => setTanya('keluar')}>Keluar</button></header>
    <div class="form">
      {habis && <p class="task" role="status"><b>Waktu habis.</b> Bagian yang dinilai otomatis sudah ditutup, dan soal yang masih kosong dihitung salah. Menulis dan berbicara tidak dibatasi waktu.</p>}
      {part ? <Teil key={step} p={part} n={step} ans={ans} set={(k, v) => ubah({ ans: { ...ans, [k]: v } })} plays={plays[step] ?? 0} setPlays={x => ubah({ plays: { ...plays, [step]: x } })} unit={`${level}-tes`} />
        : <><h1 lang="de">{NAMA[out!.skill]}</h1><h2>{out!.title}</h2><p class="task">{out!.task}</p><p>Centang yang sudah kamu {out!.skill === 'schreiben' ? 'tulis' : 'sebut'}: <b>{beres} dari {out!.points.length}</b></p><ul class="box">{out!.points.map(p => <li key={p}><label><input type="checkbox" checked={!!chk[out!.skill + p]} onChange={x => ubah({ chk: { ...chk, [out!.skill + p]: x.currentTarget.checked } })} /> {p}</label></li>)}</ul>
          {out!.skill === 'schreiben' ? <><textarea id="tes-tulis" ref={kertas} lang="de" rows={9} spellcheck={false} value={text} aria-label="Jawaban tertulis" onInput={x => ubah({ text: x.currentTarget.value })} /><div class="under"><Umlaut on={c => sisipkan(kertas.current!, c, text => ubah({ text }))} /><span>{jumlahKata(text)} kata</span></div>
            <details><summary>Periksa tulisanku</summary><Saran teks={text} soal={out!.task} poin={[beres, out!.points.length]} /></details></> : <><p>{bisaRekam ? 'Tekan tombol di bawah, ucapkan jawabanmu, lalu dengarkan lagi.' : 'Ucapkan jawabanmu keras-keras.'} Bagian ini kamu nilai sendiri.</p><Rekam key={step} de={out!.model} unit={`${level}-tes`} jelas /></>}
          <details><summary>Buka contoh jawaban</summary><p class="tes-model" lang="de">{out!.model}</p><From src={out!.src} /></details></>}
      <div class="frow"><button class="fbtn isi" onClick={() => { setHabis(false); setStep(step + 1) }}>{step + 1 < steps.length ? 'Bagian berikutnya' : 'Selesai, lihat nilainya'}</button>{open > 0 && <span>{open} soal belum diisi</span>}</div>
    </div>
    <Tanya buka={tanya === 'keluar'} tutup={() => setTanya(null)} judul="Keluar dari tes?" isi={part ? `Jawabanmu tersimpan dan jamnya berhenti di ${jam(left)}. Tes bisa dilanjutkan kapan saja.` : 'Jawabanmu tersimpan. Tes bisa dilanjutkan kapan saja.'}>
      <button class="fbtn isi" onClick={() => setTanya(null)}>Kembali ke tes</button><button class="fbtn" onClick={() => go('tes')}>Simpan dan keluar</button><button class="flink" onClick={() => { buang(id); setTanya(null); setIsi(KOSONG); setStep(-1) }}>Batalkan tes dan hapus jawaban</button></Tanya></main>
}
/** Kotak pertanyaan milik peramban: fokus terkunci di dalamnya, dan tombol Esc atau kembali menutupnya. */
function Tanya({ buka, tutup, judul, isi, children }: { buka: boolean; tutup: () => void; judul: string; isi: string; children: ComponentChildren }) {
  const el = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = el.current!; if (buka && !d.open) d.showModal(); if (!buka && d.open) d.close() }, [buka])
  return <dialog ref={el} class="tanya" onClose={tutup} aria-labelledby={'t-' + judul.length}><h2 id={'t-' + judul.length}>{judul}</h2><p>{isi}</p><div>{children}</div></dialog>
}
const Kop = ({ l }: { l: string }) => <div class="kop"><span>Baukasten</span><span>Tes {l}</span></div>

const ASAL = { utuh: 'Teks disalin utuh dari sumber ini.', ringkas: 'Teks dipersingkat dari sumber ini.', rangkai: 'Teks dirangkai untuk tes ini dengan bahan dari sumber ini.' }
function Teil({ p, n, ans, set, plays, setPlays, unit }: { p: ExamPart; n: number; ans: Record<string, number>; set: (k: string, v: number) => void; plays: number; setPlays: (n: number) => void; unit: string }) {
  const [on, setOn] = useState(false), [bisu, setBisu] = useState(false), [naskah, setNaskah] = useState(false), alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const play = async () => {
    if (on || plays > 1 || !p.audio) return
    hush(); const henti = hentiKe(), putus = () => !alive.current || henti !== hentiKe(); let bunyi = 0
    setPlays(plays + 1); setOn(true); setBisu(false)
    for (const l of p.audio) {
      if (putus()) break
      if ((await new Promise<Said>(r => { let k: Said | undefined, habis = false; say(l.de, unit, () => { habis = true; if (k) r(k) }).then(x => { k = x; if (habis) r(x) }) })) !== 'none') bunyi++
      if (!putus()) await new Promise(r => setTimeout(r, 450))
    }
    if (!alive.current) return
    setOn(false)
    // Terpotong telepon atau tidak berbunyi sama sekali: jatah putarnya dikembalikan
    if (!bunyi) setBisu(true)
    if (!bunyi || putus()) setPlays(plays)
  }
  return <><h1 lang="de">{NAMA[p.skill]}</h1><h2>{p.title}</h2><p class="task">{p.instr}</p>
    {p.audio && <div class="tape"><button class="fbtn" disabled={on || plays > 1} onClick={play}>{on ? 'Sedang diputar' : plays > 1 ? 'Sudah dua kali' : 'Putar rekaman'}</button><span role="img" aria-label={`Diputar ${plays} dari 2 kali`}>{[0, 1].map(i => <i key={i} class={i < plays ? 'x' : ''} />)}</span></div>}
    {bisu && <p class="task" role="alert">Rekamannya belum bisa diputar. Periksa sambungan internetmu, lalu coba lagi; jatah putarmu tidak berkurang. {!naskah && <button class="flink" onClick={() => setNaskah(true)}>Baca naskahnya saja</button>}</p>}
    {naskah && p.audio && <div class="ptext" lang="de">{p.audio.map((l, i) => <p key={i}>{l.who && <b>{l.who}: </b>}{l.de}</p>)}</div>}
    {p.text && <div class="ptext" lang="de">{p.text.split(/\n+/).map((x, i) => <p key={i}>{x}</p>)}</div>}
    <ol class="qs">{p.items.map((x, i) => { const k = `${n}.${i}`; return <li key={k}><p lang="de">{x.q}</p><div role="radiogroup" aria-label={x.q} class={x.opts.every(o => o.length < 14) ? 'short' : ''}>{x.opts.map((o, j) => <label key={o} lang="de"><input type="radio" name={k} checked={ans[k] === j} onChange={() => set(k, j)} /> {o}</label>)}</div></li> })}</ol><From src={p.src} />{p.src !== 'app' && <small class="from asal">{p.asal ? ASAL[p.asal] : 'Teks tes dipersingkat atau disesuaikan dari sumber ini.'}</small>}</>
}

interface Res { score: number; by: Record<string, number>; todo: string[]; wrong: { p: ExamPart; i: number; k: string }[] }
function grade(e: Exam, ans: Record<string, number>): Res {
  const by: Record<string, [number, number]> = {}, wrong: Res['wrong'] = [], todo: Record<string, number> = {}; let ok = 0, all = 0
  e.parts.forEach((p, n) => p.items.forEach((x, i) => { const k = `${n}.${i}`, r = ans[k] === x.a, b = (by[p.skill] ??= [0, 0]); b[1]++; all++; if (r) { b[0]++; ok++ } else { wrong.push({ p, i, k }); if (x.unit) todo[x.unit] = (todo[x.unit] ?? 0) + 1 } }))
  return { score: ok / all, by: Object.fromEntries(Object.entries(by).map(([k, [a, b]]) => [k, a / b])), wrong, todo: Object.entries(todo).sort((a, b) => b[1] - a[1]).map(x => x[0]) }
}
/** Lembar nilai: lulus atau belum, akibatnya bagi level berikutnya, lalu yang perlu diperkuat. */
function Nilai({ e, res, ans, chk, naik, again }: { e: Exam; res: Res; ans: Record<string, number>; chk: Record<string, boolean>; naik: Level | null; again: () => void }) {
  const [ix] = useLoad(loadIndex, 0), n = Math.round(res.score * 100), pass = res.score >= e.pass, L = e.level.toUpperCase(), name = (u: string) => ix?.find(x => x.id === u), kini = gedungKini(get(), e.level)
  return <main class="tes"><div class="form"><Kop l={L} /><h1>Hasil tes {L}</h1>
    <div class="verdict"><div class={'stamp' + (pass ? '' : ' no')}><b>{pass ? 'Lulus' : 'Belum lulus'}</b><small>{new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</small></div><p class="big">{n}<small>dari 100</small></p></div>
    {naik ? <div class="naik" role="status"><p><b>{naik.toUpperCase()} sekarang terbuka.</b> Semua gedung {L} juga bebas kamu buka kapan saja.</p></div>
      : <p>{pass ? (res.score >= 0.9 ? 'Bagus sekali, hampir semuanya tepat.' : 'Gedung di bawah ini masih bisa kamu perkuat.') : `Lulus mulai dari ${Math.round(e.pass * 100)}. Kuatkan dulu gedung di bawah ini, lalu coba lagi kapan saja.`}</p>}
    <div class="frow">{naik ? <button class="fbtn isi" onClick={() => go(naik)}>Mulai {naik.toUpperCase()}<Maju /></button> : <button class="fbtn isi" onClick={() => go(!pass && res.todo[0] ? res.todo[0] : kini ?? e.level)}>{!pass && res.todo[0] ? 'Ke gedung yang perlu dikuatkan' : 'Lanjut belajar'}</button>}<button class="flink" onClick={again}>Ulangi tes</button></div>
    <table class="skill"><tbody>{Object.entries(res.by).map(([k, v]) => <tr key={k}><th lang="de">{NAMA[k as keyof typeof NAMA]}<small lang="id">{ARTI[k as keyof typeof ARTI]}</small></th><td><i style={`width:${Math.max(2, v * 100)}%`} /></td><td>{Math.round(v * 100)}</td></tr>)}</tbody></table>
    {!!res.todo.length && <><h2>Gedung yang perlu dikuatkan</h2><p>Yang paling banyak salah di atas.</p><ol class="todo">{res.todo.slice(0, 6).map(u => <li key={u}><button onClick={() => go(u)}><b>{name(u)?.idn ?? u.toUpperCase()}</b><span>{u.slice(0, 2).toUpperCase()} gedung {u.slice(3)}{name(u) && <>, <i lang="de">{name(u)!.de}</i></>}</span></button></li>)}</ol></>}
    {!!res.wrong.length && <BukaHalaman label={`Lihat ${res.wrong.length} jawaban yang meleset`} judul="Jawaban yang tepat" ket={`${res.wrong.length} soal yang tadi meleset`}><ol class="qs">{res.wrong.map(({ p, i, k }) => <li key={k}><p lang="de">{p.items[i].q}</p><p>{ans[k] !== undefined && <><s lang="de">{p.items[i].opts[ans[k]]}</s> </>}<b lang="de">{p.items[i].opts[p.items[i].a]}</b></p>{p.items[i].why && <small>{p.items[i].why}</small>}</li>)}</ol></BukaHalaman>}
    <p class="tiny">Menurut centangmu, {e.out.map((o, i) => `${i ? ' dan ' : ''}${ARTI[o.skill]} ${centang(o, chk)} dari ${o.points.length} poin`)}. Keduanya tidak ikut dihitung karena kamu menilainya sendiri. Ini latihan, bukan sertifikat resmi.</p></div></main>
}
