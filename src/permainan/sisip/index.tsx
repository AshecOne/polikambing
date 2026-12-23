import './gaya.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Kata, Level, PropsMain } from '../../inti/tipe';
import { kataHanzi, muatLevel, useBahan } from '../../inti/data';
import { baca, catat, catatJurus } from '../../inti/simpan';
import { diam, sfx, siapkan } from '../../inti/bunyi';
import { Bilah, Dengar, Kaki } from '../../ui/Dasar';
import { baris, susunPutaran, type Butir } from './susun';
import { catatanUntuk } from './catatan';

const TETES = 5;

export default function Sisip({ lingkup, onSelesai, onKeluar }: PropsMain) {
  const { bahan, galat } = useBahan(lingkup);
  const [soal, setSoal] = useState<Butir[] | null>(null);
  const [ke, setKe] = useState(0);
  const [tetes, setTetes] = useState(TETES);
  const benar = useRef<Kata[]>([]), salah = useRef<Kata[]>([]), tip = useRef(''), tepat = useRef(0), sisa = useRef(TETES);

  useEffect(() => {
    if (!bahan) return;
    let hidup = true;
    // kelas kata dari level di bawahnya juga diperlukan untuk menyaring soal
    const l = lingkup || 6;
    void Promise.all(([1, 2, 3, 4, 5, 6] as Level[]).filter(x => x <= l).map(muatLevel)).then(() => {
      if (!hidup) return;
      const s = susunPutaran(bahan.kalimat, lingkup);
      s.slice(0, 3).forEach(x => siapkan(x.s.au));
      setSoal(s);
    });
    return () => { hidup = false; };
  }, [bahan]);

  if (galat) return <><Bilah keluar={onKeluar} /><p class="muat">{galat}</p></>;
  if (!soal) return <><Bilah keluar={onKeluar} /><p class="muat">Menyalin kalimat…</p></>;
  const x = soal[ke];

  const nilai = (ok: boolean) => {
    const k = x.jawab ? kataHanzi(x.jawab) : undefined;
    if (k) { catat(k, ok, 'sisip'); (ok ? benar : salah).current.push(k); }
    else catatJurus('sisip', ok);
    if (ok) { sfx.benar(); tepat.current++; return; }
    sfx.salah();
    sisa.current--; setTetes(sisa.current);
    tip.current = x.jawab ? `${x.jawab} (${x.py}): ${catatanUntuk(x.jawab, x.kat)}` : 'Tidak semua kalimat rumpang. Kalau sudah utuh, tekan “Sudah lengkap”.';
  };
  const lanjut = () => {
    diam(); scrollTo(0, 0);
    if (ke + 1 < soal.length && sisa.current > 0) { siapkan(soal[ke + 2]?.s.au); setKe(ke + 1); return; }
    const n = tepat.current, habis = sisa.current <= 0;
    onSelesai({
      judul: n === soal.length ? 'Tak satu pun kata kecil luput' : habis ? `Tinta habis di kalimat ke-${ke + 1}` : `${n} dari ${soal.length} kalimat beres`,
      menang: !habis, skor: n, satuan: 'kalimat tepat', benar: benar.current, salah: salah.current,
      catatan: tip.current || 'Penggolong wajib ada di antara angka dan benda: 两杯咖啡, bukan 两咖啡.',
    });
  };

  return <>
    <Bilah keluar={onKeluar} maju={ke / soal.length} tetes={tetes} tetesMaks={TETES} hitung={`${ke + 1}/${soal.length}`} />
    <Lembar key={ke} x={x} nilai={nilai} lanjut={lanjut} />
  </>;
}

interface Hantu { i: number; x: number; y: number }

