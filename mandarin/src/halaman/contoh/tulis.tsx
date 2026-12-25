import '../../ui/kuis.css';
import '../ulang.css';
import { useState } from 'preact/hooks';
import { sfx } from '../../inti/bunyi';
import { Tanda } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';

/* 二十: aksara kedua kosong, jadi 十 ditulis di petak besar dengan dua goresan. Angka = persen dari petak. */
const GORES = [[[15, 46], [86, 46]], [[50, 12], [50, 89]]];

export default function Contoh() {
  const [maju, setM] = useState([0, 0]), [ok, setOk] = useState(false);
  return <Panggung class="igt2" naskah={async p => {
    setM([0, 0]); setOk(false); await p.tunggu(900);
    for (const i of [0, 1]) {
      let mulai = false;
      await p.seret([`${i}a`, `${i}b`], { ms: 850, saat: m => { if (!mulai) { mulai = true; p.bunyi(sfx.gores); } setM(a => a.map((v, j) => (j === i ? m : v))); } });
      await p.tunggu(200);
    }
    p.sembunyi(); setOk(true); p.bunyi(sfx.benar); await p.tunggu(1700);
  }}>
    <p class="art">dua puluh<small>èrshí</small></p>
    <p class="besar2 han" lang="zh-CN">二<span class="lob">{ok ? '十' : <small>shí</small>}</span></p>
    <div class="ptulis"><span class="kt plt">
      <svg viewBox="0 0 100 100">{GORES.map(([a, b], i) => maju[i] > 0 && <path key={i} pathLength={1} stroke-dasharray="1" stroke-dashoffset={1 - maju[i]} d={`M${a.join(' ')}L${b.join(' ')}`} />)}</svg>
      {GORES.flatMap((g, i) => g.map(([x, y], j) => <i key={`${i}${j}`} data-p={`${i}${'ab'[j]}`} style={{ left: `${x}%`, top: `${y}%` }} />))}
      {ok && <Tanda jenis="centang" />}</span></div>
  </Panggung>;
}
