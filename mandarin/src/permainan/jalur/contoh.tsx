import './gaya.css';
import { useState } from 'preact/hooks';
import { sfx } from '../../inti/bunyi';
import { Tanda, Tetes } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';

/* 我在家喝茶 "Saya minum teh di rumah". Pertama ditarik dengan urutan Indonesia (我喝茶在家): tintanya berkurang dan tempat yang benar ditunjukkan. Lalu tempatnya didahulukan.
   Seperti papan aslinya, jebakan urutan Indonesianya ikut tertanam, dan sisanya kata pengecoh. */
const SEL = ['我', '在', '书', '是', '喝', '家', '喝', '茶', '茶', '在', '家', '猫'], KOLOM = 4;
const BENAR = [0, 1, 5, 6, 7], SALAH = [0, 4, 8, 9, 10], RUAS = BENAR.length - 1;
const tengah = (i: number): [number, number] => [i % KOLOM + .5, Math.floor(i / KOLOM) + .5];
/** Garis pena sepanjang `maju` petak; -1 = belum mulai. */
const garis = (j: number[], maju: number) => {
  if (maju < 0) return '';
  const n = Math.min(RUAS, Math.floor(maju)), s = j.slice(0, n + 1).map((i, k) => `${k ? 'L' : 'M'}${tengah(i).join(' ')}`).join('');
  if (n === RUAS) return s;
  const [x, y] = tengah(j[n]), [u, v] = tengah(j[n + 1]), f = maju - n;
  return `${s}L${x + (u - x) * f + (maju ? 0 : .001)} ${y + (v - y) * f}`;
};
/** Petak yang sudah tersentuh: tertangkap sedikit sebelum jarinya sampai di tengah. */
const kena = (maju: number) => maju < 0 ? 0 : Math.floor(maju + .46) + 1;

export default function Contoh() {
  const [jalur, setJ] = useState(SALAH), [maju, setM] = useState(-1), [mode, setMode] = useState<'gambar' | 'salah' | 'benar'>('gambar'), [koreksi, setK] = useState(false), [tetes, setT] = useState(5);
  const lewat = jalur.slice(0, kena(maju)), isi = (koreksi ? BENAR : lewat).map(i => SEL[i]);
  return <Panggung naskah={async p => {
    const tarik = async (j: number[], ms: number) => {
      let n = 0;
      setJ(j); setM(-1); setMode('gambar'); setK(false);
      await p.seret(j.map(i => `s${i}`), { ms, saat: m => { if (kena(m * RUAS) !== n) { n = kena(m * RUAS); p.bunyi(sfx.gores); } setM(m * RUAS); } });
    };
    setM(-1); setMode('gambar'); setK(false); setT(5); await p.tunggu(1000);
    await tarik(SALAH, 2300); setMode('salah'); setT(4); p.bunyi(sfx.salah); await p.tunggu(900);
    setK(true); await p.tunggu(1700);
    setM(-1); setMode('gambar'); setK(false); await p.tunggu(300);
    await tarik(BENAR, 2700); setMode('benar'); p.bunyi(sfx.benar); p.sembunyi(); await p.tunggu(1700);
  }}>
    <div style={{ display: 'flex', justifyContent: 'flex-end', height: 'var(--u)', alignItems: 'center' }}><Tetes sisa={tetes} /></div>
    <p class="jl-soal" style={{ minHeight: 'var(--u)' }}>Saya minum teh di rumah.</p>
    <div class={`jl-baris ${mode}`} lang="zh-CN" style={{ minHeight: 'calc(var(--u)*1.25)' }}>{BENAR.map((_, i) => <span key={`${i}${isi[i] ?? ''}`} class={`jl-slot ${isi[i] ? 'isi' : ''} ${koreksi && i === 1 ? 'stab' : ''}`}>{isi[i] ?? ''}</span>)}</div>
    <div class="jl-cat" style={{ minHeight: 'calc(var(--u)*.75)' }}>{mode === 'benar' && <p class="py">wǒ zài jiā hē chá</p>}</div>
    <div class={`jl-papan ${mode}`} style={{ gridTemplateColumns: `repeat(${KOLOM},calc(var(--u)*2))`, gridAutoRows: 'calc(var(--u)*2)' }}>
      {SEL.map((h, i) => <div key={i} data-p={`s${i}`} class={`jl-sel ${lewat.includes(i) ? 'kena' : ''}`}><span lang="zh-CN" style={{ fontSize: 'calc(var(--u)*.76)' }}>{h}</span></div>)}
      <svg class="jl-svg" viewBox="0 0 4 3" width="100%" height="100%">
        <path class="jl-garis" d={garis(jalur, maju)} style={{ strokeWidth: '.36' }} />
        {mode !== 'benar' && <circle class="jl-titik" cx={.16} cy={.16} r={.064} />}
      </svg>
      {mode === 'salah' && <span class="jl-lingkar" style={{ left: 0, top: 'calc(var(--u)*2)', width: 'calc(var(--u)*2)', height: 'calc(var(--u)*2)' }}><Tanda jenis="lingkar" /></span>}
      {koreksi && <svg class="jl-svg atas" viewBox="0 0 4 3" width="100%" height="100%"><g class="jl-panah"><path pathLength={1} d="M.71 1.29Q.76 .79 1.26 .74" /><path pathLength={1} d="M1.11 .67L1.26 .74L1.12 .84" /></g></svg>}
    </div>
  </Panggung>;
}
