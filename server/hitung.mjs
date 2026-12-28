/* Penghitung batas pakai, di memori server saja: tidak ada database, dan hitungannya hilang sendiri kalau servernya beristirahat.
   Penjaga utamanya aturan batas per jaringan di Vercel Firewall (lihat README); yang di sini menahan pemakaian berlebih sehari-hari. */
const m = new Map();
const hidup = k => { const x = m.get(k); if (x && x.habis <= Date.now()) { m.delete(k); return undefined; } return x; };
export const hitung = {
  /** Tambah satu ke tiap [kunci, umur dalam detik], lalu kembalikan angkanya. */
  naik(isi) {
    if (m.size > 20_000) for (const k of m.keys()) hidup(k);
    return isi.map(([k, detik]) => { const x = hidup(k) ?? { n: 0, habis: Date.now() + detik * 1000 }; x.n++; m.set(k, x); return x.n; });
  },
  lihat: k => hidup(k)?.n ?? 0,
};
