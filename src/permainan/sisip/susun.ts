/** Membuat soal Sisip dari kalimat korpus: buang satu kata kecil, hanya bila jawabannya tidak bisa diperdebatkan. */
import { kataHanzi } from '../../inti/data';
import type { Kalimat, Level, Token } from '../../inti/tipe';
import { acak, pecahPinyin } from '../../inti/util';

export interface Butir {
  s: Kalimat;
  unit: Token[];           // kalimat yang tampil (sudah tanpa kata yang dibuang)
  target: number;          // disisipkan sebelum unit[target]; -1 = sudah lengkap
  jawab: string;           // '' = sudah lengkap
  py: string;              // pinyin kata yang dibuang
  kat: string;
  tandai: boolean;         // celah sudah diberi ‸: yang ditanya hanya katanya
  pilih: Token[];
}

const PENGGOLONG = '个只张条杯本件位家口块次辆双间层封瓶份座支台场首部篇棵朵颗顶匹头项节把';
const ANGKA = /^[一二两三四五六七八九十百千万几]+$/;
const TUNJUK = /^[这那每哪]$/;
const PY: Record<string, string> = { 的: 'de', 了: 'le', 过: 'guo', 着: 'zhe', 在: 'zài', 把: 'bǎ', 被: 'bèi', 得: 'de', 地: 'de', 吗: 'ma', 呢: 'ne', 就: 'jiù', 也: 'yě', 都: 'dōu', 才: 'cái', 却: 'què', 本: 'běn', 杯: 'bēi', 条: 'tiáo', 位: 'wèi' };
const kelas = (h: string, k: string) => !!kataHanzi(h)?.k.includes(k);
const benda = (h: string) => kelas(h, 'kata benda');
const BUKU = /书|本|典|志|册|账|小说|漫画|人/, MINUM = /水|茶|酒|奶|汁|啡|汤|杯|可乐/;
const WAKTU = /^(月|星期|礼拜|小时|钟头|年|天|左右)$/;
/* kata benda yang lazim tanpa 的 sesudah pemilik */
const DEKAT = /爸|妈|哥|姐|弟|妹|爷|奶|家|友|老师|学校|公司|国|儿|丈夫|妻|父|母|班|同学|孩子|先生|太太|话/;

/** Pecah 这个 / 一本 menjadi dua token supaya penggolongnya bisa dibuang. */
export function urai(t: Token[]): Token[] {
  return t.flatMap(x => {
    const h = [...x.h], akhir = h[h.length - 1], awal = h.slice(0, -1).join('');
    if (h.length < 2 || !PENGGOLONG.includes(akhir) || !(ANGKA.test(awal) || TUNJUK.test(awal))) return [x];
    const p = pecahPinyin(x.p, h.length);
    return p.length === h.length ? [{ h: awal, p: p.slice(0, -1).join('') }, { h: akhir, p: p[p.length - 1] }] : [x];
  });
}

export const lebar = (t: Token) => (t.p ? [...t.h].length : 0.5);
/** Bagi unit ke baris selebar ≤ 7 kotak (celah = setengah kotak; tanda baca ikut kata sebelumnya). */
export function baris(u: Token[]): number[][] {
  const o: number[][] = [[]];
  let w = 0;
  for (let i = 0; i < u.length;) {
    let j = i + 1;
    // angka/这/那 tidak ditinggal di ujung baris; tanda baca ikut kata sebelumnya
    while (j < u.length && (!u[j].p || ANGKA.test(u[j - 1].h) || TUNJUK.test(u[j - 1].h))) j++;
    const g = u.slice(i, j).reduce((n, t) => n + lebar(t) + (t.p ? 0.5 : 0), 0);
    if (w + g > 7 && w) { o.push([]); w = 0; }
    for (; i < j; i++) o[o.length - 1].push(i);
    w += g;
  }
  return o;
}

type Calon = Omit<Butir, 'pilih'> & { salah: string[] };

