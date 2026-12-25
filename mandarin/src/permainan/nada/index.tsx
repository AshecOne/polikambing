import './gaya.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Kata, Potong, PropsMain } from '../../inti/tipe';
import { muatSuku, useBahan } from '../../inti/data';
import { catat, catatJurus } from '../../inti/simpan';
import { diam, putar, sampel, sfx, siapkan } from '../../inti/bunyi';
import { tunggu } from '../../inti/util';
import { Bilah, Tanda } from '../../ui/Dasar';
import '../laporan.css';
import { useBidangJari, useFokus } from '../fokus';
import { titip } from '../uji';
import { bentuk, jalur, kenali, lacak, mungkin, panjang, susun, tinggiNetral, type Soal, type Titik } from './nada';

const K = 40;   // satu kotak dalam koordinat gambar
const KOLOM: Record<number, [number, number][]> = { 1: [[1, 7]], 2: [[0, 4], [4, 8]], 3: [[0, 2], [3, 5], [6, 8]] };
const SIFAT: Record<number, string> = {
  1: 'Nada 1 tinggi dan rata, tidak naik tidak turun.',
  2: 'Nada 2 langsung naik dari tengah ke atas.',
  3: 'Nada 3 tinggal di bawah; baru naik lagi kalau diucapkan paling akhir.',
  4: 'Nada 4 jatuh cepat dari atas ke bawah.',
};
type Gores = { nada: number; dekat: number[]; titik: Titik[] };     // dekat: nada lain yang juga masuk akal; titik dalam koordinat gambar
type Nilai = 'tepat' | 'hampir' | 'salah';

export default function GarisNada({ lingkup, onSelesai, onKeluar }: PropsMain) {
  const { bahan, galat } = useBahan(lingkup);
  const [suku, setSuku] = useState<Record<string, Potong> | null>(null);
  const [antre, setAntre] = useState<Soal[] | null>(null);
  const [ke, setKe] = useState(0);
  const [tetes, setTetes] = useState(5);
  const hasil = useRef({ tepat: 0, benar: [] as Kata[], salah: [] as Kata[], keliru: {} as Record<string, number> });

  useEffect(() => { let h = true; void muatSuku().then(s => h && setSuku(s), () => h && setSuku({})); return () => { h = false; diam(); }; }, []);
  useEffect(() => {
    if (!bahan || !suku) return;
    const a = susun(bahan.kata, suku, lingkup);
    a.forEach(s => siapkan(s.au));
    setAntre(a);
  }, [bahan, suku]);

  if (!antre || !suku) return <><Bilah keluar={onKeluar} /><p class="muat">{galat || 'Menggaris paranada…'}</p></>;
  if (!antre.length) return <><Bilah keluar={onKeluar} /><p class="muat">Belum ada rekaman untuk level ini.</p></>;
  const s = antre[ke];

  const nilai = (digambar: number[], hsl: Nilai[]) => {
    const H = hasil.current;
    digambar.forEach((t, i) => {
      if (s.nada[i] === 5) return;
      if (hsl[i] === 'tepat') H.tepat++; else if (hsl[i] === 'salah') { const k = `${s.nada[i]}${t}`; H.keliru[k] = (H.keliru[k] ?? 0) + 1; }
    });
    // goresan di dekat batas: bentuknya dibetulkan, tetapi tidak dicatat benar maupun salah
    if (hsl.includes('hampir') && !hsl.includes('salah')) return;
    const ok = hsl.every(x => x === 'tepat');
    if (s.kata) { catat(s.kata, ok, 'nada'); (ok ? H.benar : H.salah).push(s.kata); } else catatJurus('nada', ok);
    if (ok) { sfx.benar(); return; }
    sfx.salah(); setTetes(t => t - 1);
    if (!s.ulang) {
      const a = [...antre], di = Math.min(ke + 3, a.length);
      a.splice(di, 0, { ...s, ulang: true });
      if (a.length > 10 && a.length - 1 > di && !a[a.length - 1].ulang) a.pop();
      setAntre(a);
    }
  };

  const selesai = () => {
    const H = hasil.current, [top] = Object.entries(H.keliru).sort((a, b) => b[1] - a[1]);
    const [t, g] = top ? [+top[0][0], +top[0][1]] : [0, 0];
    onSelesai({
      judul: tetes <= 0 ? 'Tinta habis di tengah lagu' : !top ? 'Semua melodi tepat, tanpa coretan' : `Nada ${t} masih suka terdengar seperti nada ${g}`,
      menang: tetes > 0, skor: H.tepat, satuan: 'nada tepat', benar: H.benar, salah: H.salah,
      catatan: top ? `Yang berbunyi nada ${t} kamu gambar sebagai nada ${g}. ${SIFAT[t]}` : 'Coba level berikutnya, atau dengarkan sambil menutup mata dulu sebelum menggambar.',
    });
  };
  const lanjut = () => { diam(); if (tetes <= 0 || ke + 1 >= antre.length) selesai(); else setKe(ke + 1); };

  return <>
    <Bilah keluar={onKeluar} maju={ke / antre.length} tetes={tetes} hitung={`${ke + 1}/${antre.length}`} />
    <Lembar key={ke} s={s} suku={suku} pertama={ke === 0} nilai={nilai} lanjut={lanjut} habis={tetes <= 0} />
  </>;
}

