import './lembar.css';
import { useMemo, useState } from 'preact/hooks';
import type { Cerita, Token } from '../inti/tipe';
import { artiKata } from '../inti/data';
import { atur, tuntas, useSimpan } from '../inti/simpan';
import type { Soal } from '../inti/soal';
import { acak, ambil, HAN, pecahPinyin } from '../inti/util';
import { sfx } from '../inti/bunyi';
import { Bilah, Dengar } from '../ui/Dasar';
import { KuisSoal } from '../ui/Kuis';

/** Bacaan di kertas karangan: satu aksara satu kotak. Ketuk kata untuk arti, kalimatnya ikut tersorot. */
export function LembarCerita({ cerita, keluar }: { cerita: Cerita; keluar: () => void }) {
  const s = useSimpan();
  const [pil, setP] = useState<{ k: number; t: number; a: string } | null>(null);
  const [uji, setU] = useState(-1);
  const soal = useMemo<Soal[]>(() => ambil(cerita.k.filter(k => k.t.length > 3), 3).map((k): Soal => {
    const isi = acak([k, ...ambil(cerita.k.filter(x => x.a !== k.a), 2)]);
    return { j: 'pilih', b: 'baca', perintah: 'Menurut bacaan, kalimat ini berarti…', teks: k.t, isi: isi.map(x => ({ t: x.a })), kunci: isi.indexOf(k), ref: [], bahas: { t: k.t, a: k.a } };
  }), [cerita]);
  if (uji >= 0) return <><Bilah keluar={keluar} maju={uji / soal.length} hitung={`${uji + 1}/${soal.length}`} /><main class="kertas lmb">
    <KuisSoal key={uji} s={soal[uji]} saat={() => { if (uji + 1 < soal.length) setU(uji + 1); else { tuntas(cerita.id); sfx.tuntas(); keluar(); } }} /></main></>;
  const ketuk = async (k: number, t: number, x: Token) => { setP({ k, t, a: '…' }); const a = await artiKata(x.h); setP({ k, t, a: a?.a ?? 'arti belum tersedia' }); };
  const kini = pil && cerita.k[pil.k];
  return <><Bilah keluar={keluar} /><main class="kertas crt">
    <div class="ats"><div><h1 class="t1" lang="zh-CN">{cerita.j}</h1><p>{cerita.ja}</p></div>
      <button class="taut" onClick={() => atur({ pinyin: !s.atur.pinyin })}>{s.atur.pinyin ? 'Sembunyikan pinyin' : 'Tampilkan pinyin'}</button></div>
    <div class={`kgn ${s.atur.pinyin ? 'dpy' : ''}`} lang="zh-CN" style={s.atur.pinyin ? { paddingTop: 'calc(var(--u)*.5)' } : {}}><i /><i />
      {cerita.k.map((k, ik) => <span key={ik} class={`tb ${pil?.k === ik ? 'kl' : ''}`}>{k.t.map((t, it) => {
        const h = [...t.h], suku = t.p ? pecahPinyin(t.p, h.filter(c => HAN.test(c)).length) : []; let n = 0;
        const sel = h.map((c, i) => { const ada = HAN.test(c), p = ada ? suku[n++] : ''; return <i key={i} class={ada ? '' : 'p'}>{s.atur.pinyin && p && <small>{p}</small>}{c}</i>; });
        return t.p ? <button key={it} class={pil?.k === ik && pil.t === it ? 'kt1' : ''} aria-label={`${t.h} ${t.p}`} onClick={() => ketuk(ik, it, t)}>{sel}</button> : <span class="tb" key={it}>{sel}</span>;
      })}</span>)}</div>
    <div class="pita">{pil && kini ? <><div class="br"><p class="g"><span class="han" lang="zh-CN">{kini.t[pil.t].h}</span> <span class="py">{kini.t[pil.t].p}</span> · {pil.a}</p></div>
      <div class="br"><Dengar kalimat={kini} label="Dengarkan kalimat ini" /><p>{kini.a}</p></div></>
      : <p class="kecil">Ketuk kata mana pun untuk melihat arti dan terjemahan kalimatnya.</p>}
      <button class="tbl penuh" style={{ marginTop: 8 }} onClick={() => { scrollTo(0, 0); setU(0); }}>Uji pemahaman, 3 soal</button></div>
  </main></>;
}
