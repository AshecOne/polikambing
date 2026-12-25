import './gaya.css';
import { useState } from 'preact/hooks';
import { sfx } from '../../inti/bunyi';
import { Tanda } from '../../ui/Dasar';
import { Panggung, type Sasaran } from '../../ui/Peraga';
import { JATAH, N, type Isi } from './papan';

/* Lima baris pertama papan, di tengah partai. Empat giliran dengan aturan yang sama seperti aslinya:
   dua petak direbut → lawan menghadang satu kali; satu jawaban meleset → lawan melangkah; petak yang meleset masih kosong → direbut, lima sebaris. */
const BARIS = 5, AWAL: Isi[] = Array.from({ length: N * BARIS }, (_, c) => (c === 17 || c === 18 ? 1 : c === 28 ? 2 : 0));
const ARTI = ['kucing', 'air', 'teh', 'buku'];
interface Giliran { h: string; p: string; kunci: number; petak: number; jawab: number; lawan?: number }
const GILIRAN: Giliran[] = [
  { h: '水', p: 'shuǐ', kunci: 1, petak: 19, jawab: 1 },
  { h: '猫', p: 'māo', kunci: 0, petak: 20, jawab: 0, lawan: 21 },
  { h: '书', p: 'shū', kunci: 3, petak: 16, jawab: 2, lawan: 14 },
  { h: '茶', p: 'chá', kunci: 2, petak: 16, jawab: 2 },
];

export default function Contoh() {
  const [papan, setP] = useState(AWAL), [g, setG] = useState<Giliran | null>(null), [buka, setB] = useState(false), [rebut, setR] = useState(0), [baru, setBaru] = useState(-1), [menang, setM] = useState(false);
  const keliru = !!g && buka && g.jawab !== g.kunci;
  return <Panggung class="lm-contoh" naskah={async p => {
    const ketuk = async (s: Sasaran) => { await p.ke(s, 480); await p.tunggu(90); await p.tekan(); await p.lepas(); };
    let isi = AWAL.slice(), n = 0;
    const taruh = (c: number, v: Isi) => { isi = isi.slice(); isi[c] = v; setP(isi); };
    setP(isi); setG(null); setB(false); setR(0); setBaru(-1); setM(false); await p.tunggu(600);
    for (const x of GILIRAN) {
      const ok = x.jawab === x.kunci;
      await ketuk(`c${x.petak}`); setBaru(-1); setB(false); setG(x); p.bunyi(sfx.gores); await p.tunggu(340);
      await ketuk(`o${x.jawab}`); setB(true); p.bunyi(ok ? sfx.benar : sfx.salah);
      if (ok) { taruh(x.petak, 1); setR(++n); }
      if (x === GILIRAN[GILIRAN.length - 1]) { setM(true); p.sembunyi(); await p.tunggu(1600); return; }
      await p.tunggu(ok ? 600 : 750);
      if (x.lawan !== undefined) { taruh(x.lawan, 2); setBaru(x.lawan); p.bunyi(sfx.gores); await p.tunggu(800); if (ok) { n = 0; setR(0); } }
    }
  }}>
    <div class="lm-papan">
      {papan.map((v, c) => <button key={c} data-p={`c${c}`} class={g?.petak === c && !buka ? 'pilih' : g?.petak === c && keliru ? 'luput' : c === baru ? 'baru' : ''}>
        {v === 1 && <Tanda jenis="lingkar" warna="var(--tin)" />}{v === 2 && <Tanda jenis="silang" />}</button>)}
      <svg class="lm-garis" viewBox={`0 0 ${N} ${BARIS}`}>{menang && <path class="menang" d="M.08 2.5Q2.5 2.57 4.92 2.5" pathLength={1} />}</svg>
    </div>
    <div class="lm-giliran"><span>{Array.from({ length: JATAH }, (_, i) => <i key={i} class={i < rebut ? 'isi' : ''} />)}</span><Tanda jenis="silang" class={rebut >= JATAH || keliru ? 'giat' : ''} /></div>
    <div style={{ visibility: g ? 'visible' : 'hidden' }}>
      <div class="lm-kata" style={{ '--s': 'calc(var(--u)*1.5)' }}><div class="lm-hz"><div class="lm-py"><span>{g?.p}</span></div><div class="bar" lang="zh-CN"><span class="kt"><span>{g?.h}</span></span></div></div></div>
      <div class="lm-pil">{ARTI.map((a, i) => <button key={a} data-p={`o${i}`} class={!buka || !g ? '' : i === g.kunci ? 'kunci' : i === g.jawab ? 'keliru' : 'lain'}><span>{a}</span>{keliru && i === g!.jawab && <Tanda jenis="silang" />}</button>)}</div>
    </div>
  </Panggung>;
}
