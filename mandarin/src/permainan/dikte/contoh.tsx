import './gaya.css';
import { useEffect, useState } from 'preact/hooks';
import type { Potong } from '../../inti/tipe';
import { putar, sfx, siapkan } from '../../inti/bunyi';
import { Tanda, Tetes } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';

/* 老师 lǎoshī: 老 benar, lalu 是 (shì) terketuk padahal bunyinya shī, lalu 师. */
const AU: Potong = ['k1-1', 38.7, .8], JAWAB = ['老', '师'], KISI = [...'书老是你高师好十'], KELIRU = '是';

export default function Contoh() {
  const [bunyi, setB] = useState(false), [isi, setI] = useState(0), [coret, setC] = useState(false), [nada, setN] = useState(false), [usai, setU] = useState(false), [tetes, setT] = useState(5);
  useEffect(() => siapkan(AU), []);
  return <Panggung class="dikte-contoh" naskah={async p => {
    const dengar = () => putar(AU).catch(() => {});
    setB(false); setI(0); setC(false); setN(false); setU(false); setT(5); await p.tunggu(600);
    await p.ketuk('dengar'); setB(true); p.bunyi(dengar); await p.tunggu(900); setB(false);
    await p.ketuk('老'); setI(1); p.bunyi(sfx.gores); await p.tunggu(350);
    await p.ketuk(KELIRU); setC(true); setN(true); setT(4); p.bunyi(sfx.salah); await p.tunggu(1400);
    await p.ketuk('师'); setC(false); setI(2); p.bunyi(sfx.benar); p.sembunyi(); await p.tunggu(600);
    setU(true); setB(true); p.bunyi(dengar); await p.tunggu(900); setB(false); await p.tunggu(800);
  }}>
    <div style={{ display: 'flex', justifyContent: 'flex-end', height: 'var(--u)', alignItems: 'center' }}><Tetes sisa={tetes} /></div>
    <div class="dikte-baris" lang="zh-CN" style={{ '--s': 'calc(var(--u)*2)', marginLeft: 'calc(var(--u)*2)' }}>{JAWAB.map((h, i) => <span key={h} class={`dikte-kotak ${i === isi ? 'giliran' : ''}`}>
      {i < isi ? <span class="dikte-h">{h}</span> : coret && i === isi ? <><span class="dikte-h merah">{KELIRU}</span><Tanda jenis="silang" /></> : null}
      {nada && i === 1 && <em><span>nada</span></em>}
    </span>)}</div>
    <div class="dikte-tengah">
      <button data-p="dengar" class={`dikte-putar ${bunyi ? 'bunyi' : ''}`}><svg viewBox="0 0 26 26"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg></button>
      <div class="dikte-status">{coret && <p><span class="dikte-suku merah"><span lang="zh-CN">{KELIRU}</span><b>shì</b></span> <span class="dikte-suku"><b>shī</b></span></p>}</div>
    </div>
    {usai ? <div class="dikte-usai"><p class="dikte-py">lǎoshī</p><p class="dikte-arti">guru</p></div>
      : <div class="dikte-kisi" lang="zh-CN">{KISI.map(h => <button key={h} data-p={h} class={coret && h === KELIRU ? 'keliru' : ''}>{h}{coret && h === KELIRU && <Tanda jenis="silang" />}</button>)}</div>}
  </Panggung>;
}
