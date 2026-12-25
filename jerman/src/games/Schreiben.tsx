import { useRef, useState } from 'preact/hooks'
import type { Schreiben as S } from '../lib/types'
import { From, Say, Umlaut } from '../ui/bits'
import { get, patch } from '../lib/store'

/** Buku harian proyek: tulis bebas, lalu nilai sendiri dengan daftar cek dan contoh. */
export function Schreiben({ s, unit, done }: { s: S; unit: string; done: (score: number) => void }) {
  const [v, set] = useState(get().notes[unit] ?? ''), [cmp, setCmp] = useState(false), [ok, setOk] = useState<boolean[]>(s.points.map(() => false)), el = useRef<HTMLTextAreaElement>(null)
  const put = (x: string) => { set(x); patch(d => { d.notes[unit] = x }) }, n = v.trim() ? v.trim().split(/\s+/).length : 0
  const ins = (c: string) => { const e = el.current!; const a = e.selectionStart; put(v.slice(0, a) + c + v.slice(e.selectionEnd)); requestAnimationFrame(() => { e.focus(); e.setSelectionRange(a + 1, a + 1) }) }
  return <>
    <article class="sheet diary"><p class="brief">{s.task}</p>
      <ul>{s.points.map((p, i) => <li key={p}>{cmp ? <label><input type="checkbox" checked={ok[i]} onChange={() => setOk(ok.map((x, j) => (j === i ? !x : x)))} /> {p}</label> : p}</li>)}</ul>
      <textarea id="tulis" ref={el} lang="de" rows={6} spellcheck={false} value={v} aria-label="Tulisanmu" placeholder="Tulis dalam bahasa Jerman" onInput={e => put(e.currentTarget.value)} />
      <div class="under"><Umlaut on={ins} /><span>{n} kata</span></div>
      {cmp && <div class="model"><h3>Contoh</h3><p lang="de">{s.model} {s.model.split(/\s+/).length < 90 && <Say de={s.model} unit={unit} />}</p><From src={s.src} /></div>}
    </article>
    <footer class="foot"><div class="note">{cmp ? 'Bandingkan, lalu centang poin yang sudah ada di tulisanmu. Baca keras-keras sekali lagi sebelum menutup.' : 'Tulis semua poin sebisamu dulu. Contohnya baru terbuka setelah kamu mencoba.'}</div>
      {cmp ? <button class="btn inv" onClick={() => done(ok.filter(Boolean).length / ok.length)}>Simpan</button> : <button class="btn inv" disabled={n < 5} onClick={() => setCmp(true)}>Bandingkan</button>}</footer>
  </>
}
