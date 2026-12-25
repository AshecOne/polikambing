import { useState } from 'preact/hooks';
import { batalkan, bisaBatal, buatCadangan, catatDibuat, periksa, perluCadangan, pulihkan, type Temuan } from '../../../src/bersama/cadangan';
import { diHP } from '../inti/android';
import { muatUlang, simpanKini } from '../inti/simpan';
import { angka } from '../inti/util';

const PESAN = 'empatnada:pesan';
const ambilPesan = () => { try { const p = sessionStorage.getItem(PESAN); sessionStorage.removeItem(PESAN); return p ?? ''; } catch { return ''; } };
/** Progres di penyimpanan baru diganti: buka ulang halaman tanpa menulis yang lama, lalu sampaikan pesannya di sana. */
const ulangDengan = (p: string) => { try { sessionStorage.setItem(PESAN, p); } catch { /* tanpa pesan */ } muatUlang(); };

/** Cadangan semua bahasa sekaligus, sama dengan yang di halaman depan. Yang ditempel diperiksa dulu, dan pemulihannya bisa dibatalkan. */
export function Cadangan() {
  const tempat = diHP ? 'HP ini' : 'browser ini';
  const [kabar, setK] = useState(ambilPesan), [buka, setB] = useState(false), [teks, setT] = useState(''), [temuan, setF] = useState<Temuan[] | null>(null), [manual, setM] = useState('');
  const [perlu, setP] = useState(() => { simpanKini(); return perluCadangan(); });
  const salin = async () => {
    simpanKini();
    const c = buatCadangan(); if (!c) return;
    try { await navigator.clipboard.writeText(c); setM(''); setK('Cadangan tersalin. Tempel di tempat yang aman, misalnya catatan atau pesan ke diri sendiri.'); } catch { setM(c); setK('Salin teks di bawah ini, lalu simpan di tempat yang aman.'); }
    catatDibuat(); setP(false);
  };
  const cek = () => { simpanKini(); try { setF(periksa(teks)); setK(''); } catch (e) { setF(null); setK((e as Error).message); } };
  const ganti = () => {
    simpanKini();   // yang disisihkan untuk "batalkan" harus termasuk jawaban terakhir
    try { pulihkan(temuan!); } catch { setF(null); setK(`Penyimpanan ${tempat} penuh, jadi cadangan belum dipulihkan. Progresmu tidak berubah.`); return; }
    ulangDengan('Cadangan dipulihkan. Kalau keliru, batalkan di bawah ini.');
  };
  const kapan = temuan?.[0]?.dibuat;
  return <div class="cdg">
    <p>Progres semua bahasa hanya tersimpan di {tempat}. Kalau berganti HP atau menghapus data aplikasi, pulihkan dari cadangan.</p>
    {perlu && <p class="prl">Sudah lebih dari seratus kata sejak cadangan terakhir.</p>}
    <div class="br"><button class="taut" onClick={() => void salin()}>Salin cadangan</button><button class="taut" aria-expanded={buka} onClick={() => { setB(!buka); setF(null); setK(''); }}>Pulihkan dari cadangan</button></div>
    {manual && <textarea readOnly rows={4} value={manual} aria-label="Teks cadangan" onFocus={e => e.currentTarget.select()} />}
    {buka && <div><label class="lbl" for="pulih">Tempel teks cadangannya di sini</label>
      <textarea id="pulih" rows={4} value={teks} onInput={e => { setT(e.currentTarget.value); setF(null); setK(''); }} />
      {!temuan ? <button class="tbl" disabled={!teks.trim()} onClick={cek}>Periksa cadangan</button>
        : <div class="tmu"><p><b>Isi cadangan{kapan ? ` tanggal ${new Date(kapan).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</b></p>
          <ul>{temuan.map(x => <li key={x.b.id}>{x.b.nama}: {angka(x.kata)} kata. Di {tempat} sekarang {angka(x.kataKini)} kata.</li>)}</ul>
          <div class="pilihan"><button class="tbl" onClick={ganti}>Ganti progres di {tempat}</button><button class="tbl garis" onClick={() => setF(null)}>Batal</button></div></div>}</div>}
    <p role="status">{kabar}</p>
    {bisaBatal() && <button class="taut" onClick={() => { batalkan(); ulangDengan('Progres sebelum pemulihan sudah kembali.'); }}>Batalkan pemulihan terakhir</button>}
  </div>;
}
