/* Tanya kambing, sisi aplikasi: mengirim pertanyaan ke server (server/kambing.mjs) dan menerima jawabannya sepotong demi sepotong.
   Key, petunjuk, dan batas pakainya ada di server. Yang dikirim dari sini hanya pertanyaannya, ruang dan levelnya, dan nomor acak perangkat ini. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';

export type NamaRuang = 'mandarin' | 'jerman';
export type NamaAdegan = 'kenalan' | 'makan' | 'belanja' | 'jalan' | 'kerja' | 'kuliah';
/** Nama dan peran pemakai. Peran kambingnya ditulis di server/petunjuk.mjs. */
export const ADEGAN: Record<NamaAdegan, [nama: string, peran: string]> = {
  kenalan: ['Kenalan', 'Kamu baru datang.'], makan: ['Pesan makan', 'Kamu memesan makanan.'], belanja: ['Belanja', 'Kamu menawar di pasar.'],
  jalan: ['Tanya jalan', 'Kamu mencari stasiun.'], kerja: ['Di kantor', 'Kamu karyawan baru.'], kuliah: ['Di kampus', 'Kamu mahasiswa baru.'],
};
export const ALASAN = [['salah', 'Jawabannya keliru'], ['kasar', 'Tidak pantas'], ['lain', 'Lainnya']] as const;
/** Sama dengan MAKS di server. */
export const MAKS_PESAN = 300;
const MAKS_BAHAS = 160, MAKS_RIWAYAT = 6, MAKS_INGAT = 4000;
/** Jatah sehari per perangkat, sama dengan KAMBING_ORANG di server. Dihitung di sini juga, karena server tanpa database lupa hitungannya kalau beristirahat. */
export const JATAH = 20;
/** Kata, pola, atau aturan yang sedang dibuka. `isi` ikut dikirim, `nama` yang tampil di layar. */
export interface Bahas { nama: string; isi: string }

/** tulis = sedang dijawab · jadi = selesai dan bisa dilanjutkan · tolak = server menolaknya dengan sopan · galat = gagal, boleh dicoba lagi · henti = dihentikan pemakai */
export interface Pesan { no: number; t: string; j: string; st: 'tulis' | 'jadi' | 'tolak' | 'galat' | 'henti'; s?: string; potong?: boolean; lapor?: 'kirim' | 'sudah' | 'gagal' }

const ASAL = import.meta.env.VITE_KAMBING ?? (Capacitor.isNativePlatform() ? 'https://polikambing-api.ashecone.page' : '');
const KUNCI = 'polikambing:kambing', PUTUS = 'Kambingnya tidak tersambung. Periksa internetmu, lalu coba lagi.';
let sementara = '';
const acak = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
/** Nomor acak perangkat ini, dibuat saat pertama kali bertanya. Hanya untuk menghitung jatah harian. */
function nomor(): string {
  try { const ada = localStorage.getItem(KUNCI); if (ada && /^[\w-]{16,40}$/.test(ada)) return ada; const n = sementara || acak(); localStorage.setItem(KUNCI, n); return n; } catch { return (sementara ||= acak()); }
}
const KUNCI_JATAH = 'polikambing:jatah', hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);   // berganti tengah malam WIB, seperti di server
let terpakaiSementara = { t: '', n: 0 };
function terpakai(): number {
  let x: unknown = terpakaiSementara; try { x = JSON.parse(localStorage.getItem(KUNCI_JATAH) ?? 'null') ?? x; } catch { /* memakai hitungan sementara */ }
  const { t, n } = (x ?? {}) as { t?: unknown; n?: unknown }; return t === hariIni() && Number.isInteger(n) && (n as number) > 0 ? n as number : 0;
}
function catatPakai() { terpakaiSementara = { t: hariIni(), n: terpakai() + 1 }; try { localStorage.setItem(KUNCI_JATAH, JSON.stringify(terpakaiSementara)); } catch { /* tetap dihitung selama halamannya terbuka */ } }
const sisaDisini = () => Math.max(0, JATAH - terpakai());
const kirim = (ke: 'kambing' | 'lapor', isi: object, signal?: AbortSignal) => fetch(`${ASAL}/api/${ke}/`, { method: 'POST', body: JSON.stringify(isi), headers: { 'content-type': 'application/json' }, signal });

export interface Opsi { ruang: NamaRuang; level: string; mode: 'tanya' | NamaAdegan; bahas?: Bahas }

/* Obrolan disimpan di perangkat ini saja, terpisah per ruang: obrolan bebas, tiap adegan, dan tiap kata atau aturan yang pernah ditanyakan.
   Tetap ada setelah aplikasinya ditutup; "Mulai baru" menghapusnya. Yang paling lama tidak dibuka dibuang dulu supaya tidak memakan tempat progres belajar. */