function Lembar({ x, nilai, lanjut }: { x: Butir; nilai: (ok: boolean) => void; lanjut: () => void }) {
  const [pegang, setPegang] = useState<number | null>(null);      // kata yang diketuk
  const [dekat, setDekat] = useState<number | null>(null);        // celah terdekat saat menyeret
  const [hantu, setHantu] = useState<Hantu | null>(null);
  const [hasil, setHasil] = useState<{ ok: boolean; kata: string } | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const titik = useRef<{ g: number; x: number; y: number }[]>([]);
  const seret = useRef<{ i: number; x0: number; y0: number; jalan: boolean } | null>(null);
  const baruSeret = useRef(false), sudah = useRef(false), timer = useRef(0);
  useEffect(() => () => { clearTimeout(timer.current); diam(); }, []);
  const pinyin = baca().atur.pinyin && x.s.l <= 2;

  const jawab = (kata: string, celah: number) => {
    if (sudah.current) return;
    sudah.current = true;
    const ok = x.jawab ? kata === x.jawab && (x.tandai || celah === x.target) : kata === '';
    nilai(ok);
    setHasil({ ok, kata }); setPegang(null); setDekat(null);
    if (ok) timer.current = window.setTimeout(lanjut, 1400);
  };
  /* posisi celah diukur sekali sebelum ada yang melebar, supaya tidak bergoyang */
  const ukur = () => {
    titik.current = [...area.current!.querySelectorAll<HTMLElement>('[data-celah]')].map(e => {
      const r = e.getBoundingClientRect();
      return { g: +e.dataset.celah!, x: r.left + r.width / 2, y: r.bottom - r.height / 2 };
    });
  };
  const cari = (px: number, py: number): number | null => {
    const r = area.current!.getBoundingClientRect();
    if (py < r.top - 40 || py > r.bottom + 40) return null;
    if (x.tandai) return x.target;
    let o: number | null = null, m = Infinity;
    for (const t of titik.current) { const d = Math.abs(t.x - px) + Math.abs(t.y - py) * 2.5; if (d < m) { m = d; o = t.g; } }
    return o;
  };

  const turun = (e: PointerEvent, i: number) => {
    if (hasil || e.button) return;
    baruSeret.current = false;
    seret.current = { i, x0: e.clientX, y0: e.clientY, jalan: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const angkat = (e: PointerEvent) => e.pointerType === 'mouse' ? 0 : 48;   // jangan tertutup jari
  const gerak = (e: PointerEvent) => {
    const s = seret.current; if (!s) return;
    if (!s.jalan) {
      if (Math.hypot(e.clientX - s.x0, e.clientY - s.y0) < 7) return;
      s.jalan = true; ukur(); sfx.gores(); setPegang(null);
    }
    const y = e.clientY - angkat(e);
    setHantu({ i: s.i, x: e.clientX, y });
    setDekat(cari(e.clientX, y));
  };
  const lepas = (e: PointerEvent) => {
    const s = seret.current; seret.current = null;
    if (!s?.jalan) return;
    baruSeret.current = true;
    const g = cari(e.clientX, e.clientY - angkat(e));
    setHantu(null); setDekat(null);
    if (g !== null) jawab(x.pilih[s.i].h, g);
  };
  const batal = () => { seret.current = null; setHantu(null); setDekat(null); };

  const ketukKalimat = (e: MouseEvent) => {
    if (pegang === null || hasil) return;
    ukur();
    const g = cari(e.clientX, e.clientY);
    if (g !== null) jawab(x.pilih[pegang].h, g);
  };

  const celah = (g: number) => {
    const sasaran = g === x.target, masuk = hasil?.ok && sasaran && x.jawab, koreksi = hasil && !hasil.ok && sasaran;
    const tanda = x.tandai && sasaran && !hasil;
    const kiri = x.unit[g - 1]?.h, kanan = x.unit[g]?.h;
    const rapat = !x.unit[g]?.p;      // sebelum tanda baca / di ujung: tidak memakan tempat sampai dipakai
    return <button type="button" data-celah={g} class={`ss-celah ${rapat ? 'rapat' : ''} ${tanda ? 'tandai' : ''} ${dekat === g ? 'buka' : ''} ${masuk ? 'masuk' : ''} ${koreksi ? 'koreksi' : ''}`}
      disabled={!!hasil || pegang === null || (x.tandai && !sasaran)}
      aria-label={`Celah ${kiri ? `sesudah ${kiri}` : 'di awal'}${kanan ? `, sebelum ${kanan}` : ''}${tanda ? ', ditandai' : ''}`}
      onClick={e => { e.stopPropagation(); if (pegang !== null) jawab(x.pilih[pegang].h, g); }}>
      {masuk && <span class="ss-isi" lang="zh-CN">{x.jawab}</span>}
      {koreksi && <span class="ss-merah" lang="zh-CN">{x.jawab}</span>}
      {(tanda || dekat === g || koreksi) && <svg class="ss-caret" viewBox="0 0 20 12" aria-hidden="true"><path pathLength={1} d="M2 11L10 2L18 11" /></svg>}
    </button>;
  };

  const lengkapBaris = x.jawab && hasil ? [...x.unit.slice(0, x.target), { h: x.jawab, p: x.py }, ...x.unit.slice(x.target)] : x.unit;
  return <main class="kertas ss">
    <p class="ss-petunjuk">{x.tandai ? 'Kata apa yang hilang di ‸?' : 'Selipkan yang hilang, kalau ada.'}</p>
    <div class={`ss-kalimat ${pegang !== null ? 'siap' : ''}`} ref={area} onClick={ketukKalimat} lang="zh-CN">
      {baris(x.unit).map((b, n) => <div key={n} class="ss-baris">{b.map(i => <span key={i} class="ss-unit">
        {celah(i)}
        {x.unit[i].p ? <span class="ss-kata">{[...x.unit[i].h].map((c, j) => <span key={j}>{c}</span>)}</span> : <span class="ss-baca">{x.unit[i].h}</span>}
        {i === x.unit.length - 1 && x.unit[i].p && celah(i + 1)}
      </span>)}</div>)}
    </div>
    <p class="ss-arti">{x.s.a}</p>

    {!hasil ? <div class="ss-margin">
      <div class="ss-pilih" role="group" aria-label="Kata kecil">
        {x.pilih.map((c, i) => <button key={c.h} aria-pressed={pegang === i} class={hantu?.i === i ? 'pergi' : ''} aria-label={`${c.h} ${c.p}`}
          onPointerDown={e => turun(e, i)} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={batal}
          onClick={() => { if (baruSeret.current) { baruSeret.current = false; return; } sfx.klik(); setPegang(pegang === i ? null : i); }}>
          <span lang="zh-CN">{c.h}</span>{pinyin && <small>{c.p}</small>}
        </button>)}
      </div>
      <p class="ss-cara">{pegang !== null ? 'Sekarang ketuk celahnya.' : 'Seret, atau ketuk kata lalu celahnya.'}</p>
      <button class="tbl garis penuh" onClick={() => jawab('', -1)}>Sudah lengkap</button>
    </div> : <div class="ss-bahas" aria-live="polite">
      <div class="ss-utuh"><Dengar kalimat={{ t: lengkapBaris, au: x.s.au }} otomatis={!hasil.ok} label="Dengarkan kalimat" />
        <p>{lengkapBaris.filter(t => t.p).map(t => t.p).join(' ')}</p></div>
      {x.jawab
        ? <p class="ss-cat"><b lang="zh-CN">{x.jawab}</b> <i>{x.py}</i>: {catatanUntuk(x.jawab, x.kat)}</p>
        : <p class="ss-cat">{hasil.ok ? 'Betul, kalimat ini sudah utuh.' : 'Kalimat ini sudah lengkap: tidak ada yang perlu disisipkan.'}</p>}
      {!hasil.ok && <Kaki><button class="tbl penuh" onClick={lanjut}>Lanjut</button></Kaki>}
    </div>}

    {hantu && <span class="ss-hantu" style={{ left: `${hantu.x}px`, top: `${hantu.y}px` }} aria-hidden="true" lang="zh-CN">{x.pilih[hantu.i].h}</span>}
  </main>;
}