/** Kata di posisi j boleh dibuang? Kembalikan kategori, pengecoh yang pasti salah, dan perlu-tidaknya celah ditandai. */
function periksa(t: Token[], j: number): { kat: string; salah: string[]; tandai: boolean } | null {
  const { h, p } = t[j], a = t[j - 1], b = t[j + 1];
  if (!p) return null;
  const ha = a?.h ?? '', hb = b?.p ? b.h : '';
  /* sesudah kata kerja, 本/把 hanya pasti salah kalau tidak ada kata lagi (买本书, 拿把球拍 itu sah) */
  const aspek = () => ['被', '地', ...(hb ? [] : ['本', '把']), ...(t.some(x => x.h === '？') ? [] : ['吗'])];
  const angka = ANGKA.test(ha), tunjuk = TUNJUK.test(ha) || ha === '半';
  if (PENGGOLONG.includes(h) && (angka || tunjuk)) {
    if (t[j - 2]?.h === '第' || !(benda(hb) || (angka && kelas(hb, 'kata sifat'))) || WAKTU.test(hb) || /^[儿子]/.test(hb) || ANGKA.test(hb)) return null;
    const lain = h === '本' ? ['条', '位', '杯'] : h === '杯' ? ['本', '条', '位'] : [!BUKU.test(hb) && '本', !MINUM.test(hb) && '杯'].filter(Boolean) as string[];
    return { kat: 'mw', salah: [...acak(lain).slice(0, 1 + (Math.random() < .5 ? 1 : 0)), ...acak(['的', '了', '吗', '着'])], tandai: !angka };
  }
  if (p !== PY[h]) return null;
  switch (h) {
    case '的': {
      if (!a?.p || !benda(hb) || DEKAT.test(hb) || /[似目]$/.test(ha)) return null;
      const jelas = kelas(ha, 'kata sifat') && /^(很|非常|最|特别|太|真)$/.test(t[j - 2]?.h ?? '');
      return { kat: 'de', salah: ['得', '地', '吗', '被', '着'], tandai: !jelas };
    }
    case '在': return hb ? { kat: 'zai', salah: ['吗', '个', '被', '地'], tandai: true } : null;
    case '吗': return !hb && a?.p ? { kat: 'ma', salah: ['个', '被', '本', '地'], tandai: true } : null;
    case '呢': return !hb && a?.p ? { kat: 'ne', salah: ['个', '被', '本', '地'], tandai: true } : null;
    case '了': return a?.p ? { kat: 'le', salah: aspek(), tandai: true } : null;
    case '过': case '着': return kelas(ha, 'kata kerja') ? { kat: h === '过' ? 'guo' : 'zhe', salah: aspek(), tandai: true } : null;
    case '得': {
      if (!(kelas(ha, 'kata kerja') || kelas(ha, 'kata sifat')) || !hb) return null;
      const derajat = /^(很|太)$/.test(hb);
      /* 高兴地跳起来 dan 说的对 lazim dipakai: jangan jadikan pengecoh */
      return { kat: 'dei', salah: derajat ? ['的', '地', '吗', '被'] : ['吗', '被', '把', ...(ha === '说' || kelas(ha, 'kata sifat') ? [] : ['的', '地'])], tandai: !derajat };
    }
    case '地': return a?.p && hb ? { kat: 'di', salah: ['得', '吗', '被', '把'], tandai: true } : null;
    case '把': return hb && !angka ? { kat: 'ba', salah: ['吗', '了', '着', '地'], tandai: true } : null;
    case '被': return hb ? { kat: 'bei', salah: ['吗', '着', '过', '地'], tandai: true } : null;
    case '就': case '也': case '都': case '才': case '却': return hb ? { kat: h, salah: ['吗', '着', '地'], tandai: true } : null;
  }
  return null;
}

const BOBOT: Record<string, number>[] = [
  { mw: 4, de: 3, zai: 2, ma: 1, ne: .5 },
  { mw: 3, de: 2.5, zai: 1.5, ma: .5, ne: .3, le: 2.5, guo: 1, zhe: 1, dei: 1 },
  { mw: 2, de: 1.5, zai: .5, le: 1.5, guo: 1, zhe: 1, dei: 1, ba: 2, bei: 1.5, di: 1, 就: 1, 才: 1, 却: .7, 也: .5, 都: .5 },
];
export const tingkat = (l: Level | 0) => (l === 1 ? 0 : l === 2 || l === 3 ? 1 : 2);

