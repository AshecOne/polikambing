import { useEffect, useRef, useState } from 'preact/hooks'
import { Building, type Slot } from '../ui/Building'
import { amt, planOf } from '../buildings'
import { loadIndex, useLoad, type Brief } from '../lib/content'
import { dueKeys, kuatOf, patch, useSave, type Save } from '../lib/store'
import { ambil } from '../lib/sesi'
import { LEVELS, type Level } from '../lib/types'
import { go, halus } from '../lib/util'
import { sfx } from '../lib/audio'
import { Ear, Mute } from '../ui/icons'
import { full } from '../games/Artikel'
import { Gagal } from '../ui/bits'
import { BATAS_PERBAIKI } from './Mix'
import { Pulang } from '../../../src/bersama/Pulang'

export const slotsOf = (u: Brief, s: Save): Slot[] => u.words.map(w => { const b = s.bricks[`${u.id}/${w.de}`]; return { k: w.k, b: b?.b ?? 0, due: !!b && b.due <= Date.now(), label: `${full(w)}, ${w.id}, ${kuatOf(b)}` } })
export const JAM: Record<Level, string> = { a1: 'Subuh', a2: 'Pagi', b1: 'Siang', b2: 'Sore', c1: 'Senja', c2: 'Malam' }

/** Siluet kota jauh, sama untuk semua level supaya terasa satu tempat. */
export const Far = () => (
  <svg class="far" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 100V62H14V50H30V62H40V40L52 26L64 40V66H78V54H104V70H116V34H120V12H123V34H127V70H140V58H168V48H184V64H196V44A14 14 0 0 1 224 44V66H238V52H262V68H274V38L284 22L294 38V60H308V50H330V66H344V46H352V30H360V46H368V60H384V52H400V100Z" />
  </svg>)

