import '../ulang.css';
import { useState } from 'preact/hooks';
import { sfx } from '../../inti/bunyi';
import { Petak, Tanda } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';

/* Ingat dulu (awan pikiran), buka, lalu nilai sendiri: yang terpikir sama = Ingat, berbeda = Lupa. */
const SOAL = [{ a: 'air', h: '水', p: 'shuǐ', pikir: '水' }, { a: 'api', h: '火', p: 'huǒ', pikir: '木' }];

export default function Contoh() {
  const [no, setNo] = useState(0), [pikir, setPk] = useState(false), [buka, setB] = useState(false), [nilai, setN] = useState<boolean | null>(null), x = SOAL[no];
  return <Panggung class="igt2" naskah={async p => {
    for (const [i, s] of SOAL.entries()) {
      setNo(i); setPk(false); setB(false); setN(null); await p.tunggu(600);
      setPk(true); await p.tunggu(1100);
      await p.ketuk('tombol'); setB(true); p.bunyi(sfx.gores); await p.tunggu(900);
      const ok = s.pikir === s.h; await p.ketuk(ok ? 'ingat' : 'lupa'); setN(ok); p.bunyi(ok ? sfx.benar : sfx.salah); await p.tunggu(900);
    }
  }}>
    <p class="art">{x.a}</p>
    <div class="igt-ptk" lang="zh-CN">{buka ? <Petak h={x.h} p={x.p} s={2.5} /> : <Petak h=" " s={2.5} class="kosong2" />}
      {pikir && <span class="pikir han" key={no}>{x.pikir}{nilai !== null && <Tanda jenis={nilai ? 'centang' : 'silang'} />}</span>}</div>
    {buka ? <div class="dua2"><button class={`tbl garis ${nilai === false ? 'tekan' : ''}`} data-p="lupa">Lupa</button><button class="tbl" data-p="ingat">Ingat</button></div>
      : <button class="tbl penuh" data-p="tombol">Buka hanzinya</button>}
  </Panggung>;
}
