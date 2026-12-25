import './gaya.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Kata, Potong, PropsMain } from '../../inti/tipe';
import { kataHanzi, muatSuku, useBahan } from '../../inti/data';
import { catat, catatJurus } from '../../inti/simpan';
import { diam, konteks, putar, sfx, siapkan } from '../../inti/bunyi';
import { ambil, tanpaNada, nadaDari, tunggu } from '../../inti/util';
import { Bilah, Tanda } from '../../ui/Dasar';
import '../laporan.css';
import { useFokus } from '../fokus';
import { titip } from '../uji';
import { bacaan, beda, kisi, susun, type Bacaan, type Baris, type Petak } from './soal';

type Salah = { ke: number; salah: Petak; benar: string };

export default function Dikte({ lingkup, onSelesai, onKeluar }: PropsMain) {
  const { bahan, galat } = useBahan(lingkup);
  const [suku, setSuku] = useState<Record<string, Potong>>({});
  const [ke, setKe] = useState(0);
  const [tetes, setTetes] = useState(5);
  const hasil = useRef({ bersih: 0, benar: [] as Kata[], salah: [] as Kata[], beda: {} as Record<string, number>, contoh: {} as Record<string, string> });

  useEffect(() => { let h = true; void muatSuku().then(s => h && setSuku(s), () => {}); return () => { h = false; diam(); }; }, []);
  const siap = useMemo(() => {
    if (!bahan) return null;
    const baris = susun(bahan.kata, bahan.kalimat, lingkup), semua = bacaan(bahan.kata, bahan.kalimat);
    baris.forEach(b => siapkan(b.au));
    return { baris, semua };
  }, [bahan]);

  if (!siap) return <><Bilah keluar={onKeluar} /><p class="muat">{galat || 'Meraut pensil…'}</p></>;
  const { baris, semua } = siap;
  if (!baris.length) return <><Bilah keluar={onKeluar} /><p class="muat">Belum ada rekaman untuk level ini.</p></>;
  const b = baris[ke];

  const catatSalah = (s: Salah, bagian: string[]) => {
    const H = hasil.current, benar = b.huruf[s.ke];
    for (const x of bagian) {
      H.beda[x] = (H.beda[x] ?? 0) + 1;
      H.contoh[x] = `Kamu mengetuk ${s.salah.h} (${s.salah.p}) padahal bunyinya ${benar.p}.`;
    }
    sfx.salah(); setTetes(t => t - 1);
  };
  const rampung = (meleset: Set<number>) => {
    const H = hasil.current;
    if (!meleset.size) H.bersih++;
    if (b.kata) { catat(b.kata, !meleset.size, 'dikte'); (meleset.size ? H.salah : H.benar).push(b.kata); return; }
    const salahT = new Set([...meleset].map(i => b.milik![i]));
    const kataT = (i: number) => kataHanzi(b.token![i]);
    for (const i of salahT) { const k = kataT(i); if (k) { catat(k, false, 'dikte'); H.salah.push(k); } }
    for (const i of ambil(b.token!.map((_, i) => i).filter(i => !salahT.has(i) && kataT(i)), 3)) { const k = kataT(i)!; catat(k, true, 'dikte'); H.benar.push(k); }
    catatJurus('dikte', !meleset.size);
  };
  const selesai = (habis: boolean) => {
    const H = hasil.current, top = Object.entries(H.beda).sort((a, b) => b[1] - a[1])[0]?.[0];
    const nasihat: Record<string, string> = {
      nada: 'Suku katanya sudah tertangkap; ikuti juga arah naik-turunnya.',
      awal: 'Dengarkan bunyi pembukanya: ada embusan atau tidak, lidah ditekuk atau rata.',
      akhir: 'Dengarkan ujung sukunya, terutama -n lawan -ng.',
    };
    onSelesai({
      judul: habis ? 'Tinta habis sebelum dikte selesai' : !top ? 'Semua baris tanpa coretan' : top === 'nada' ? 'Nada yang paling sering terpeleset' : top === 'awal' ? 'Bunyi awal masih suka tertukar' : 'Ujung suku kata masih suka tertukar',
      menang: !habis, skor: H.bersih, satuan: 'baris bersih', benar: H.benar, salah: H.salah,
      catatan: top ? `${H.contoh[top]} ${nasihat[top]}` : 'Telingamu dan matamu sudah sepakat. Coba level berikutnya.',
    });
  };

  return <>
    <Bilah keluar={onKeluar} maju={ke / baris.length} tetes={Math.max(0, tetes)} hitung={`${ke + 1}/${baris.length}`} />
    <Lembar key={ke} b={b} semua={semua} suku={suku} tetes={tetes} pertama={ke === 0} akhir={ke + 1 >= baris.length}
      bayar={() => setTetes(t => t - 1)} catatSalah={catatSalah} rampung={rampung}
      lanjut={() => { diam(); if (tetes <= 0 || ke + 1 >= baris.length) selesai(tetes <= 0); else { setKe(ke + 1); scrollTo(0, 0); } }} />
  </>;
}

