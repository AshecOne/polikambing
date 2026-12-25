import './gaya.css';
import { useRef, useState } from 'preact/hooks';
import { sfx } from '../../inti/bunyi';
import { Tanda, Tetes } from '../../ui/Dasar';
import { Hanzi } from '../../ui/Hanzi';
import { Panggung, type Sutradara } from '../../ui/Peraga';
import { kotakBagian, pas, type Kotak } from './susun';

/* 女 + 子 → 好 "baik". 子 dijatuhkan ke sisi kiri dulu: tintanya berkurang dan kepingnya digeser ke kanan, seperti di permainannya. Lalu 女 tepat di kiri. */
const C = '好', SUKU = 'hǎo', ARTI = 'baik', BAGIAN = ['女', '子'], KEPING = ['口', '子', '马', '女'];
/** Di layar sentuh keping melayang sedikit di atas jari. */
const ANGKAT = 44;
interface Isi { ch: string; dari?: [number, number] }
type Titik = [number, number];
const tengah = ([x, y, w, h]: Kotak): Titik => [x + w / 2, y + h / 2];

export default function Contoh() {
  const [siap, setSiap] = useState(false), [isi, setIsi] = useState<(Isi | null)[]>([null, null]), [pakai, setPakai] = useState<number[]>([]);
  const [hantu, setHantu] = useState<{ n: number; x: number; y: number } | null>(null), [panah, setPanah] = useState<[Titik, Titik] | null>(null);
  const [tetes, setTetes] = useState(5), [utuh, setUtuh] = useState(false);
  const papan = useRef<HTMLDivElement>(null);
  const rect = siap ? kotakBagian('⿰', BAGIAN) : null, batas = rect ? rect[0][0] + rect[0][2] + 1 : 50;
  /** Letak keping yang sedang melayang di papan, 0..100. null = masih di luar papan. */
  const diPapan = (x: number, y: number): Titik | null => {
    const b = papan.current; if (!b) return null;
    const u = (x - b.offsetLeft) / b.offsetWidth * 100, v = (y - b.offsetTop) / b.offsetHeight * 100;
    return u >= 0 && u <= 100 && v >= 0 && v <= 100 ? [u, v] : null;
  };
  const bawa = async (p: Sutradara, n: number, ke: string): Promise<Titik> => {
    let di: Titik = [50, 50];
    await p.seret([`k${n}`, ke], { ms: 1300, saat: () => { const [x, y] = p.ujung; di = diPapan(x, y - ANGKAT) ?? di; setHantu({ n, x, y: y - ANGKAT }); } });
    setHantu(null); setPakai(a => [...a, n]);
    return di;
  };
  const di = hantu && diPapan(hantu.x, hantu.y);
  return <Panggung naskah={async p => {
    setIsi([null, null]); setPakai([]); setHantu(null); setPanah(null); setTetes(5); setUtuh(false);
    // glif harus termuat sebelum tintanya diukur: ukurannya diingat dan dipakai juga oleh permainannya
    await document.fonts.load('500 100px WenKai', C + KEPING.join('')).catch(() => {});
    setSiap(true); await p.tunggu(800);
    const t = tengah(kotakBagian('⿰', BAGIAN)[1]), d = await bawa(p, KEPING.indexOf('子'), 'kiri');
    setIsi([null, { ch: '子', dari: [d[0] - t[0], d[1] - t[1]] }]); setPanah([d, t]); setTetes(4); p.bunyi(sfx.salah);
    await p.tunggu(1500); setPanah(null);
    await bawa(p, KEPING.indexOf('女'), 'kiri');
    setIsi([{ ch: '女' }, { ch: '子' }]); p.bunyi(sfx.gores); p.sembunyi();
    await p.tunggu(650);
    setUtuh(true); p.bunyi(sfx.benar); await p.tunggu(2700);
  }}>
    <span class="rk-tetes"><Tetes sisa={tetes} /></span>
    <div class="rk-isyarat">
      <div class="rk-kata"><span class="rk-suku"><span class="py rk-tanya"><span>{SUKU}</span></span><span class="kt" lang="zh-CN"><span>{utuh ? C : ''}</span></span></span></div>
      <div class="rk-arti"><p>{ARTI}</p></div>
    </div>
    <div class="rk-papan rk-kecil" ref={papan}>
      {utuh ? <Hanzi c={C} mode="animasi" tunda={80} /> : <svg viewBox="0 0 100 100">
        {di && <rect class="rk-sorot" x={di[0] < batas ? 0 : batas} y={0} width={di[0] < batas ? batas : 100 - batas} height={100} />}
        <g class="rk-garis"><path d={`M${batas} 4V96`} /></g>
        {rect && isi.map((x, i) => x && <g key={i} class={x.dari ? 'rk-geser' : 'rk-tancap'} style={x.dari && { '--dx': `${x.dari[0]}px`, '--dy': `${x.dari[1]}px` }}><text transform={pas(x.ch, rect[i])} lang="zh-CN">{x.ch}</text></g>)}
        {panah && <Panah dari={panah[0]} ke={panah[1]} />}
      </svg>}
      <i data-p="kiri" style={{ position: 'absolute', left: '26%', top: `calc(50% + ${ANGKAT}px)` }} />
    </div>
    {utuh ? <p class="rk-rumus rk-jadi" lang="zh-CN"><span>{BAGIAN.join(' + ')}</span> <span>→ {C}</span></p>
      : <div class="rk-baki empat rk-rapat">{KEPING.map((ch, n) => <button key={ch} type="button" data-p={`k${n}`} class={`kt rk-keping ${pakai.includes(n) ? 'pakai' : ''} ${hantu?.n === n ? 'angkat' : ''}`}><span lang="zh-CN">{pakai.includes(n) ? '' : ch}</span></button>)}</div>}
    {utuh && <Tanda jenis="centang" class="rk-nilai" />}
    {hantu && <span class="kt rk-bayang" style={{ position: 'absolute', zIndex: 8, left: `${hantu.x}px`, top: `${hantu.y}px` }}><span lang="zh-CN">{KEPING[hantu.n]}</span></span>}
  </Panggung>;
}
/** Panah merah dari tempat keping dijatuhkan ke sisi yang benar, sama seperti di permainannya. */
function Panah({ dari: [x1, y1], ke: [x2, y2] }: { dari: Titik; ke: Titik }) {
  const a = Math.atan2(y2 - y1, x2 - x1), ujung = (d: number) => `${x2 - 8 * Math.cos(a + d)} ${y2 - 8 * Math.sin(a + d)}`;
  return <g class="td rk-panah"><path pathLength={1} d={`M${x1} ${y1}L${x2} ${y2}`} /><path pathLength={1} d={`M${ujung(.5)}L${x2} ${y2}L${ujung(-.5)}`} /></g>;
}
