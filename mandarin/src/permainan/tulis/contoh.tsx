import './gaya.css';
import { useEffect, useState } from 'preact/hooks';
import { goresan, type Goresan } from '../../inti/data';
import { sfx } from '../../inti/bunyi';
import { Tanda } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';

/* 人 "orang", dua goresan: dijiplak dulu di atas bayangan pucat, lalu ditulis lagi di petak kosong. */
const C = '人', SUKU = 'rén', ARTI = 'orang';
/** Garis tengah kedua goresannya, sama dengan yang di data. Dipakai sampai datanya termuat, atau kalau gagal dimuat. */
const CADANGAN: Goresan = { strokes: [], medians: [
  [[483, 736], [508, 702], [511, 678], [473, 552], [408, 416], [328, 303], [271, 244], [144, 139], [72, 95]],
  [[474, 477], [477, 459], [490, 439], [571, 333], [691, 200], [753, 145], [798, 119], [986, 90]],
] };
/* Bidang hanzi-writer: 1024 × 1024 dengan y terbalik (atas = 900), dan tepi 7% dari sisi petak seperti di Petak7. */
const Y = (y: number) => 900 - y, TEPI = 1024 * .07 / .86, SISI = 1024 + TEPI * 2;

export default function Contoh() {
  const [g, setG] = useState(CADANGAN), [tahap, setT] = useState<'jiplak' | 'ingat' | 'beres'>('jiplak'), [jadi, setJ] = useState(0), [maju, setM] = useState(0);
  useEffect(() => { let hidup = true; goresan(C).then(d => { if (hidup && d?.medians.length === CADANGAN.medians.length) setG(d); }, () => { /* garis tengahnya sudah cukup */ }); return () => { hidup = false; }; }, []);
  const garis = (i: number) => 'M' + g.medians[i].map(([x, y]) => `${x} ${Y(y)}`).join('L');
  /** Goresan utuh: bentuk kuasnya kalau ada, kalau tidak garis tengah yang ditebalkan. */
  const utuh = (i: number, warna: string) => g.strokes[i] ? <path key={warna + i} d={g.strokes[i]} transform="translate(0 900) scale(1 -1)" style={{ fill: warna }} /> : <path key={warna + i} class="tl-garis" d={garis(i)} style={{ stroke: warna }} />;
  const beres = tahap === 'beres';
  return <Panggung naskah={async p => {
    setT('jiplak'); setJ(0); setM(0); await p.tunggu(900);
    for (const t of ['jiplak', 'ingat'] as const) {
      setT(t); setJ(0);
      if (t === 'ingat') await p.tunggu(700);   // petaknya sekarang kosong
      for (const [i, m] of g.medians.entries()) {
        p.bunyi(sfx.gores);
        await p.seret(m.map((_, n) => `g${i}-${n}`), { ms: 1000, saat: setM });
        setJ(i + 1); setM(0); await p.tunggu(120);
      }
      await p.tunggu(t === 'jiplak' ? 600 : 250);
    }
    setT('beres'); p.sembunyi(); p.bunyi(sfx.benar); await p.tunggu(1500);
  }}>
    <div class="tl-isyarat">
      <div class="tl-kata"><span class="tl-suku"><span class="py tl-tanya"><span>{SUKU}</span></span><span class="kt" lang="zh-CN"><span>{beres ? C : ''}</span></span></span></div>
      <div class="tl-arti"><p>{ARTI}</p></div>
    </div>
    <div class="tl-meja" style={{ marginTop: 'var(--u)' }}>
      <span class="kt tl-papan">
        <svg viewBox={`${-TEPI} ${-TEPI} ${SISI} ${SISI}`} width="100%" height="100%">
          {g.medians.map((_, i) => tahap === 'jiplak' && i >= jadi && utuh(i, 'var(--jiplak)'))}
          {g.medians.map((_, i) => i < jadi && utuh(i, 'var(--tin)'))}
          {maju > 0 && jadi < g.medians.length && <path class="tl-garis" d={garis(jadi)} pathLength={1} style={{ stroke: 'var(--tin)', strokeDasharray: `${maju} 2` }} />}
          {g.medians.map((m, i) => m.map(([x, y], n) => <circle key={`${i}-${n}`} data-p={`g${i}-${n}`} cx={x} cy={Y(y)} r="1" fill="none" />))}
        </svg>
        {beres && <Tanda jenis="centang" class="tl-nilai" />}
      </span>
      <ol class="tl-margin">{Array.from({ length: 6 }, (_, i) => <li key={i} class={`kt ${i ? '' : 'kini'}`}><span lang="zh-CN">{!i && beres ? C : ''}</span></li>)}</ol>
    </div>
  </Panggung>;
}
