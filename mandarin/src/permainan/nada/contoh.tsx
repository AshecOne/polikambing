import './gaya.css';
import { useEffect, useState } from 'preact/hooks';
import type { Potong } from '../../inti/tipe';
import { putar, sfx, siapkan } from '../../inti/bunyi';
import { Tanda, Tetes } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';
import { bentuk, jalur, type Titik } from './nada';

/* 高兴 gāoxìng: satu goresan per suku. Percobaan pertama suku keduanya digambar naik (nada 2), padahal bunyinya jatuh (nada 4). */
const AU: Potong = ['k1-1', 1.14, .82], NADA = [1, 4], POLOS = ['gao', 'xing'], BUNYI = ['gāo', 'xìng'];
const K = 40, Y = (tingkat: number) => (6 - tingkat) * K;
const garisNada = (i: number, t: number): Titik[] => bentuk(t, i === 0).map(([x, y]) => [(4 * i + .5 + x * 3) * K, Y(y)]);
/** Dari koordinat paranada (8 × 6 kotak) ke bagian panggung: di atasnya ada tinta (1 kotak) dan soal (2), di bawahnya pinyin (1). */
const diPanggung = ([x, y]: Titik) => [x / (8 * K), (y / K + 3) / 10] as const;

export default function Contoh() {
  const [bunyi, setB] = useState(false), [gores, setG] = useState<[nada: number, maju: number][]>([]), [periksa, setP] = useState(false), [tetes, setT] = useState(5);
  useEffect(() => siapkan(AU), []);
  const aktif = gores.filter(g => g[1] >= 1).length;
  return <Panggung naskah={async p => {
    const kosong = () => { setG([]); setP(false); };
    kosong(); setB(false); setT(5); await p.tunggu(400);
    await p.ketuk('dengar'); setB(true); p.bunyi(() => putar(AU).catch(() => {})); await p.tunggu(850); setB(false);
    for (const kedua of [2, 4]) {
      for (const [i, t] of [[0, 1], [1, kedua]] as const) {
        let mulai = true;
        await p.seret(garisNada(i, t).map(diPanggung), { ms: 560, saat: m => { if (mulai) { mulai = false; p.bunyi(sfx.gores); } setG(g => [...g.slice(0, i), [t, m]]); } });
      }
      const tepat = kedua === NADA[1];
      p.sembunyi(); await p.tunggu(220);
      setP(true); p.bunyi(tepat ? sfx.benar : sfx.salah); if (!tepat) setT(4);
      await p.tunggu(tepat ? 1200 : 1500);
      if (!tepat) { kosong(); await p.tunggu(200); }
    }
  }}>
    <div style={{ display: 'flex', justifyContent: 'flex-end', height: 'var(--u)', alignItems: 'center' }}><Tetes sisa={tetes} /></div>
    <div class="nd-soal">
      <button data-p="dengar" class={`nd-putar ${bunyi ? 'bunyi' : ''}`}><svg viewBox="0 0 26 26"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg></button>
      <div><p class="nd-arti">senang; gembira</p>{periksa && <p class="nd-han" lang="zh-CN">高兴</p>}</div>
    </div>
    <svg class="nd-papan" viewBox={`0 0 ${8 * K} ${6 * K}`} style={{ height: 'calc(var(--u)*6)' }}>
      {[1, 2, 3, 4, 5].map(t => <path key={t} class="nd-garis" d={`M0 ${Y(t)}H${8 * K}`} />)}
      {[1, 5].map(t => <text key={t} class="nd-angka" x={-K * .45} y={Y(t) + 5}>{t}</text>)}
      <path class="nd-sekat" d={`M${4 * K} ${K * .5}V${5.5 * K}`} />
      {gores.map(([t, maju], i) => <path key={i} class={`nd-pena ${periksa ? (t === NADA[i] ? 'nd-lama' : 'nd-meleset') : ''}`} d={jalur(garisNada(i, t))} pathLength={1} style={maju < 1 ? { strokeDasharray: `${maju} 2` } : {}} />)}
      {periksa && gores.map(([t], i) => <path key={`k${i}`} class={`nd-kunci ${t === NADA[i] ? '' : 'nd-koreksi'}`} d={jalur(garisNada(i, NADA[i]))} pathLength={1} />)}
    </svg>
    <div class="nd-py">{POLOS.map((s, i) => { const tepat = gores[i]?.[0] === NADA[i]; return <span key={s} style={{ left: `calc(var(--u)*${4 * i})`, width: 'calc(var(--u)*4)' }}>
      <b class={periksa ? (tepat ? 'nd-tepat' : 'nd-merah') : i === Math.min(aktif, 1) ? 'stab' : ''}>{periksa ? BUNYI[i] : s}</b>
      {periksa && <Tanda jenis={tepat ? 'centang' : 'silang'} warna={tepat ? 'var(--tin)' : undefined} />}
    </span>; })}</div>
  </Panggung>;
}
