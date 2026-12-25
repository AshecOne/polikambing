import type { Lingkup } from './tipe';
import type { Butir } from './tes';

/* Tes yang sedang berjalan disimpan terpisah dari progres, supaya bertahan kalau halamannya tertutup dan tidak ikut memenuhi cadangan.
   Soalnya ditulis sekali; jawaban, letak, dan sisa waktu ditulis tiap kali berubah. */
export type Mode = 'kilat' | 'penuh' | 'penempatan';
export interface Jawab { i?: number; urut?: number[]; teks?: string; ok: boolean }
/** `sisa` = detik; `putar` = berapa kali rekaman tiap soal sudah diputar. */
export interface Catatan { j: (Jawab | null)[]; i: number; sisa: number; putar: number[] }
export interface Jalan extends Catatan { w: number; m: Mode; l: Lingkup; menit: number; b: Butir[] }
const SOAL = 'empatnada:tes', JAWAB = 'empatnada:tes:jawab';

export function simpanJalan({ j, i, sisa, putar, ...x }: Jalan) {
  try { localStorage.setItem(SOAL, JSON.stringify(x)); } catch { return; }
  catatJalan(x.w, { j, i, sisa, putar });
}
export function catatJalan(w: number, x: Catatan) { try { localStorage.setItem(JAWAB, JSON.stringify({ w, ...x })); } catch { /* penyimpanan penuh: tes tetap jalan */ } }
export function hapusJalan() { try { localStorage.removeItem(SOAL); localStorage.removeItem(JAWAB); } catch { /* abaikan */ } }
export function bacaJalan(): Jalan | null {
  try {
    const s = JSON.parse(localStorage.getItem(SOAL) ?? 'null'), a = JSON.parse(localStorage.getItem(JAWAB) ?? 'null');
    if (!s || !a || a.w !== s.w || !Array.isArray(s.b) || !s.b.length || !s.b.every((x: Butir) => x?.s?.j && x.l) || !Array.isArray(a.j) || a.j.length !== s.b.length || !(a.sisa > 0) || !(a.i >= 0 && a.i < s.b.length)) return null;
    return { ...s, j: a.j, i: a.i, sisa: a.sisa, putar: Array.isArray(a.putar) ? a.putar : [] };
  } catch { return null; }
}
