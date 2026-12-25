import '../ulang.css';
import { useState } from 'preact/hooks';
import { sfx } from '../../inti/bunyi';
import { Petak, Tanda } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';

/* Inti ulangan: hari berlalu, tintanya memudar, diulang, pekat lagi, dan jaraknya makin panjang (1, 3, lalu 10 hari). */
const ULANG = [1, 4, 14], LAMA = [650, 1000, 1700];

export default function Contoh() {
  const [hari, setH] = useState(0), [cap, setC] = useState<number[]>([0]), [pudar, setP] = useState(0), [ok, setOk] = useState(false);
  return <Panggung class="pul" naskah={async p => {
    setH(0); setC([0]); setP(0); setOk(false); await p.tunggu(900);
    let lalu = 0;
    for (const [i, t] of ULANG.entries()) {
      for (let d = lalu + 1; d <= t; d++) { setH(d); setP((d - lalu) / (t - lalu)); await p.tunggu(LAMA[i] / (t - lalu)); }
      await p.ketuk('kata'); setP(0); setOk(true); setC(c => [...c, t]); p.bunyi(sfx.benar);
      await p.tunggu(200); p.sembunyi(); await p.tunggu(i === ULANG.length - 1 ? 1300 : 450); setOk(false);
      lalu = t;
    }
  }}>
    <div class="pul-kata" data-p="kata" lang="zh-CN"><span style={{ opacity: 1 - pudar * .78 }}><Petak h="水" s={3.5} /></span>{ok && <Tanda jenis="centang" />}</div>
    <div class="pul-hari">{Array.from({ length: 16 }, (_, d) => <span key={d} class={`${cap.includes(d) ? 'cap' : d < hari ? 'lewat' : ''} ${d === hari ? 'kini' : ''}`}>{d + 1}</span>)}</div>
  </Panggung>;
}
