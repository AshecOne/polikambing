/** Papan 8×8: 0 kosong, 1 pemain (lingkaran), 2 lawan (silang). */
export const N = 8;
/** Tiap sekian petak yang direbut pemain, lawan menghadang satu kali. Sengaja tetap, supaya bisa ditebak. */
export const JATAH = 2;
export type Isi = 0 | 1 | 2;

/** Semua jendela lima petak berjajar. */
export const JENDELA: number[][] = [];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
    const xx = x + dx * 4, yy = y + dy * 4;
    if (xx < 0 || xx >= N || yy >= N) continue;
    JENDELA.push([0, 1, 2, 3, 4].map(i => (y + dy * i) * N + x + dx * i));
  }

export const lima = (p: readonly Isi[], s: 1 | 2) => JENDELA.find(j => j.every(i => p[i] === s));

/** Jendela berisi empat silang lawan dan satu petak kosong. */
export function ancaman(p: readonly Isi[]): number[][] {
  const o: number[][] = [], ada = new Set<string>();
  for (const j of JENDELA) {
    const x = j.filter(i => p[i] === 2);
    if (x.length !== 4 || j.some(i => p[i] === 1)) continue;
    const k = x.join();
    if (!ada.has(k)) { ada.add(k); o.push(x); }
  }
  return o;
}

const MILIK = [2, 12, 90, 900, 1e7];
const HADANG = [0, 8, 70, 700, 1e5];
function nilai(p: readonly Isi[], c: number, hadang: boolean) {
  let n = 0;
  for (const j of JENDELA) {
    if (!j.includes(c)) continue;
    let a = 0, b = 0;
    for (const i of j) { if (p[i] === 2) a++; else if (p[i] === 1) b++; }
    if (!b && !hadang) n += MILIK[a];
    if (!a) n += HADANG[b];
  }
  return n - (Math.abs((c % N) - 3.5) + Math.abs(Math.floor(c / N) - 3.5)) / 10;
}
/**
 * Petak paling merugikan pemain (lihat satu langkah): lengkapi lima sendiri, hadang empat/tiga, panjangkan barisan.
 * `luputi` = petak yang baru saja dijawab salah; dibiarkan kosong kecuali lawan bisa menang di sana.
 * `hadang` = giliran biasa (bukan karena salah): hanya menutup barisan pemain, tidak mengejar limanya sendiri.
 */
export function langkahLawan(p: readonly Isi[], luputi: number, hadang = false): number {
  let top = -Infinity, o = -1;
  p.forEach((v, c) => {
    if (v) return;
    const n = nilai(p, c, hadang) + Math.random() * 0.5;
    if (c === luputi && n < 1e6) return;
    // jawaban benar tidak boleh membuat pemain kalah
    if (hadang && JENDELA.some(j => j.includes(c) && j.every(i => i === c || p[i] === 2))) return;
    if (n > top) { top = n; o = c; }
  });
  return o < 0 && !p[luputi] ? luputi : o;
}
