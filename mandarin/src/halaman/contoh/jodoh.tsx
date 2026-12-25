import '../ulang.css';
import { useState } from 'preact/hooks';
import { sfx } from '../../inti/bunyi';
import { Panggung } from '../../ui/Peraga';

/* Tarik garis dari hanzi ke artinya. Tarikan kedua keliru: garisnya merah lalu hilang, dan boleh dicoba lagi. */
const KIRI = ['水', '人', '书'], KANAN = ['buku', 'air', 'orang'], COCOK = [1, 2, 0];
const TARIK = [[0, 1], [1, 0], [1, 2], [2, 0]];
type Garis = [x0: number, y0: number, x: number, y: number];
const lengkung = ([a, b, c, d]: Garis) => `M${a} ${b}C${a + (c - a) * .45} ${b} ${c - (c - a) * .45} ${d} ${c} ${d}`;

export default function Contoh() {
  const [tarik, setT] = useState<Garis | null>(null), [salah, setS] = useState<Garis | null>(null), [jadi, setJ] = useState<Record<number, Garis>>({}), [pilih, setP] = useState(-1);
  return <Panggung naskah={async p => {
    setT(null); setS(null); setJ({}); setP(-1); await p.tunggu(700);
    for (const [a, b] of TARIK) {
      let g: Garis | null = null;
      await p.seret([`ki${a}`, `ka${b}`], { ms: 750, saat: () => { if (!g) { setP(a); p.bunyi(sfx.gores); } g = [...(g ? [g[0], g[1]] as const : p.ujung), ...p.ujung]; setT(g); } });
      const tepat = COCOK[a] === b, garis = g!;
      setT(null); setP(-1); p.bunyi(tepat ? sfx.benar : sfx.salah);
      if (tepat) { setJ(j => ({ ...j, [a]: garis })); await p.tunggu(300); } else { setS(garis); await p.tunggu(900); setS(null); }
    }
    p.sembunyi(); await p.tunggu(900);
  }}>
    <div class="papan">
      <div class="kol ki">{KIRI.map((h, i) => <button key={h} class={`${pilih === i ? 'pl' : ''} ${jadi[i] ? 'ok' : ''}`}><span class="han" lang="zh-CN">{h}</span><b data-p={`ki${i}`} /></button>)}</div>
      <div class="kol ka">{KANAN.map((a, i) => <button key={a} class={jadi[COCOK.indexOf(i)] ? 'ok' : ''}><b data-p={`ka${i}`} /><span class="ar">{a}</span></button>)}</div>
    </div>
    <svg class="grs">{Object.entries(jadi).map(([k, g]) => <path key={k} class="ya" pathLength={1} d={lengkung(g)} />)}
      {salah && <path class="no" pathLength={1} d={lengkung(salah)} />}{tarik && <path class="tr" d={`M${tarik[0]} ${tarik[1]}L${tarik[2]} ${tarik[3]}`} />}</svg>
  </Panggung>;
}
