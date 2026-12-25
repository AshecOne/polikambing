import './ulang.css';
import type { ComponentType } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { HasilMain, Kata } from '../inti/tipe';
import { diam, sfx } from '../inti/bunyi';
import { useKembali } from '../inti/kembali';
import { useBahan } from '../inti/data';
import { susunSesi, type Langkah } from '../inti/sesi';
import { baca, catat, catatDengarArti, geser, jatuhTempo, kartuDari, sudahTutor, tandaiTutor, tempoAwal, terlemah, useSimpan } from '../inti/simpan';
import { soalDengarMakna } from '../inti/soal';
import { angka, NAMA_LEVEL } from '../inti/util';
import { Bilah } from '../ui/Dasar';
import { Gagal } from '../ui/Gagal';
import { Hasil } from '../ui/Hasil';
import { Kambing, TombolTutor, TutorCtx } from '../ui/Kambing';
import { Kepala } from '../ui/Kepala';
import { KuisSoal } from '../ui/Kuis';
import { Tutor } from '../ui/Peraga';
import { Jodoh } from './Jodoh';
import { Ingat, TulisSatu } from './Ingat';

const HARI = 1440, SEDUDUK = 20;
/** Peragaan tiap bentuk soal, tampil saat bentuk itu pertama kali muncul. */
const PERAGA: Record<Langkah['j'], { nama: string; cara: string; muat: () => Promise<{ default: ComponentType }> }> = {
  jodoh: { nama: 'Jodohkan', cara: 'Tarik garis dari kiri ke pasangannya di kanan, atau ketuk keduanya bergantian.', muat: () => import('./contoh/jodoh') },
  ingat: { nama: 'Ingat sendiri', cara: 'Ingat dulu hanzinya, lalu buka. Kalau sama dengan yang kamu ingat, tekan Ingat. Kalau tidak, tekan Lupa.', muat: () => import('./contoh/ingat') },
  dengar: { nama: 'Dengar', cara: 'Dengarkan katanya, boleh diputar lagi, lalu pilih artinya.', muat: () => import('./contoh/dengar') },
  tulis: { nama: 'Tulis', cara: 'Tulis satu aksara yang kosong di petak besar.', muat: () => import('./contoh/tulis') },
};
/** Ulang: kata yang jatuh tempo menurut FSRS. Yang masih muda dijodohkan, yang sudah matang diingat sendiri sebelum dibuka. */
export function Ulang({ fokus, ke }: PropsHal) {
  const s = useSimpan();
  const { bahan, galat, ulangi } = useBahan(s.atur.lingkup);
  const [sesi, setS] = useState<Kata[] | null>(null);
  const [h, setH] = useState<HasilMain | null>(null);
  const [hari, setHari] = useState<number | null>(null), [lagi, setL] = useState(false);
  const tutup = () => { setS(null); setH(null); fokus(false); };
  useKembali(h || sesi ? tutup : null);

  const punya = bahan?.kata.filter(k => tempoAwal(k.i) < Infinity) ?? [];
  const tutor = !!punya.length && !sesi && !h && (lagi || !sudahTutor('ulang')), tutupTutor = () => { tandaiTutor('ulang'); setL(false); scrollTo(0, 0); };
  useKembali(tutor ? tutupTutor : null);
  useEffect(() => { if (!tutor) return; fokus(true); return () => fokus(false); }, [tutor]);

  const tempo = punya.filter(k => jatuhTempo(k.i)).sort((a, b) => tempoAwal(a.i) - tempoAwal(b.i));
  const mulai = (k: Kata[]) => { setH(null); setS(k); fokus(true); scrollTo(0, 0); };
  if (h) return <Hasil h={h} selesai={tutup} labelUlang={`Lanjut ${Math.min(SEDUDUK, tempo.length)} kata lagi`} ulangi={tempo.length ? () => mulai(tempo.slice(0, SEDUDUK)) : undefined}
    labelSelesai={tempo.length ? 'Cukup dulu' : 'Selesai'} />;
  if (sesi && bahan) return <Sesi key={sesi.map(k => k.i).join()} kata={sesi} kolam={bahan.kata} keluar={tutup} selesai={setH} />;
  if (tutor) return <Tutor nama="Ulang" cara="Kata yang lama tidak dilihat makin pudar. Ulangi tepat sebelum hilang, dan jarak ke ulangan berikutnya makin panjang." muat={() => import('./contoh/ulang')} mulai={tutupTutor} keluar={tutupTutor} label="Mengerti" />;

  const kartu = (k: Kata) => kartuDari(k.i, terlemah(k.i));
  const lemah = [...punya].sort((a, b) => (kartu(a)?.[1] ?? 0) - (kartu(b)?.[1] ?? 0)).slice(0, 10);
  const kini = Date.now() / 60000, awal = new Date(); awal.setHours(0, 0, 0, 0);
  /* Yang dilatih hari ini ditanya lagi beberapa menit kemudian: itu memastikan, bukan karena pudar. */
  const tadi = (k: Kata) => (kartu(k)?.[6] ?? 0) * 60000 >= +awal, nTadi = tempo.filter(tadi).length;
  const jadwal = Array.from({ length: 8 }, (): Kata[] => []);
  [...punya].sort((a, b) => tempoAwal(a.i) - tempoAwal(b.i)).forEach(k => { const d = Math.max(0, Math.floor((tempoAwal(k.i) - +awal / 60000) / HARI)); if (d < 8) jadwal[d].push(k); });
  const pilih = hari ?? Math.max(0, jadwal.findIndex(a => a.length)), nama = (d: number) => { const t = new Date(awal); t.setDate(t.getDate() + d); return d === 0 ? 'hari ini' : d === 1 ? 'besok' : t.toLocaleDateString('id-ID', { weekday: 'long' }); };
  const dekat = punya.length ? Math.min(...punya.map(k => tempoAwal(k.i))) - kini : 0, nanti = pilih ? jadwal[pilih] : jadwal[0].filter(k => !jatuhTempo(k.i));
  return <main class="kertas ulg">
    <Kepala ke={ke} />
    {galat ? <Gagal pesan="Catatan ulangan gagal dibuka." ulangi={ulangi} /> : !bahan ? <p class="muat" role="status">Membuka catatan…</p> : !punya.length
      ? <div class="kosong"><Kambing lebar={88} /><h1 class="t1">Belum ada yang diulang</h1><p>Pelajari beberapa kata dulu. Nanti muncul di sini sebelum terlupa.</p><button class="tbl" onClick={() => ke('belajar')}>Mulai belajar</button></div>
      : <>
        <div class="jdu"><h1 class="t1">{!tempo.length ? 'Semua masih segar' : nTadi === tempo.length ? `Masih ingat ${angka(nTadi)} kata tadi?` : `${angka(tempo.length)} kata ${nTadi ? 'perlu diulang' : 'mulai pudar'}`}</h1><TombolTutor saat={() => setL(true)} label="Lihat cara kerja Ulang" /></div>
        {!tempo.length ? <p class="ket">Ditanya lagi {dekat < 90 ? `${Math.max(1, Math.round(dekat))} menit` : dekat < 2 * HARI ? `${Math.round(dekat / 60)} jam` : `${Math.round(dekat / HARI)} hari`} lagi.</p>
          : nTadi === tempo.length ? <p class="ket">Dicek sekali lagi, supaya menempel.</p> : null}
        {tempo.length > 0 ? <><Deret kata={tempo} pudar={k => !tadi(k)} /><button class="tbl" onClick={() => mulai(tempo.slice(0, SEDUDUK))}>Ulangi {Math.min(SEDUDUK, tempo.length)} kata</button></>
          : <button class="tbl garis" onClick={() => mulai(lemah)}>Latih {lemah.length} kata terlemah</button>}
        <h2 class="t2">Kapan ditanya lagi</h2>
        <div class="jdw" role="group" aria-label={`Kapan ditanya lagi, ${NAMA_LEVEL[s.atur.lingkup]}`}>{jadwal.map((a, d) => <button key={d} class={a.length ? '' : 'nol'} aria-pressed={d === pilih} aria-label={`${nama(d)}: ${a.length} kata`} onClick={() => { sfx.klik(); setHari(d); }}><span class="h">{nama(d)}</span><span class="n">{a.length || '–'}</span></button>)}</div>
        <div class="hri" role="status">{pilih === 0 && tempo.length > 0 && <p>{angka(tempo.length)} kata di atas: sekarang.{nanti.length > 0 && ' Nanti:'}</p>}
          {nanti.length ? <Deret kata={nanti} /> : (pilih > 0 || !tempo.length) && <p>Tidak ada kata.</p>}</div>
      </>}
  </main>;
}

