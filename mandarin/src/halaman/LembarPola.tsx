import './lembar.css';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ContohPola, Kasus, Pola, Sambung, Urai } from '../inti/tipe';
import { tuntas, catatJurus } from '../inti/simpan';
import { acak, HAN } from '../inti/util';
import { useKembali } from '../inti/kembali';
import { sfx, siapkan, teksToken } from '../inti/bunyi';
import { soalSusun, type SoalSusun } from '../inti/soal';
import { Bilah, Dengar, fokuskan, Kaki, KalimatKetuk, Tanda } from '../ui/Dasar';
import { KakiSambung } from '../ui/Hasil';
import { Kambing } from '../ui/Kambing';
import { KuisSoal } from '../ui/Kuis';
import { bahasPola, TombolTanya } from '../ui/Tanya';

/** Satu pola kalimat, satu hal per halaman: rumusnya, satu contoh diurai per bagian, contoh lain satu per satu, kesalahan yang sering terjadi, lalu tiap contoh disusun sendiri. `lanjut` = bagian sesudah pola ini. */
interface PropsPola { pola: Pola; keluar: () => void; lanjut?: Sambung }
export const LembarPola = (p: PropsPola) => <Lembar key={p.pola.id} {...p} />;   // dua pola bisa berurutan di jalur: yang berikutnya mulai dari rumusnya lagi
type Hal = { j: 'rumus' } | { j: 'urai'; u: Urai } | { j: 'contoh'; c: ContohPola } | { j: 'awas' } | { j: 'soal'; s: SoalSusun };

/** Besar huruf dan jaraknya (`--pas`) dipilih yang terbesar yang masih pas satu layar: contoh pendek mengisi layar yang tinggi, uraian yang panjang tetap tidak perlu digulir di layar kecil. Di bawah 0,8 dan 0,66 (`data-rapat`) susunannya ikut dirapatkan. */
function usePas(ke: number) {
  const r = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const e = r.current; if (!e) return; let s = 1.2;
    const muat = () => e.getBoundingClientRect().height <= parseFloat(getComputedStyle(e).minHeight) + .1, pasang = () => { e.style.setProperty('--pas', s.toFixed(2)); e.dataset.rapat = s < .66 ? '2' : s < .8 ? '1' : '0'; };
    const kecilkan = () => {
      if (muat() || e.querySelector('details[open]')) return;   // yang sengaja dibuka boleh menggulir. Kalau yang terkecil pun tidak muat, lebih baik terbaca enak sambil digulir
      e.classList.add('ukur'); while (!muat() && s > .6) { s -= .04; pasang(); } if (!muat()) { s = .9; pasang(); } e.classList.remove('ukur');
    }, ulang = () => { s = 1.2; pasang(); kecilkan(); };
    ulang();
    const o = new ResizeObserver(kecilkan); o.observe(e); addEventListener('resize', ulang);   // isinya bertambah: arti kata yang diketuk, pembahasan, atau hurufnya baru selesai dimuat
    return () => { o.disconnect(); removeEventListener('resize', ulang); e.style.removeProperty('--pas'); delete e.dataset.rapat; };
  }, [ke]);
  return r;
}