interface Utas { w: number; p: Pesan[] }
const MAKS_PESAN_UTAS = 40, MAKS_RAK = 120_000, rak: Partial<Record<NamaRuang, Record<string, Utas>>> = {}, namaRak = (r: NamaRuang) => `polikambing:obrolan:${r}`;
let urut = 0;
const sahPesan = (x: Pesan) => !!x && typeof x.t === 'string' && typeof x.j === 'string' && ['jadi', 'henti'].includes(x.st);   // yang ditolak tidak disimpan
function ambilRak(r: NamaRuang) {
  if (rak[r]) return rak[r];
  const h: Record<string, Utas> = {};
  try { for (const [k, u] of Object.entries(JSON.parse(localStorage.getItem(namaRak(r)) ?? '{}') as Record<string, Utas>)) if (Array.isArray(u?.p)) h[k] = { w: +u.w || 0, p: u.p.filter(sahPesan).map(x => ({ ...x, no: ++urut })) }; } catch { /* rusak atau tidak boleh dibaca: mulai kosong */ }
  return (rak[r] = h);
}
function simpanUtas(r: NamaRuang, kunci: string, p: Pesan[]) {
  const h = ambilRak(r), isi = p.filter(sahPesan).slice(-MAKS_PESAN_UTAS).map(x => ({ ...x, lapor: x.lapor === 'sudah' ? x.lapor : undefined }));
  if (isi.length) h[kunci] = { w: Date.now(), p: isi }; else delete h[kunci];
  const besar = (u: Utas) => u.p.reduce((n, x) => n + x.t.length + x.j.length + 80, 0); let n = 0;
  for (const [k, u] of Object.entries(h).sort((a, b) => b[1].w - a[1].w)) if ((n += besar(u)) > MAKS_RAK && k !== kunci) delete h[k];
  try { if (Object.keys(h).length) localStorage.setItem(namaRak(r), JSON.stringify(h)); else localStorage.removeItem(namaRak(r)); } catch { /* penuh: obrolannya tetap ada selama halamannya terbuka */ }
}
/** Tanya jawab terbaru yang ikut dikirim supaya kambingnya nyambung. */
function riwayatDari(p: Pesan[]) {
  const o: { t: string; j: string; s?: string }[] = []; let n = 0;
  for (const x of p.filter(x => x.st === 'jadi' && x.s).slice(-MAKS_RIWAYAT).reverse()) { if ((n += x.t.length + x.j.length) > MAKS_INGAT) break; o.unshift({ t: x.t, j: x.j, s: x.s }); }
  return o;
}

