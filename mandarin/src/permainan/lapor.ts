/* Jawaban yang menurut pemain juga benar. Disimpan di perangkat saja (tidak ada server) supaya bisa disalin dan diperiksa belakangan.
   Terpisah dari progres (empatnada:1): menghapus daftar ini tidak menyentuh ingatan kata. */
import type { Level } from '../inti/tipe';

export const KUNCI_LAPOR = 'empatnada:lapor';
/** Yang paling lama terbuang kalau sudah penuh. */
export const MAKS_LAPOR = 60;
export interface Lapor {
  w: number;                    // kapan (menit epoch)
  m: 'jalur' | 'sisip';
  l: Level;
  id: string;                   // id kalimat di data
  kunci: string;                // kalimat menurut kunci
  jawab: string;                // jawaban pemain
  arti: string;
}
const NAMA = { jalur: 'Jalur', sisip: 'Sisip' };
const wajar = (x: any): x is Lapor => !!x && typeof x === 'object' && (x.m === 'jalur' || x.m === 'sisip') && [x.id, x.kunci, x.jawab, x.arti].every(s => typeof s === 'string') && typeof x.w === 'number';

/** Semua laporan, terbaru di depan. */
export function daftarLapor(): Lapor[] {
  try { const o = JSON.parse(localStorage.getItem(KUNCI_LAPOR) ?? '[]'); return Array.isArray(o) ? o.filter(wajar) : []; } catch { return []; }
}
/** Simpan satu laporan. Jawaban yang sama untuk kalimat yang sama cukup sekali. false = penyimpanan tidak tersedia. */
export function lapor(x: Omit<Lapor, 'w'>): boolean {
  const lama = daftarLapor().filter(y => !(y.m === x.m && y.id === x.id && y.jawab === x.jawab));
  try { localStorage.setItem(KUNCI_LAPOR, JSON.stringify([{ w: Math.round(Date.now() / 60000), ...x }, ...lama].slice(0, MAKS_LAPOR))); return true; } catch { return false; }
}
export function hapusLapor() { try { localStorage.removeItem(KUNCI_LAPOR); } catch { /* abaikan */ } }
/** Isi daftar sebagai teks yang siap ditempel. Kosong = belum ada laporan. */
export function laporan(): string {
  const d = daftarLapor();
  if (!d.length) return '';
  return [`Jawaban yang menurutku juga benar (${d.length})`, ...d.map((x, i) =>
    `${i + 1}. ${NAMA[x.m]}, HSK ${x.l}, kalimat ${x.id}\n   Arti: ${x.arti}\n   Kunci: ${x.kunci}\n   Jawabanku: ${x.jawab}`)].join('\n');
}
