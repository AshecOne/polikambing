import './lembar.css';
import { useMemo, useState } from 'preact/hooks';
import type { Pola } from '../inti/tipe';
import { sudah, tuntas, catatJurus } from '../inti/simpan';
import { acak, HAN } from '../inti/util';
import { sfx } from '../inti/bunyi';
import { Bilah, Dengar, Kaki, KalimatKetuk, Tanda } from '../ui/Dasar';
import { Susun } from '../ui/Susun';

/** Satu pola kalimat: rumus dalam slot, penjelasan, contoh resmi, lalu menyusun contoh itu sendiri. */
export function LembarPola({ pola, keluar }: { pola: Pola; keluar: () => void }) {
  const [arti, setArti] = useState('');
  const latih = useMemo(() => acak(pola.contoh.filter(c => { const n = c.t.filter(t => t.p).length; return n >= 3 && n <= 11; })).slice(0, 2).map(c => {
    const p = c.t.filter(t => HAN.test(t.h) || t.p).map(t => t.h); let q = acak(p); for (let i = 0; i < 6 && q.join() === p.join(); i++) q = acak(p);
    return { c, potong: q, benar: p.join('') };
  }), [pola]);
  const [n, setN] = useState<Record<number, boolean>>({});
  const beres = Object.keys(n).length >= latih.length;
  return <><Bilah keluar={keluar} /><main class="kertas"><article class="pol">
    <h1 class="t1">{pola.judul}</h1>
    <p class="slot">{pola.pola.map((q, i) => <span key={i} class={HAN.test(q) ? 'zh' : ''}>{q}</span>)}</p>
    <p class="inti">{pola.inti}</p>
    {pola.awas && <p class="awas"><Tanda jenis="silang" /><span>{pola.awas}</span></p>}
    <h2 class="t2">Contoh</h2>
    {pola.contoh.map((c, i) => <div class="contoh" key={i} style={{ marginTop: 0 }}><Dengar kalimat={c} /><div><KalimatKetuk t={c.t} pinyin={pola.l <= 3} saatKetuk={(t, a) => setArti(`${i}|${t.h} ${t.p}: ${a}`)} /><p>{c.a}</p>{arti.startsWith(`${i}|`) && <p class="gl">{arti.split('|')[1]}</p>}</div></div>)}
    {latih.length > 0 && <h2 class="t2">Susun sendiri</h2>}
    {latih.map((x, i) => (i === 0 || n[i - 1] !== undefined) && <section key={i} style={{ paddingBottom: 'var(--u)' }}><p class="tanya" style={{ paddingBottom: 8 }}>{x.c.a}</p>
      <Susun potong={x.potong} benar={x.benar} saatJawab={ok => { ok ? sfx.benar() : sfx.salah(); catatJurus('jalur', ok); setN(m => ({ ...m, [i]: ok })); if (i === latih.length - 1) tuntas(pola.id); }} />
      {n[i] === false && <p class="bahas han" lang="zh-CN" style={{ fontSize: 24 }}>{x.c.t.map(t => t.h).join('')}</p>}</section>)}
    <p class="sbr">Sumber: {pola.sumber.map((s, i) => <span key={i}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noopener">{s.nama}</a></span>)}. Contoh dari standar resmi; penjelasan ditulis ulang dalam bahasa Indonesia.</p>
    {(beres || sudah(pola.id)) && <Kaki><button class="tbl penuh" onClick={() => { tuntas(pola.id); sfx.tuntas(); keluar(); }}>Selesai</button></Kaki>}
  </article></main></>;
}
