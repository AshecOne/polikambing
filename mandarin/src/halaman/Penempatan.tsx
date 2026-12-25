import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Level } from '../inti/tipe';
import { useKembali } from '../inti/kembali';
import { muatBahan } from '../inti/data';
import { dugaAwal, jelas, levelBerikut, PALING_BANYAK, perbarui, saranLevel } from '../inti/penempatan';
import { PUTAR, rakitTes, type Butir } from '../inti/tes';
import type { Soal } from '../inti/soal';
import { simpanJalan, type Jalan, type Jawab } from '../inti/tesjalan';
import { diam, putarKalimat, putarKata } from '../inti/bunyi';
import { Gagal } from '../ui/Gagal';
import { TanyaKeluar } from './Kertas';
import { IsiSoal } from './IsiSoal';

const kunci = (s: Soal) => `${s.ref[0]?.i ?? ''}|${s.bahas?.a ?? ''}`;
/** Persediaan soal satu level: selang-seling mendengar dan membaca, tanpa teks panjang. */
async function sediakan(l: Level) {
  const b = rakitTes(await muatBahan(l), l, { dengar: 10, baca: 12, tulis: 0 }, { pilihan: 4 }).filter(x => x.s.j === 'pilih' && (x.s.teks?.length ?? 0) <= 18);
  return { dengar: b.filter(x => x.s.b === 'dengar'), baca: b.filter(x => x.s.b === 'baca') };
}

/** Tes penempatan: satu soal sekali tampil, level soal berikutnya mengikuti jawaban, berhenti begitu hasilnya jelas. */
export function Penempatan({ jalan, nanti, buang, kumpul }: { jalan: Jalan; nanti: () => void; buang: () => void; kumpul: (b: Butir[], j: Jawab[], saran: { level: Level; lain?: Level }) => void }) {
  const [b, setB] = useState(jalan.b), [j, setJ] = useState<Jawab[]>(() => jalan.j.filter((x): x is Jawab => !!x));
  const [pilih, setP] = useState<Jawab | null>(null), [putar, setPutar] = useState(jalan.putar[jalan.b.length - 1] ?? 0);
  const [tanya, setT] = useState(false), [galat, setG] = useState(false), [senyap, setD] = useState(false);
  const sedia = useRef(new Map<Level, Promise<Awaited<ReturnType<typeof sediakan>>>>());
  const duga = useMemo(() => j.reduce((d, x, i) => perbarui(d, b[i].l, x.ok), dugaAwal()), [j]);
  const x = b[j.length] as Butir | undefined;
  const ambil = (l: Level) => { let p = sedia.current.get(l); if (!p) { p = sediakan(l); p.catch(() => sedia.current.delete(l)); sedia.current.set(l, p); } return p; };
  const berikut = async (b0: Butir[], j0: Jawab[], tanpaSuara = senyap) => {
    setG(false);
    try {
      const l = levelBerikut(j0.reduce((d, y, i) => perbarui(d, b0[i].l, y.ok), dugaAwal())), s = await ambil(l), sudah = new Set(b0.map(y => kunci(y.s)));
      const giliran = !tanpaSuara && b0.filter(y => y.s.b === 'dengar').length <= b0.length / 2 ? s.dengar : s.baca;
      const kolam = [giliran, s.baca, tanpaSuara ? s.baca : s.dengar].find(k => k.some(y => !sudah.has(kunci(y.s))));
      if (!kolam) { kumpul(b0, j0, saranLevel(duga)); return; }   // persediaan habis: hentikan dengan yang ada
      let y: Butir; do y = kolam.pop()!; while (sudah.has(kunci(y.s)));
      setP(null); setPutar(0); setB([...b0, y]); scrollTo(0, 0);
    } catch { setG(true); }
  };
  useEffect(() => { if (!x) void berikut(b, j); }, []);
  useEffect(() => { if (b.length) simpanJalan({ ...jalan, b, j: [...j, ...Array<null>(b.length - j.length).fill(null)], i: b.length - 1, putar: b.map((_, i) => (i === b.length - 1 ? putar : 0)) }); }, [b, j, putar]);
  const bunyi = x?.s.j === 'pilih' ? x.s.suara : undefined, jatah = x ? PUTAR(x.l) - putar : 0;
  const dengar = () => { if (!bunyi || jatah <= 0) return; setPutar(putar + 1); void (bunyi.kata ? putarKata(bunyi.kata) : putarKalimat(bunyi.kalimat!)); };
  useEffect(() => { diam(); if (!putar) dengar(); }, [x]);
  useEffect(() => {
    document.documentElement.dataset.tinta = 'hitam';
    return () => { diam(); document.documentElement.dataset.tinta = 'merah'; };
  }, []);
  useKembali(tanya ? () => setT(false) : () => setT(true));
  const jawab = (v: Jawab) => {
    const j1 = [...j, v], d = perbarui(duga, x!.l, v.ok);
    setJ(j1);
    if (jelas(d, j1.length)) kumpul(b, j1, saranLevel(d)); else void berikut(b, j1);
  };
  return <><header class="bilah tsb"><div><button class="x" onClick={() => { setT(true); scrollTo(0, 0); }} aria-label="Keluar"><svg viewBox="0 0 22 22" fill="none"><path d="M4 4l14 14M18 4L4 18" /></svg></button>
    <span class="nm">Tes penempatan</span><span class="hit lebar">Soal {j.length + (x ? 1 : 0)}</span></div></header>
    <main class="kertas krt">
      {tanya && <TanyaKeluar pesan="Keluar dulu? Jawabanmu tersimpan, dan tesnya bisa dilanjutkan kapan saja." nanti={nanti} buang={buang} tutup={() => setT(false)} />}
      {galat ? <Gagal pesan="Soal berikutnya gagal dimuat." ulangi={() => void berikut(b, j)} /> : !x ? <p class="muat" role="status">Memilih soal…</p>
        : <><IsiSoal key={j.length} x={x.s} no={j.length + 1} j={pilih} isi={setP} sisa={jatah} dengar={dengar} />
          {bunyi && <p class="lwt"><button class="taut" onClick={() => { setD(true); void berikut(b.slice(0, j.length), j, true); }}>Sedang tidak bisa mendengar</button></p>}
          <p class="kecil lwt">Soalnya mengikuti jawabanmu dan berhenti begitu levelnya jelas, paling banyak {PALING_BANYAK} soal.</p>
          <div class="kaki dua"><button class={`tbl ${pilih ? 'garis' : ''}`} onClick={() => jawab({ ok: false })}>Tidak tahu</button>{pilih && <button class="tbl" onClick={() => jawab(pilih)}>Berikutnya</button>}</div></>}
    </main></>;
}
