/* Pintu kecil untuk robot penguji (mandarin/tes/permainan.mjs): kalau halaman dibuka dengan window.__uji, kunci soal yang tampil dititipkan di sana.
   Tanpa itu tidak terjadi apa-apa. */
interface Uji { no?: number; kunci?: Record<string, unknown> }
export const titip = (kunci: Record<string, unknown>) => { const u = (window as unknown as { __uji?: Uji }).__uji; if (u) { u.no = (u.no ?? 0) + 1; u.kunci = kunci; } };
