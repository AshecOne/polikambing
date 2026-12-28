import './lembar.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Bab, HasilMain, Kalimat, Kata, Sambung } from '../inti/tipe';
import { contohKata, kataDari, muatLevel } from '../inti/data';
import { soalArti, soalDengarKata, soalDengarMakna, soalHanzi, type Soal } from '../inti/soal';
import { useKembali } from '../inti/kembali';
import { catatPelajaran, sudahTutor, tandaiTutor, tinta, tuntas } from '../inti/simpan';
import { acak, pecahPinyin } from '../inti/util';
import { diam, sfx, siapkan } from '../inti/bunyi';
import { Bilah, Dengar, fokuskan, Kaki, KalimatKetuk } from '../ui/Dasar';
import { Gagal } from '../ui/Gagal';
import { Hanzi } from '../ui/Hanzi';
import { TutorCtx } from '../ui/Kambing';
import { KuisSoal } from '../ui/Kuis';
import { Hasil, KakiSambung } from '../ui/Hasil';
import { Tutor } from '../ui/Peraga';
import { bahasKata, TombolTanya } from '../ui/Tanya';

type Langkah = { j: 'kenal'; k: Kata } | { j: 'soal'; s: Soal; k: Kata; ulang?: number };
const BARIS = 5;
/** Paling banyak sekian kata baru sekali duduk. Bab yang panjang dibagi rata, jadi tidak pernah tersisa satu dua kata. */
const DUDUK = 10;
const TUTOR = 'belajar:kata';
const PERAGAAN = { nama: 'Kata baru', cara: 'Lihat hanzinya ditulis, dengarkan bunyinya, lalu tekan Lanjut. Sesudah beberapa kata, artinya ditanya: pilih yang benar.', muat: () => import('./contoh-kata') };
const jatah = (sisa: number) => Math.ceil(sisa / Math.ceil(sisa / DUDUK));

/** Satu dudukan dari sebuah bab: tiap baris lima kata dikenalkan (hanzi menulis dirinya), lalu langsung diuji. Setelah itu berhenti, dan pembaca memilih lanjut atau cukup. Begitu babnya habis, `lanjut` menawarkan bagian sesudahnya. */
export function LembarKata({ bab, keluar, lanjut }: { bab: Bab; keluar: () => void; lanjut?: Sambung }) {
  const kata = useMemo(() => bab.kata.map(i => kataDari(i)!).filter(Boolean), [bab]);
  const [antre, setA] = useState<Langkah[] | null>(null);
  const [ke, setKe] = useState(0);
  const [total, setT] = useState(1);
  const [h, setH] = useState<HasilMain | null>(null);
  const [galat, setG] = useState(false);
  const benar = useRef<Kata[]>([]), salah = useRef<Kata[]>([]);
  const kolam = useRef<Kata[]>([]);
  const uji = useRef(false);   // semua katanya sudah dikenal: dudukan ini hanya menguji lagi
  const habis = () => kata.every(k => tinta(k.i));
  /** 'awal' = kartu kata pertama yang pernah dibuka, jadi diperagakan dulu; 'lagi' = dibuka dari tombol kambing. */
  const [tutor, setTutor] = useState<'' | 'awal' | 'lagi'>(() => (!sudahTutor(TUTOR) && !habis() ? 'awal' : ''));
  useKembali(tutor === 'lagi' ? () => setTutor('') : null);

  const mulai = () => {
    setG(false);
    muatLevel(bab.l).then(d => {
      kolam.current = d.kata;
      const baru = kata.filter(k => !tinta(k.i)), pakai = baru.length ? baru.slice(0, jatah(baru.length)) : acak(kata).slice(0, 12), L: Langkah[] = [];
      uji.current = !baru.length;
      const soal = (k: Kata, n: number): Soal => {
        const m = k.au ? n % 4 : n % 2;
        return m === 0 ? soalArti(k, d.kata) : m === 1 ? soalHanzi(k, d.kata) : m === 2 ? soalDengarKata(k, d.kata) : soalDengarMakna(k, d.kata);
      };
      const nBaris = Math.max(1, Math.round(pakai.length / BARIS)), q = Math.ceil(pakai.length / nBaris);
      for (let i = 0; i < pakai.length; i += q) {
        const b = pakai.slice(i, i + q);
        if (baru.length) L.push(...b.map(k => ({ j: 'kenal' as const, k })));
        L.push(...acak(b).map((k, n) => ({ j: 'soal' as const, k, s: soal(k, n + i) })));
      }
      benar.current = []; salah.current = [];
      pakai.forEach(k => siapkan(k.au));
      setA(L); setT(L.length); setKe(0); setH(null);
    }).catch(() => setG(true));
  };
  useEffect(mulai, [bab]);

  if (tutor === 'awal') return <Tutor {...PERAGAAN} keluar={keluar} mulai={() => { tandaiTutor(TUTOR); setTutor(''); scrollTo(0, 0); }} />;
  if (galat) return <><Bilah keluar={keluar} /><main class="kertas"><Gagal ulangi={mulai} /></main></>;
  if (h) {
    const sisa = kata.filter(k => !tinta(k.i)).length;
    if (!sisa) return <Hasil h={h} selesai={keluar} kambing kaki={<KakiSambung lanjut={lanjut} level={bab.l} keluar={keluar} />}><p class="lgi"><button class="taut" onClick={mulai}>Uji lagi</button></p></Hasil>;
    return <Hasil h={h} selesai={keluar} ulangi={mulai} labelUlang={`Lanjut ${jatah(sisa)} kata lagi`} labelSelesai="Cukup dulu">
      <div class="cat"><p>{kata.length - sisa} dari {kata.length} kata di bab ini sudah dipelajari. Boleh berhenti di sini; lanjutannya menunggu di Belajar.</p>
        <span class="refil"><i style={{ width: `calc((100% - 6px)*${(kata.length - sisa) / kata.length})` }} /></span></div>
    </Hasil>;
  }
  if (!antre) return <p class="muat" role="status">Menyiapkan lembar…</p>;
  const x = antre[ke];
  const maju = (b = antre) => {
    scrollTo(0, 0);
    if (ke + 1 < b.length) { setKe(ke + 1); return; }
    const s = [...new Set(salah.current)], h = habis();
    if (h) tuntas(bab.id);
    setTutor('');
    setH({
      judul: uji.current ? (s.length ? 'Uji ulang selesai' : 'Semua masih kamu ingat') : h ? 'Satu bab selesai' : 'Satu dudukan selesai', skor: benar.current.length, satuan: 'kata tepat', benar: benar.current, salah: s,
      catatan: h && !uji.current ? `Kamu sudah kenal ${kata.length} kata “${bab.judul}”. Semuanya muncul lagi di Ulang sebelum sempat terlupa${s.length ? ', yang dilingkari paling dulu' : ''}.` : s.length ? 'Kata yang dilingkari akan muncul lebih cepat di Ulang.' : 'Semua katanya masuk jadwal Ulang.',
    });
  };
  return <TutorCtx.Provider value={() => { diam(); setTutor('lagi'); }}><div inert={tutor === 'lagi'}><Bilah keluar={keluar} maju={ke / total} hitung={`${ke + 1}/${antre.length}`} />
    <main class="kertas lmb">
      {x.j === 'kenal' ? <Kenal key={x.k.i} k={x.k} level={bab.l} maju={() => { sfx.gores(); maju(); }} />
        : <KuisSoal key={ke} s={x.s} catatan={false} jawab={ok => { if (!x.ulang) { catatPelajaran(x.k.i, ok, x.s.b === 'dengar' ? 'dengar' : 'arti'); (ok ? benar : salah).current.push(x.k); if (!uji.current && habis()) tuntas(bab.id); } }} saat={ok => {
          let b = antre;
          // salah: kata yang sama kembali di akhir dengan bentuk soal lain, paling banyak dua kali
          const n = (x.ulang ?? 0) + 1;
          if (!ok && n <= 2) { b = [...antre, { j: 'soal', k: x.k, ulang: n, s: n % 2 ? soalHanzi(x.k, kolam.current) : soalArti(x.k, kolam.current) }]; setA(b); setT(b.length); }
          maju(b);
        }} />}
    </main></div>
    {tutor === 'lagi' && <Tutor {...PERAGAAN} label="Lanjut belajar" keluar={() => setTutor('')} mulai={() => setTutor('')} />}</TutorCtx.Provider>;
}

