import './ulang.css';
import { useMemo, useRef, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { HasilMain, Kata } from '../inti/tipe';
import { useKembali } from '../inti/android';
import { useBahan } from '../inti/data';
import { susunSesi, type Langkah } from '../inti/sesi';
import { baca, catat, catatDengarArti, geser, jatuhTempo, kartuDari, NAMA_TERAMPIL, TERAMPIL, tempoAwal, terlemah, useSimpan } from '../inti/simpan';
import { soalDengarMakna } from '../inti/soal';
import { angka, NAMA_LEVEL } from '../inti/util';
import { Bilah } from '../ui/Dasar';
import { Gagal } from '../ui/Gagal';
import { Hasil } from '../ui/Hasil';
import { Kepala } from '../ui/Kepala';
import { KuisSoal } from '../ui/Kuis';
import { Jodoh } from './Jodoh';
import { Ingat, TulisSatu } from './Ingat';

const HARI = 1440, SEDUDUK = 20;
/** Ulang: kata yang jatuh tempo menurut FSRS. Yang masih muda dijodohkan, yang sudah matang diingat sendiri sebelum dibuka. */
export function Ulang({ fokus, ke }: PropsHal) {
  const s = useSimpan();
  const { bahan, galat, ulangi } = useBahan(s.atur.lingkup);
  const [sesi, setS] = useState<Kata[] | null>(null);
  const [h, setH] = useState<HasilMain | null>(null);
  const tutup = () => { setS(null); setH(null); fokus(false); };
  useKembali(h || sesi ? tutup : null);

  const punya = bahan?.kata.filter(k => tempoAwal(k.i) < Infinity) ?? [];
  const tempo = punya.filter(k => jatuhTempo(k.i)).sort((a, b) => tempoAwal(a.i) - tempoAwal(b.i));
  const mulai = (k: Kata[]) => { setH(null); setS(k); fokus(true); scrollTo(0, 0); };
  if (h) return <Hasil h={h} selesai={tutup} labelUlang={`Lanjut ${Math.min(SEDUDUK, tempo.length)} kata lagi`} ulangi={tempo.length ? () => mulai(tempo.slice(0, SEDUDUK)) : undefined}
    labelSelesai={tempo.length ? 'Cukup dulu' : 'Selesai'} />;
  if (sesi && bahan) return <Sesi key={sesi.map(k => k.i).join()} kata={sesi} kolam={bahan.kata} keluar={tutup} selesai={setH} />;

  const kuat = (k: Kata) => kartuDari(k.i, terlemah(k.i))?.[1] ?? 0;
  const lemah = [...punya].sort((a, b) => kuat(a) - kuat(b)).slice(0, 10);
  const kini = Date.now() / 60000, awal = new Date(); awal.setHours(0, 0, 0, 0);
  const jadwal = Array.from({ length: 8 }, () => 0);
  punya.forEach(k => { const d = Math.max(0, Math.floor((tempoAwal(k.i) - +awal / 60000) / HARI)); if (d < 8) jadwal[d]++; });
  const maks = Math.max(5, ...jadwal), nama = (d: number) => d === 0 ? 'hari ini' : d === 1 ? 'besok' : new Date(+awal + d * 864e5).toLocaleDateString('id-ID', { weekday: 'short' });
  const dekat = punya.length ? Math.min(...punya.map(k => tempoAwal(k.i))) - kini : 0;
  const rinci = TERAMPIL.map(t => [t, tempo.filter(k => terlemah(k.i) === t).length] as const).filter(x => x[1]);
  return <main class="kertas ulg">
    <Kepala ke={ke} />
    {galat ? <Gagal pesan="Catatan ulangan gagal dibuka." ulangi={ulangi} /> : !bahan ? <p class="muat" role="status">Membuka catatan…</p> : !punya.length
      ? <div class="kosong"><h1 class="t1">Belum ada yang diulang</h1><p>Kata yang kamu pelajari di Belajar atau Main akan muncul di sini tepat sebelum terlupa.</p><button class="tbl" onClick={() => ke('belajar')}>Mulai belajar</button></div>
      : <>
        <h1 class="t1">{tempo.length ? `${angka(tempo.length)} kata mulai pudar` : 'Semua masih segar'}</h1>
        <p class="ket">{tempo.length ? <>Ulangi sekarang, sebelum benar-benar hilang.{rinci.length > 1 && ` Yang ditanya: ${rinci.map(([t, n]) => `${NAMA_TERAMPIL[t].toLowerCase()} ${angka(n)}`).join(', ')}.`}</> : `Ulangan berikutnya ${dekat < 90 ? `${Math.max(1, Math.round(dekat))} menit` : dekat < 2 * HARI ? `${Math.round(dekat / 60)} jam` : `${Math.round(dekat / HARI)} hari`} lagi.`}</p>
        {tempo.length > 0 ? <button class="tbl" onClick={() => mulai(tempo.slice(0, SEDUDUK))}>{tempo.length > SEDUDUK ? `Ulangi ${SEDUDUK} kata` : `Ulangi ${tempo.length} kata`}</button>
          : <button class="tbl garis" onClick={() => mulai(lemah)}>Latih {lemah.length} kata terlemah</button>}
        <h2 class="t2">Jadwal delapan hari</h2>
        <ol class="jdw" aria-label={`Jadwal ulangan ${NAMA_LEVEL[s.atur.lingkup]}`}>{jadwal.map((n, d) => <li key={d} aria-label={`${nama(d)}: ${n} kata`}><span class="n">{n || ''}</span><i style={{ height: `calc(var(--u)*${Math.max(n ? 0.25 : 0, Math.round((n / maks) * 16) / 4)})` }} class={d === 0 ? 'kini' : ''} /><span class="h">{nama(d)}</span></li>)}</ol>
      </>}
  </main>;
}

function Sesi({ kata, kolam, keluar, selesai }: { kata: Kata[]; kolam: readonly Kata[]; keluar: () => void; selesai: (h: HasilMain) => void }) {
  const [antre, setA] = useState<Langkah[]>(() => susunSesi(kata));
  const [ke, setKe] = useState(0), [dijawab, setD] = useState(-1);
  const benar = useRef<Kata[]>([]), salah = useRef<Set<Kata>>(new Set());
  const x = antre[ke], isi = (l: Langkah) => (l.j === 'jodoh' ? l.kata.length : 1);
  const lewat = antre.slice(0, ke).reduce((n, l) => n + isi(l), 0), total = antre.reduce((n, l) => n + isi(l), 0);
  const soal = useMemo(() => (x?.j === 'dengar' ? soalDengarMakna(x.k, kolam) : null), [x]);

  const maju = (b = antre) => {
    scrollTo(0, 0);
    if (ke + 1 < b.length) { setA(b); setKe(ke + 1); return; }
    const s = [...salah.current], ok = [...new Set(benar.current)].filter(k => !salah.current.has(k));
    selesai({
      judul: s.length ? 'Catatan sudah diperbarui' : 'Semuanya masih kamu ingat', skor: ok.length, satuan: `dari ${ok.length + s.length} kata`, benar: ok, salah: s,
      catatan: s.length ? 'Yang dilingkari kembali lebih cepat. Yang tepat muncul lebih jarang.' : `Jarak ulangnya sekarang lebih panjang. Kata terkuatmu baru ditanya lagi ${Math.max(1, ...kata.map(k => baca().kartu[k.i]?.[7] ?? 1))} hari ke depan.`,
    });
  };
  const nilai = (k: Kata, ok: boolean) => { if (ok) benar.current.push(k); else salah.current.add(k); };
  /** Sedang tidak bisa mendengar: soal bunyi disisihkan tanpa dicatat; yang menumpang pada ulangan arti ditanya lewat tulisan. */
  const tanpaSuara = () => {
    const b = [...antre.slice(0, ke), ...antre.slice(ke).flatMap((l): Langkah[] => l.t !== 'bunyi' ? [l] : l.j === 'dengar' && l.titip ? [{ j: 'ingat', t: 'arti', k: l.k }] : [])];
    if (b.length > ke) { setA(b); return; }
    if (benar.current.length || salah.current.size) maju(b.slice(0, ke)); else keluar();
  };
  const diam = <p class="lwt"><button class="taut" onClick={tanpaSuara}>Sedang tidak bisa mendengar</button></p>;
  return <><Bilah keluar={keluar} maju={lewat / total} hitung={`${Math.min(lewat + isi(x), total)}/${total}`} />
    {x.j === 'jodoh' ? <><Jodoh key={ke} kata={x.kata} pola={x.pola} usai={s => {
      x.kata.forEach(k => { const ok = !s.has(k); catat(k, ok, x.t === 'bunyi' ? 'dengar' : 'arti'); geser(k.i, x.t); nilai(k, ok); });
      maju();
    }} />{x.t === 'bunyi' && diam}</>
      : x.j === 'ingat' ? <Ingat key={ke} k={x.k} saat={ok => { catat(x.k, ok, 'arti'); geser(x.k.i, 'arti'); nilai(x.k, ok); maju(); }} />
        : x.j === 'tulis' ? <TulisSatu key={ke} k={x.k} ke={x.ke} saat={ok => { catat(x.k, ok, 'tulis'); geser(x.k.i, 'tulisan'); nilai(x.k, ok); maju(); }} />
          : <main class="kertas lmb"><KuisSoal key={ke} s={soal!} catatan={false} jawab={ok => { setD(ke); catatDengarArti(x.k.i, ok, true); nilai(x.k, ok); if (ok || !x.titip) geser(x.k.i, 'bunyi'); }} saat={ok => {
            // artinya memang sedang jatuh tempo tetapi bunyinya meleset: tanya artinya sendiri di akhir sesi
            if (x.titip && !ok) { maju([...antre, { j: 'ingat', t: 'arti', k: x.k }]); return; }
            maju();
          }}>{dijawab !== ke && diam}</KuisSoal></main>}
  </>;
}
