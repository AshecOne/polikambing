import '../../ui/kuis.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { kataHanzi, muatLevel } from '../../inti/data';
import { putarKata, sfx } from '../../inti/bunyi';
import { Tanda } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';

/* Dengar 水, putar sekali lagi, lalu pilih artinya. */
const ISI = ['buku', 'air', 'orang'], KUNCI = 1;

export default function Contoh() {
  const [bunyi, setB] = useState(false), [pilih, setP] = useState(false), hidup = useRef(true);
  useEffect(() => { hidup.current = true; void muatLevel(1).catch(() => {}); return () => { hidup.current = false; }; }, []);
  const ucap = () => void muatLevel(1).then(() => { const k = kataHanzi('水'); if (k && hidup.current) void putarKata(k); }).catch(() => {});
  return <Panggung naskah={async p => {
    setB(false); setP(false); await p.tunggu(500);
    setB(true); p.bunyi(ucap); await p.tunggu(1300); setB(false); await p.tunggu(200);
    await p.ketuk('suara'); setB(true); p.bunyi(ucap); await p.tunggu(1300); setB(false);
    await p.ketuk('jawab'); setP(true); p.bunyi(sfx.benar); await p.tunggu(500); p.sembunyi(); await p.tunggu(1000);
  }}>
    <div class="bigspk"><button class={`spk ${bunyi ? 'bunyi' : ''}`} data-p="suara"><svg viewBox="0 0 26 26"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg></button></div>
    <div class="pil">{ISI.map((a, i) => <button key={a} data-p={i === KUNCI ? 'jawab' : undefined} class={pilih ? (i === KUNCI ? 'kunci' : 'lain') : ''}><span class="no">{'甲乙丙'[i]}</span><span>{a}</span>{pilih && i === KUNCI && <Tanda jenis="centang" />}</button>)}</div>
  </Panggung>;
}