const layak = (s: Kalimat, t: Token[]) => {
  const n = t.filter(x => x.p).length;
  return n >= 4 && n <= 12 && !t.some(x => /[“”"「」、]/.test(x.h)) && s.a.length < 90;
};

/** Semua soal yang mungkin dari sekumpulan kalimat, per kategori ('utuh' = sudah lengkap). */
export function calon(kalimat: readonly Kalimat[]): Map<string, Calon[]> {
  const m = new Map<string, Calon[]>();
  const taruh = (c: Calon) => { if (baris(c.unit).length <= 3) (m.get(c.kat) ?? m.set(c.kat, []).get(c.kat)!).push(c); };
  for (const s of kalimat) {
    const t = urai(s.t);
    if (!layak(s, t)) continue;
    t.forEach((x, j) => {
      const c = periksa(t, j);
      if (!c) return;
      const unit = t.filter((_, i) => i !== j);
      taruh({ s, unit, target: j, jawab: x.h, py: x.p, ...c });
    });
    /* sudah lengkap: hanya kalimat berita dengan kata kerja 是/有 atau tanpa kata kerja */
    const rapi = t[t.length - 1].h === '。' && t.every(x => !x.p || (!!kataHanzi(x.h) || ANGKA.test(x.h)) && (x.h === '是' || x.h === '有' || !kelas(x.h, 'kata kerja')));
    if (rapi && t.some(x => x.h === '的' || x.h === '很' || ANGKA.test(x.h))) {
      const salah = ['吗', '被', '地', ...(t.some(x => x.h === '有') ? [] : ['着']), ...(t.some(x => MINUM.test(x.h)) ? [] : ['杯'])];
      taruh({ s, unit: t, target: -1, jawab: '', py: '', kat: 'utuh', tandai: false, salah });
    }
  }
  return m;
}

const jadi = ({ salah, ...c }: Calon): Butir => {
  const lain = [...new Set(salah)].filter(h => h !== c.jawab).slice(0, c.jawab ? 3 : 8);
  const pilih = c.jawab ? [c.jawab, ...lain] : acak(lain).slice(0, 4);
  return { ...c, pilih: acak(pilih).map(h => ({ h, p: h === c.jawab ? c.py : PY[h] ?? kataHanzi(h)?.p ?? '' })) };
};

/** Satu putaran: n soal, ±1 dari 6 sudah lengkap, kategori diundi menurut bobot level; soal pertama mudah. */
export function susunPutaran(kalimat: readonly Kalimat[], lingkup: Level | 0, n = 10): Butir[] {
  const m = calon(kalimat), bobot = BOBOT[tingkat(lingkup)], dipakai = new Set<string>(), jumlah: Record<string, number> = {};
  const ambil = (kat: string, syarat: (c: Calon) => boolean = () => true) => {
    const c = acak(m.get(kat) ?? []).find(x => !dipakai.has(x.s.i) && syarat(x));
    if (c) { dipakai.add(c.s.i); jumlah[kat] = (jumlah[kat] ?? 0) + 1; }
    return c;
  };
  const awal = ambil('mw', c => !c.tandai) ?? ambil('mw') ?? ambil('de');
  const o: Calon[] = [];
  for (let i = 0, u = Math.random() < .35 ? 1 : 2; i < u; i++) { const c = ambil('utuh'); if (c) o.push(c); }
  for (let coba = 0; o.length < n - (awal ? 1 : 0) && coba < 200; coba++) {
    const k = Object.keys(bobot).filter(x => m.has(x) && (jumlah[x] ?? 0) < (x === 'mw' ? 4 : 2 + Math.floor(coba / 40)));
    if (!k.length) continue;
    let r = Math.random() * k.reduce((a, x) => a + bobot[x], 0);
    const c = ambil(k.find(x => (r -= bobot[x]) <= 0) ?? k[0]);
    if (c) o.push(c);
  }
  return [...(awal ? [awal] : []), ...acak(o)].slice(0, n).map(jadi);
}
