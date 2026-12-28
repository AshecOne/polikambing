import './gaya.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Potong } from '../../inti/tipe';
import { muatSuku } from '../../inti/data';
import { putar, sfx, siapkan } from '../../inti/bunyi';
import { Tanda, Tetes } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';
import { Sketsa } from './Sketsa';
import { KETERANGAN } from './soal';

/* bā terdengar dan ditebak benar, lalu pà terdengar tetapi yang terketuk bà. */
const ADEGAN = [{ p: ['bā', 'pā'], kunci: 'ba1', jawab: 0, pilih: 0 }, { p: ['bà', 'pà'], kunci: 'pa4', jawab: 1, pilih: 0 }] as const;

export default function Contoh() {
  const [n, setN] = useState(0), [pilih, setP] = useState<number | null>(null), [bunyi, setB] = useState(false), [tetes, setT] = useState(5), suku = useRef<Record<string, Potong>>({});
  useEffect(() => { void muatSuku().then(s => { suku.current = s; ADEGAN.forEach(a => siapkan(s[a.kunci])); }, () => {}); }, []);
  const a = ADEGAN[n];
  return <Panggung class="embus-contoh" naskah={async p => {
    setN(0); setP(null); setB(false); setT(5); await p.tunggu(600);
    for (const [i, x] of ADEGAN.entries()) {
      const dengar = () => { const au = suku.current[x.kunci]; return au && putar(au).catch(() => {}); };
      setN(i); setP(null); await p.ketuk('dengar'); setB(true); p.bunyi(dengar); await p.tunggu(800); setB(false);
      await p.ketuk(`k${x.pilih}`); setP(x.pilih); if (x.pilih !== x.jawab) setT(4); p.bunyi(x.pilih === x.jawab ? sfx.benar : sfx.salah); await p.tunggu(700);
      if (x.pilih !== x.jawab) { p.bunyi(dengar); await p.tunggu(900); }
      await p.tunggu(700);
    }
    p.sembunyi(); await p.tunggu(700);
  }}>
    <div style={{ display: 'flex', justifyContent: 'flex-end', height: 'var(--u)', alignItems: 'center' }}><Tetes sisa={tetes} /></div>
    <div class="embus-atas"><button data-p="dengar" class={`embus-putar ${bunyi ? 'bunyi' : ''}`}><svg viewBox="0 0 26 26"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg></button></div>
    <div class="embus-dua">{a.p.map((x, i) => <button key={i} data-p={`k${i}`} class={pilih !== null && i === a.jawab ? 'betul' : pilih === i ? 'keliru' : ''}><Sketsa jenis="embus" sisi={i as 0 | 1} /><b>{x}</b><small>{KETERANGAN.embus[i]}</small>{pilih === i && i !== a.jawab && <Tanda jenis="silang" />}</button>)}</div>
  </Panggung>;
}
