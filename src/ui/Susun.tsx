import './susun.css';
import { useEffect, useState } from 'preact/hooks';
import { sfx } from '../inti/bunyi';
import { Tanda } from './Dasar';

/** Susun potongan dengan mengetuk. Ketuk lagi di baris atas untuk mengembalikan. */
export function Susun({ potong, benar, saatJawab }: { potong: string[]; benar: string; saatJawab: (tepat: boolean, jawab: string) => void }) {
  const [ambil, setA] = useState<number[]>([]);
  const [nilai, setN] = useState<boolean | null>(null);
  useEffect(() => { setA([]); setN(null); }, [benar]);
  const taruh = (i: number) => {
    if (nilai !== null) return; sfx.gores();
    const b = [...ambil, i]; setA(b);
    if (b.length === potong.length) { const j = b.map(x => potong[x]).join(''), ok = j === benar; setTimeout(() => { setN(ok); saatJawab(ok, j); }, 180); }
  };
  return <div class="ssn">
    <div class="atas" aria-label="Kalimatmu">{ambil.map((i, u) => <button key={i} class="kp" onClick={() => nilai === null && setA(ambil.filter((_, x) => x !== u))}>{potong[i]}</button>)}
      {nilai !== null && <Tanda jenis={nilai ? 'centang' : 'silang'} />}</div>
    <div class="bawah">{potong.map((p, i) => <button key={i} class="kp" disabled={ambil.includes(i)} onClick={() => taruh(i)}>{p}</button>)}</div>
  </div>;
}
