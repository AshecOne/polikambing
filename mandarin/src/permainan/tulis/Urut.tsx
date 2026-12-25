/* Tulis tanpa menggambar: pilih goresan berikutnya di antara empat gambar kecil. Untuk pemain yang tidak bisa atau tidak sedang ingin menggambar:
   bisa lewat ketukan, tombol 1 sampai 4, atau pembaca layar (tiap goresan punya nama: arah dan letaknya). */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Goresan } from '../../inti/data';
import { acak } from '../../inti/util';
import { Tanda } from '../../ui/Dasar';
import { useFokus } from '../fokus';
import { titip } from '../uji';
import type { Kendali } from './Petak7';

type Median = number[][];
/* koordinat data: x 0..1024, y 900 (atas) .. -124 (bawah) */
const pangkal = (m: Median) => m[0], ujung = (m: Median) => m[m.length - 1];
const jauh = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const panjang = (m: Median) => m.slice(1).reduce((s, q, i) => s + jauh(q, m[i]), 0);

/** Nama goresan menurut arah dan letaknya, mis. "mendatar, atas". */
export function namaGores(m: Median): string {
  const [a, b] = [pangkal(m), ujung(m)], dx = b[0] - a[0], dy = b[1] - a[1], l = panjang(m), lurus = jauh(a, b) / (l || 1);
  const bentuk = l < 230 ? 'titik' : lurus < .86 ? 'berbelok'
    : Math.abs(dy) < Math.abs(dx) * .4 ? 'mendatar' : Math.abs(dx) < Math.abs(dy) * .22 ? 'tegak'
      : dy > 0 ? 'naik ke kanan' : dx < 0 ? 'miring ke kiri bawah' : 'miring ke kanan bawah';
  const xs = m.map(q => q[0]), ys = m.map(q => 900 - q[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
  const mendatar = x < 390 ? 'kiri' : x > 634 ? 'kanan' : '', tegak = y < 390 ? 'atas' : y > 634 ? 'bawah' : '';
  return `${bentuk}, ${[mendatar, tegak].filter(Boolean).join(' ') || 'tengah'}`;
}
/** Dua goresan yang nyaris bertumpuk tidak boleh jadi dua pilihan: pemain tidak bisa membedakannya. */
export const mirip = (a: Median, b: Median) => jauh(pangkal(a), pangkal(b)) < 150 && jauh(ujung(a), ujung(b)) < 150;

export interface Calon { d: string; m: Median; benar: boolean }
/** Empat calon goresan ke-`ke`: yang benar, goresan yang belum gilirannya, lalu goresan hanzi lain. */
export function calonGores(data: Goresan, ke: number, asing: Goresan[]): Calon[] {
  const kunci: Calon = { d: data.strokes[ke], m: data.medians[ke], benar: true }, o = [kunci];
  const tambah = (d: string, m: Median, ketat: boolean) => {
    if (o.length >= 4 || o.some(x => mirip(x.m, m) || (ketat && namaGores(x.m) === namaGores(m)))) return;
    o.push({ d, m, benar: false });
  };
  const sisa = acak(data.strokes.map((_, i) => i).filter(i => i > ke)), luar = acak(asing.flatMap(g => g.strokes.map((d, i) => ({ d, m: g.medians[i] })))).filter(x => !data.medians.some(m => mirip(m, x.m)));
  for (const ketat of [true, false]) { for (const i of sisa.slice(0, ketat ? 2 : 9)) tambah(data.strokes[i], data.medians[i], ketat); for (const x of luar) tambah(x.d, x.m, ketat); }
  return acak(o);
}

const Aksara = ({ children }: { children: preact.ComponentChildren }) => <svg viewBox="-60 -60 1144 1144" aria-hidden="true"><g transform="translate(0 900) scale(1 -1)">{children}</g></svg>;

export function Urut({ data, asing, jiplak, kendali, saatGores, saatSelesai }: {
  data: Goresan; asing: Goresan[]; jiplak: boolean; kendali?: { current: Kendali | null }; saatGores: (benar: boolean) => void; saatSelesai: () => void;
}) {
  const [ke, setKe] = useState(0), [luput, setLuput] = useState<number[]>([]), [sorot, setSorot] = useState(false);
  const n = data.strokes.length, calon = useMemo(() => (ke < n ? calonGores(data, ke, asing) : []), [ke]);
  const kunci = useRef(false), baris = useRef<HTMLDivElement>(null);
  useFokus(baris, []);
  useEffect(() => titip({ main: 'tulis', cara: 'pilih', jiplak, benar: calon.findIndex(x => x.benar), sisa: n - ke }), [ke]);
  useEffect(() => {
    if (kendali) kendali.current = { tunjuk: () => setSorot(true) };
    return () => { if (kendali) kendali.current = null; };
  }, []);
  const pilih = (i: number) => {
    const x = calon[i];
    if (!x || kunci.current || luput.includes(i)) return;
    if (!x.benar) { setLuput([...luput, i]); saatGores(false); return; }
    saatGores(true); setKe(ke + 1); setLuput([]); setSorot(false);
    if (ke + 1 >= n) { kunci.current = true; saatSelesai(); }
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key >= '1' && e.key <= '4') pilih(+e.key - 1); };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });
  const nama = calon.map(x => namaGores(x.m)), rinci = (i: number) => (nama.indexOf(nama[i]) === nama.lastIndexOf(nama[i]) ? nama[i]
    : `${nama[i]}, pangkalnya ${Math.round(pangkal(calon[i].m)[0] / 10.24)} persen dari kiri dan ${Math.round((900 - pangkal(calon[i].m)[1]) / 10.24)} persen dari atas`);
  return <>
    <span class="kt tl-papan tl-lihat"><Aksara>
      {jiplak && data.strokes.map((d, i) => i >= ke && <path key={`b${i}`} class={i === ke ? 'tl-giliran' : 'tl-bayang'} d={d} />)}
      {data.strokes.slice(0, ke).map((d, i) => <path key={i} d={d} />)}
      {sorot && ke < n && <path class="tl-merah" d={data.strokes[ke]} />}
    </Aksara></span>
    <div class="tl-calon" ref={baris} tabIndex={-1} role="group" aria-label={`Goresan ke-${Math.min(ke + 1, n)} dari ${n}. Pilih goresan berikutnya, tombol 1 sampai 4.`}>
      {calon.map((x, i) => <button key={`${ke}-${i}`} class={sorot && x.benar ? 'kunci' : ''} disabled={luput.includes(i)} onClick={() => pilih(i)} aria-label={rinci(i)}>
        <Aksara>{data.strokes.slice(0, ke).map((d, j) => <path key={j} class="tl-bayang" d={d} />)}<path d={x.d} /></Aksara>
        {luput.includes(i) && <Tanda jenis="silang" />}
      </button>)}
    </div>
    <span class="sr" aria-live="polite">{ke >= n ? 'Semua goresan terpasang.' : luput.length ? 'Bukan itu. Coba yang lain.' : `Goresan ke-${ke + 1} dari ${n}.`}</span>
  </>;
}