export function Stadt({ level }: { level?: Level }) {
  const s = useSave(), lv = level ?? s.level
  const [index, err, ulangi] = useLoad(loadIndex, 0)
  const units = index?.filter(u => u.level === lv) ?? []
  const first = units.find(u => slotsOf(u, s).some(x => !x.b)) ?? units[0]
  const [sel, setSel] = useState<string | null>(null)
  const id = sel && sel.startsWith(lv) ? sel : s.last?.startsWith(lv) ? s.last : first?.id
  const cur = units.find(u => u.id === id), exam = id === `tes-${lv}` || sel === `tes-${lv}`
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => { if (level && level !== s.level) patch(d => { d.level = level }) }, [level])
  useEffect(() => {
    const el = strip.current, t = el?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (el && t) el.scrollTo({ left: t.offsetLeft - (el.clientWidth - t.offsetWidth) / 2, behavior: sel ? halus() : 'auto' })
  }, [id, lv, index, exam])

  const slots = cur ? slotsOf(cur, s) : [], laid = slots.filter(x => x.b).length
  const due = dueKeys(s).length, sela = !!ambil(`tes-${lv}`), baru = !s.mulai && !Object.keys(s.bricks).length && !Object.keys(s.done).length, passed = s.exam[lv], lit = !!passed && passed.score >= 0.6
  const pickLv = (l: Level) => { sfx('tap'); setSel(null); go(l) }
  const pick = (u: string) => { sfx('tap'); sel === u || (!sel && u === id) ? go(u) : setSel(u) }

  return (
    <main class="stadt" data-sky={lv}>
      <section class="sky" aria-label={`Jalan level ${lv.toUpperCase()}`}>
        <div class="sun" /><Far />
        <header class="top">
          <Pulang /><b>Baukasten</b>
          <a class="link" href="#kota">Kota</a><a class="link" href="#kata">Kata</a>
          <button class="icon" aria-label={s.mute ? 'Nyalakan bunyi balok' : 'Matikan bunyi balok'} onClick={() => patch(d => { d.mute = !d.mute })}>{s.mute ? <Mute /> : <Ear />}</button>
        </header>
        <div class="kerb" />
        <div class="street" ref={strip}>
          {units.map(u => (
            <button class="plot" key={u.id} aria-label={`${u.de}, ${u.idn}. ${slotsOf(u, s).filter(x => x.b).length} dari 16 balok dicat`} aria-pressed={!exam && u.id === id} onClick={() => pick(u.id)}>
              <Building plan={planOf(lv, u.n)} slots={slotsOf(u, s)} lit={lit} /><span class="name" lang="de">{u.de}</span>
            </button>))}
          {!!units.length && <button class="plot" aria-pressed={exam} onClick={() => pick(`tes-${lv}`)}><Building plan={amt} dark lit={lit} /><span class="name">Tes {lv.toUpperCase()}</span></button>}
        </div>
      </section>
      <section class="desk">
        {baru && <aside class="tawar"><p><b>Sudah pernah belajar Jerman?</b> Tes penempatan singkat menunjukkan jalan yang pas untukmu.</p><div><button class="btn alt" onClick={() => go('cari')}>Cari levelku</button><button class="quiet" onClick={() => patch(d => { d.mulai = { l: 'a1', at: Date.now(), n: 0 } })}>Belum, mulai dari A1</button></div></aside>}
        <nav class="levels" aria-label="Pilih level">{LEVELS.map(l => <button key={l} aria-pressed={l === lv} onClick={() => pickLv(l)}>{l.toUpperCase()}</button>)}</nav>
        <div class="now">
          {err && <Gagal ulang={ulangi} />}
          {exam ? <>
            <h1>Tes {lv.toUpperCase()}</h1>
            <p>Bauabnahme: pemeriksaan akhir bangunan. Bentuknya mengikuti ujian Goethe, tanpa petunjuk, dan hasilnya memberi tahu gedung mana yang perlu diperbaiki.</p>
            <button class="btn" onClick={() => go(`tes-${lv}`)}>{sela ? 'Lanjutkan tes' : 'Buka formulir tes'}</button>
            {passed && <p class="soft">Hasil terbaik: {Math.round(passed.score * 100)} dari 100.</p>}
          </> : cur && <>
            <h1 lang="de">{cur.de}</h1>
            <p><strong>{cur.idn}.</strong> {cur.goal}</p>
            <button class="btn" onClick={() => go(cur.id)}>{laid ? 'Lanjut membangun' : 'Mulai membangun'}</button>
            {!Object.keys(s.bricks).length && <p class="soft">Balok polos adalah kata yang belum kamu kuasai. Begitu kamu tahu gendernya, ia tercat: <b class="chip k-m">der</b> biru polos, <b class="chip k-f">die</b> merah bergaris, <b class="chip k-n">das</b> hijau berbintik, dan <b class="chip k-p">jamak</b> kuning.</p>}
            <div class="count" aria-label={`${laid} dari 16 balok sudah dicat`}>{slots.map((x, i) => <i key={i} class={x.b ? `on k-${x.k}` : ''} />)}</div>
          </>}
        </div>
        <div class="modes">
          <button onClick={() => go('perbaiki')} disabled={!Object.keys(s.bricks).length}><b>Perbaiki balok longgar</b><span>{due ? 'Kata yang hampir terlupa. Paling banyak ' + BATAS_PERBAIKI + ' sekali jalan.' : 'Belum ada balok yang longgar hari ini.'}</span><em>{Math.min(due, BATAS_PERBAIKI) || ''}</em></button>
          <button onClick={() => go(`campur-${lv}`)}><b>Keliling jalan {lv.toUpperCase()}</b><span>Soal campuran dari semua gedung level ini.</span></button>
          <button onClick={() => go('campur')}><b>Keliling kota</b><span>Soal campuran dari A1 sampai C2, makin lama makin sulit.</span></button>
          <button onClick={() => go('cari')}><b>Cari levelku</b><span>{ambil('cari') ? 'Tesnya belum selesai, lanjutkan dari tadi.' : s.mulai?.n ? `Hasil terakhir: mulai dari ${s.mulai.l.toUpperCase()}. Boleh diulang kapan saja.` : 'Tes penempatan, berhenti sendiri begitu mulai sulit.'}</span></button>
          <button onClick={() => { setSel(`tes-${lv}`); scrollTo({ top: 0, behavior: halus() }) }}><b>Tes level {lv.toUpperCase()}</b><span>{sela ? 'Belum selesai. Jawaban dan sisa waktunya masih tersimpan.' : 'Simulasi ujian: membaca, mendengar, tata bahasa, menulis, berbicara.'}</span></button>
        </div>
      </section>
    </main>
  )
}
