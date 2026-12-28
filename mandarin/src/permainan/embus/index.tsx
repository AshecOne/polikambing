import './gaya.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Kata, Potong, PropsMain } from '../../inti/tipe';
import { muatSuku, useBahan } from '../../inti/data';
import { catatJurus } from '../../inti/simpan';
import { diam, putar, sfx, siapkan } from '../../inti/bunyi';
import { tunggu } from '../../inti/util';
import { Bilah, Tanda } from '../../ui/Dasar';
import { useFokus } from '../fokus';
import { titip } from '../uji';
import { Sketsa } from './Sketsa';
import { KETERANGAN, NASIHAT, susun, type Soal } from './soal';

export default function Embus({ lingkup, onSelesai, onKeluar }: PropsMain) {
  const { bahan, galat } = useBahan(lingkup);
  const [suku, setSuku] = useState<Record<string, Potong> | null>(null), [ke, setKe] = useState(0), [tetes, setTetes] = useState(5);
  const hasil = useRef({ tepat: 0, benar: [] as Kata[], salah: [] as Kata[], luput: new Map<string, { n: number; s: Soal }>() });
  useEffect(() => { let h = true; void muatSuku().then(s => h && setSuku(s), () => h && setSuku({})); return () => { h = false; diam(); }; }, []);
  const soal = useMemo(() => { if (!bahan || !suku) return null; const o = susun(bahan.kata, suku); o.forEach(s => s.sisi.forEach(x => siapkan(x.au))); return o; }, [bahan, suku]);

  if (!soal) return <><Bilah keluar={onKeluar} /><p class="muat">{galat || 'Menggantung kertas…'}</p></>;
  if (!soal.length) return <><Bilah keluar={onKeluar} /><p class="muat">Rekamannya belum bisa dimuat. Periksa internetmu, lalu buka lagi.</p></>;
  const s = soal[ke];

  const jawab = (ok: boolean) => {
    const H = hasil.current, k = s.sisi[s.jawab].kata; catatJurus('embus', ok);
    if (ok) H.tepat++; else { const n = s.bunyi.join(' dan '); H.luput.set(n, { n: (H.luput.get(n)?.n ?? 0) + 1, s }); setTetes(t => t - 1); }
    if (k) (ok ? H.benar : H.salah).push(k);
  };
  const lanjut = () => {
    diam();
    if (tetes > 0 && ke + 1 < soal.length) { setKe(ke + 1); return; }
    const H = hasil.current, [nama, x] = [...H.luput].sort((a, b) => b[1].n - a[1].n)[0] ?? [];
    onSelesai({
      judul: tetes <= 0 ? 'Tinta habis sebelum selesai' : nama ? `${nama} masih suka tertukar` : 'Semua bunyi tertangkap', menang: tetes > 0, skor: H.tepat, satuan: 'bunyi tepat', benar: H.benar, salah: H.salah,
      catatan: x ? NASIHAT[x.s.jenis](...x.s.bunyi) : 'Telingamu sudah bisa membedakannya. Sekarang coba ucapkan sendiri.',
    });
  };
  return <>
    <Bilah keluar={onKeluar} maju={ke / soal.length} tetes={Math.max(0, tetes)} hitung={`${ke + 1}/${soal.length}`} />
    <Lembar key={ke} s={s} habis={tetes <= 0} akhir={ke + 1 >= soal.length} jawab={jawab} lanjut={lanjut} />
  </>;
}

const Corong = () => <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg>;

function Lembar({ s, habis, akhir, jawab, lanjut }: { s: Soal; habis: boolean; akhir: boolean; jawab: (ok: boolean) => void; lanjut: () => void }) {
  const [pilih, setPilih] = useState<0 | 1 | null>(null), [bunyi, setBunyi] = useState<0 | 1 | null>(null);
  const hidup = useRef(true), no = useRef(0), maju = useRef(lanjut), pertama = useRef<HTMLButtonElement>(null), tbl = useRef<HTMLButtonElement>(null);
  maju.current = lanjut;
  const benar = s.sisi[s.jawab], usai = pilih !== null, tepat = pilih === s.jawab;
  const dengar = async (i: 0 | 1) => {
    const n = ++no.current; setBunyi(i);
    try { await putar(s.sisi[i].au); } catch { /* tanpa audio */ }
    if (hidup.current && n === no.current) setBunyi(null);
  };
  useEffect(() => {
    hidup.current = true; titip({ main: 'embus', jawab: s.jawab });
    const t = window.setTimeout(() => void dengar(s.jawab), 250);
    return () => { hidup.current = false; no.current++; clearTimeout(t); diam(); };
  }, []);
  useFokus(pertama, []); useFokus(tbl, [usai]);

  const ketuk = async (i: 0 | 1) => {
    if (usai) return void dengar(i);   // sesudah dijawab, kedua kartunya menjadi pembanding
    const ok = i === s.jawab; setPilih(i); jawab(ok);
    if (!ok) return sfx.salah();
    sfx.benar(); await tunggu(450); if (!hidup.current) return;
    void dengar(s.jawab); await tunggu(1500); if (hidup.current) maju.current();
  };
  return <main class="kertas embus">
    <div class="embus-atas">
      <button class={`embus-putar ${bunyi !== null ? 'bunyi' : ''}`} onClick={() => void dengar(s.jawab)} aria-label="Dengar lagi"><Corong /></button>
      <p aria-live="polite">{!usai ? 'Bunyi mana yang kamu dengar?' : tepat ? `Tepat, ${benar.p}.` : `Yang terdengar ${benar.p}. Ketuk kartunya untuk membandingkan.`}</p>
    </div>
    <div class="embus-dua">{s.sisi.map((x, i) => <button key={i} ref={i ? undefined : pertama} class={`${usai && i === s.jawab ? 'betul' : ''} ${usai && i === pilih && !tepat ? 'keliru' : ''} ${usai && bunyi === i ? 'bunyi' : ''}`}
      aria-label={`${x.p}, ${KETERANGAN[s.jenis][i]}`} onClick={() => void ketuk(i as 0 | 1)}>
      <Sketsa jenis={s.jenis} sisi={i as 0 | 1} /><b>{x.p}</b><small>{KETERANGAN[s.jenis][i]}</small>{usai && i === pilih && !tepat && <Tanda jenis="silang" />}
    </button>)}</div>
    {usai && benar.kata && <p class="embus-kata"><b lang="zh-CN">{benar.kata.h}</b><span><i>{benar.kata.p}</i>{benar.kata.a}</span></p>}
    {usai && !tepat && <div class="kaki-main"><button ref={tbl} class="tbl" onClick={lanjut}>{habis || akhir ? 'Lihat hasil' : 'Lanjut'}</button></div>}
  </main>;
}