/** Tinggi layar tanpa jam dan garis gestur HP. */
const tinggiPakai = () => { const g = getComputedStyle(document.documentElement), px = (v: string) => parseFloat(g.getPropertyValue(v)) || 0; return innerHeight - px('--atas') - px('--bawah'); };
/** Jarak antar tingkat (dalam kotak): 2 bila layar cukup tinggi. */
function useJarak() {
  const hitung = () => tinggiPakai() / (parseFloat(document.documentElement.style.getPropertyValue('--u')) || 40) >= 20.5 ? 2 : 1;
  const [g, setG] = useState(hitung);
  useEffect(() => { const f = () => setG(hitung()); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return g;
}

function Lembar({ s, suku, pertama, nilai, lanjut, habis }: {
  s: Soal; suku: Record<string, Potong>; pertama: boolean; habis: boolean;
  nilai: (digambar: number[], hsl: Nilai[]) => void; lanjut: () => void;
}) {
  const n = s.nada.length, kol = KOLOM[n], g = useJarak(), tinggi = 4 * g + 2;
  const Y = (tingkat: number) => (1 + (5 - tingkat) * g) * K;
  const tingkat = (y: number) => 5 - (y / K - 1) / g;
  const dalam = (i: number): [number, number] => [(kol[i][0] + .5) * K, (kol[i][1] - .5) * K];
  const garisNada = (i: number, t: number): Titik[] => { const [a, b] = dalam(i); return bentuk(t, i < n - 1).map(([x, y]) => [a + x * (b - a), Y(y)]); };

  const [gores, setGores] = useState<(Gores | null)[]>(() => s.nada.map(() => null));
  const [periksa, setPeriksa] = useState<Nilai[] | null>(null);
  const [kini, setKini] = useState<Titik[]>([]);
  const [asli, setAsli] = useState<Titik[][] | null>(null);
  const [bunyi, setBunyi] = useState('');
  const titik = useRef<Titik[] | null>(null);
  const urut = useRef(0), tunda = useRef(0), hidup = useRef(true), goresRef = useRef(gores);
  const aktif = s.nada.findIndex((t, i) => t !== 5 && !gores[i]);

  const main = async (daftar: Potong[], nama: string) => {
    const no = ++urut.current; setBunyi(nama);
    for (const au of daftar) {
      try { await putar(au); } catch { break; }
      if (no !== urut.current || !hidup.current) return;
    }
    if (hidup.current) setBunyi('');
  };
  const dengar = () => void main([s.au], 'benar');
  useEffect(() => {
    hidup.current = true;
    const t = window.setTimeout(dengar, 250);
    return () => { hidup.current = false; urut.current++; clearTimeout(t); clearTimeout(tunda.current); diam(); };
  }, []);

  const nilaiKini = (gs: (Gores | null)[]) => {
    if (!hidup.current) return;
    const digambar = gs.map((x, i) => x?.nada ?? s.nada[i]);
    // nada 3 ganda: nada asli 3 juga diterima
    const hsl = digambar.map((t, i): Nilai => t === s.nada[i] || (s.sandhi[i] && t === 3) ? 'tepat' : gs[i]?.dekat.includes(s.nada[i]) ? 'hampir' : 'salah'), semuaTepat = hsl.every(x => x === 'tepat');
    setPeriksa(hsl);
    nilai(digambar, hsl);
    void sampel(s.au).then(({ data, laju }) => {
      if (!hidup.current || semuaTepat) return;
      const p = lacak(data, laju, n);
      if (!p) return;
      // geser setinggi garis yang benar; skala tetap 3 semitone per tingkat
      const semua = p.flat(), rataSt = semua.reduce((a, q) => a + q[1], 0) / semua.length;
      const target = s.nada.map((t, i) => t === 5 ? tinggiNetral(s.nada[i - 1]) : bentuk(t, i < n - 1).reduce((a, q) => a + q[1], 0) / bentuk(t, i < n - 1).length);
      const rataT = p.reduce((a, q, i) => a + target[i] * q.length, 0) / semua.length;
      // pelacakan yang bertentangan dengan nadanya tidak digambar: lebih baik kosong daripada menyesatkan
      const cocok = p.map((q, i) => { const k = q.map(([x, st]) => [x * 3, rataT + (st - rataSt) / 3] as Titik); return s.nada[i] !== 5 && (kenali(k) === s.nada[i] || mungkin(k).includes(s.nada[i])); });
      setAsli(p.map((q, i) => { const [a, b] = dalam(i); return (cocok[i] ? q : []).map(([x, st]) => [a + x * (b - a), Y(Math.max(.6, Math.min(5.4, rataT + (st - rataSt) / 3)))] as Titik); }));
    }).catch(() => {});
    clearTimeout(tunda.current);
    tunda.current = window.setTimeout(async () => {
      if (semuaTepat) {
        await Promise.all([main([s.au], 'benar'), tunggu(s.ket ? 2600 : 1300)]);
        if (hidup.current) lanjut();
      } else void main([s.au], 'benar');
    }, 260);
  };

  const pasang = (baru: [number, Gores][]) => {
    if (periksa || !baru.length) return;
    const gs = [...goresRef.current];
    for (const [i, x] of baru) gs[i] = x;
    goresRef.current = gs; setGores(gs);
    clearTimeout(tunda.current);
    if (s.nada.every((t, i) => t === 5 || gs[i])) tunda.current = window.setTimeout(() => nilaiKini(gs), 220);
  };

  // dihitung dari ref, bukan dari layar terakhir: dua ketukan cepat tetap mengisi dua suku
  const pilih = (t: number) => { const i = s.nada.findIndex((x, j) => x !== 5 && !goresRef.current[j]); if (i >= 0 && !periksa) { sfx.gores(); pasang([[i, { nada: t, dekat: [], titik: garisNada(i, t) }]]); } };
  const hapus = () => {
    if (periksa) return;
    const i = goresRef.current.reduce((a, x, j) => x ? j : a, -1);
    if (i < 0) return;
    const gs = [...goresRef.current]; gs[i] = null; goresRef.current = gs; setGores(gs); clearTimeout(tunda.current);
  };

  const pos = (e: PointerEvent): Titik => {
    const r = (e.currentTarget as Element).getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * 8 * K, Math.max(0, Math.min(tinggi * K, (e.clientY - r.top) / r.height * tinggi * K))];
  };
  const turun = (e: PointerEvent) => {
    if (periksa || titik.current || e.button > 0) return;
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    clearTimeout(tunda.current); sfx.gores();
    titik.current = [pos(e)]; setKini(titik.current);
  };
  const geser = (e: PointerEvent) => { if (titik.current) { titik.current = [...titik.current, pos(e)]; setKini(titik.current); } };
  const angkat = () => {
    const p = titik.current; titik.current = null; setKini([]);
    if (!p || periksa) return;
    const batas = n === 2 ? [4] : n === 3 ? [2.5, 5.5] : [];
    const bagian: Titik[][] = s.nada.map(() => []);
    for (const q of p) bagian[batas.filter(b => q[0] > b * K).length].push(q);
    const baru: [number, Gores][] = [];
    bagian.forEach((q, i) => {
      if (s.nada[i] === 5 || q.length < 2 || panjang(q) < K * .7) return;
      const t = q.map(([x, y]) => [x / K, tingkat(y)] as Titik);
      baru.push([i, { titik: q, nada: kenali(t), dekat: mungkin(t) }]);
    });
    pasang(baru);
    if (s.nada.every((t, i) => t === 5 || goresRef.current[i])) { clearTimeout(tunda.current); tunda.current = window.setTimeout(() => nilaiKini(goresRef.current), 220); }
  };

  const salah = !!periksa && periksa.some(x => x !== 'tepat'), hampir = salah && !periksa!.includes('salah');
  const tblLanjut = useRef<HTMLButtonElement>(null), tblDengar = useRef<HTMLButtonElement>(null);
  const papanEl = useRef<SVGSVGElement>(null);
  useBidangJari(papanEl);
  useFokus(tblDengar, []);
  useFokus(tblLanjut, [salah]);
  useEffect(() => titip({ main: 'nada', nada: s.nada, bentuk: [1, 2, 3, 4].map(t => s.nada.map((_, i) => garisNada(i, t).map(([x, y]) => [x / (8 * K), y / (tinggi * K)]))) }), [g]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= '1' && e.key <= '4') pilih(+e.key);
      else if (e.key === 'Backspace') hapus();
      else if (e.key === 'r' || e.key === 'R') dengar();
      else if (e.key === 'Enter' && salah && !(e.target instanceof HTMLButtonElement)) lanjut();
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });

  const kunciSuku = periksa ? s.polos.map((p, i) => suku[`${p}${gores[i]?.nada ?? s.nada[i]}`]) : [];
  const bisaGambar = salah && kunciSuku.every(Boolean) && s.nada.every(t => t !== 5);
  const titikNetral = (i: number) => { const [a, b] = dalam(i); return { cx: (a + b) / 2, cy: Y(tinggiNetral(s.nada[i - 1])) }; };

  return <main class={`kertas nd ${periksa ? 'nd-selesai' : ''}`}>
    <div class="nd-soal">
      <button ref={tblDengar} class={`nd-putar ${bunyi === 'benar' ? 'bunyi' : ''}`} onClick={dengar} aria-label="Dengarkan lagi">
        <svg viewBox="0 0 26 26"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg>
      </button>
      <div>
        <p class="nd-arti">{s.kata ? s.kata.a : 'satu suku kata'}</p>
        <p class="kecil">{periksa && s.kata ? <span class="nd-han" lang="zh-CN">{s.kata.h}</span> : s.ulang ? 'Ini tadi meleset. Dengar lagi.' : 'Gambar naik-turun nadanya.'}</p>
      </div>
    </div>

    <svg ref={papanEl} class="nd-papan" viewBox={`0 0 ${8 * K} ${tinggi * K}`} style={{ height: `calc(var(--u)*${tinggi})` }}
      role="img" aria-label="Paranada lima tingkat. Gambar nada dengan jari, atau tekan tombol 1 sampai 4."
      onPointerDown={turun} onPointerMove={geser} onPointerUp={angkat} onPointerCancel={() => { titik.current = null; setKini([]); }}>
      {[1, 2, 3, 4, 5].map(t => <path key={t} class="nd-garis" d={`M0 ${Y(t)}H${8 * K}`} />)}
      {[1, 5].map(t => <text key={t} class="nd-angka" x={-K * .45} y={Y(t) + 5}>{t}</text>)}
      {kol.slice(1).map(([a], i) => { const x = (n === 2 ? a : a - .5) * K; return <path key={i} class="nd-sekat" d={`M${x} ${K * .5}V${(tinggi - .5) * K}`} />; })}
      {s.nada.map((t, i) => t === 5 ? <circle key={i} class="nd-netral" r="7" {...titikNetral(i)} /> : null)}
      {!periksa && pertama && aktif === 0 && !kini.length && !gores[0] && <circle class="nd-mulai" r="7" cx={dalam(0)[0]} cy={Y(3)} />}
      {gores.map((x, i) => x && <path key={i} class={`nd-pena ${periksa ? (periksa[i] === 'tepat' ? 'nd-lama' : 'nd-meleset') : ''}`} d={jalur(x.titik)} />)}
      {asli?.map((q, i) => q.map(([x, y], j) => j % 2 === 0 ? <circle key={`${i}-${j}`} class="nd-asli" cx={x} cy={y} r="2.6" style={{ animationDelay: `${(i * q.length + j) * 8}ms` }} /> : null))}
      {periksa && s.nada.map((t, i) => t === 5 ? null : <path key={`k${i}`} class={`nd-kunci ${periksa[i] === 'salah' ? 'nd-koreksi' : ''}`} d={jalur(garisNada(i, t))} pathLength={1} />)}
      {kini.length > 1 && <path class="nd-pena" d={jalur(kini)} />}
    </svg>

    <p class="sr" aria-live="polite">{periksa || aktif < 0 ? '' : `Suku ${aktif + 1} dari ${n}: ${s.polos[aktif]}. Tekan 1 sampai 4 untuk memilih nadanya, R untuk mendengar lagi.`}</p>
    <div class="nd-py">{s.polos.map((p, i) => <span key={i} style={{ left: `calc(var(--u)*${kol[i][0]})`, width: `calc(var(--u)*${kol[i][1] - kol[i][0]})` }}>
      <b class={periksa ? (periksa[i] === 'salah' ? 'nd-merah' : 'nd-tepat') : i === aktif ? 'stab' : ''}>{periksa ? s.bertanda[i] : p}</b>
      {periksa && s.nada[i] !== 5 && periksa[i] === 'tepat' && <Tanda jenis="centang" warna="var(--tin)" />}
    </span>)}</div>

    {!periksa ? <div class="nd-tombol" role="group" aria-label="Atau pilih bentuk nada">
      {[1, 2, 3, 4].map(t => <button key={t} onClick={() => pilih(t)} aria-label={`Nada ${t}: ${['tinggi rata', 'naik', 'turun lalu naik', 'jatuh'][t - 1]}`}>
        <svg viewBox="0 0 80 80"><path class="nd-garis" d="M12 16H68M12 40H68M12 64H68" /><path class="nd-bentuk" d={jalur(bentuk(t, false).map(([x, y]) => [16 + x * 48, 16 + (5 - y) * 12]))} /></svg>
      </button>)}
    </div> : salah ? <div class="nd-banding">
      {bisaGambar && <button class={`tbl garis ${bunyi === 'kamu' ? 'nd-nyala' : ''}`} onClick={() => void main(kunciSuku, 'kamu')}>Dengar gambarmu</button>}
      <button class="tbl garis nd-btl" onClick={dengar}>Dengar yang benar</button>
    </div> : <div class="nd-banding" />}

    <p class="nd-ket" aria-live="polite">{periksa
      ? <span>{hampir && <b>Hampir, tidak dihitung salah. </b>}{s.ket ?? (salah ? SIFAT[s.nada[periksa.findIndex(x => x !== 'tepat')]] : '')}{salah && <em> {hampir ? 'Garis tebal' : 'Merah'}: bentuk yang pas.{asli?.some(q => q.length) ? ' Titik: suara aslinya.' : ''}</em>}</span>
      : pertama ? <span>Di dalam garis, dari kiri ke kanan: makin tinggi suara, makin ke atas.</span> : n > 1 ? <span>Satu goresan per suku kata.</span> : null}</p>

    {salah && <div class="kaki-main"><button ref={tblLanjut} class="tbl" onClick={lanjut}>{habis ? 'Lihat hasil' : 'Lanjut'}</button></div>}
  </main>;
}
