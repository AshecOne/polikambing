/** Membuat soal Sisip dari kalimat korpus: buang satu kata kecil, hanya bila jawabannya tidak bisa diperdebatkan. */
import { kataHanzi } from '../../inti/data';
import { benda as nominal, kerja, pindahLe, UJUNG, waktu } from '../jalur/urutan';
import type { Kalimat, Level, Token } from '../../inti/tipe';
import { acak, pecahPinyin } from '../../inti/util';

/** tandai: celahnya sudah diberi ‸, yang ditanya hanya katanya. cari: pasti ada yang hilang, tempatnya dicari sendiri. ragu: bisa jadi sudah lengkap. */
export type Mode = 'tandai' | 'cari' | 'ragu';
export interface Butir {
  s: Kalimat;
  unit: Token[];           // kalimat yang tampil (sudah tanpa kata yang dibuang)
  target: number;          // disisipkan sebelum unit[target]; -1 = sudah lengkap
  jawab: string;           // '' = sudah lengkap
  py: string;              // pinyin kata yang dibuang
  kat: string;
  mode: Mode;
  terima: number[];        // semua celah yang benar untuk kata itu (yang pertama = target)
  pilih: Token[];
}

const PENGGOLONG = '个只张条杯本件位家口块次辆双间层封瓶份座支台场首部篇棵朵颗顶匹头项节把';
const ANGKA = /^[一二两三四五六七八九十百千万几]+$/;
const TUNJUK = /^[这那每哪]$/;
const PY: Record<string, string> = { 的: 'de', 了: 'le', 过: 'guo', 着: 'zhe', 在: 'zài', 把: 'bǎ', 被: 'bèi', 得: 'de', 地: 'de', 吗: 'ma', 呢: 'ne', 就: 'jiù', 也: 'yě', 都: 'dōu', 才: 'cái', 却: 'què', 本: 'běn', 杯: 'bēi', 条: 'tiáo', 位: 'wèi' };
const kelas = (h: string, k: string) => !!kataHanzi(h)?.k.includes(k);
const benda = (h: string) => kelas(h, 'kata benda');
const BUKU = /书|本|典|志|册|账|小说|漫画|人|日记|护照|相册|教材|笔记|作品|名单|影集|集$|文件|合同|证/, MINUM = /水|茶|酒|奶|汁|啡|汤|杯|可乐|药|粥|冰|饮料/;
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

type Calon = Omit<Butir, 'pilih' | 'mode' | 'terima'> & { salah: string[]; cari: { terima: number[]; salah: string[]; ragu: boolean } | null };

/* ── Kapan tempatnya boleh ikut ditanyakan ──
   Hanya bila kata itu tidak bisa berdiri sah di celah lain, dan pengecohnya tidak bisa membentuk kalimat sah di celah mana pun. */
const h = (t: Token | undefined) => (t?.p ? t.h : '');
const ganti = (x: string) => /^(我|你|您|他|她|它|咱)们?$/.test(x);
const verba = (x: string) => kerja(x, kataHanzi);
const nomina = (t: Token | undefined) => !!t?.p && nominal(t, kataHanzi) && t.h !== '的';
const sifat = (x: string) => /^kata sifat/.test(kataHanzi(x)?.k ?? '');
const BANTU = /^(想|要|打算|准备|可以|能|能够|会|应该|该|必须|愿意|希望|不|没|没有|别|不要|正在|快|快要|就要)$/;
/** 着 tidak pernah menempel pada kata kerja ini */
const TANPA_ZHE = /^(是|在|来|去|到|叫|知道|觉得|喜欢|认识|会|能|想|要|可以|应该|没有|像|姓|认为|开始|结束|毕业|回来|回去|出来|出去|完成|成为)$/;