/** Kata sebagai hanzinya sendiri, satu aksara satu kotak: paling banyak dua belas kata atau tiga baris di HP, sisanya jadi angka. */
function Deret({ kata, pudar }: { kata: Kata[]; pudar?: (k: Kata) => boolean }) {
  let n = 0, kotak = 0;
  while (n < Math.min(12, kata.length) && (kotak += [...kata[n].h].length) <= 20) n++;
  n = Math.max(1, n);
  return <p class="pdr" lang="zh-CN">{kata.slice(0, n).map(k => <span key={k.i} class={pudar?.(k) ? 'pc' : ''}>{[...k.h].map((c, i) => <i key={i}>{c}</i>)}</span>)}{kata.length > n && <small lang="id">+{angka(kata.length - n)}</small>}</p>;
}

function Sesi({ kata, kolam, keluar, selesai }: { kata: Kata[]; kolam: readonly Kata[]; keluar: () => void; selesai: (h: HasilMain) => void }) {
  const [antre, setA] = useState<Langkah[]>(() => susunSesi(kata));
  const [ke, setKe] = useState(0), [dijawab, setD] = useState(-1);
  const benar = useRef<Kata[]>([]), salah = useRef<Set<Kata>>(new Set());
  const x = antre[ke], isi = (l: Langkah) => (l.j === 'jodoh' ? l.kata.length : 1);
  const lewat = antre.slice(0, ke).reduce((n, l) => n + isi(l), 0), total = antre.reduce((n, l) => n + isi(l), 0);
  const [lagi, setL] = useState<Langkah['j'] | null>(null), [, segarkan] = useState(0);   // peragaan yang dibuka lagi dari tombol kambing
  useKembali(lagi ? () => setL(null) : null);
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
  const senyap = <p class="lwt"><button class="taut" onClick={tanpaSuara}>Sedang tidak bisa mendengar</button></p>;
  // bentuk soal ini baru pertama kali muncul: diperagakan dulu, dan soalnya belum dipasang supaya suaranya tidak berputar di belakang
  if (!lagi && !sudahTutor(`ulang:${x.j}`)) return <Tutor key={x.j} {...PERAGA[x.j]} label="Coba" keluar={keluar} mulai={() => { tandaiTutor(`ulang:${x.j}`); segarkan(n => n + 1); scrollTo(0, 0); }} />;
  return <TutorCtx.Provider value={() => { diam(); setL(x.j); }}><div inert={!!lagi}><Bilah keluar={keluar} maju={lewat / total} hitung={`${Math.min(lewat + isi(x), total)}/${total}`} />
    {x.j === 'jodoh' ? <><Jodoh key={ke} kata={x.kata} pola={x.pola} usai={s => {
      x.kata.forEach(k => { const ok = !s.has(k); catat(k, ok, x.t === 'bunyi' ? 'dengar' : 'arti'); geser(k.i, x.t); nilai(k, ok); });
      maju();
    }} />{x.t === 'bunyi' && senyap}</>
      : x.j === 'ingat' ? <Ingat key={ke} k={x.k} saat={ok => { catat(x.k, ok, 'arti'); geser(x.k.i, 'arti'); nilai(x.k, ok); maju(); }} />
        : x.j === 'tulis' ? <TulisSatu key={ke} k={x.k} ke={x.ke} saat={ok => { catat(x.k, ok, 'tulis'); geser(x.k.i, 'tulisan'); nilai(x.k, ok); maju(); }} />
          : <main class="kertas lmb"><KuisSoal key={ke} s={soal!} catatan={false} jawab={ok => { setD(ke); catatDengarArti(x.k.i, ok, true); nilai(x.k, ok); if (ok || !x.titip) geser(x.k.i, 'bunyi'); }} saat={ok => {
            // artinya memang sedang jatuh tempo tetapi bunyinya meleset: tanya artinya sendiri di akhir sesi
            if (x.titip && !ok) { maju([...antre, { j: 'ingat', t: 'arti', k: x.k }]); return; }
            maju();
          }}>{dijawab !== ke && senyap}</KuisSoal></main>}
  </div>{lagi && <Tutor {...PERAGA[lagi]} label="Lanjut" keluar={() => setL(null)} mulai={() => setL(null)} />}</TutorCtx.Provider>;
}
