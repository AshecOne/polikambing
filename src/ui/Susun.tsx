import './susun.css';
import { useEffect, useState } from 'preact/hooks';
import { sfx } from '../inti/bunyi';
import { Tanda } from './Dasar';

/** Susun potongan dengan mengetuk. Ketuk lagi di baris atas untuk mengembalikan. */
export function Susun({ potong, benar, saatJawab, tes, awal }: { potong: string[]; benar: string; saatJawab: (tepat: boolean, jawab: string, urut: number[]) => void; tes?: boolean; awal?: number[] }) {
  const [ambil, setA] = useState<number[]>(awal ?? []);
  const [nilai, setN] = useState<boolean | null>(null);
  useEffect(() => { setA(awal ?? []); setN(null); }, [benar]);
  const taruh = (i: number) => {
    if (nilai !== null) return; sfx.gores();
    const b = [...ambil, i]; setA(b);
    if (b.length === potong.length) { const j = b.map(x => potong[x]).join(''), ok = j === benar; if (tes) saatJawab(ok, j, b); else setTimeout(() => { setN(ok); saatJawab(ok, j, b); }, 180); }
  };
  return <div class="ssn">
    <div class="atas" aria-label="Kalimatmu">{ambil.map((i, u) => <button key={i} class="kp" onClick={() => nilai === null && setA(ambil.filter((_, x) => x !== u))}>{potong[i]}</button>)}
      {nilai !== null && <Tanda jenis={nilai ? 'centang' : 'silang'} />}</div>
    <div class="bawah">{potong.map((p, i) => <button key={i} class="kp" disabled={ambil.includes(i)} onClick={() => taruh(i)}>{p}</button>)}</div>
  </div>;
}
