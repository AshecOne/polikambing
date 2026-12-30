export const acak = <T,>(a: readonly T[]): T[] => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
export const ambil = <T,>(a: readonly T[], n: number): T[] => acak(a).slice(0, n);
export const satu = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export const jepit = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
export const tunggu = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const HAN = /[\u4e00-\u9fff]/;
/** Tanda baca yang ikut kata di depannya, dan yang ikut kata di belakangnya. */
export const TANDA = /^[，。！？；：、）》”’…]+$/, BUKA = /^[（《“‘]+$/;
export const hanSaja = (s: string) => [...s].filter(c => HAN.test(c));
export const angka = (n: number) => n.toLocaleString('id-ID');
export const minimGerak = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Nada (1-4, 5 = netral) dari satu suku pinyin bertanda. */
export function nadaDari(suku: string): 1 | 2 | 3 | 4 | 5 {
  const d = suku.normalize('NFD');
  if (d.includes('\u0304')) return 1;
  if (d.includes('\u0301')) return 2;
  if (d.includes('\u030c')) return 3;
  if (d.includes('\u0300')) return 4;
  return 5;
}
export const tanpaNada = (p: string) =>
  p.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g, '').normalize('NFC');

/** Pecah pinyin sebuah kata menjadi suku, sebanyak jumlah hanzinya. */
const VOKAL = 'aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
const SUKU = new RegExp(`(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[${VOKAL}]+(?:ng(?![${VOKAL}])|n(?![${VOKAL}])|r(?![${VOKAL}]))?|r`, 'gi');
export function pecahPinyin(p: string, n?: number): string[] {
  const kasar = p.replace(/[’'\-·/,，]/g, ' ').split(/\s+/).filter(Boolean).flatMap(x => x.match(SUKU) ?? [x]);
  if (n === undefined || kasar.length === n) return kasar;
  const spasi = p.split(/[\s’']+/).filter(Boolean);
  return spasi.length === n ? spasi : kasar;
}

export const NAMA_LEVEL = ['Semua', 'HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6'];
export const HANZI_LEVEL = ['全', '一', '二', '三', '四', '五', '六'];