/** Kata ini mustahil sah di celah mana pun dalam kalimat `u`. */
function mustahil(x: string, u: Token[]): boolean {
  const w = u.filter(t => t.p), ada = (f: (a: Token, b: Token | undefined) => boolean) => w.some((t, i) => f(t, w[i + 1]));
  switch (x) {
    case '吗': return !u.some(t => /[？?]/.test(t.h));
    case '着': return !w.some(t => verba(t.h) && !TANPA_ZHE.test(t.h));
    case '得': return !w.some(t => sifat(t.h) || /^(很|太|非常|更|不)$/.test(t.h)) && !ada((a, b) => verba(a.h) && !!b && verba(b.h));
    case '地': return !w.some(t => sifat(t.h)) && !ada((a, b) => /^kata keterangan/.test(kataHanzi(a.h)?.k ?? '') && !!b && verba(b.h));
    case '把': return !ada((a, b) => (ANGKA.test(a.h) || TUNJUK.test(a.h)) && nomina(b)) && !ada((a, b) => nomina(a) && nomina(b));
    case '被': return !verba(h(w.filter(t => !UJUNG.has(t.h) && !/^[了过的]$/.test(t.h)).pop())) && !ada((a, b) => nomina(a) && nomina(b));
    case '个': return !ada((a, b) => (ANGKA.test(a.h) || TUNJUK.test(a.h) || verba(a.h) || /^[了过]$/.test(a.h)) && !!b && !verba(b.h));
    case '本': return !w.some(t => BUKU.test(t.h) || /[校院店司市国区县班社厂行馆站地月周年]$/.test(t.h) || t.h === '来') && !ada((a, b) => (ganti(a.h) || nomina(a)) && !!b && !nomina(b));     // 我本想…: 本 juga berarti "semula"
    case '杯': return !w.some(t => MINUM.test(t.h) || ANGKA.test(t.h));
  }
  return false;
}
const UMUM = ['吗', '得', '地', '着', '把', '被', '个', '本', '杯'];

/** Celah-celah yang sah untuk kata yang dibuang, atau null kalau letaknya bisa diperdebatkan. `wajib`: tanpa kata itu kalimatnya memang rusak. */
function tempatnya(t: Token[], j: number, kat: string): { terima: number[]; wajib: boolean } | null {
  const u = t.filter((_, i) => i !== j), w = u.filter(x => x.p).map(x => x.h), x = t[j].h, a = t[j - 1], b = t[j + 1];
  if (u.some(y => /[，,；;：:]/.test(y.h)) || w.includes(x)) return null;
  const satu = { terima: [j], wajib: false }, adaWaktu = w.some((_, i) => waktu(w, i)), kerjaN = w.filter(y => verba(y) && !BANTU.test(y)).length, bantu = w.some(y => BANTU.test(y));
  switch (kat) {
    case 'mw': return { terima: [j], wajib: ANGKA.test(h(a)) };
    case 'ma': case 'ne': return satu;
    case 'dei': return { terima: [j], wajib: /^(很|太|非常)$/.test(h(b)) };
    case 'de': {
      // satu-satunya celah yang bisa diisi 的
      const bisa = u.map((y, i) => i).filter(i => i > 0 && u[i].p && u[i - 1].p && (nomina(u[i]) || sifat(u[i].h)) && !/^(是|有|在|和|不|没有|叫|这|那|很)$/.test(u[i - 1].h) && !ANGKA.test(u[i - 1].h) && (nomina(u[i - 1]) || sifat(u[i - 1].h) || verba(u[i - 1].h) || /^[了过着]$/.test(u[i - 1].h)));
      return bisa.length === 1 && bisa[0] === j && (ganti(h(a)) || (sifat(h(a)) && /^(很|非常|最|特别|太|真)$/.test(h(t[j - 2])))) ? { terima: [j], wajib: true } : null;
    }
    case 'zai': {
      if (adaWaktu || w.includes('正在') || bantu) return null;
      if (verba(h(b))) return kerjaN === 1 ? satu : null;                       // sedang …: 妈妈 在 做饭
      if (/^(这里|那里|哪里|这儿|那儿|哪儿)$/.test(h(b))) return ganti(h(a)) || nomina(a) ? { terima: [j], wajib: true } : null;
      return /^(住|坐|站|放|躺|留)$/.test(h(a)) && nomina(b) ? { terima: [j], wajib: true } : null;
    }
    case 'le': {
      if (kerjaN > 1 || w.includes('是') || w.includes('在') || adaWaktu && kerjaN === 0) return null;
      const ujung = !h(b) || UJUNG.has(h(b)), penuh = t.filter(y => y.p);
      const lain = pindahLe(penuh, kataHanzi)[0];
      if (lain) {
        // tanda baca hanya ada di ujung, jadi nomor celahnya sama
        const g = lain.findIndex(y => y.h === '了');
        return { terima: [j, g], wajib: false };
      }
      return ujung && (sifat(h(a)) || verba(h(a))) && !bantu ? satu : null;
    }
    case 'guo': case 'zhe': return kerjaN === 1 && !w.some(y => /^(想|要|打算|准备|可以|能|会|应该)$/.test(y)) ? satu : null;
    case 'di': return kerjaN === 1 && (sifat(h(a)) || /^kata keterangan/.test(kataHanzi(h(a))?.k ?? '')) && verba(h(b)) ? satu : null;
    case 'ba': return !adaWaktu && kerjaN === 1 && (/^(这|那|我|你|他|她)/.test(h(b)) || (!ganti(h(a)) && !nomina(a))) && !!h(a) ? { terima: [j], wajib: true } : null;
    case '也': case '都': return !adaWaktu && !bantu && !w.includes('在') && kerjaN <= 1 && !w.some(y => y !== '很' && /^kata keterangan/.test(kataHanzi(y)?.k ?? '')) && (ganti(h(a)) || nomina(a)) ? satu : null;
  }
  return null;
}

