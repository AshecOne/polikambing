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
import { angka } from '../inti/util';
import { Bilah, Petak, Tanda } from '../ui/Dasar';
import { Gagal } from '../ui/Gagal';
import { Hasil } from '../ui/Hasil';
import { Kambing, TombolTutor, TutorCtx } from '../ui/Kambing';
import { Kepala } from '../ui/Kepala';
import { KuisSoal } from '../ui/Kuis';
import { Tutor } from '../ui/Peraga';
import { berikutnya, Jadwal } from './Jadwal';
import { Jodoh } from './Jodoh';
import { Ingat, TulisSatu } from './Ingat';

/** Sekali duduk, dan paling banyak sekian kata meleset yang ditanya sekali lagi di akhir sesinya. */
const SEDUDUK = 20, SUSUL = 8;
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
  const [jadwal, setJ] = useState(false), [lagi, setL] = useState(false);
  const tutup = () => { setS(null); setH(null); fokus(false); };
  useKembali(h || sesi ? tutup : null);

  const punya = bahan?.kata.filter(k => tempoAwal(k.i) < Infinity) ?? [];
  const tutor = !!punya.length && !sesi && !h && (lagi || !sudahTutor('ulang')), tutupTutor = () => { tandaiTutor('ulang'); setL(false); scrollTo(0, 0); };
  useKembali(tutor ? tutupTutor : null);
  const tutupJadwal = () => { setJ(false); scrollTo(0, 0); };
  useKembali(jadwal ? tutupJadwal : null);
  useEffect(() => { if (!tutor && !jadwal) return; fokus(true); return () => fokus(false); }, [tutor, jadwal]);

  const tempo = punya.filter(k => jatuhTempo(k.i)).sort((a, b) => tempoAwal(a.i) - tempoAwal(b.i));
  const mulai = (k: Kata[]) => { setH(null); setS(k); fokus(true); scrollTo(0, 0); };
  if (h) return <Hasil h={tempo.length ? { ...h, catatan: `${h.catatan} Masih ada ${angka(tempo.length)} kata yang perlu diulang.` } : h} selesai={tutup} labelUlang="Lanjut lagi" ulangi={tempo.length ? () => mulai(tempo.slice(0, SEDUDUK)) : undefined}
    labelSelesai={tempo.length ? 'Cukup dulu' : 'Selesai'} />;
  if (sesi && bahan) return <Sesi key={sesi.map(k => k.i).join()} kata={sesi} kolam={bahan.kata} keluar={tutup} selesai={setH} />;
  if (tutor) return <Tutor nama="Ulang" cara="Kata yang lama tidak dilihat makin pudar. Ulangi tepat sebelum hilang, dan jarak ke ulangan berikutnya makin panjang." muat={() => import('./contoh/ulang')} mulai={tutupTutor} keluar={tutupTutor} label="Mengerti" />;

  if (jadwal) return <Jadwal punya={punya} keluar={tutupJadwal} />;

  const kartu = (k: Kata) => kartuDari(k.i, terlemah(k.i));
  const lemah = [...punya].sort((a, b) => (kartu(a)?.[1] ?? 0) - (kartu(b)?.[1] ?? 0)).slice(0, 10);
  const pagi = new Date(); pagi.setHours(0, 0, 0, 0);
  /* Yang dilatih hari ini ditanya lagi beberapa menit kemudian: itu memastikan, bukan karena pudar. */
  const tadi = (k: Kata) => (kartu(k)?.[6] ?? 0) * 60000 >= +pagi, n = tempo.length, semuaTadi = n > 0 && tempo.every(tadi), nanti = berikutnya(punya), hariIni = /(menit|jam) lagi$/.test(nanti);
  const judul = n ? (semuaTadi ? `Cek lagi ${angka(n)} kata tadi` : `${angka(n)} kata perlu diulang`) : !punya.some(tadi) ? 'Belum ada yang perlu diulang' : hariIni ? 'Beres untuk sekarang' : 'Beres untuk hari ini';
  const ket = n > SEDUDUK ? `Dicicil ${SEDUDUK} dulu, sisanya boleh nanti.` : semuaTadi ? 'Dicek sekali lagi supaya menempel.' : n ? 'Sebelum sempat terlupa.' : 'Waktunya belajar kata baru.';
  return <main class="kertas ulg">
    <Kepala ke={ke} />
    {galat ? <Gagal pesan="Catatan ulangan gagal dibuka." ulangi={ulangi} /> : !bahan ? <p class="muat" role="status">Membuka catatan…</p> : !punya.length
      ? <div class="kosong"><Kambing lebar={88} /><h1 class="t1">Belum ada yang diulang</h1><p>Pelajari beberapa kata dulu. Nanti muncul di sini sebelum terlupa.</p><button class="tbl" onClick={() => ke('belajar')}>Mulai belajar</button></div>
      : <div class="ulg-isi">
        <div class="jdu"><h1 class="t1">{judul}</h1><TombolTutor saat={() => setL(true)} label="Lihat cara kerja Ulang" /><p class="ket">{ket}</p></div>
        {n ? <Tumpukan kata={tempo.slice(0, SEDUDUK)} pudar={!semuaTadi} saat={() => mulai(tempo.slice(0, SEDUDUK))} /> : <Tumpukan kata={lemah} />}
        <div class="ulg-tbl">{n ? <button class="tbl penuh" onClick={() => mulai(tempo.slice(0, SEDUDUK))}>Mulai ulangan</button>
          : <><button class="tbl penuh" onClick={() => ke('belajar')}>Lanjut belajar</button><button class="tbl garis penuh" onClick={() => mulai(lemah)}>Latih kata terlemah</button></>}
          {nanti && <button class="jwl" onClick={() => { sfx.klik(); setJ(true); scrollTo(0, 0); }}><span>Berikutnya</span><b>{nanti}</b><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6" /></svg></button>}</div>
      </div>}
  </main>;
}

