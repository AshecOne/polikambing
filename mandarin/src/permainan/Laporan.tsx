/* Tombol "Jawabanku juga benar" dan penyalin daftarnya. Dipakai Jalur dan Sisip; <SalinLaporan /> juga bisa dipasang di halaman lain. */
import './laporan.css';
import { useState } from 'preact/hooks';
import { daftarLapor, hapusLapor, laporan } from './lapor';

/** Salin semua jawaban yang ditandai. Tidak menampilkan apa pun kalau daftarnya kosong. */
export function SalinLaporan({ bisaHapus }: { bisaHapus?: boolean }) {
  const [pesan, setPesan] = useState(''), [teks, setTeks] = useState<string | null>(null), [, segar] = useState(0);
  const n = daftarLapor().length;
  if (!n) return pesan ? <p role="status">{pesan}</p> : null;
  const salin = async () => {
    const t = laporan();
    try { await navigator.clipboard.writeText(t); setPesan('Daftar tersalin.'); setTeks(null); } catch { setTeks(t); setPesan('Tidak bisa menyalin otomatis. Salin teks di bawah.'); }
  };
  return <div class="lpr">
    <button type="button" class="taut" onClick={() => void salin()}>Salin daftarnya ({n})</button>
    {bisaHapus && <button type="button" class="taut" onClick={() => { hapusLapor(); setPesan('Daftar dikosongkan.'); setTeks(null); segar(x => x + 1); }}>Kosongkan</button>}
    {pesan && <p role="status">{pesan}</p>}
    {teks !== null && <textarea readOnly rows={5} value={teks} aria-label="Daftar jawaban" onFocus={e => e.currentTarget.select()} />}
  </div>;
}

/** Ditampilkan sesudah jawaban ditandai "juga benar". */
export function Tercatat() {
  return <div class="lpr-ok" role="status"><p>Dicatat di perangkat ini. Jawaban ini tidak dihitung salah.</p><SalinLaporan /></div>;
}
