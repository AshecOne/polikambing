import './tes.css';
import { useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { DataLevel, Kata, Level } from '../inti/tipe';
import { useKembali } from '../inti/kembali';
import { muatBahan, muatCakap, muatLevel, muatSoalBaca, soalBacaDari } from '../inti/data';
import { dialogDari } from '../inti/dialog';
import { atur, bukaLevel, catat, LULUS, simpanTes, pernah, useSimpan, type HasilTes } from '../inti/simpan';
import { HANZI_BAGIAN, NAMA_BAGIAN, PUTAR, rakitTes, TULIS, UJIAN, type Butir } from '../inti/tes';
import { siapkanGambar } from '../inti/gambar';
import { bacaJalan, hapusJalan, simpanJalan, type Jalan, type Jawab, type Mode } from '../inti/tesjalan';
import { buatPeta, type BagianTes } from '../inti/soal';
import { NAMA_LEVEL } from '../inti/util';
import { sfx } from '../inti/bunyi';
import { Gembok } from '../ui/Dasar';
import { Gagal } from '../ui/Gagal';
import { Kepala } from '../ui/Kepala';
import { Karangan } from './Karangan';
import { BAGIAN, Kertas, NAMA_MODE } from './Kertas';
import { Nilai, type PropsNilai } from './Nilai';
import { Penempatan } from './Penempatan';

/** Yang berbeda dari ujian aslinya, per level. Bentuk aslinya dibaca dari contoh ujian resmi HSK 3.0 (chinesetest.cn, Juli 2026). */
const TERPISAH = ' Karangannya bisa dilatih terpisah, tanpa nilai.';
const BEDA: Record<Level, string> = {
  1: 'soal bergambarnya memakai kata dan kalimat pendek, sedangkan aslinya sebagian percakapan.',
  2: 'soal bergambarnya memakai kata dan kalimat pendek, sedangkan aslinya sebagian percakapan. Memilih aksara di bagian Menulis memakai arti, bukan gambar.',
  3: 'soal bergambarnya memakai kalimat pendek, sedangkan aslinya percakapan. Sepuluh soal dengar lainnya memakai satu kalimat, bukan satu paragraf. Membuat kalimat dari gambar diganti menyusun potongan kalimat.',
  4: `lebih dari separuh soal dengarnya memakai satu kalimat, sedangkan aslinya paragraf. Membuat kalimat dari gambar dan karangan 80 aksara diganti menyusun potongan kalimat.${TERPISAH}`,
  5: `hampir separuh soal dengarnya memakai satu kalimat, sedangkan aslinya percakapan dan paragraf, sebagian untuk beberapa soal sekaligus. Dua karangan diganti enam soal menyusun kalimat.${TERPISAH}`,
  6: `separuh soal dengarnya memakai satu kalimat, sedangkan aslinya paragraf dan wawancara, sebagian besar untuk beberapa soal sekaligus. Dua karangan diganti enam soal menyusun kalimat.${TERPISAH}`,
};

export function Tes({ fokus, ke }: PropsHal) {
  const s = useSimpan(), l = s.atur.lingkup;
  const [lari, setL] = useState<Jalan | null>(null), [tunda, setTunda] = useState(bacaJalan);
  const [hasil, setH] = useState<PropsNilai | null>(null);
  const [muat, setM] = useState(false), [galat, setG] = useState<Mode | 'karangan' | null>(null), [timpa, setTimpa] = useState<Mode | null>(null);
  const [karang, setKarang] = useState<{ d: DataLevel; kata: Map<string, Kata> } | null>(null);
  const mengarang = async (x: Level) => {
    setM(true); setG(null);
    try { const d = await Promise.all(([1, 2, 3, 4, 5, 6] as Level[]).filter(y => y <= x).map(muatLevel)); setKarang({ d: d[x - 1], kata: buatPeta({ kata: d.flatMap(y => y.kata), kalimat: [], pola: [], cerita: [] }) }); fokus(true); scrollTo(0, 0); } catch { setG('karangan'); }
    setM(false);
  };
  const masuk = (x: Jalan) => { setL(x); fokus(true); scrollTo(0, 0); };
  const mulai = async (m: Mode, yakin = false) => {
    if (tunda && !yakin) { setTimpa(m); return; }
    setTimpa(null); setM(true); setG(null);
    try {
      const w = Date.now();
      if (m === 'penempatan') { hapusJalan(); masuk({ w, m, l: 0, menit: 0, b: [], j: [], i: 0, sisa: 1, putar: [] }); }
      else {
        const x = l as Level, u = UJIAN[x], [bahan, soalBaca, cakap, bawah] = await Promise.all([muatBahan(x), muatSoalBaca(), muatCakap(), x <= 3 ? Promise.all(([1, 2, 3] as Level[]).filter(y => y <= Math.max(x, 2)).map(muatLevel)) : []]);
        const rakit = (bergambar: boolean) => rakitTes(bahan, x, m === 'penuh' ? { ...u, tulis: TULIS(x) } : x === 1 ? { dengar: 7, baca: 8, tulis: 0 } : { dengar: 6, baca: 6, tulis: 3 },
          { cakap, dialog: dialogDari(bawah.flatMap(y => y.cerita)), paham: c => soalBacaDari(soalBaca, c), ...(bergambar && { gambar: buatPeta({ ...bahan, kata: bawah.flatMap(y => y.kata).filter(k => k.l <= x) }) }) });
        let b = rakit(true);
        if (!await siapkanGambar(b.flatMap(({ s: q }) => (q.j === 'pilih' ? q.isi.flatMap(o => o.g ?? []) : [])))) b = rakit(false);   // gambarnya belum tersimpan dan sedang luring: pakai pilihan arti
        const menit = m === 'penuh' ? u.menit : 10, jalan: Jalan = { w, m, l, menit, b, j: b.map(() => null), i: 0, sisa: menit * 60, putar: [] };
        simpanJalan(jalan); masuk(jalan);
      }
      setTunda(null);
    } catch { setG(m); }
    setM(false);
  };
  const tutup = () => { setL(null); setH(null); setTunda(bacaJalan()); fokus(false); scrollTo(0, 0); };
  const buang = () => { hapusJalan(); tutup(); };
  useKembali(hasil && tutup);
  if (karang && l) return <Karangan l={l} {...karang} keluar={() => { setKarang(null); fokus(false); scrollTo(0, 0); }} />;
  if (hasil) return <Nilai {...hasil} selesai={tutup} ke={x => { tutup(); ke(x); }} />;

  const selesai = (jalan: Jalan, b: Butir[], j: (Jawab | null)[], saran?: PropsNilai['saran']) => {
    const per: HasilTes['b'] = BAGIAN.map((x): [string, number, number] => [x, b.filter((y, i) => y.s.b === x && j[i]?.ok).length, b.filter(y => y.s.b === x).length]).filter(x => x[2]);
    const maks = saran ? b.length : per.length * 100, n = saran ? j.filter(x => x?.ok).length : Math.round(per.reduce((a, x) => a + (x[1] / x[2]) * 100, 0));
    // penempatan menjajaki level yang belum dipelajari: kata asing yang dijawab salah jangan ikut masuk Ulang
    b.forEach((y, i) => { if (y.s.ref.length === 1 && j[i] && (!saran || j[i]!.ok || pernah(y.s.ref[0].i))) catat(y.s.ref[0], j[i]!.ok, y.s.b === 'dengar' ? 'dengar' : y.s.j === 'tulis' ? 'tulis' : 'baca'); });
    const h: HasilTes = { w: Date.now(), l: jalan.l, m: jalan.m, n, maks, b: per, ...(saran && { s: saran.level }) };
    hapusJalan(); simpanTes(h);
    const naik = saran ? Math.max(saran.level, saran.lain ?? 1) : jalan.l && jalan.l < 6 && n >= LULUS * maks ? jalan.l + 1 : 1, terbuka = bukaLevel(naik) && !saran ? (naik as Level) : undefined;
    if (saran) atur({ lingkup: saran.level });   // Belajar dan Main langsung di level yang disarankan
    setH({ j, b, h, saran, terbuka }); setL(null); sfx.tuntas(); scrollTo(0, 0);
  };
  if (lari?.m === 'penempatan') return <Penempatan key={lari.w} jalan={lari} nanti={tutup} buang={buang} kumpul={(b, j, saran) => selesai(lari, b.slice(0, j.length), j, saran)} />;
  if (lari) return <Kertas key={lari.w} jalan={lari} nanti={tutup} buang={buang} kumpul={j => selesai(lari, lari.b, j)} />;

  const u = l ? UJIAN[l] : null, lama = s.tes.filter(t => t.l === l), jawabTunda = tunda?.j.filter(Boolean).length ?? 0;
  return <main class="kertas tsh">
    <Kepala ke={ke} />
    {tunda && <section class="tnd" aria-label="Tes yang belum selesai"><p><b>{NAMA_MODE[tunda.m]}{tunda.l ? ` ${NAMA_LEVEL[tunda.l]}` : ''} belum selesai.</b> {tunda.m === 'penempatan' ? `${jawabTunda} soal sudah dijawab.` : `${jawabTunda} dari ${tunda.b.length} soal terjawab, sisa waktu ${Math.max(1, Math.ceil(tunda.sisa / 60))} menit.`}</p>
      {timpa ? <><p>Mulai tes baru akan membuang yang ini.</p><div class="pilihan"><button class="tbl" onClick={() => void mulai(timpa, true)}>Buang dan mulai baru</button><button class="tbl garis" onClick={() => setTimpa(null)}>Batal</button></div></>
        : <div class="pilihan"><button class="tbl" onClick={() => masuk(tunda)}>Lanjutkan</button><button class="tbl garis" onClick={() => { hapusJalan(); setTunda(null); }}>Buang</button></div>}</section>}
    <h1 class="t1">{l ? `Tes ${NAMA_LEVEL[l]}` : 'Levelmu yang mana?'}</h1>
    {u && l ? <>
      {l < 6 && l >= s.atur.buka && <p class="ket"><Gembok /> Lulus tes ini membuka {NAMA_LEVEL[l + 1]}.</p>}
      <table><tbody>{BAGIAN.filter(b => u[b] || (b === 'tulis' && l >= 5)).map(b => <tr key={b}><th scope="row"><span class="han" lang="zh-CN" aria-hidden="true">{HANZI_BAGIAN[b]}</span> {NAMA_BAGIAN[b]}</th><td>{b === 'tulis' && l >= 5 ? '6 susun kalimat' : `${u[b]} soal`}</td></tr>)}
        <tr><th scope="row">Waktu</th><td>{u.menit} menit</td></tr><tr><th scope="row">Lulus</th><td>{u.lulus ? `${u.lulus} dari ${u.maks}` : `maks. ${u.maks}`}</td></tr></tbody></table>
      <div class="pilihan"><button class="tbl" disabled={muat} onClick={() => void mulai('kilat')}>Kilat, 15 soal</button><button class="tbl garis" disabled={muat} onClick={() => void mulai('penuh')}>Ukuran ujian, {u.dengar + u.baca + TULIS(l)} soal</button></div>
      {l >= 4 && <button class="taut" disabled={muat} onClick={() => void mengarang(l)}>Latihan karangan, tidak dinilai</button>}
      <div class="ct bdg"><p><b>Sesuai HSK 3.0 resmi:</b> jumlah soal, waktu{u.lulus ? ', dan batas lulus' : ''} (chinesetest.cn). Rekaman diputar {PUTAR(l) === 2 ? 'dua kali' : 'sekali'}, mengikuti rekaman contoh ujian resminya; aturan tertulisnya tidak kami temukan.</p>
        <p><b>Berbeda:</b> soalnya bukan soal resmi, tetapi disusun dari materi buku ini. Percakapan di bagian Mendengar ditulis AI dan belum diperiksa penutur asli. {BEDA[l][0].toUpperCase() + BEDA[l].slice(1)}</p>
        <p><b>Perkiraan:</b> bobot tiap soal{u.lulus ? '' : ', dan garis lulus 60%, karena HSK tidak mencantumkannya untuk level ini'}.</p></div></>
      : <><p class="ket">Sekitar 15 soal, paling banyak 32. Level soalnya mengikuti jawabanmu, dan tes berhenti begitu hasilnya jelas. Kalau tidak kenal, jangan menebak: tekan “Tidak tahu”.</p><div class="pilihan"><button class="tbl" disabled={muat} onClick={() => void mulai('penempatan')}>Mulai tes penempatan</button></div>
        <p class="kecil ct">Sarannya perkiraan dari soal pilihan, belum dibandingkan dengan hasil ujian HSK sungguhan.</p></>}
    {galat && <Gagal pesan="Soal gagal dimuat." ulangi={() => void (galat === 'karangan' ? l && mengarang(l) : mulai(galat, true))} />}
    {lama.length > 0 && <><h2 class="t2">Kertas lama</h2><ul class="lama">{lama.slice(0, 8).map(t => <li key={t.w}><span>{new Date(t.w).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}<br /><small>{NAMA_MODE[t.m as Mode]}{t.s ? `, disarankan ${NAMA_LEVEL[t.s]}` : ''}: {t.b.map(b => `${NAMA_BAGIAN[b[0] as BagianTes].toLowerCase()} ${b[1]}/${b[2]}`).join(', ')}</small></span><b class="han">{t.n}<i>/{t.maks}</i></b></li>)}</ul></>}
  </main>;
}
