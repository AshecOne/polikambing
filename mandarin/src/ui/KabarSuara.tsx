import './kabar.css';
import { useKabarSuara } from '../inti/android';

/** Muncul hanya di aplikasi Android, saat kata tanpa rekaman tidak bisa dibunyikan HP. */
export function KabarSuara() {
  const [k, tutup] = useKabarSuara();
  if (!k) return null;
  return <div class="kbr" role="alert">
    <p><b>{k === 'tanpa' ? 'HP ini belum punya suara Mandarin' : 'Suara Mandarin HP ini sedang tidak bisa berbunyi'}</b><br />
      Sebagian kata dan kalimat tidak punya rekaman, jadi dibacakan oleh HP. {k === 'tanpa' ? 'Buka Setelan HP, cari “text-to-speech”, lalu unduh suara Mandarin (Tiongkok).' : 'Sambungkan ke internet, atau unduh suara Mandarin di Setelan HP: cari “text-to-speech”.'}</p>
    <button class="taut" onClick={tutup}>Tutup</button>
  </div>;
}