function Lembar({ pola, keluar, lanjut }: PropsPola) {
  const antre = useMemo(() => [
    { j: 'rumus' }, ...(pola.urai ? [{ j: 'urai', u: pola.urai }] : []), ...pola.contoh.filter((_, i) => i !== pola.urai?.ke).map(c => ({ j: 'contoh', c })), ...(pola.kasus || pola.awas ? [{ j: 'awas' }] : []),
    ...acak(pola.contoh.filter(c => { const n = c.t.filter(t => t.p).length; return n >= 3 && n <= 11; })).map(c => ({ j: 'soal', s: soalSusun(c, new Map()) })),
  ] as Hal[], [pola]);
  const [ke, setKe] = useState(0), [nilai, setN] = useState<Record<number, boolean>>({});   // `nilai` menurut nomor halamannya: soal yang dikerjakan lagi sesudah mundur tidak terhitung dua kali
  const x = antre[ke] as Hal | undefined, n = antre.filter(y => y.j === 'soal').length, benar = Object.values(nilai).filter(Boolean).length;
  const buka = (i: number) => { setKe(i); scrollTo(0, 0); }, mundur = () => buka(ke - 1), main = usePas(ke);
  useKembali(x && ke > 0 ? mundur : null);
  useEffect(() => pola.contoh.forEach(c => siapkan(c.au)), [pola]);

  if (!x) return <><Bilah keluar={keluar} maju={1} /><main class="kertas lmb"><div class="kuis">
    <div class="akh"><Kambing lebar={64} senang /></div>
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>{benar === n ? 'Polanya sudah kamu pegang' : 'Latihan pola selesai'}</h1>
    {n > 0 && <p class="tanya">{benar} dari {n} kalimat tepat.</p>}
    <p class="lgi"><button class="taut" onClick={() => { setN({}); buka(0); }}>Lihat polanya</button></p>
    <KakiSambung lanjut={lanjut} level={pola.l} keluar={keluar} /></div></main></>;

  const akhir = ke + 1 === antre.length;
  return <><Bilah keluar={keluar} mundur={ke > 0 ? mundur : undefined} maju={ke / antre.length} hitung={`${ke + 1}/${antre.length}`} /><main class="kertas lmb" ref={main}>
    {x.j === 'soal' ? <KuisSoal key={ke} s={x.s} catatan={false} jawab={ok => { catatJurus('jalur', ok); setN({ ...nilai, [ke]: ok }); if (akhir) tuntas(pola.id); }} saat={() => { if (akhir) sfx.tuntas(); buka(ke + 1); }}>
      <details class="lagi"><summary>Lihat polanya lagi</summary><Rumus pola={pola} /><p class="inti">{pola.inti}</p></details>
    </KuisSoal> : <article class={`pol p-${x.j}`} key={ke}>
      {x.j === 'rumus' ? <HalRumus pola={pola} /> : x.j === 'urai' ? <HalUrai c={pola.contoh[x.u.ke]} u={x.u} /> : x.j === 'contoh' ? <HalContoh pola={pola} c={x.c} /> : <HalAwas pola={pola} />}
      <Kaki><div class="tny2"><TombolTanya kelas="tbl garis" level={pola.l} bahas={bahasPola(pola)} />
        <button class="tbl" onClick={() => { if (akhir) { tuntas(pola.id); sfx.tuntas(); } else sfx.gores(); buka(ke + 1); }}>{akhir ? 'Selesai' : antre[ke + 1].j === 'soal' ? 'Mulai latihan' : 'Lanjut'}</button></div></Kaki>
    </article>}
  </main></>;
}

