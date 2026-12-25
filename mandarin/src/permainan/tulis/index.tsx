import './gaya.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Kata, Lingkup, PropsMain } from '../../inti/tipe';
import { goresan, useBahan, type Goresan } from '../../inti/data';
import { catat, pernah } from '../../inti/simpan';
import { pilihKata } from '../../inti/pilih';
import { acak, HAN, minimGerak, pecahPinyin } from '../../inti/util';
import { putarKata, sfx, siapkan } from '../../inti/bunyi';
import { Bilah, Dengar, Tanda } from '../../ui/Dasar';
import '../laporan.css';
import { pakaiKeyboard, useFokus } from '../fokus';
import { titip } from '../uji';
import { Petak7, type Kendali } from './Petak7';
import { Urut } from './Urut';

const BANYAK = 6, TETES = 5, BATAS_SALAH = 3;
/* pilihan cara main diingat di perangkat ini; terpisah dari catatan belajar */
const KUNCI_CARA = 'empatnada:tulis';
const caraTersimpan = () => { try { return localStorage.getItem(KUNCI_CARA); } catch { return null; } };

interface Soal { kata: Kata; ke: number; c: string; data: Goresan; slot: number; ulang?: boolean }
type Tahap = 'jiplak' | 'ingat' | 'beres' | 'gagal';

/** Kata 1-2 hanzi; aksara yang ditanya dipilih yang goresannya pantas untuk level itu. */
async function siapkanSoal(kata: Kata[], lingkup: Lingkup): Promise<Soal[]> {
  const batas = [12, 8, 10, 12, 30, 30, 30][lingkup];
  const kolam = kata.filter(k => [...k.h].length <= 2 && [...k.h].every(c => HAN.test(c)) && k.h[0] !== k.h[1]);
  const urut = [...new Set([...pilihKata(kolam, BANYAK, .4, 'tulisan'), ...pilihKata(kolam, 80, .4, 'tulisan'), ...acak(kolam)])];
  const hasil: Soal[] = [], dipakai = new Set<string>();
  for (const maks of [batas, 40]) {
    for (const k of urut) {
      if (hasil.length >= BANYAK) return hasil;
      if (hasil.some(s => s.kata.i === k.i)) continue;
      for (const { c, ke } of acak([...k.h].map((c, ke) => ({ c, ke })))) {
        if (dipakai.has(c)) continue;
        const data = await goresan(c);
        if (!data || data.strokes.length > maks) continue;
        dipakai.add(c);
        hasil.push({ kata: k, ke, c, data, slot: hasil.length });
        break;
      }
    }
  }
  return hasil;
}