/** Kata di posisi j boleh dibuang? Kembalikan kategori dan pengecoh yang pasti salah di celah itu. */
function periksa(t: Token[], j: number): { kat: string; salah: string[] } | null {
  const { h, p } = t[j], a = t[j - 1], b = t[j + 1];
  if (!p) return null;
  const ha = a?.h ?? '', hb = b?.p ? b.h : '';
  /* sesudah kata kerja, 本/把 hanya pasti salah kalau tidak ada kata lagi (买本书, 拿把球拍 itu sah) */
  const aspek = () => ['被', '地', ...(hb ? [] : ['本', '把']), ...(t.some(x => x.h === '？') ? [] : ['吗'])];
  const angka = ANGKA.test(ha), tunjuk = TUNJUK.test(ha) || ha === '半';
  if (PENGGOLONG.includes(h) && (angka || tunjuk)) {
    if (t[j - 2]?.h === '第' || !(benda(hb) || (angka && kelas(hb, 'kata sifat'))) || WAKTU.test(hb) || /^[儿子]/.test(hb) || ANGKA.test(hb)) return null;
    // 好 几 次 外国: 次 menghitung kejadian, bukan benda sesudahnya
    if (/^(次|遍)$/.test(h) && !/^(机会|会议|比赛|考试|活动|旅行|经历)$/.test(hb)) return null;
    const lain = h === '本' ? ['条', '位', '杯'] : h === '杯' ? ['本', '条', '位'] : [!BUKU.test(hb) && '本', !MINUM.test(hb) && '杯'].filter(Boolean) as string[];
    return { kat: 'mw', salah: [...acak(lain).slice(0, 1 + (Math.random() < .5 ? 1 : 0)), ...acak(['的', '了', '吗', '着'])] };
  }
  if (p !== PY[h]) return null;
  switch (h) {
    case '的': return !a?.p || !benda(hb) || DEKAT.test(hb) || /[似目]$/.test(ha) ? null : { kat: 'de', salah: ['得', '地', '吗', '被', '着'] };
    case '在': return hb ? { kat: 'zai', salah: ['吗', '个', '被', '地'] } : null;
    case '吗': return !hb && a?.p ? { kat: 'ma', salah: ['个', '被', '本', '地'] } : null;
    case '呢': return !hb && a?.p ? { kat: 'ne', salah: ['个', '被', '本', '地'] } : null;
    case '了': return a?.p ? { kat: 'le', salah: aspek() } : null;
    case '过': case '着': return kelas(ha, 'kata kerja') ? { kat: h === '过' ? 'guo' : 'zhe', salah: aspek() } : null;
    case '得': {
      if (!(kelas(ha, 'kata kerja') || kelas(ha, 'kata sifat')) || !hb) return null;
      /* 高兴地跳起来 dan 说的对 lazim dipakai: jangan jadikan pengecoh */
      return { kat: 'dei', salah: /^(很|太)$/.test(hb) ? ['的', '地', '吗', '被'] : ['吗', '被', '把', ...(ha === '说' || kelas(ha, 'kata sifat') ? [] : ['的', '地'])] };
    }
    // 高兴得笑了 juga sah: 得 hanya jadi pengecoh sesudah kata yang bukan sifat
    case '地': return a?.p && hb ? { kat: 'di', salah: [...(sifat(ha) ? [] : ['得']), '吗', '被', '把', '个'] } : null;
    case '把': return hb && !angka ? { kat: 'ba', salah: ['吗', '了', '着', '地'] } : null;
    case '被': return hb ? { kat: 'bei', salah: ['吗', '着', '过', '地'] } : null;
    case '就': case '也': case '都': case '才': case '却': return hb ? { kat: h, salah: ['吗', '着', '地'] } : null;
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
  // 眼镜 memakai 副; kalimat korpus dengan 个 jangan diajarkan
  if (t.some((x, i) => x.h === '眼镜' && t[i - 1]?.h === '个')) return false;
  const n = t.filter(x => x.p).length;
  return n >= 4 && n <= 12 && !t.some(x => /[“”"「」、]/.test(x.h)) && s.a.length < 90;
};

/** Tanpa kata itu kalimatnya pasti terasa rusak. 他个子很高, 五人, 这是我书 masih dipakai orang, jadi tidak ditanyakan dengan pilihan "Sudah lengkap". */
const boleh = (t: Token[], j: number, kat: string) => (kat === 'mw' ? t[j + 1]?.h !== '人' : kat === 'dei' || (kat === 'de' && !ganti(h(t[j - 1]))));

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
      const unit = t.filter((_, i) => i !== j), tmp = tempatnya(t, j, c.kat);
      // kalau tanpa kata itu kalimatnya memang rusak, kata lain di celah lain tidak menolong: cukup pengecoh celahnya
      const salah = tmp ? (tmp.wajib ? c.salah : acak(UMUM.filter(y => y !== x.h && mustahil(y, unit)))) : [];
      taruh({ s, unit, target: j, jawab: x.h, py: x.p, ...c, cari: tmp && salah.length >= 2 ? { terima: tmp.terima, salah, ragu: tmp.wajib && boleh(t, j, c.kat) } : null });
    });
    /* sudah lengkap: hanya kalimat berita dengan kata kerja 是/有 atau tanpa kata kerja */
    const rapi = t[t.length - 1].h === '。' && t.every(x => !x.p || (!!kataHanzi(x.h) || ANGKA.test(x.h)) && (x.h === '是' || x.h === '有' || !kelas(x.h, 'kata kerja')));
    if (rapi && t.some(x => x.h === '的' || x.h === '很' || ANGKA.test(x.h))) {
      const salah = UMUM.filter(y => mustahil(y, t));
      if (salah.length >= 3) taruh({ s, unit: t, target: -1, jawab: '', py: '', kat: 'utuh', salah, cari: null });
    }
  }
  return m;
}