const Corong = () => <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg>;

function Lembar({ b, semua, suku, tetes, pertama, akhir, bayar, catatSalah, rampung, lanjut }: {
  b: Baris; semua: Bacaan; suku: Record<string, Potong>; tetes: number; pertama: boolean; akhir: boolean;
  bayar: () => void; catatSalah: (s: Salah, bagian: string[]) => void; rampung: (meleset: Set<number>) => void; lanjut: () => void;
}) {
  const petak = useMemo(() => kisi(b, semua), []);
  const [isi, setIsi] = useState(0);
  const [keliru, setKeliru] = useState<Record<number, string[]>>({});
  const [kini, setKini] = useState<Salah | null>(null);
  const [usai, setUsai] = useState<'' | 'bersih' | 'kotor' | 'habis'>('');
  const [bunyi, setBunyi] = useState(false);
  const [ulang, setUlang] = useState(0);
  const st = useRef({ isi: 0, meleset: new Set<number>(), tetes, usai: false });
  st.current.tetes = tetes;
  const hidup = useRef(true), no = useRef(0), majuSendiri = useRef(lanjut);
  majuSendiri.current = lanjut;

  const dengar = async (au: Potong = b.au) => {
    const n = ++no.current; setBunyi(au === b.au);
    try { await putar(au); } catch { /* tanpa audio */ }
    if (hidup.current && n === no.current) setBunyi(false);
  };
  useEffect(() => {
    hidup.current = true;
    const t = window.setTimeout(() => void dengar(), 250);
    return () => { hidup.current = false; no.current++; clearTimeout(t); diam(); };
  }, []);

  const bayarUlang = ulang >= 1 && !usai;
  const bolehUlang = !bayarUlang || tetes > 1;
  const ulangi = () => {
    if (!bolehUlang) return;
    // kalau audio belum diizinkan browser, putaran otomatis tadi tidak terhitung
    if (konteks().state === 'running' && !usai) { if (bayarUlang) bayar(); setUlang(u => u + 1); }
    void dengar();
  };

  const tutup = async (cara: 'bersih' | 'kotor' | 'habis') => {
    st.current.usai = true;
    rampung(st.current.meleset);
    if (cara === 'bersih') sfx.benar();
    await tunggu(cara === 'habis' ? 900 : 350);
    if (!hidup.current) return;
    setUsai(cara);
    if (cara === 'habis') return;
    const jeda = tunggu(1800 + b.huruf.length * 120);
    await Promise.race([dengar(), tunggu(b.au[2] * 1000 + 600)]);
    if (cara === 'bersih') { await jeda; if (hidup.current) majuSendiri.current(); }
  };
  const ketuk = (x: Petak) => {
    const S = st.current;
    if (S.usai) return;
    const i = S.isi, mau = b.huruf[i];
    if (x.h === mau.h) {
      sfx.gores(); S.isi++; setIsi(S.isi); setKini(null);
      if (S.isi === b.huruf.length) void tutup(S.meleset.size ? 'kotor' : 'bersih');
      return;
    }
    if (kini?.ke === i && kini.salah.h === x.h) return;    // ketuk ganda
    const s = { ke: i, salah: x, benar: mau.p }, bagian = beda(x.p, mau.p);
    S.meleset.add(i); S.tetes--;
    setKini(s); setKeliru(k => ({ ...k, [i]: bagian }));
    catatSalah(s, bagian);
    if (S.tetes <= 0) void tutup('habis');
  };

  const kisiEl = useRef<HTMLDivElement>(null), pertamaEl = useRef<HTMLButtonElement>(null), tblLanjut = useRef<HTMLButtonElement>(null);
  const [fokus, setFokus] = useState(0);
  useFokus(pertamaEl, []);
  useFokus(tblLanjut, [usai]);
  useEffect(() => titip({ main: 'dikte', huruf: b.huruf.map(x => x.h), petak, kolom: petak.length > 16 ? 5 : 4 }), []);
  const panah = (e: KeyboardEvent) => {
    const kol = petak.length > 16 ? 5 : 4, d = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -kol, ArrowDown: kol } as Record<string, number>)[e.key], ke = fokus + d;
    if (!d) return;
    e.preventDefault();
    if (ke < 0 || ke >= petak.length || (Math.abs(d) === 1 && Math.floor(ke / kol) !== Math.floor(fokus / kol))) return;
    setFokus(ke); kisiEl.current?.querySelectorAll('button')[ke]?.focus();
  };

  const n = b.huruf.length, s = n <= 4 ? 2 : 1;
  const barisJawab = s === 2 ? [b.huruf] : n <= 8 ? [b.huruf] : [b.huruf.slice(0, Math.ceil(n / 2)), b.huruf.slice(Math.ceil(n / 2))];
  const lebar = petak.length > 16 ? 5 : 4;
  const rekaman = (p: string) => nadaDari(p) === 5 ? undefined : suku[`${tanpaNada(p)}${nadaDari(p)}`];
  // fungsi biasa, bukan komponen: tombolnya tidak dibuat ulang (dan fokusnya tidak hilang) tiap kali suara berganti
  const tblBunyi = (p: string, h?: string, merah?: boolean) => {
    const au = rekaman(p);
    return <button class={`dikte-suku ${merah ? 'merah' : ''}`} disabled={!au} onClick={() => au && void dengar(au)} aria-label={`Dengarkan ${p}${merah ? ', yang kamu ketuk' : ', yang dicari'}`}>
      {au && <Corong />}{h && <span lang="zh-CN">{h}</span>}<b>{p}</b>
    </button>;
  };
  let awal = 0;

  return <main class="kertas dikte">
    <div class="dikte-jawab" aria-label={`Baris jawaban, ${isi} dari ${n} hanzi`}>
      {barisJawab.map((r, j) => {
        const mulai = awal; awal += r.length;
        return <div key={j} class="dikte-baris" style={{ '--s': `calc(var(--u)*${s})`, marginLeft: `calc(var(--u)*${Math.floor((8 - r.length * s) / 2)})` }}>
          {r.map((x, k) => {
            const i = mulai + k, ada = i < isi || (usai === 'habis'), coret = kini?.ke === i;
            return <span key={i} class={`dikte-kotak ${i === isi && !usai ? 'giliran' : ''}`}>
              {ada ? <span class={`dikte-h ${i >= isi ? 'sisa' : ''}`} lang="zh-CN">{x.h}</span> : coret ? <><span class="dikte-h merah" lang="zh-CN">{kini.salah.h}</span><Tanda jenis="silang" /></> : null}
              {keliru[i] && <em>{(keliru[i].length > 2 ? ['bunyi'] : keliru[i]).map(t => <span key={t}>{t}</span>)}</em>}
            </span>;
          })}
        </div>;
      })}
    </div>

    <div class="dikte-tengah">
      <button class={`dikte-putar ${bunyi ? 'bunyi' : ''}`} onClick={ulangi} disabled={!bolehUlang} aria-label={bayarUlang ? 'Dengar lagi, memakai satu tinta' : 'Dengar lagi'}><Corong /></button>
      <div class="dikte-status" aria-live="polite">
        {kini && !usai ? <>
          <p>Beda {beda(kini.salah.p, kini.benar).join(' dan ')}. Kamu:</p>
          <p>{tblBunyi(kini.salah.p, kini.salah.h, true)} <span class="dikte-dicari">dicari</span> {tblBunyi(kini.benar)}</p>
        </> : usai ? <p>{usai === 'habis' ? 'Tinta habis. Ini barisnya.' : usai === 'bersih' ? 'Bersih.' : 'Selesai, dengan coretan.'}</p> : <>
          <p>{pertama && !isi ? 'Ketuk hanzi sesuai urutan yang kamu dengar.' : `${n} hanzi`}</p>
          <p class="kecil">{!bayarUlang ? 'dengar lagi: gratis 1×' : tetes > 1 ? 'dengar lagi: pakai 1 tinta' : 'tinta tinggal 1, tak bisa diulang'}</p>
        </>}
      </div>
    </div>

    {!usai ? <div class={`dikte-kisi l${lebar}`} ref={kisiEl} role="group" aria-label="Kisi hanzi. Panah untuk bergerak, Enter untuk memilih." onKeyDown={panah}>
      {petak.map((x, i) => <button key={x.h} ref={i ? undefined : pertamaEl} tabIndex={i === fokus ? 0 : -1} onFocus={() => setFokus(i)} lang="zh-CN" class={kini?.salah.h === x.h ? 'keliru' : ''} onClick={() => ketuk(x)}>
        {x.h}{kini?.salah.h === x.h && <Tanda jenis="silang" />}
      </button>)}
    </div> : <div class="dikte-usai">
      <p class="dikte-py">{b.pinyin}</p>
      <p class="dikte-arti">{b.arti}</p>
    </div>}

    {(usai === 'kotor' || usai === 'habis') && <div class="kaki-main"><button ref={tblLanjut} class="tbl" onClick={lanjut}>{usai === 'habis' || akhir ? 'Lihat hasil' : 'Lanjut'}</button></div>}
  </main>;
}
