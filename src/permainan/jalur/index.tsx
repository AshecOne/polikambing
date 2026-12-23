import './gaya.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { DataLevel, Kata, Level, Lingkup, PropsMain } from '../../inti/tipe';
import { kataHanzi, muatLevel } from '../../inti/data';
import { catat, catatJurus } from '../../inti/simpan';
import { diam, putarKalimat, sfx, siapkan } from '../../inti/bunyi';
import { acak, minimGerak, tunggu } from '../../inti/util';
import { Bilah, Dengar, Kaki, Tanda } from '../../ui/Dasar';
import { ATURAN, aturan, benarkah, buatPapan, kolamKata, meleset, RENTANG, saring, tetangga, ukuranPapan, type Aturan, type Papan, type Soal } from './buat';

const PER_PUTARAN = 8, TETES = 5;
const terpakai = new Set<string>();
type Bahan = { soal: Soal[]; kolam: Map<number, string[]> };

function susunPutaran(d: DataLevel[], lingkup: Lingkup): Bahan {
  const kolam = new Map<number, string[]>(), stok = new Map<number, Soal[]>();
  const stokLevel = (l: Level) => {
    let s = stok.get(l);
    if (!s) {
      const K = d[l - 1].kalimat;
      const lolos = (r = RENTANG[l]) => K.map(x => saring(x, l, kataHanzi, r)).filter((x): x is Soal => !!x);
      s = lolos();
      if (s.length < PER_PUTARAN * 2) s = lolos([RENTANG[l][0] - 2, RENTANG[l][1]]);
      stok.set(l, s);
      kolam.set(l, kolamKata(K, kataHanzi));
    }
    return s;
  };
  const rencana = (lingkup ? Array(PER_PUTARAN).fill(lingkup) : [1, 1, 2, 3, 3, 4, 5, 6]) as Level[];
  const soal: Soal[] = [];
  for (const l of rencana) {
    const s = stokLevel(l);
    let calon = s.filter(x => !terpakai.has(x.kal.i));
    if (!calon.length) { s.forEach(x => terpakai.delete(x.kal.i)); calon = s.filter(x => !soal.includes(x)); }
    const bersuara = calon.filter(x => x.kal.au);
    const x = acak(bersuara.length ? bersuara : calon)[0];
    if (x) { soal.push(x); terpakai.add(x.kal.i); }
  }
  soal.sort((a, b) => (lingkup ? a.kata.length - b.kata.length : a.kal.l - b.kal.l));
  soal.forEach(x => siapkan(x.kal.au));
  return { soal, kolam };
}

