import './lembar.css';
import '../ui/kuis.css';
import { useState } from 'preact/hooks';
import { putar, sfx } from '../inti/bunyi';
import { Tanda } from '../ui/Dasar';
import { Hanzi } from '../ui/Hanzi';
import { Panggung } from '../ui/Peraga';

/* Isi satu dudukan, dipersingkat jadi satu kata: 水 "air" menulis dirinya, didengar, Lanjut, lalu artinya ditanya. */
const PILIH = ['teh', 'air', 'nasi'], KUNCI = 1;
const suara = () => putar(['k1-3', 23.35, 0.87]).catch(() => { /* tanpa suara pun peragaannya jelas */ });

export default function Contoh() {
  const [soal, setSoal] = useState(false), [bunyi, setB] = useState(false), [jawab, setJ] = useState(false), [maju, setM] = useState(0);
  return <Panggung naskah={async p => {
    setSoal(false); setB(false); setJ(false); setM(0);
    await p.tunggu(2900);   // empat goresan 水 selesai ditulis
    await p.ketuk('spk'); setB(true); p.bunyi(suara); await p.tunggu(1000); setB(false);
    await p.ketuk('lanjut'); p.bunyi(sfx.gores); setSoal(true); setM(1);
    await p.tunggu(900);
    await p.ketuk('kunci'); setJ(true); setM(2); p.bunyi(sfx.benar);
    await p.tunggu(700); p.sembunyi(); await p.tunggu(900);
  }}>
    <div style={{ height: 'var(--u)', display: 'flex', alignItems: 'center', paddingRight: '9px' }}><span class="refil"><i style={{ width: `calc((100% - 6px)*${maju / 2})` }} /></span></div>
    <div style={{ height: 'calc(var(--u)*9)', display: 'flex', flexDirection: 'column' }}>{!soal ? <>
      <div class="huruf" lang="zh-CN" style={{ '--s': 'calc(var(--u)*3.5)' }}><div class="pyb"><span>shuǐ</span></div><div class="bar"><Hanzi c="水" mode="animasi" tunda={400} /></div></div>
      <div class="arti"><div class="mkn"><span data-p="spk" class={`spk ${bunyi ? 'bunyi' : ''}`}><svg viewBox="0 0 26 26"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg></span><div><p class="a">air</p></div></div></div>
      <span class="tbl" data-p="lanjut" style={{ marginTop: 'auto' }}>Lanjut</span>
    </> : <>
      <p class="besar han" lang="zh-CN">水</p>
      <div class="pil">{PILIH.map((t, i) => <button key={t} data-p={i === KUNCI ? 'kunci' : undefined} class={jawab ? (i === KUNCI ? 'kunci' : 'lain') : ''}>
        <span class="no">{'甲乙丙'[i]}</span><span>{t}</span>{jawab && i === KUNCI && <Tanda jenis="centang" />}</button>)}</div>
    </>}</div>
  </Panggung>;
}