export default function Tulis({ lingkup, onSelesai, onKeluar }: PropsMain) {
  const { bahan, galat } = useBahan(lingkup);
  const [antre, setAntre] = useState<Soal[] | null>(null);
  const [no, setNo] = useState(0);
  const [tahap, setTahap] = useState<Tahap>('jiplak');
  const [tetes, setTetes] = useState(TETES);
  const [salah, setSalah] = useState(0);
  const [bantu, setBantu] = useState(false);
  const [isi, setIsi] = useState<Record<number, boolean>>({});
  /* tanpa menggambar: pilih goresan berikutnya. Pemakai keyboard dan pembaca layar langsung mulai di sini. */
  const [urut, setUrut] = useState(() => { const c = caraTersimpan(); return c ? c === 'pilih' : pakaiKeyboard(); });
  const gantiCara = () => { const u = !urut; setUrut(u); try { localStorage.setItem(KUNCI_CARA, u ? 'pilih' : 'gambar'); } catch { /* penyimpanan ditolak */ } };
  const kendali = useRef<Kendali | null>(null), tblLanjut = useRef<HTMLButtonElement>(null);
  useFokus(tblLanjut, [tahap === 'gagal']);
  useEffect(() => { const s = antre?.[no]; if (s && !urut && tahap !== 'beres') titip({ main: 'tulis', cara: 'gambar', tahap, medians: s.data.medians }); }, [antre, no, tahap, urut]);
  const r = useRef({
    tetes: TETES, salah: 0, bantu: false, kunci: false, benar: [] as Kata[], keliru: [] as Kata[],
    meleset: new Map<string, number>(), dibantu: [] as string[], beres: 0, waktu: [] as number[],
  });

  useEffect(() => {
    if (!bahan) return;
    let hidup = true;
    void siapkanSoal(bahan.kata, lingkup).then(s => {
      if (!hidup) return;
      s.forEach(x => siapkan(x.kata.au));
      setAntre(s); setTahap(pernah(s[0].kata.i) ? 'ingat' : 'jiplak');
    });
    return () => { hidup = false; };
  }, [bahan]);
  useEffect(() => () => r.current.waktu.forEach(clearTimeout), []);
  const nanti = (ms: number, fn: () => void) => { r.current.waktu.push(window.setTimeout(fn, ms)); };

  if (galat || !antre) return <><Bilah keluar={onKeluar} /><p class="muat">{galat || 'Mengisi pena…'}</p></>;
  const q = antre[no];
  const huruf = [...q.kata.h], suku = pecahPinyin(q.kata.p, huruf.length);

  const akhiri = () => {
    const x = r.current;
    const [c, n] = [...x.meleset].sort((a, b) => b[1] - a[1])[0] ?? [];
    const soalC = antre.find(s => s.c === c);
    const catatan = soalC
      ? `${c} (${soalC.kata.a.split(';')[0]}) paling banyak meleset: ${n} goresan. Tulis lagi sambil menyebut hitungan goresannya, ${soalC.data.strokes.length} semuanya.`
      : x.dibantu.length ? `Kamu minta bantuan di ${x.dibantu.join('、')}. Coba bayangkan bentuknya dulu sebelum menyentuh petak.`
        : 'Tidak ada satu pun goresan yang meleset. Besok tulis lagi tanpa jiplakan.';
    const habis = x.tetes <= 0;
    onSelesai({
      judul: habis ? 'Tinta habis sebelum halaman penuh' : x.beres === antre.filter(s => !s.ulang).length && !x.keliru.length ? 'Semua hanzi keluar dari ingatanmu' : 'Halaman ini sudah kamu tulisi',
      menang: !habis, skor: x.beres, satuan: 'hanzi dari ingatan', benar: x.benar, salah: x.keliru, catatan,
    });
  };

  const maju = () => {
    if (r.current.tetes <= 0 || no + 1 >= antre.length) { akhiri(); return; }
    const s = antre[no + 1];
    r.current.salah = 0; r.current.bantu = false; r.current.kunci = false;
    setSalah(0); setBantu(false); setNo(no + 1);
    setTahap(s.ulang || pernah(s.kata.i) ? 'ingat' : 'jiplak');
  };

  const kurangi = () => { r.current.tetes--; setTetes(r.current.tetes); };

  const gores = (ok: boolean) => {
    if (ok) { sfx.gores(); return; }
    sfx.salah();
    if (tahap !== 'ingat' || r.current.kunci) return;
    const x = r.current;
    x.meleset.set(q.c, (x.meleset.get(q.c) ?? 0) + 1);
    x.salah++; setSalah(x.salah);
    if (x.salah < BATAS_SALAH) return;
    x.kunci = true; kurangi();
    catat(q.kata, false, 'tulis'); x.keliru.push(q.kata);
    setIsi(v => ({ ...v, [q.slot]: false }));
    if (!q.ulang && x.tetes > 0) setAntre([...antre, { ...q, ulang: true }]);
    nanti(350, () => { setTahap('gagal'); void putarKata(q.kata); });
  };

  const selesai = () => {
    const x = r.current;
    if (x.kunci) return;
    x.kunci = true;
    if (tahap === 'jiplak') {
      nanti(500, () => { x.kunci = false; setTahap('ingat'); });
      return;
    }
    const ok = !x.bantu;
    catat(q.kata, ok, 'tulis'); (ok ? x.benar : x.keliru).push(q.kata);
    if (ok) x.beres++;
    setIsi(v => ({ ...v, [q.slot]: ok }));
    setTahap('beres'); sfx.benar();
    nanti(250, () => void putarKata(q.kata));
    // closure `maju` dari render ini masih sah: antre tidak berubah pada jalur benar
    nanti(minimGerak() ? 900 : 1500, maju);
  };

  const tunjuk = () => {
    const x = r.current;
    if (x.tetes <= 1 || x.kunci) return;
    kurangi(); x.bantu = true; setBantu(true);
    if (!x.dibantu.includes(q.c)) x.dibantu.push(q.c);
    kendali.current?.tunjuk();
  };

  const terbuka = tahap === 'beres' || tahap === 'gagal';
  const petunjuk = tahap === 'jiplak' ? (urut ? 'Pilih goresan yang distabilo.' : 'Jiplak sekali, urut goresannya.')
    : urut && tahap === 'ingat' ? (q.ulang ? 'Sekali lagi: goresan mana berikutnya?' : 'Dari ingatan: goresan mana berikutnya?')
    : tahap === 'ingat' ? (q.ulang ? 'Sekali lagi, dari ingatan.' : 'Sekarang dari ingatan.')
      : tahap === 'beres' ? (bantu ? 'Selesai, dengan bantuan.' : 'Pas. Tinta menempel.')
        : 'Perhatikan urutan goresannya.';
  const slot = antre.filter(s => !s.ulang);

  return <><Bilah keluar={onKeluar} tetes={tetes} tetesMaks={TETES} maju={slot.filter(s => s.slot in isi).length / slot.length} hitung={`${q.slot + 1}/${slot.length}`} />
    <main class={`kertas tl ${urut && !terbuka ? 'tl-urut' : ''}`}>
      <div class="tl-kol">
        <div class="tl-isyarat">
          <div class="tl-kata">
            {huruf.map((c, i) => <span key={`${no}-${i}`} class="tl-suku">
              <span class={`py ${i === q.ke ? 'tl-tanya' : ''}`}><span>{suku[i]}</span></span>
              <span class="kt" lang="zh-CN"><span>{i !== q.ke ? c : terbuka ? c : ''}</span></span>
            </span>)}
          </div>
          <div class="tl-arti">
            <Dengar key={no} kata={q.kata} otomatis label="Dengarkan katanya" />
            <p>{q.kata.a}</p>
          </div>
        </div>
        <p class="tl-petunjuk" aria-live="polite"><span>{petunjuk}</span></p>
        <div class="tl-meja">
          {urut && !terbuka ? <Urut key={`${no}-${tahap}`} data={q.data} asing={antre.filter(s => s.c !== q.c).map(s => s.data)} jiplak={tahap === 'jiplak'} kendali={kendali} saatGores={gores} saatSelesai={selesai} />
          : <Petak7 key={`${no}-${tahap === 'gagal' ? 'lihat' : tahap === 'jiplak' ? 'j' : 'i'}`} c={q.c} data={q.data}
            mode={terbuka && (urut || tahap === 'gagal') ? 'lihat' : tahap === 'jiplak' ? 'jiplak' : 'ingat'} kendali={kendali} saatGores={gores} saatSelesai={selesai} />}
          <ol class="tl-margin" aria-label="Enam hanzi halaman ini">
            {slot.map(s => <li key={s.slot} class={`kt ${s.slot === q.slot ? 'kini' : ''}`} aria-label={s.slot in isi ? s.c : 'belum ditulis'}>
              <span lang="zh-CN">{s.slot in isi ? s.c : ''}</span>
              {isi[s.slot] === false && <Tanda jenis="lingkar" />}
            </li>)}
          </ol>
        </div>
        {(tahap === 'ingat') && <div class="tl-bawah">
          <p class="tl-salah" role="status" aria-label={`Goresan meleset ${salah} dari ${BATAS_SALAH}`}><span>meleset</span>
            {Array.from({ length: BATAS_SALAH }, (_, i) => <i key={i}>{i < salah && <Tanda jenis="silang" />}</i>)}</p>
          <button class="tl-bantu" onClick={tunjuk} disabled={tetes <= 1}>Tunjukkan satu goresan <span aria-label="biaya satu tetes"><i />1</span></button>
        </div>}
        {!terbuka && <button class="taut tl-cara" onClick={gantiCara}>{urut ? 'Tulis dengan jari' : 'Main tanpa menggambar'}</button>}
        {tahap === 'gagal' && <div class="kaki-main"><button ref={tblLanjut} class="tbl" onClick={maju}>{tetes <= 0 ? 'Lihat hasil' : 'Lanjut'}</button></div>}
      </div>
    </main></>;
}
