import './lembar.css';
import { useMemo, useState } from 'preact/hooks';
import type { Pola, Sambung } from '../inti/tipe';
import { tuntas, catatJurus } from '../inti/simpan';
import { acak, HAN } from '../inti/util';
import { useKembali } from '../inti/kembali';
import { sfx } from '../inti/bunyi';
import { soalSusun } from '../inti/soal';
import { Bilah, Dengar, fokuskan, Kaki, KalimatKetuk, Tanda } from '../ui/Dasar';
import { KakiSambung } from '../ui/Hasil';
import { Kambing } from '../ui/Kambing';
import { KuisSoal } from '../ui/Kuis';
import { bahasPola, TombolTanya } from '../ui/Tanya';

/** Satu pola kalimat: rumus dalam slot, penjelasan, dan contoh resmi di satu halaman; lalu tiap contoh disusun sendiri di halamannya masing-masing. `lanjut` = bagian sesudah pola ini. */
interface PropsPola { pola: Pola; keluar: () => void; lanjut?: Sambung }
export const LembarPola = (p: PropsPola) => <Lembar key={p.pola.id} {...p} />;   // dua pola bisa berurutan di jalur: yang berikutnya mulai dari penjelasannya lagi
function Lembar({ pola, keluar, lanjut }: PropsPola) {
  const [arti, setArti] = useState('');
  const [ke, setKe] = useState(-1), [benar, setB] = useState(0);   // -1 = penjelasan, 0 dan seterusnya = kalimat ke berapa yang disusun
  const latih = useMemo(() => acak(pola.contoh.filter(c => { const n = c.t.filter(t => t.p).length; return n >= 3 && n <= 11; })).map(c => soalSusun(c, new Map())), [pola]);
  const n = latih.length, buka = (i: number) => { if (i <= 0) setB(0); setKe(i); scrollTo(0, 0); };
  useKembali(ke >= 0 && ke < n ? () => buka(-1) : null);   // di tengah latihan, tombol kembali membuka penjelasannya lagi

  if (ke >= n) return <><Bilah keluar={keluar} maju={1} /><main class="kertas lmb"><div class="kuis">
    <div class="akh"><Kambing lebar={64} senang /></div>
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>{benar === n ? 'Polanya sudah kamu pegang' : 'Latihan pola selesai'}</h1>
    {n > 0 && <p class="tanya">{benar} dari {n} kalimat tepat.</p>}
    <p class="lgi"><button class="taut" onClick={() => buka(-1)}>Lihat polanya</button></p>
    <KakiSambung lanjut={lanjut} level={pola.l} keluar={keluar} /></div></main></>;
  if (ke >= 0) return <><Bilah keluar={keluar} maju={ke / n} hitung={`${ke + 1}/${n}`} /><main class="kertas lmb">
    <KuisSoal key={ke} s={latih[ke]} catatan={false} jawab={ok => { catatJurus('jalur', ok); if (ok) setB(benar + 1); if (ke + 1 === n) tuntas(pola.id); }} saat={() => { if (ke + 1 === n) sfx.tuntas(); buka(ke + 1); }}>
      <details class="lagi"><summary>Lihat polanya lagi</summary><Rumus pola={pola} /><p class="inti">{pola.inti}</p></details>
    </KuisSoal></main></>;

  return <><Bilah keluar={keluar} /><main class="kertas"><article class="pol">
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>{pola.judul}</h1>
    <Rumus pola={pola} />
    <p class="inti">{pola.inti}</p>
    {pola.awas && <p class="awas"><Tanda jenis="silang" /><span>{pola.awas}{pola.awasDari && <small class="dr">{pola.awasDari === 'penyusun' ? 'Catatan penyusun' : <>Rujukan: <a href={pola.awasDari.url} target="_blank" rel="noopener">{pola.awasDari.nama}</a></>}</small>}</span></p>}
    {pola.catatanLevel && <p class="ctl">{pola.catatanLevel}</p>}
    <h2 class="t2">Contoh</h2>
    {pola.contoh.map((c, i) => <div class="contoh" key={i} style={{ marginTop: 0 }}><Dengar kalimat={c} /><div><KalimatKetuk t={c.t} pinyin={pola.l <= 3} saatKetuk={(t, a) => setArti(`${i}|${t.h} ${t.p}: ${a}`)} /><p>{c.a}</p><p class="gl" role="status">{arti.startsWith(`${i}|`) ? arti.split('|')[1] : ''}</p></div></div>)}
    <p class="sbr">Sumber: {pola.sumber.map((s, i) => <span key={i}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noopener">{s.nama}</a></span>)}. Contohnya dari {asalContoh(pola)}; penjelasan ditulis ulang dalam bahasa Indonesia.</p>
    <Kaki><div class="tny2"><TombolTanya kelas="tbl garis" level={pola.l} bahas={bahasPola(pola)} />{n > 0 ? <button class="tbl" onClick={() => buka(0)}>Mulai latihan, {n} kalimat</button>
      : <button class="tbl" onClick={() => { tuntas(pola.id); sfx.tuntas(); buka(0); }}>Selesai</button>}</div></Kaki>
  </article></main></>;
}

/** GF0025 adalah standar negara yang memuat contoh. Pola susulan sebagian contohnya, atau semuanya, dari sumber lain yang disebut satu per satu. */
const asalContoh = ({ sumber }: Pola) => [sumber.some(s => s.nama.startsWith('GF0025')) && 'standar resmi GF0025', sumber.some(s => s.nama.startsWith('Contoh tambahan')) && 'sumber yang bertanda contoh tambahan'].filter(Boolean).join(' dan ');
const Rumus = ({ pola }: { pola: Pola }) => <p class="slot">{pola.pola.map((q, i) => <span key={i} class={HAN.test(q) ? 'zh' : ''}>{q}</span>)}</p>;