function Kenal({ k, level, maju }: { k: Kata; level: Bab['l']; maju: () => void }) {
  const h = [...k.h], suku = pecahPinyin(k.p, h.length), s = Math.min(3.5, 8 / h.length);
  const [aksi, setAksi] = useState(0);          // aksara ke berapa yang sedang ditulis; yang sudah selesai tetap di modenya, supaya tintanya tidak hilang
  const [tulis, setTulis] = useState(false);
  const [c, setC] = useState<Kalimat | null>(null);
  const [arti, setArti] = useState('');
  useEffect(() => { let hidup = true; contohKata(k).then(x => hidup && setC(x), () => { /* tanpa contoh pun kartunya utuh */ }); return () => { hidup = false; }; }, [k]);
  return <div class="kenal">
    <h1 class="sr" tabIndex={-1} ref={fokuskan}>Kata baru: <span lang="zh-CN">{k.h}</span>, {k.p}, {k.a}</h1>
    <div class="huruf" style={{ '--s': `calc(var(--u)*${s})` }}>
      <div class="pyb" aria-hidden="true">{h.map((_, i) => <span key={i}>{suku[i] ?? ''}</span>)}</div>
      <div class="bar">{h.map((x, i) => <Hanzi key={`${i}${tulis}`} c={x} mode={i > aksi ? 'diam' : tulis ? 'kuis' : 'animasi'} saatSelesai={() => setAksi(a => Math.max(a, i + 1))} />)}</div>
    </div>
    <div class="arti"><div class="mkn"><Dengar kata={k} otomatis /><div><p class="a">{k.a.replaceAll('/', '/\u200b')}</p><p class="kecil">{k.k}</p></div></div>
      <button class="taut" onClick={() => { setTulis(!tulis); setAksi(0); }}>{tulis ? 'Lihat contoh' : 'Coba tulis'}</button></div>
    {c && <div class="contoh"><Dengar kalimat={c} label="Dengarkan kalimat contoh" /><div><KalimatKetuk t={c.t} sorot={k.h} saatKetuk={(t, a) => setArti(`${t.h} ${t.p}: ${a}`)} /><p>{c.a}</p><p class="kecil gl" role="status">{arti}</p></div></div>}
    <Kaki><div class="tny2"><TombolTanya kelas="tbl garis" level={level} bahas={bahasKata(k)} /><button class="tbl" onClick={maju}>Lanjut</button></div></Kaki>
  </div>;
}
