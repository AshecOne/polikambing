import type { Rule } from '../lib/types'
import { From, Kaki, Papan, Say } from '../ui/bits'
import { bahasAturan, TombolTanya } from '../ui/Tanya'
import type { Level } from '../lib/types'
const Hi = ({ de, hi }: { de: string; hi: string[] }) => {
  const parts: (string | { h: string })[] = [de]
  hi.forEach(h => { const i = parts.findIndex(p => typeof p === 'string' && p.includes(h)); if (i < 0) return; const s = parts[i] as string, a = s.indexOf(h); parts.splice(i, 1, s.slice(0, a), { h }, s.slice(a + h.length)) })
  return <>{parts.map((p, i) => (typeof p === 'string' ? p : <mark key={i}>{p.h}</mark>))}</>
}
/** Aturan tata bahasa gedung ini: langkah bernomor, contoh yang bisa didengar, tabel, lalu satu kesalahan yang sering terjadi. */
export function Regel({ r, unit, done }: { r: Rule; unit: string; done: () => void }) {
  return <><Papan kelas="lebar" perintah="Baca aturannya"><article class="sheet rule"><h3 lang="de">{r.title}</h3>
    <ol class="langkah">{r.say.map((s, i) => <li key={i}>{s}</li>)}</ol>
    <div class="bukti"><div class="show">{r.show.map(x => <div key={x.de}><Say de={x.de} unit={unit} /><p lang="de"><Hi de={x.de} hi={x.hi} /></p><small>{x.id}</small></div>)}</div>
      {r.table && <div class="scroll"><table><thead><tr>{r.table.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{r.table.rows.map((w, i) => <tr key={i}>{w.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}</div>
    <div class="trap"><b>Hati-hati</b><p>{r.trap}</p></div><From src={r.refs} /></article></Papan>
    <Kaki aksi={<div class="tka-dua"><TombolTanya kelas="btn alt tka-buka" level={unit.slice(0, 2) as Level} bahas={bahasAturan(r)} /><button type="button" class="btn" onClick={done}>Paham</button></div>} /></>
}