const Rumus = ({ pola }: { pola: Pola }) => <p class="slot">{pola.pola.map((q, i) => <span key={i} class={HAN.test(q) ? 'zh' : ''}>{q}</span>)}</p>;
/** GF0025 adalah standar negara yang memuat contoh. Pola susulan sebagian contohnya, atau semuanya, dari sumber lain yang disebut satu per satu. */
const asalContoh = ({ sumber }: Pola) => [sumber.some(s => s.nama.startsWith('GF0025')) && 'standar resmi GF0025', sumber.some(s => s.nama.startsWith('Contoh tambahan')) && 'sumber yang bertanda contoh tambahan'].filter(Boolean).join(' dan ');
const HalRumus = ({ pola }: { pola: Pola }) => <>
  <h1 class="t1" tabIndex={-1} ref={fokuskan}>{pola.judul}</h1>
  <Rumus pola={pola} />
  <p class="inti">{pola.inti}</p>
  {pola.catatanLevel && <p class="ctl">{pola.catatanLevel}</p>}
  <details class="lagi"><summary>Sumber</summary><p class="sbr">{pola.sumber.map((s, i) => <span key={i}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noopener">{s.nama}</a></span>)}. Contohnya dari {asalContoh(pola)}; penjelasan ditulis ulang dalam bahasa Indonesia. Uraian dan contoh salahnya disusun untuk aplikasi ini.</p></details>
</>;

/** Ukuran huruf kalimat, dalam satuan kotak kertas: yang pendek pas sebaris penuh, yang panjang mengecil. */
const ukuran = (h: string, lebar = 8) => { const n = [...h].length; return n <= 7 ? Math.min(1.5, lebar / (n + .8)) : n <= 14 ? 1.05 : n <= 22 ? .85 : .72; };
/** Sorot seluruh potongannya. */
const SEMUA = { has: () => true };
const HalUrai = ({ c, u }: { c: ContohPola; u: Urai }) => <>
  <h1 class="t2" tabIndex={-1} ref={fokuskan}>Bagian kalimatnya</h1>
  <div class="utuh" style={{ '--h': teksToken(c.t).length }}><Dengar kalimat={c} otomatis /><div><p class="han" lang="zh-CN">{teksToken(c.t)}</p><p>{c.a}</p></div></div>
  <ol class="uri" style={{ '--b': u.b.length, '--m': Math.max(...u.b.map(b => teksToken(b.t).length)) }}>{u.b.map((b, i) => <li key={i} class={HAN.test(b.n) ? 'zh' : ''} style={{ '--i': i }}><KalimatKetuk t={b.t} pinyin sorot={HAN.test(b.n) ? SEMUA : undefined} /><p><b>{b.n}</b> {b.g}</p></li>)}</ol>
</>;

const KETUK = 'Ketuk kata untuk melihat artinya.';
/** Huruf ke berapa saja yang termasuk salah satu potongan ini, semua kemunculannya. Potongannya boleh sebagian dari satu kata atau gabungan beberapa kata. */
const letakPotong = (h: string, potong: string[] = []) => new Set(potong.flatMap(q => [...h].flatMap((_, i) => (q && h.startsWith(q, i) ? [...q].map((_, j) => i + j) : []))));
function HalContoh({ pola, c }: { pola: Pola; c: ContohPola }) {
  const [arti, setArti] = useState(''), h = teksToken(c.t);
  return <>
    <h1 class="t2" tabIndex={-1} ref={fokuskan}>{pola.urai ? 'Contoh lain' : 'Contoh'}</h1>
    <Rumus pola={pola} />
    <div class="kmt" style={{ '--k': ukuran(h) }}><KalimatKetuk t={c.t} pinyin={pola.l <= 3} sorot={letakPotong(h, c.s)} saatKetuk={(t, a) => setArti(`${t.h} ${t.p}: ${a}`)} />
      <div class="arh"><Dengar kalimat={c} otomatis /><div><p>{c.a}</p><p class={`gl ${arti ? 'ada' : ''}`} role="status">{arti || KETUK}</p></div></div></div>
    {c.c && <p class="ctt">{c.c}</p>}
  </>;
}

const HalAwas = ({ pola }: { pola: Pola }) => <>
  <h1 class="t2" tabIndex={-1} ref={fokuskan}>Hati-hati</h1>
  {pola.kasus ? <Perbaikan k={pola.kasus} pola={pola} /> : <div class="aws"><Kambing lebar={88} /><p>{pola.awas}</p></div>}
  {pola.awasDari && <p class="dr">{pola.awasDari === 'penyusun' ? 'Catatan penyusun' : <>Rujukan: <a href={pola.awasDari.url} target="_blank" rel="noopener">{pola.awasDari.nama}</a></>}</p>}
</>;
/** Yang mau dikatakan, kalimat salahnya dicoret pena merah guru, lalu yang benar. Artinya didahulukan karena sebagian kalimat yang salah itu sah, hanya artinya lain. Yang salah tidak bisa dibunyikan dan tanpa pinyin: tidak perlu dihafal. */
function Perbaikan({ k, pola }: { k: Kasus; pola: Pola }) {
  const [arti, setArti] = useState('');
  const S = teksToken(k.s), B = teksToken(k.b), [salah, ganti] = k.t ?? [S, ''];   // tanpa potongan yang ditandai, yang salah susunannya: seluruh kalimatnya dicoret
  let beda = 0; while (beda < S.length && S[beda] === B[beda]) beda++;
  // potongan yang muncul beberapa kali: yang ditandai adalah yang di tempat kedua kalimat mulai berbeda
  const letak = (h: string, q: string) => { let a = h.indexOf(q); for (let i = a; i >= 0 && i <= beda; i = h.indexOf(q, i + 1)) a = i; return a; };
  const a = salah ? letak(S, salah) : Math.min(beda, letak(B, ganti)), b = ganti ? letak(B, ganti) : 0;
  return <><p class="mau">Mau bilang: <b>{k.a}</b></p>
    <div class="kmt prb" style={{ '--k': ukuran(S.length > B.length ? S : B, 6.6) }}>
      <div class="slh"><Tanda jenis="silang" /><p class="tls" lang="zh-CN"><span class="sr" lang="id">Bukan begini: </span>{S.slice(0, a)}{salah ? <span class="crk">{salah}</span> : <span class="ssp"><Tanda jenis="sisip" /></span>}{S.slice(a + salah.length)}</p></div>
      <div class="bnr"><div><Tanda jenis="centang" /><Dengar kalimat={{ t: k.b, au: k.au ?? pola.contoh.find(c => teksToken(c.t) === B)?.au }} label="Dengarkan kalimat yang benar" /></div><div><span class="sr">Begini: </span><KalimatKetuk t={k.b} pinyin={pola.l <= 3} sorot={new Set([...ganti].map((_, i) => b + i))} saatKetuk={(t, a) => setArti(`${t.h} ${t.p}: ${a}`)} /><p class={`gl ${arti ? 'ada' : ''}`} role="status">{arti || KETUK}</p></div></div></div>
    <p class="ctt">{k.k}</p></>;
}