/** Setumpuk kartu dengan satu kata di atasnya: pudar dan bertanya kalau perlu diulang, pekat dan bercentang kalau sudah beres. Mengetuknya sama dengan menekan tombol mulai. */
function Tumpukan({ kata, pudar, saat }: { kata: Kata[]; pudar?: boolean; saat?: () => void }) {
  const k = kata.find(x => [...x.h].length < 3) ?? kata[0], m = [...k.h].length;
  const isi = <>{kata.slice(1, 3).map((_, i) => <i key={i} />)}<span class="tmp-k"><span class={pudar ? 'pd' : ''} lang="zh-CN"><Petak h={k.h} s={Math.min(3.25, 6.5 / m)} />{!saat && <Tanda jenis="centang" />}</span>{saat && <small>Masih ingat artinya?</small>}</span></>;
  return saat ? <button class="tmp" tabIndex={-1} aria-hidden="true" onClick={saat}>{isi}</button> : <div class="tmp" aria-hidden="true">{isi}</div>;
}

function Sesi({ kata, kolam, keluar, selesai }: { kata: Kata[]; kolam: readonly Kata[]; keluar: () => void; selesai: (h: HasilMain) => void }) {
  const [antre, setA] = useState<Langkah[]>(() => susunSesi(kata));
  const [ke, setKe] = useState(0), [dijawab, setD] = useState(-1);
  const benar = useRef<Kata[]>([]), salah = useRef<Set<Kata>>(new Set());
  const akhir = useRef(new Map<Kata, boolean>()), disusul = useRef(false);   // jawaban terakhir tiap kata; yang masih meleset ditanya sekali lagi di akhir
  const x = antre[ke], isi = (l: Langkah) => (l.j === 'jodoh' ? l.kata.length : 1);
  const lewat = antre.slice(0, ke).reduce((n, l) => n + isi(l), 0), total = antre.reduce((n, l) => n + isi(l), 0);
  const [lagi, setL] = useState<Langkah['j'] | null>(null), [, segarkan] = useState(0);   // peragaan yang dibuka lagi dari tombol kambing
  useKembali(lagi ? () => setL(null) : null);
  const soal = useMemo(() => (x?.j === 'dengar' ? soalDengarMakna(x.k, kolam) : null), [x]);

  const maju = (b = antre, berikut = ke + 1) => {
    scrollTo(0, 0);
    if (berikut >= b.length && !disusul.current) {
      disusul.current = true;
      b = [...b, ...[...akhir.current].filter(([, ok]) => !ok).slice(0, SUSUL).map(([k]): Langkah => ({ j: 'ingat', t: 'arti', k, susul: true }))];
    }
    if (berikut < b.length) { setA(b); setKe(berikut); return; }
    const s = [...salah.current], ok = [...new Set(benar.current)].filter(k => !salah.current.has(k));
    selesai({
      judul: s.length ? 'Ulangan selesai' : 'Semuanya masih kamu ingat', skor: ok.length, satuan: `dari ${ok.length + s.length} kata`, benar: ok, salah: s,
      catatan: s.length ? 'Yang dilingkari muncul lagi lebih cepat.' : `Jarak ulangnya sekarang lebih panjang. Kata terkuatmu baru ditanya lagi ${Math.max(1, ...kata.map(k => baca().kartu[k.i]?.[7] ?? 1))} hari ke depan.`,
    });
  };
  const nilai = (k: Kata, ok: boolean) => { akhir.current.set(k, ok); if (ok) benar.current.push(k); else salah.current.add(k); };
  /** Sedang tidak bisa mendengar: soal bunyi disisihkan tanpa dicatat; yang menumpang pada ulangan arti ditanya lewat tulisan. */
  const tanpaSuara = () => {
    const b = [...antre.slice(0, ke), ...antre.slice(ke).flatMap((l): Langkah[] => l.t !== 'bunyi' ? [l] : l.j === 'dengar' && l.titip ? [{ j: 'ingat', t: 'arti', k: l.k }] : [])];
    if (b.length > ke) { setA(b); return; }
    if (benar.current.length || salah.current.size) maju(b.slice(0, ke), ke); else keluar();
  };
  const senyap = <p class="lwt"><button class="taut" onClick={tanpaSuara}>Sedang tidak bisa mendengar</button></p>;
  // bentuk soal ini baru pertama kali muncul: diperagakan dulu, dan soalnya belum dipasang supaya suaranya tidak berputar di belakang
  if (!lagi && !sudahTutor(`ulang:${x.j}`)) return <Tutor key={x.j} {...PERAGA[x.j]} label="Coba" keluar={keluar} mulai={() => { tandaiTutor(`ulang:${x.j}`); segarkan(n => n + 1); scrollTo(0, 0); }} />;
  return <TutorCtx.Provider value={() => { diam(); setL(x.j); }}><div inert={!!lagi}><Bilah keluar={keluar} maju={lewat / total} hitung={`${Math.min(lewat + isi(x), total)}/${total}`} />
    {x.j === 'jodoh' ? <><Jodoh key={ke} kata={x.kata} pola={x.pola} usai={s => {
      x.kata.forEach(k => { const ok = !s.has(k); catat(k, ok, x.t === 'bunyi' ? 'dengar' : 'arti'); geser(k.i, x.t); nilai(k, ok); });
      maju();
    }} />{x.t === 'bunyi' && senyap}</>
      : x.j === 'ingat' ? <Ingat key={ke} k={x.k} susul={x.susul} saat={ok => {
        if (x.susul) { if (ok && kartuDari(x.k.i)) catat(x.k, true, 'arti'); maju(); return; }   // melesetnya sudah tercatat tadi
        catat(x.k, ok, 'arti'); geser(x.k.i, 'arti'); nilai(x.k, ok); maju(); }} />
        : x.j === 'tulis' ? <TulisSatu key={ke} k={x.k} ke={x.ke} saat={ok => { catat(x.k, ok, 'tulis'); geser(x.k.i, 'tulisan'); nilai(x.k, ok); maju(); }} />
          : <main class="kertas lmb"><KuisSoal key={ke} s={soal!} catatan={false} jawab={ok => { setD(ke); catatDengarArti(x.k.i, ok, true); nilai(x.k, ok); if (ok || !x.titip) geser(x.k.i, 'bunyi'); }} saat={ok => {
            // artinya memang sedang jatuh tempo tetapi bunyinya meleset: tanya artinya sendiri di akhir sesi
            if (x.titip && !ok) { maju([...antre, { j: 'ingat', t: 'arti', k: x.k }]); return; }
            maju();
          }}>{dijawab !== ke && senyap}</KuisSoal></main>}
  </div>{lagi && <Tutor {...PERAGA[lagi]} label="Lanjut" keluar={() => setL(null)} mulai={() => setL(null)} />}</TutorCtx.Provider>;
}
