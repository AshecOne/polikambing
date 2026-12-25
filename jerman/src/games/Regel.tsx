import type { Rule } from '../lib/types'
import { From, Say } from '../ui/bits'
const Hi = ({ de, hi }: { de: string; hi: string[] }) => {
  const parts: (string | { h: string })[] = [de]
  hi.forEach(h => { const i = parts.findIndex(p => typeof p === 'string' && p.includes(h)); if (i < 0) return; const s = parts[i] as string, a = s.indexOf(h); parts.splice(i, 1, s.slice(0, a), { h }, s.slice(a + h.length)) })
  return <>{parts.map((p, i) => (typeof p === 'string' ? p : <mark key={i}>{p.h}</mark>))}</>
}
export function Regel({ r, unit, done }: { r: Rule; unit: string; done: () => void }) {
  return <><article class="sheet rule"><h2 lang="de">{r.title}</h2>
    {r.say.map((s, i) => <p key={i}>{s}</p>)}
    <div class="show">{r.show.map(x => <div key={x.de}><p lang="de"><Hi de={x.de} hi={x.hi} /> <Say de={x.de} unit={unit} /></p><small>{x.id}</small></div>)}</div>
    {r.table && <div class="scroll"><table><thead><tr>{r.table.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{r.table.rows.map((w, i) => <tr key={i}>{w.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
    <p class="trap"><b>Jebakan.</b> {r.trap}</p><From src={r.refs} /></article>
    <footer class="foot"><div class="note">Aturan ini langsung dipakai di permainan berikutnya.</div><button class="btn inv" onClick={done}>Paham</button></footer></>
}