const jadi = ({ salah, cari, ...c }: Calon, mode: Mode): Butir => {
  const lain = [...new Set(mode === 'tandai' || !cari ? salah : cari.salah)].filter(x => x !== c.jawab).slice(0, c.jawab ? 3 : 8);
  const pilih = c.jawab ? [c.jawab, ...lain] : acak(lain).slice(0, 4);
  return { ...c, mode: c.jawab ? mode : 'ragu', terima: mode === 'tandai' || !cari ? [c.target] : cari.terima, pilih: acak(pilih).map(x => ({ h: x, p: x === c.jawab ? c.py : PY[x] ?? kataHanzi(x)?.p ?? '' })) };
};

/** Satu putaran: n soal, 1 atau 2 sudah lengkap, kira-kira separuh menanyakan letaknya juga. Kategori diundi menurut bobot level; soal pertama mudah. */
export function susunPutaran(kalimat: readonly Kalimat[], lingkup: Level | 0, n = 10): Butir[] {
  const m = calon(kalimat), bobot = BOBOT[tingkat(lingkup)], dipakai = new Set<string>(), jumlah: Record<string, number> = {};
  const ambil = (kat: string, syarat: (c: Calon) => boolean = () => true) => {
    const c = acak(m.get(kat) ?? []).find(x => !dipakai.has(x.s.i) && syarat(x));
    if (c) { dipakai.add(c.s.i); jumlah[kat] = (jumlah[kat] ?? 0) + 1; }
    return c;
  };
  const undi = (syarat?: (c: Calon) => boolean) => {
    for (let coba = 0; coba < 60; coba++) {
      const k = Object.keys(bobot).filter(x => m.has(x) && (jumlah[x] ?? 0) < (x === 'mw' ? 4 : 2 + Math.floor(coba / 15)));
      if (!k.length) continue;
      let q = Math.random() * k.reduce((a, x) => a + bobot[x], 0);
      const c = ambil(k.find(x => (q -= bobot[x]) <= 0) ?? k[0], syarat);
      if (c) return c;
    }
  };
  const o: Butir[] = [], taruh = (c: Calon | undefined, mode: Mode) => { if (c) o.push(jadi(c, mode)); };
  const awal = ambil('mw', c => !!c.cari?.ragu) ?? ambil('mw') ?? ambil('de');
  const utuh = Math.random() < .35 ? 1 : 2;
  for (let i = 0; i < utuh; i++) taruh(ambil('utuh'), 'ragu');
  for (let i = 0; i < 2; i++) taruh(undi(c => !!c.cari?.ragu), 'ragu');       // supaya "Sudah lengkap" bukan jawaban yang bisa ditebak dari tombolnya
  for (let i = 0; i < 3; i++) taruh(undi(c => !!c.cari), 'cari');
  while (o.length < n - (awal ? 1 : 0)) { const c = undi(); if (!c) break; taruh(c, 'tandai'); }
  return [...(awal ? [jadi(awal, awal.cari ? 'cari' : 'tandai')] : []), ...acak(o)].slice(0, n);
}
