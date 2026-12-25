/** Tes dan ronde yang belum selesai, plus catatan soal yang sudah pernah muncul. Sengaja di luar simpanan utama:
 * yang hilang di sini hanya posisi, bukan progres, dan simpanan utama tetap kecil untuk dicadangkan. */
const SESI = 'baukasten.sesi', SOAL = 'baukasten.soal', HARI = 864e5
const baca = <T>(k: string): Record<string, T> => { try { const o = JSON.parse(localStorage.getItem(k) ?? '{}'); return o && typeof o === 'object' ? o : {} } catch { return {} } }
const tulis = (k: string, o: unknown) => { try { localStorage.setItem(k, JSON.stringify(o)) } catch { /* penyimpanan diblokir atau penuh: jalan tanpa simpan */ } }

type Isi<T> = T & { at: number }
/** Posisi terakhir di sebuah alamat, misalnya "a1-3-satz" atau "tes-a1". */
export const ambil = <T>(id: string): Isi<T> | null => baca<Isi<T>>(SESI)[id] ?? null
export function simpan<T extends object>(id: string, isi: T) {
  const semua: Record<string, Isi<object>> = { ...baca<Isi<object>>(SESI), [id]: { ...isi, at: Date.now() } }
  // Tes disimpan 60 hari, ronde 14 hari dan paling banyak 12
  const ronde = Object.entries(semua).filter(([k]) => !k.startsWith('tes-')).sort((a, b) => b[1].at - a[1].at).slice(0, 12).map(x => x[0])
  tulis(SESI, Object.fromEntries(Object.entries(semua).filter(([k, v]) => Date.now() - v.at < (k.startsWith('tes-') ? 60 : ronde.includes(k) ? 14 : 0) * HARI)))
}
export function buang(id: string) { const o = baca(SESI); if (id in o) { delete o[id]; tulis(SESI, o) } }

/** Sidik pendek sebuah teks, untuk mengenali soal yang sama tanpa menyimpan teksnya. */
export function sidik(t: string) { let n = 5381; for (let i = 0; i < t.length; i++) n = Math.imul(n, 33) ^ t.charCodeAt(i); return (n >>> 0).toString(36) }

/** unit-permainan → sidik soal → menit terakhir muncul; negatif = terakhir kali meleset. */
export const riwayat = (kolam: string) => baca<Record<string, number>>(SOAL)[kolam] ?? {}
export function catatSoal(kolam: string, soal: string, ok: boolean) {
  const o = baca<Record<string, number>>(SOAL), menit = Math.floor(Date.now() / 6e4);
  (o[kolam] ??= {})[soal] = ok ? menit : -menit; tulis(SOAL, o)
}
