import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Pulang } from '../../../src/bersama/Pulang'
import { planOf } from '../buildings'
import { Adegan, type Bangunan } from '../kota3d/Adegan'
import { sfx } from '../lib/audio'
import { masihBaru } from '../lib/jalur'
import type { Kind } from '../lib/types'
import { ambil } from '../lib/sesi'
import { get, patch } from '../lib/store'
import { go } from '../lib/util'

/** Bagian adegan yang tertutup kepala dan panelnya, diukur dari letak sebenarnya. Di HP tepi bawahnya dihitung dari --pnl, yaitu panel tertinggi, bukan dari panel yang sedang tampil, supaya kotanya diam. Lebarnya sama dengan di stadt.css dan awal.css. */
export function useRuang(kepala: string, panel: string) {
  const akar = useRef<HTMLElement>(null), [ruang, setRuang] = useState({ kiri: 0, atas: 60, bawah: 0 })
  useLayoutEffect(() => {
    const e = akar.current!, ukur = () => {
      const a = e.querySelector<HTMLElement>(kepala), p = e.querySelector<HTMLElement>(panel)
      const lebar = matchMedia('(min-width:860px)').matches, kiri = p && lebar ? p.offsetLeft + p.offsetWidth + 16 : 0, atas = a ? a.offsetTop + a.offsetHeight : 0, g = getComputedStyle(e), px = (n: string) => parseFloat(g.getPropertyValue(n)) || 0, bawah = lebar ? 0 : Math.max(0, px('--pnl') - px('--pendek'))
      setRuang(r => (r.kiri === kiri && r.atas === atas && r.bawah === bawah ? r : { kiri, atas, bawah }))
    }
    ukur(); const o = new ResizeObserver(ukur); o.observe(e); return () => o.disconnect()
  }, [])
  return [akar, ruang] as const
}

/** Mulai dari nol: langsung ke kata pertama, bukan ke beranda dulu. Yang sudah punya progres cukup diantar ke levelnya. */
export function mulaiNol() {
  sfx('tap'); if (!masihBaru(get())) { go(get().buka); return }
  patch(d => { d.mulai = { l: 'a1', at: Date.now(), n: 0 }; d.level = 'a1' }); go('a1-1-kenal')
}
/** Gedung pertama, seperti nanti kalau semua katanya sudah dikenal. */
const CONTOH: Bangunan[] = [{ id: 'a1-1', nama: 'Gedung pertama', plan: planOf('a1', 1), slots: [...'mmmmffffnnnnvvvx'].map(k => ({ k: k as Kind, b: 5 })), lit: true }]

/** Layar pertama untuk pengguna baru: satu pertanyaan, dua jawaban. Belum ada navigasi, supaya tidak ada yang lain untuk dipilih. */
export function Awal() {
  const [akar, ruang] = useRuang('.kpl', '.awl-isi'), [lanjut] = useState(() => !!ambil('cari'))
  return <main class="awl" data-sky="a1" ref={akar}>
    <header class="kpl"><Pulang /><b>Baukasten</b></header>
    <div class="awl-adegan" aria-hidden="true"><Adegan sky="a1" gedung={CONTOH} pilih={0} jarak="kambing" ruang={ruang} /></div>
    <section class="awl-isi">
      <h1>Sudah pernah belajar bahasa Jerman?</h1>
      <div><button class="btn" onClick={mulaiNol}><span>Belum, mulai dari nol<small>A1, dari gedung pertama</small></span></button>
        <button class="btn alt" onClick={() => { sfx('tap'); go('cari') }}><span>Sudah, cek levelku<small>{lanjut ? 'Tesmu belum selesai, lanjutkan dari tadi' : 'Sekitar 15 soal, lalu mulai dari levelmu'}</small></span></button></div>
    </section>
  </main>
}