function useKertas() {
  const baca = () => ({ u: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 39, n: +getComputedStyle(document.documentElement).getPropertyValue('--n') || 10, lebar: document.documentElement.clientWidth >= 560 });
  const [k, set] = useState(baca);
  useEffect(() => { const f = () => set(baca()); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return k;
}

export default function Jalur({ lingkup, onSelesai, onKeluar }: PropsMain) {
  const [bahan, setBahan] = useState<Bahan | null>(null);
  const [galat, setGalat] = useState('');
  const [ke, setKe] = useState(0);
  const [tetes, setTetes] = useState(TETES);
  const R = useRef({ tetes: TETES, tepat: 0, benar: [] as Kata[], salah: [] as Kata[], aturan: [] as Aturan[], luput: null as Soal | null, usai: false });

  useEffect(() => {
    let hidup = true;
    const sampai = lingkup || 6;
    Promise.all(([1, 2, 3, 4, 5, 6] as Level[]).slice(0, sampai).map(muatLevel))
      .then(d => hidup && setBahan(susunPutaran(d, lingkup)), e => hidup && setGalat(String(e.message ?? e)));
    return () => { hidup = false; diam(); };
  }, [lingkup]);

  const nilai = (s: Soal, jawab: string[], ok: boolean) => {
    const r = R.current;
    catatJurus('jalur', ok);
    const vok = (h: string) => kataHanzi(h);
    if (ok) {
      r.tepat++;
      const isi = s.kata.map(t => vok(t.h)).filter((k): k is Kata => !!k && /kata (benda|kerja|sifat|keterangan)/.test(k.k));
      for (const k of acak(isi).slice(0, 3)) { catat(k, true, 'jalur'); r.benar.push(k); }
    } else {
      r.tetes--; setTetes(r.tetes); r.luput = s;
      const { urut, ke: i } = meleset(s, jawab), a = aturan(s, jawab, kataHanzi);
      if (a) r.aturan.push(a);
      // hanya kata dari kalimatnya sendiri, bukan pengecoh yang kebetulan tersentuh
      const lain = [urut[i], ...(s.kata.some(t => t.h === jawab[i]) ? [jawab[i]] : []), ...s.kata.map(t => t.h)].map(vok).filter((k): k is Kata => !!k);
      for (const k of [...new Set(lain)].slice(0, 2)) { catat(k, false, 'jalur'); r.salah.push(k); }
    }
    return r.tetes;
  };

  const lanjut = () => {
    const r = R.current, total = bahan!.soal.length;
    if (r.usai) return;
    if (r.tetes > 0 && ke + 1 < total) { setKe(ke + 1); scrollTo(0, 0); return; }
    r.usai = true;
    const hitung = new Map<Aturan, number>();
    r.aturan.forEach(a => hitung.set(a, (hitung.get(a) ?? 0) + 1));
    const sering = [...hitung].sort((a, b) => b[1] - a[1])[0]?.[0];
    onSelesai({
      judul: r.tetes <= 0 ? `Tinta habis di kalimat ke-${ke + 1}` : r.tepat === total ? 'Semua jalur sekali tarik' : `${r.tepat} dari ${total} jalur tersambung`,
      menang: r.tetes > 0, skor: r.tepat, satuan: 'kalimat tepat', benar: r.benar, salah: r.salah,
      catatan: sering ? `Yang paling sering meleset: ${ATURAN[sering].toLowerCase()}`
        : r.luput ? `Ingat susunan ini: ${r.luput.kata.map(t => t.h).join('')} (${r.luput.kal.a.replace(/[.!?]+$/, '')}).`
          : 'Belum ada urutan yang meleset. Coba level berikutnya.',
    });
  };

  return <>
    <Bilah keluar={onKeluar} maju={bahan ? ke / bahan.soal.length : 0} tetes={tetes} tetesMaks={TETES} hitung={bahan ? `${ke + 1}/${bahan.soal.length}` : undefined} />
    {galat ? <p class="muat">{galat}</p> : !bahan ? <p class="muat">Menggaris kertas…</p>
      : <Halaman key={ke} soal={bahan.soal[ke]} kolam={bahan.kolam.get(bahan.soal[ke].kal.l)!} pertama={ke === 0} nilai={nilai} lanjut={lanjut} />}
  </>;
}

type Mode = 'gambar' | 'benar' | 'salah' | 'ulang';
interface PropsHalaman { soal: Soal; kolam: string[]; pertama: boolean; nilai: (s: Soal, jawab: string[], ok: boolean) => number; lanjut: () => void }

function Halaman({ soal, kolam, pertama, nilai, lanjut }: PropsHalaman) {
  const kertas = useKertas(), n = soal.kata.length, lv = soal.kal.l;
  const papan: Papan = useMemo(() => { const [c, b] = ukuranPapan(n, kertas.lebar); return buatPapan(soal, c, b, kolam, kataHanzi); }, [soal, kertas.lebar]);
  const { kolom, baris, sel } = papan;
  const c = Math.min(2 * kertas.u, Math.floor((kertas.n - 2) * kertas.u / kolom));
  const geserKiri = Math.floor(((kertas.n - 2) * kertas.u - c * kolom) / 2 / kertas.u) * kertas.u;

  /* Jalur disimpan di ref supaya gerakan cepat tidak membaca keadaan basi. */
  const S = useRef({ jalur: [] as number[], mode: 'gambar' as Mode, gores: null as null | { id: number; geser: boolean; x: number; y: number }, ekor: null as null | [number, number], sisa: 1, salahSel: [] as number[] });
  const [, set] = useState(0);
  const gambarUlang = () => set(x => x + 1);
  const [kursor, setKursor] = useState<number | null>(null);
  const [gagalUlang, setGagal] = useState(0);
  const garis = useRef<SVGPathElement>(null), bidang = useRef<HTMLDivElement>(null);
  const hidup = useRef(true);
  useEffect(() => { hidup.current = true; return () => { hidup.current = false; diam(); }; }, []);
  useEffect(() => { S.current.jalur = []; S.current.gores = null; S.current.ekor = null; if (S.current.mode !== 'benar') gambarUlang(); }, [papan]);

  const tengah = (i: number): [number, number] => [(i % kolom + .5) * c, (Math.floor(i / kolom) + .5) * c];
  const d = () => {
    const { jalur, ekor } = S.current;
    if (!jalur.length) return '';
    let s = jalur.map((i, k) => `${k ? 'L' : 'M'}${tengah(i).join(' ')}`).join('');
    if (ekor) s += `L${ekor[0].toFixed(1)} ${ekor[1].toFixed(1)}`;
    else if (jalur.length === 1) s += 'l.01 0';
    return s;
  };

  const bunyikan = () => putarKalimat(soal.kal);
  const selesaiBenar = () => {
    sfx.benar();
    void Promise.race([Promise.all([tunggu(250).then(bunyikan).catch(() => {}), tunggu(1700)]), tunggu(5500)]).then(() => hidup.current && lanjut());
  };
  const periksa = () => {
    const s = S.current;
    if (s.jalur.length < n) return false;
    const jawab = s.jalur.map(i => sel[i]), ok = benarkah(soal, jawab);
    s.ekor = null; s.gores = null;
    if (s.mode === 'ulang') {
      if (ok) { s.mode = 'benar'; selesaiBenar(); } else { sfx.salah(); s.jalur = []; setGagal(x => x + 1); }
    } else {
      s.sisa = nilai(soal, jawab, ok);
      if (ok) { s.mode = 'benar'; selesaiBenar(); }
      else { s.mode = 'salah'; s.salahSel = s.jalur.slice(); sfx.salah(); void tunggu(500).then(() => { if (hidup.current && s.mode === 'salah') void bunyikan(); }); }
    }
    return true;
  };

  /** Mulai, sambung, mundur, atau pindah titik awal. */
  const tekan = (i: number) => {
    const s = S.current, j = s.jalur, akhir = j[j.length - 1];
    if (s.mode === 'benar') return false;
    if (s.mode === 'salah') { if (s.sisa <= 0) return false; diam(); s.mode = 'ulang'; s.jalur = [i]; }
    else if (!j.length) s.jalur = [i];
    else if (i === akhir) return true;
    else if (j.includes(i)) s.jalur = j.slice(0, j.indexOf(i) + 1);
    else if (tetangga(akhir, kolom, baris).includes(i)) s.jalur = [...j, i];
    else s.jalur = [i];
    sfx.gores();
    return true;
  };
  const langkah = (i: number) => {
    const s = S.current, j = s.jalur, akhir = j[j.length - 1];
    if (i === akhir) return false;
    if (i === j[j.length - 2]) s.jalur = j.slice(0, -1);
    else if (!j.includes(i) && tetangga(akhir, kolom, baris).includes(i)) { s.jalur = [...j, i]; sfx.gores(); }
    else return false;
    return true;
  };

  const titik = (e: PointerEvent): [number, number] => { const r = bidang.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const turun = (e: PointerEvent) => {
    const s = S.current;
    if (s.gores || e.button !== 0) return;
    e.preventDefault();
    const [x, y] = titik(e);
    if (x < 0 || y < 0 || x >= c * kolom || y >= c * baris) return;
    setKursor(null);
    if (!tekan(Math.floor(y / c) * kolom + Math.floor(x / c))) return;
    bidang.current!.setPointerCapture(e.pointerId);
    s.gores = { id: e.pointerId, geser: false, x, y };
    if (!periksa()) s.ekor = null;
    gambarUlang();
  };
  const gerak = (e: PointerEvent) => {
    const s = S.current, g = s.gores;
    if (!g || g.id !== e.pointerId) return;
    const [x, y] = titik(e), jarak = Math.hypot(x - g.x, y - g.y), bagi = Math.max(1, Math.ceil(jarak / (c / 6)));
    let ubah = false;
    // contoh titik di antara dua peristiwa supaya gerak cepat tidak melompati petak
    for (let k = 1; k <= bagi && s.gores; k++) {
      const px = g.x + (x - g.x) * k / bagi, py = g.y + (y - g.y) * k / bagi;
      const kx = Math.floor(px / c), ky = Math.floor(py / c);
      if (kx < 0 || ky < 0 || kx >= kolom || ky >= baris) continue;
      // hanya lingkaran di tengah petak yang menangkap, agar sudut tidak tersangkut
      if (Math.hypot(px - (kx + .5) * c, py - (ky + .5) * c) > c * .46) continue;
      if (langkah(ky * kolom + kx)) { ubah = g.geser = true; if (periksa()) break; }
    }
    g.x = x; g.y = y;
    if (s.gores) {
      const [ax, ay] = tengah(s.jalur[s.jalur.length - 1]), dx = x - ax, dy = y - ay, h = Math.hypot(dx, dy), m = Math.min(1, c * .7 / (h || 1));
      s.ekor = [ax + dx * m, ay + dy * m];
      garis.current?.setAttribute('d', d());
    }
    if (ubah) gambarUlang();
  };
  const naik = (e: PointerEvent) => {
    const s = S.current, g = s.gores;
    if (!g || g.id !== e.pointerId) return;
    s.gores = null; s.ekor = null;
    // mulai HSK 3 pena tidak boleh diangkat di tengah tarikan (ketuk satu-satu tetap boleh)
    if (g.geser && lv >= 3 && s.mode === 'gambar') s.jalur = [];
    gambarUlang();
  };

  const tombol = (e: KeyboardEvent) => {
    const arah = ({ ArrowUp: -kolom, ArrowDown: kolom, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[e.key];
    const s = S.current;
    if (arah === undefined && !['Enter', ' ', 'Backspace', 'Escape'].includes(e.key)) return;
    e.preventDefault();
    if (s.mode === 'benar') return;
    const akhir = s.jalur[s.jalur.length - 1], dari = akhir ?? kursor ?? 0;
    if (arah !== undefined) {
      const ke = kursor === null && akhir === undefined ? 0 : tetangga(dari, kolom, baris).includes(dari + arah) ? dari + arah : dari;
      if (s.jalur.length && s.mode !== 'salah') { if (langkah(ke)) periksa(); setKursor(S.current.jalur[S.current.jalur.length - 1] ?? ke); }
      else setKursor(ke);
    } else if (e.key === 'Escape') s.jalur = s.mode === 'salah' ? s.jalur : [];
    else if (e.key === 'Backspace') { if (s.mode !== 'salah') s.jalur = s.jalur.slice(0, -1); }
    else if (s.mode === 'salah' || !s.jalur.length) { if (tekan(kursor ?? 0)) { setKursor(kursor ?? 0); periksa(); } }
    gambarUlang();
  };

  const s = S.current, mode = s.mode, jalur = s.jalur;
  const salah = mode === 'salah', m = salah ? meleset(soal, s.salahSel.map(i => sel[i])) : null;
  const atur = salah ? aturan(soal, s.salahSel.map(i => sel[i]), kataHanzi) : null;
  let koreksi: { dari: number; ke: number } | null = null;
  if (m) {
    const lalu = s.salahSel.slice(0, m.ke), mau = m.urut[m.ke], cocok = (i: number) => sel[i] === mau && !lalu.includes(i);
    const ke = (lalu.length ? tetangga(lalu[lalu.length - 1], kolom, baris).find(cocok) : undefined)
      ?? (cocok(papan.jalur[m.ke]) ? papan.jalur[m.ke] : sel.findIndex((_, i) => cocok(i)));
    koreksi = { dari: s.salahSel[m.ke], ke };
  }
  const panah = () => {
    const [ax, ay] = tengah(koreksi!.dari), [bx, by] = tengah(koreksi!.ke), dx = bx - ax, dy = by - ay, h = Math.hypot(dx, dy) || 1;
    const ux = dx / h, uy = dy / h, x0 = ax + ux * c * .3, y0 = ay + uy * c * .3, x1 = bx - ux * c * .34, y1 = by - uy * c * .34;
    const qx = (x0 + x1) / 2 + uy * c * .32, qy = (y0 + y1) / 2 - ux * c * .32;
    const th = Math.atan2(y1 - qy, x1 - qx), kepala = (a: number) => `${x1 - Math.cos(th + a) * c * .17} ${y1 - Math.sin(th + a) * c * .17}`;
    return <g class="jl-panah"><path pathLength={1} d={`M${x0} ${y0}Q${qx} ${qy} ${x1} ${y1}`} /><path pathLength={1} d={`M${kepala(.55)}L${x1} ${y1}L${kepala(-.55)}`} /></g>;
  };

  const tampil = m ? m.urut : jalur.map(i => sel[i]);
  const pinyin = (h: string) => soal.kata.find(t => t.h === h)?.p ?? '';
  const titikAwal = mode !== 'benar' && (lv <= 2 || mode === 'ulang') ? papan.jalur[0] : null;
  const nomor = new Set(salah ? s.salahSel : jalur);

  return <main class="kertas jl">
    <p class="jl-soal">{soal.kal.a}</p>
    <div class={`jl-baris ${mode}`} lang="zh-CN" aria-live="polite">
      {salah && <Dengar kalimat={soal.kal} label="Dengarkan urutan yang benar" />}
      {Array.from({ length: n }, (_, i) => <span key={`${i}${tampil[i] ?? ''}`} class={`jl-slot ${tampil[i] ? 'isi' : ''} ${m && i === m.ke ? 'stab' : ''}`}>{tampil[i] ?? ''}</span>)}
    </div>
    <div class="jl-cat" aria-live="polite">
      {mode === 'benar' ? <p class="py">{jalur.map(i => pinyin(sel[i])).join(' ')}</p>
        : salah ? <p class="jl-aturan">{atur ? ATURAN[atur] : 'Di atas urutan yang benar.'}</p>
          : mode === 'ulang' ? <p>{gagalUlang ? 'Belum pas. Ikuti garis putus-putus dari titik.' : 'Tarik lagi mengikuti garis putus-putus.'}</p>
            : pertama ? <p>Tekan kata pertama, lalu tarik garis menurut urutan Mandarin.</p>
              : lv >= 3 && !jalur.length ? <p>Sekali tarik, jangan angkat pena.</p> : null}
    </div>
    <div ref={bidang} class={`jl-papan ${mode}`} style={{ width: `${c * kolom}px`, height: `${c * baris}px`, marginLeft: `${geserKiri}px`, gridTemplateColumns: `repeat(${kolom},${c}px)`, gridAutoRows: `${c}px` }}
      role="grid" tabIndex={0} aria-label="Papan kata. Panah untuk bergerak, Enter untuk mulai, Backspace untuk mundur."
      onPointerDown={turun} onPointerMove={gerak} onPointerUp={naik} onPointerCancel={naik} onKeyDown={tombol}>
      {sel.map((h, i) => {
        const huruf = [...h].length, per = huruf > 3 ? Math.ceil(huruf / 2) : huruf;
        return <div key={i} role="gridcell" aria-label={h} aria-selected={nomor.has(i)} class={`jl-sel ${kursor === i ? 'kursor' : ''} ${nomor.has(i) ? 'kena' : ''}`}>
          <span lang="zh-CN" style={{ fontSize: `${Math.max(20, Math.min(c * .38, (c - 8) / per))}px`, maxWidth: `${per}em` }}>{h}</span>
        </div>;
      })}
      <svg class="jl-svg" width={c * kolom} height={c * baris} aria-hidden="true">
        {mode === 'ulang' && <path class="jl-bayang" d={papan.jalur.map((i, k) => `${k ? 'L' : 'M'}${tengah(i).join(' ')}`).join('')} />}
        <path ref={garis} class={`jl-garis ${minimGerak() ? '' : 'halus'}`} d={d()} style={{ strokeWidth: `${c * .36}px` }} />
        {titikAwal !== null && <circle class="jl-titik" cx={tengah(titikAwal)[0] - c * .34} cy={tengah(titikAwal)[1] - c * .34} r={5} />}
      </svg>
      {koreksi && <>
        <span class="jl-lingkar" style={{ left: `${(koreksi.dari % kolom) * c}px`, top: `${Math.floor(koreksi.dari / kolom) * c}px`, width: `${c}px`, height: `${c}px` }}><Tanda jenis="lingkar" /></span>
        <svg class="jl-svg atas" width={c * kolom} height={c * baris} aria-hidden="true">{panah()}</svg>
      </>}
    </div>
    {salah && <Kaki>{s.sisa > 0
      ? <button class="tbl penuh" onClick={() => { diam(); s.mode = 'ulang'; s.jalur = []; gambarUlang(); }}>Gambar ulang</button>
      : <button class="tbl penuh" onClick={lanjut}>Lihat hasil</button>}</Kaki>}
  </main>;
}
