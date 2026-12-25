import { diHP } from '../inti/android';

/** Halaman gagal dimuat: katakan apa adanya, beri satu tombol untuk mencoba lagi. */
export function Gagal({ pesan = 'Halaman ini gagal dimuat.', ulangi, label = 'Coba lagi' }: { pesan?: string; ulangi: () => void; label?: string }) {
  return <div class="ggl" role="alert"><p>{pesan} {diHP ? 'Kalau masih gagal, tutup lalu buka lagi aplikasinya.' : 'Periksa koneksi internetmu, lalu coba lagi.'} Progresmu aman.</p><button class="tbl" onClick={ulangi}>{label}</button></div>;
}
