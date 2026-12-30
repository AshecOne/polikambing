import './susun.css';
import { useEffect, useState } from 'preact/hooks';
import { sfx } from '../inti/bunyi';
import { Tanda } from './Dasar';

/** Susun potongan dengan mengetuk. Ketuk lagi di baris atas untuk mengembalikan. */
/** `juga` = susunan lain yang sama benarnya. */
export function Susun({ potong, benar, juga, saatJawab, tes, awal }: { potong: string[]; benar: string; juga?: string[]; saatJawab: (tepat: boolean, jawab: string, urut: number[]) => void; tes?: boolean; awal?: number[] }) {
  const [ambil, setA] = useState<number[]>(awal ?? []);
  const [nilai, setN] = useState<boolean | null>(null);
  useEffect(() => { setA(awal ?? []); setN(null); }, [benar]);
  const taruh = (i: number) => {
    if (nilai !== null) return; sfx.gores();
    const b = [...ambil, i]; setA(b);
    if (b.length === potong.length) { const j = b.map(x => potong[x]).join(''), ok = j === benar || !!juga?.includes(j); if (tes) saatJawab(ok, j, b); else setTimeout(() => { setN(ok); saatJawab(ok, j, b); }, 180); }
  };
  return <div class="ssn">
    <div class="atas" role="group" aria-label="Kalimatmu. Ketuk potongan untuk mengembalikannya" lang="zh-CN">{ambil.map((i, u) => <button key={i} class="kp" onClick={() => nilai === null && setA(ambil.filter((_, x) => x !== u))}>{potong[i]}</button>)}
      {nilai !== null && <Tanda jenis={nilai ? 'centang' : 'silang'} />}</div>
    {nilai === null && <div class="bawah" role="group" aria-label="Potongan kalimat" lang="zh-CN">{potong.map((p, i) => <button key={i} class="kp" disabled={ambil.includes(i)} onClick={() => taruh(i)}>{p}</button>)}</div>}
  </div>;
}
