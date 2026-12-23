import './gaya.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Kata, PropsMain } from '../../inti/tipe';
import { muatKomponen, useBahan, type Komponen } from '../../inti/data';
import { catat } from '../../inti/simpan';
import { minimGerak, pecahPinyin } from '../../inti/util';
import { sfx, siapkan } from '../../inti/bunyi';
import { Bilah, Dengar, Kaki, Tanda } from '../../ui/Dasar';
import { Hanzi } from '../../ui/Hanzi';
import { arahDari, kotakBagian, muatSisi, pas, rakitanLain, sisiUtama, sorotArah, susunPutaran, NAMA_ARAH, type Arah, type Kotak, type Soal } from './susun';

const BANYAK = 10, TETES = 5;
interface Seret { n: number; x: number; y: number; arah: Arah | null; geser: boolean }
interface Pasang { ch: string; dari?: [number, number] }
interface Keadaan { isi: (Pasang | null)[]; pakai: number[]; coret: number[]; pesan: { t: string; merah?: boolean } | null; panah: [number, number, number, number] | null; utuh: boolean }
const awal = (): Keadaan => ({ isi: [null, null], pakai: [], coret: [], pesan: null, panah: null, utuh: false });
const tengah = ([x, y, w, h]: Kotak): [number, number] => [x + w / 2, y + h / 2];

