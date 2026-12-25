import { useRef, useState } from 'preact/hooks'
import type { Schreiben as S } from '../lib/types'
import { From, Kaki, Papan, Say, Umlaut } from '../ui/bits'
import { get, patch } from '../lib/store'

/** Tulis bebas, lalu nilai sendiri dengan daftar poin dan contoh. */
export function Schreiben({ s, unit, done }: { s: S; unit: string; done: (score: number) => void }) {
  const [v, set] = useState(get().notes[unit] ?? ''), [cmp, setCmp] = useState(false), [ok, setOk] = useState<boolean[]>(s.points.map(() => false)), el = useRef<HTMLTextAreaElement>(null)
  const put = (x: string) => { set(x); patch(d => { d.notes[unit] = x }) }, n = v.trim() ? v.trim().split(/\s+/).length : 0
  const ins = (c: string) => { const e = el.current!; const a = e.selectionStart; put(v.slice(0, a) + c + v.slice(e.selectionEnd)); requestAnimationFrame(() => { e.focus(); e.setSelectionRange(a + 1, a + 1) }) }
  return <>
    <Papan kelas="lebar" perintah={cmp ? 'Bandingkan dengan contohnya' : 'Tulis dalam bahasa Jerman'}><article class="sheet diary">
      <div class="tugas"><p class="brief">{s.task}</p>
        <ul>{s.points.map((p, i) => <li key={p}>{cmp ? <label><input type="checkbox" checked={ok[i]} onChange={() => setOk(ok.map((x, j) => (j === i ? !x : x)))} /> {p}</label> : p}</li>)}</ul></div>
      <div class="buku"><textarea id="tulis" ref={el} lang="de" rows={6} spellcheck={false} value={v} aria-label="Tulisanmu" placeholder="Mulai menulis di sini" onInput={e => put(e.currentTarget.value)} />
        <div class="under"><Umlaut on={ins} /><span>{n} kata</span></div>
        {cmp && <div class="model"><h3>Contoh</h3><p lang="de">{s.model} {s.model.split(/\s+/).length < 90 && <Say de={s.model} unit={unit} />}</p><From src={s.src} /></div>}</div>
    </article></Papan>
    <Kaki aksi={cmp ? <button type="button" class="btn" onClick={() => done(ok.filter(Boolean).length / ok.length)}>Simpan</button> : <button type="button" class="btn" disabled={n < 5} onClick={() => setCmp(true)}>Bandingkan</button>}>
      {cmp ? 'Centang poin yang sudah ada di tulisanmu.' : n < 5 ? 'Tulis paling sedikit 5 kata dulu. Setelah itu contohnya terbuka.' : 'Kalau semua poin sudah ditulis, bandingkan dengan contohnya.'}</Kaki>
  </>
}
