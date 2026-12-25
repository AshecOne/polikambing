import { useState } from 'preact/hooks';
import { batalkan, bisaBatal, buatCadangan, catatDibuat, periksa, perluCadangan, pulihkan, tundaCadangan, type Temuan } from '../bersama/cadangan';
import { angka } from './angka';

/** Cadangan semua bahasa sekaligus. Progres hanya ada di perangkat ini, jadi ini satu-satunya cara memindahkannya. */
export function Cadangan({ berubah }: { berubah: () => void }) {
  const [buka, setB] = useState(false), [teks, setT] = useState(''), [kabar, setK] = useState(''), [temuan, setF] = useState<Temuan[] | null>(null), [manual, setM] = useState('');
  const ada = buatCadangan() !== null, perlu = ada && perluCadangan(), kapan = temuan?.[0]?.dibuat;
  const salin = async () => {
    const c = buatCadangan(); if (!c) return;
    try { await navigator.clipboard.writeText(c); setK('Cadangan tersalin. Tempel di tempat yang aman, misalnya catatan atau pesan ke diri sendiri.'); setM(''); } catch { setM(c); setK('Salin teks di atas, lalu simpan di tempat yang aman.'); }
    catatDibuat(); berubah();
  };
  const cek = () => { try { setF(periksa(teks)); setK(''); } catch (e) { setF(null); setK((e as Error).message); } };
  const ganti = () => {
    try { pulihkan(temuan!); setK('Cadangan dipulihkan. Kalau keliru, batalkan di bawah ini.'); setT(''); } catch { setK('Penyimpanan perangkat penuh, jadi cadangan belum dipulihkan. Progresmu tidak berubah.'); }
    setF(null); berubah();
  };
  return <section class="cadangan">
    <button class="buka" aria-expanded={buka} onClick={() => setB(!buka)}>Cadangan progres{!buka && perlu && <em>Sudah waktunya dicadangkan</em>}</button>
    {buka && <div>
      <p>Progres semua bahasa hanya tersimpan di perangkat ini. Kalau ganti HP atau menghapus data aplikasi, pulihkan dari cadangan.</p>
      {perlu && <p>Sudah lebih dari seratus kata sejak cadangan terakhir.</p>}
      {ada ? <div class="baris"><button class="tbl" onClick={salin}>Salin cadangan</button>{perlu && <button class="taut" onClick={() => { tundaCadangan(); berubah(); }}>Ingatkan nanti</button>}</div> : <p>Belum ada progres yang bisa disalin.</p>}
      {manual && <textarea readOnly rows={4} value={manual} aria-label="Teks cadangan" onFocus={e => e.currentTarget.select()} />}
      <label for="pulih">Punya cadangan? Tempel di sini</label>
      <textarea id="pulih" rows={3} value={teks} onInput={e => { setT(e.currentTarget.value); setF(null); setK(''); }} />
      {!temuan && <button class="tbl" disabled={!teks.trim()} onClick={cek}>Periksa cadangan</button>}
      {temuan && <div class="temuan">
        {kapan && <p>Cadangan tanggal {new Date(kapan).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
        <ul>{temuan.map(x => <li key={x.b.id}><b>{x.b.nama}</b>: {angka(x.kata)} kata di cadangan, {angka(x.kataKini)} kata di perangkat ini</li>)}</ul>
        <div class="baris"><button class="tbl" onClick={ganti}>Ganti progres di perangkat ini</button><button class="taut" onClick={() => setF(null)}>Tidak jadi</button></div></div>}
      <p role="status">{kabar}</p>
      {bisaBatal() && <button class="taut" onClick={() => { batalkan(); setK('Progres sebelumnya sudah kembali.'); setF(null); berubah(); }}>Batalkan pemulihan terakhir</button>}
    </div>}
  </section>;
}