export default function Rakit({ lingkup, onSelesai, onKeluar }: PropsMain) {
  const { bahan, galat } = useBahan(lingkup);
  const [data, setData] = useState<{ soal: Soal[]; K: Record<string, Komponen> } | null>(null);
  const [no, setNo] = useState(0);
  const [z, setZ] = useState<Keadaan>(awal);
  const [tetes, setTetes] = useState(TETES);
  const [pilih, setPilih] = useState<number | null>(null);
  const [seret, setSeret] = useState<Seret | null>(null);
  const papan = useRef<HTMLDivElement>(null);
  const tarik = useRef<{ n: number; x0: number; y0: number; geser: boolean } | null>(null);
  const kini = useRef(z); kini.current = z;
  const r = useRef({ tetes: TETES, salah: false, benar: [] as Kata[], keliru: [] as Kata[], catatan: '', tepat: 0, waktu: [] as number[] });

  useEffect(() => {
    if (!bahan) return;
    let hidup = true;
    void (async () => {
      const K = await muatKomponen();
      const soal = await susunPutaran(bahan.kata, K, lingkup, BANYAK);
      /* glif harus termuat sebelum tintanya diukur */
      await document.fonts.load('500 100px WenKai', soal.flatMap(q => [q.c, ...q.keping]).join('')).catch(() => {});
      soal.forEach(q => siapkan(q.kata.au));
      if (hidup) setData({ soal, K });
    })();
    return () => { hidup = false; };
  }, [bahan]);
  useEffect(() => () => r.current.waktu.forEach(clearTimeout), []);
  const nanti = (ms: number, fn: () => void) => { r.current.waktu.push(window.setTimeout(fn, ms)); };

  if (galat || !data) return <><Bilah keluar={onKeluar} /><p class="muat">{galat || 'Memotong komponen…'}</p></>;
  const q = data.soal[no], rect = kotakBagian(q.s, q.b);
  const habis = tetes <= 0, lengkap = z.isi.every(Boolean);

  const atur = (k: Keadaan) => { kini.current = k; setZ(k); };

  const rampung = (k: Keadaan) => {
    const x = r.current, ok = !x.salah;
    catat(q.kata, ok, 'rakit'); (ok ? x.benar : x.keliru).push(q.kata);
    if (ok) { x.tepat++; sfx.benar(); }
    nanti(minimGerak() ? 100 : k.panah ? 1200 : 650, () => atur({ ...kini.current, utuh: true, panah: null }));
  };

  const taruh = (n: number, arah: Arah, di: [number, number]) => {
    const k = kini.current, ch = q.keping[n], x = r.current;
    if (x.tetes <= 0 || k.isi.every(Boolean) || k.pakai.includes(n) || k.coret.includes(n)) return;
    setPilih(null);
    const kosong = [0, 1].filter(i => !k.isi[i]);
    const cocok = kosong.filter(i => q.b[i] === ch);
    let baru: Keadaan;
    if (cocok.length) {
      const pasti = cocok.find(i => muatSisi(q.s, i, arah));
      const i = pasti ?? cocok[0];
      const isi = k.isi.slice();
      if (pasti !== undefined) {
        isi[i] = { ch };
        sfx.gores();
        baru = { ...k, isi, pakai: [...k.pakai, n], pesan: null, panah: null };
      } else {
        const t = tengah(rect[i]), d: [number, number] = [di[0] * 100, di[1] * 100];
        isi[i] = { ch, dari: [d[0] - t[0], d[1] - t[1]] };
        sfx.salah(); x.tetes--; x.salah = true;
        x.catatan ||= `Di ${q.c}, ${ch} tempatnya di sisi ${NAMA_ARAH[sisiUtama(q.s, i)]}, bukan ${NAMA_ARAH[arah]}.`;
        baru = { ...k, isi, pakai: [...k.pakai, n], pesan: { t: `sisi lain: ${ch} di ${NAMA_ARAH[sisiUtama(q.s, i)]}`, merah: true }, panah: [d[0], d[1], t[0], t[1]] };
      }
    } else {
      sfx.salah(); x.tetes--; x.salah = true;
      const lain = rakitanLain(data.K, q, ch);
      x.catatan ||= lain ? `${lain.b.join(' + ')} jadi ${lain.c} (${lain.a}); ${q.c} memakai ${q.b.join(' + ')}.` : `${q.c} dirakit dari ${q.b.join(' + ')}, bukan memakai ${ch}.`;
      baru = { ...k, coret: [...k.coret, n], panah: null, pesan: lain ? { t: `${lain.b.join(' + ')} = ${lain.c}, ${lain.a}`, merah: true } : { t: `${ch} bukan bagiannya`, merah: true } };
    }
    setTetes(x.tetes);
    if (x.tetes <= 0 && !baru.isi.every(Boolean)) baru = { ...baru, isi: baru.isi.map((v, i) => v ?? { ch: q.b[i] }) };
    atur(baru);
    if (baru.isi.every(Boolean)) rampung(baru);
  };

  const diPapan = (cx: number, cy: number): [number, number] | null => {
    const b = papan.current!.getBoundingClientRect();
    const fx = (cx - b.left) / b.width, fy = (cy - b.top) / b.height;
    return fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1 ? [fx, fy] : null;
  };
  const turun = (e: PointerEvent, n: number) => {
    if (e.button || tarik.current) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    tarik.current = { n, x0: e.clientX, y0: e.clientY, geser: false };
  };
  /* di layar sentuh keping melayang sedikit di atas jari supaya tidak tertutup */
  const titik = (e: PointerEvent): [number, number] => [e.clientX, e.clientY - (e.pointerType === 'touch' ? 44 : 0)];
  const gerak = (e: PointerEvent) => {
    const t = tarik.current; if (!t) return;
    if (!t.geser && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) < 7) return;
    t.geser = true;
    const [x, y] = titik(e), p = diPapan(x, y);
    setSeret({ n: t.n, x, y, geser: true, arah: p && arahDari(q, ...p) });
  };
  const lepas = (e: PointerEvent) => {
    const t = tarik.current; if (!t) return;
    tarik.current = null; setSeret(null);
    if (!t.geser) { sfx.klik(); setPilih(pilih === t.n ? null : t.n); return; }
    const p = diPapan(...titik(e));
    if (p) taruh(t.n, arahDari(q, ...p), p);
  };
  const batal = () => { tarik.current = null; setSeret(null); };

  const ketukPapan = (e: MouseEvent) => {
    if (pilih === null || e.detail === 0) return;
    const p = diPapan(e.clientX, e.clientY);
    if (p) taruh(pilih, arahDari(q, ...p), p);
  };
  const tombolPapan = (e: KeyboardEvent) => {
    const a = ({ ArrowLeft: 'kiri', ArrowRight: 'kanan', ArrowUp: 'atas', ArrowDown: 'bawah', ' ': 'dalam', Enter: 'dalam' } as Record<string, Arah>)[e.key];
    if (!a || pilih === null) return;
    e.preventDefault();
    taruh(pilih, a, tengah(sorotArah(q, a)).map(v => v / 100) as [number, number]);
  };

  const maju = () => {
    const x = r.current;
    if (x.tetes <= 0 || no + 1 >= data.soal.length) {
      onSelesai({
        judul: x.tetes <= 0 ? 'Tinta habis di tengah rakitan' : x.keliru.length ? 'Komponennya sudah tersusun' : 'Semua hanzi terpasang tanpa coretan',
        menang: x.tetes > 0, skor: x.tepat, satuan: 'hanzi dirakit tanpa salah', benar: x.benar, salah: x.keliru,
        catatan: x.catatan || 'Semua bagian masuk ke sisi yang benar. Coba level berikutnya, garis bantunya hilang mulai HSK 3.',
      });
      return;
    }
    x.salah = false; setNo(no + 1); atur(awal()); setPilih(null); scrollTo(0, 0);
  };

  const huruf = [...q.kata.h], suku = pecahPinyin(q.kata.p, huruf.length), target = huruf.indexOf(q.c);
  const garis = q.tampakGaris && (q.s === '⿰' ? <path d={`M${rect[0][0] + rect[0][2] + 1} 4V96`} /> : q.s === '⿱' ? <path d={`M4 ${rect[0][1] + rect[0][3] + 1}H96`} />
    : <rect x={rect[1][0]} y={rect[1][1]} width={rect[1][2]} height={rect[1][3]} />);
  const sorot = seret?.arah && sorotArah(q, seret.arah);
  const pesan = z.pesan ?? { t: lengkap ? (habis ? 'Ini bentuk yang benar.' : 'Utuh.') : pilih !== null ? 'Sekarang ketuk sisinya di petak.' : 'Seret bagian ke dalam petak.' };

  return <><Bilah keluar={onKeluar} tetes={tetes} tetesMaks={TETES} maju={(no + (z.utuh ? 1 : 0)) / data.soal.length} hitung={`${no + 1}/${data.soal.length}`} />
    <main class="kertas rk">
      <div class="rk-kol">
        <div class="rk-isyarat">
          <div class="rk-kata">{huruf.map((c, i) => <span key={`${no}-${i}`} class="rk-suku">
            <span class={`py ${i === target ? 'rk-tanya' : ''}`}><span>{suku[i]}</span></span>
            <span class="kt" lang="zh-CN"><span>{i !== target ? c : z.utuh ? c : ''}</span></span>
          </span>)}</div>
          <div class="rk-arti"><Dengar key={no} kata={q.kata} otomatis label="Dengarkan katanya" /><p>{q.kata.a}</p></div>
        </div>
        <p class={`rk-pesan ${pesan.merah ? 'merah' : ''}`} aria-live="polite"><span>{pesan.t}</span></p>
        <div class="rk-papan" ref={papan} onClick={ketukPapan} onKeyDown={tombolPapan} tabIndex={0} role="group"
          aria-label="Petak rakit. Pilih keping, lalu tekan tombol panah untuk sisinya, atau spasi untuk bagian dalam.">
          {z.utuh ? <Hanzi key={no} c={q.c} mode="animasi" tunda={80} />
            : <svg viewBox="0 0 100 100" aria-hidden="true">
              {!q.tampakGaris && <path class="rk-tian" d="M50 0V100M0 50H100" />}
              {sorot && <rect class="rk-sorot" x={sorot[0]} y={sorot[1]} width={sorot[2]} height={sorot[3]} />}
              {garis && <g class="rk-garis">{garis}</g>}
              {z.isi.map((p, i) => p && <g key={`${no}-${i}`} class={p.dari ? 'rk-geser' : 'rk-tancap'} style={p.dari && { '--dx': `${p.dari[0]}px`, '--dy': `${p.dari[1]}px` }}>
                <text transform={pas(p.ch, rect[i])} lang="zh-CN">{p.ch}</text></g>)}
              {z.panah && <Panah p={z.panah} />}
            </svg>}
        </div>
        {!z.utuh ? <div class={`rk-baki ${q.keping.length === 4 ? 'empat' : ''}`}>
          {q.keping.map((ch, n) => {
            const pakai = z.pakai.includes(n), coret = z.coret.includes(n);
            return <button key={`${no}-${n}`} class={`kt rk-keping ${pilih === n ? 'pilih' : ''} ${pakai ? 'pakai' : ''} ${coret ? 'coret' : ''} ${seret?.n === n ? 'angkat' : ''}`}
              disabled={pakai || coret || lengkap} aria-pressed={pilih === n} aria-label={`Keping ${ch}${coret ? ', salah' : ''}`}
              onPointerDown={e => turun(e, n)} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={batal}
              onClick={e => { if (e.detail === 0) { setPilih(n); papan.current?.focus(); } }}>
              <span lang="zh-CN">{pakai ? '' : ch}</span>{coret && <Tanda jenis="silang" />}
            </button>;
          })}
        </div> : <>
          <ul class="rk-contoh">{q.kata3.map(k => <li key={k.i}><Dengar kata={k} /><span class="han" lang="zh-CN">{k.h}</span><span><span class="py">{k.p}</span> {k.a}</span></li>)}</ul>
          <p class="rk-rumus"><span>{q.b[0]} + {q.b[1]} → {q.c}</span></p>
          <Kaki><button class="tbl penuh" onClick={maju}>{habis || no + 1 >= data.soal.length ? 'Lihat hasil' : 'Lanjut'}</button></Kaki>
        </>}
      </div>
      {seret && <span class="kt rk-bayang" style={{ left: `${seret.x}px`, top: `${seret.y}px` }} aria-hidden="true"><span lang="zh-CN">{q.keping[seret.n]}</span></span>}
    </main></>;
}

/** Panah merah pendek dari tempat keping dijatuhkan ke sisi yang benar. */
function Panah({ p: [x1, y1, x2, y2] }: { p: [number, number, number, number] }) {
  const a = Math.atan2(y2 - y1, x2 - x1), ujung = (d: number) => `${x2 - 8 * Math.cos(a + d)} ${y2 - 8 * Math.sin(a + d)}`;
  return <g class="td rk-panah"><path pathLength={1} d={`M${x1} ${y1}L${x2} ${y2}`} /><path pathLength={1} d={`M${ujung(.5)}L${x2} ${y2}L${ujung(-.5)}`} /></g>;
}