export function useTanya(o: Opsi) {
  const kunci = o.mode !== 'tanya' ? o.mode : o.bahas ? `soal ${o.bahas.isi}`.slice(0, 200) : 'tanya', [pesan, setP] = useState<Pesan[]>(() => ambilRak(o.ruang)[kunci]?.p ?? []), [sisa, setSisa] = useState(sisaDisini);
  const kini = useRef(pesan), henti = useRef<AbortController | null>(null);
  const atur = (p: Pesan[]) => { kini.current = p; setP(p); }, simpan = () => simpanUtas(o.ruang, kunci, kini.current);
  const ubah = (no: number, x: Partial<Pesan>) => atur(kini.current.map(p => (p.no === no ? { ...p, ...x } : p)));
  useEffect(() => () => { const h = henti.current; if (!h) return; henti.current = null; kini.current = kini.current.map(p => (p.st === 'tulis' && p.j ? { ...p, st: 'henti' } : p)); simpan(); h.abort(); }, []);   // ditutup di tengah jawaban: yang sudah tertulis tetap disimpan

  async function tanya(t: string) {
    if (henti.current) return;
    if (!sisaDisini()) { setSisa(0); return; }
    const h = new AbortController(), no = ++urut, riwayat = riwayatDari(kini.current);
    henti.current = h; atur([...kini.current.filter(p => p.st !== 'galat'), { no, t, j: '', st: 'tulis' }]);
    let beres = false;
    const baris = (b: string) => {
      const x = JSON.parse(b) as { t?: string; ganti?: string; galat?: string; teks?: string; s?: string; sisa?: number; potong?: boolean };
      if (x.sisa !== undefined) setSisa(Math.min(x.sisa, sisaDisini()));
      if (x.t) ubah(no, { j: kini.current.find(p => p.no === no)!.j + x.t });
      else if (x.ganti) { beres = true; ubah(no, { j: x.ganti, st: 'tolak' }); }
      else if (x.galat) { beres = true; ubah(no, { j: x.galat, st: 'galat' }); }
      else if (x.s) { beres = true; ubah(no, { j: x.teks ?? '', st: 'jadi', s: x.s, potong: x.potong }); }
    };
    try {
      const minta = () => kirim('kambing', { id: nomor(), ruang: o.ruang, mode: o.mode, level: o.level, tanya: t, bahas: o.bahas?.isi.slice(0, MAKS_BAHAS), riwayat }, h.signal);
      // Sinyal HP yang putus sebentar dicoba sekali lagi sebelum menyerah
      const r = await minta().catch(async e => { if (h.signal.aborted) throw e; await new Promise(f => setTimeout(f, 900)); return minta(); });
      if (!r.ok || !r.body) { const p = await r.json().then(x => { if (x.habis) setSisa(0); return x.pesan as string; }, () => ''); throw Object.assign(new Error(p || PUTUS), { dariServer: true }); }
      catatPakai(); setSisa(x => Math.min(x, sisaDisini()));
      const baca = r.body.getReader(), d = new TextDecoder(); let sisaTeks = '';
      for (;;) { const { done, value } = await baca.read(); if (done) break; sisaTeks += d.decode(value, { stream: true }); const b = sisaTeks.split('\n'); sisaTeks = b.pop()!; b.filter(Boolean).forEach(baris); }
      if (sisaTeks.trim()) baris(sisaTeks);
      if (!beres) throw new Error(PUTUS);
    } catch (e) {
      if (henti.current !== h) return;   // layarnya sudah ditutup, atau obrolannya sudah dimulai baru
      if (h.signal.aborted) { const p = kini.current.find(x => x.no === no); if (p?.j) ubah(no, { st: 'henti' }); else atur(kini.current.filter(x => x.no !== no)); }
      else if (!beres) ubah(no, { j: (e as { dariServer?: boolean }).dariServer ? (e as Error).message : PUTUS, st: 'galat' });
    } finally { if (henti.current === h) { henti.current = null; setP([...kini.current]); simpan(); } }
  }
  async function lapor(no: number, alasan: string) {
    const p = kini.current.find(x => x.no === no); if (!p?.s) return;
    ubah(no, { lapor: 'kirim' });
    const ok = await kirim('lapor', { id: nomor(), ruang: o.ruang, mode: o.mode, level: o.level, bahas: o.bahas?.isi.slice(0, MAKS_BAHAS), t: p.t, j: p.j, s: p.s, alasan }).then(r => r.ok, () => false);
    ubah(no, { lapor: ok ? 'sudah' : 'gagal' }); if (!henti.current) simpan();
  }
  return { pesan, sisa, sibuk: pesan.some(p => p.st === 'tulis'), tanya: (t: string) => void tanya(t), lapor: (no: number, a: string) => void lapor(no, a), berhenti: () => henti.current?.abort(), baru: () => { const h = henti.current; henti.current = null; h?.abort(); atur([]); simpan(); } };
}

/* ── Isi jawaban ── */
export type Potong = { j: 'teks' | 'zh' | 'de'; t: string };
const HAN = '\\u3400-\\u9fff', POLA = new RegExp(`\\*\\*(.+?)\\*\\*|\\*([^*\\s][^*]*)\\*|([${HAN}]+(?:[，。！？、；：“”《》…]+[${HAN}]*)*)`, 'g');
/** Pisahkan bagian Mandarin dan Jerman dari kalimat Indonesianya. Tidak pernah menjadi HTML. */
export function pecah(baris: string): Potong[] {
  const h: Potong[] = []; let a = 0;
  for (const m of baris.matchAll(POLA)) {
    if (m.index > a) h.push({ j: 'teks', t: baris.slice(a, m.index) });
    const tebal = m[1] ?? m[2]; if (tebal && new RegExp(`[${HAN}]`).test(tebal)) h.push(...pecah(tebal.replaceAll('*', ''))); else h.push(tebal ? { j: 'de', t: tebal } : { j: 'zh', t: m[3] });
    a = m.index + m[0].length;
  }
  if (a < baris.length) h.push({ j: 'teks', t: baris.slice(a).replaceAll('**', '') });
  return h;
}
/** p = paragraf · li = butir daftar · arti = terjemahan sebuah giliran ngobrol · betul = perbaikan atau cara mengatakannya */
export interface Baris { j: 'p' | 'li' | 'arti' | 'betul'; isi: string; awal?: string }
export const susun = (teks: string): Baris[] => teks.split('\n').map(b => b.trim()).filter(Boolean).map(b => {
  let m = /^(?:[-•*]|(\d+)[.)])\s+(.*)$/.exec(b); if (m) return { j: 'li', awal: m[1], isi: m[2] };
  if ((m = /^=\s*(.*)$/.exec(b))) return { j: 'arti', isi: m[1] };
  if ((m = /^(Lebih pas|Bilang begini):\s*(.*)$/.exec(b))) return { j: 'betul', awal: m[1], isi: m[2] };
  return { j: 'p', isi: b };
});
