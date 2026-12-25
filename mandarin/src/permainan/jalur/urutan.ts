/* Jalur: urutan lain yang juga sah untuk satu kalimat.
   Kalimat dikupas jadi: keterangan di depan, subjek, keterangan sesudahnya, kata bantu, sisanya. Lalu dicoba pindahan yang memang lazim
   dalam bahasa Mandarin (waktu, tempat, topik, 了, 是). Kalau pengupasannya ragu, tidak ada yang dipindah: lebih baik menolak daripada mengajarkan yang salah,
   dan pemain masih punya tombol "Jawabanku juga benar". Murni tanpa DOM; baca hasilnya dengan mandarin/tes/permainan-soal.mjs. */
import type { Kata, Token } from '../../inti/tipe';

export type Kamus = (h: string) => Kata | undefined;
export const set = (s: string) => new Set(s.split(' '));

/* ── Golongan kata ── */
export const WAKTU = set('今天 工作日 明天 昨天 后天 前天 现在 早上 早晨 上午 中午 下午 晚上 夜里 半夜 每天 天天 今年 明年 去年 前年 每年 周末 上周 下周 本周 上个月 下个月 这个月 刚才 今晚 明早 昨晚 星期一 星期二 星期三 星期四 星期五 星期六 星期天 星期日 周一 周二 周三 周四 周五 周六 周日 几点 什么时候 春天 夏天 秋天 冬天 春节 当时 这时 平时 平常 最近 目前 从前 以前 以后 后来 今后 将来 近来 从此 至今 从小');
/** keterangan yang boleh di depan atau di belakang subjek */
export const LUWES = set('也许 大概 可能 其实 原来 突然 忽然 有时 有时候 通常 本来 难道 到底 究竟 终于 当然 恐怕 似乎 好像 果然 幸好 毕竟 至少 偶尔 刚刚 很快 一会儿 看来 显然 为什么 首先 最后 不久');
const BANTU = set('想 要 打算 准备 可以 能 能够 会 得 应该 该 必须 愿意 希望');
const KETERANGAN = set('也 都 还 就 再 才 已经 正在 不 没 没有 别 很 非常 太 真 只 又 先 一起 常 常常 经常 一直 总是 仍然 渐渐 慢慢 亲自 从来 从不 从没 早就 看起来 看上去 几乎 共同 特意');
export const TANYA = set('吗 吧 呢');
/** partikel yang selalu di ujung kalimat */
export const UJUNG = set('吗 吧 呢 啊 呀');
export const TUNJUK = set('这 那 哪 这个 那个 这些 那些 几 一 两 三 每');
export const PEMBILANG = /^[几一二三四五六七八九十两半百千万]+$/;
export const PENGGOLONG = '个只张条杯本件位家口块次辆双间层封瓶份座支台场首部篇棵朵颗顶匹头项节把种门架幅群段句遍顿套笔碗盘片栋扇';
const LOKAL = set('上 里 中 下 外 旁边 后边 前边 里边 外边 上边 下边 里面 外面 上面 下面 前面 后面 附近 对面 中间 之间 内 以内');
const TEMPAT = set('这里 那里 哪里 这儿 那儿 哪儿 国外 国内');
/** kata kerja yang tempatnya boleh sesudah maupun sebelum: 住在北京 / 在北京住 */
const DIAM = set('住 出生 生活 坐 站 躺 停');
/** 觉得, 知道, …: sesudahnya kalimat utuh yang punya susunan sendiri */
const PIKIR = set('觉得 知道 听说 认为 相信 以为 发现 记得 担心 说 怕 判断 看到 看见');
const GANTI = /^(我|你|您|他|她|它|咱)们?$|^(大家|自己|谁|人们|咱们)$/;
const KERABAT = set('爸爸 妈妈 哥哥 姐姐 弟弟 妹妹 爷爷 奶奶 父亲 母亲');
const kelas = (h: string, k: Kamus) => k(h)?.k ?? '';

const HARI = /^(礼拜|星期|周)[一二三四五六日天]$/;
export const waktu = (w: string[], i: number): boolean =>
  WAKTU.has(w[i]) || HARI.test(w[i]) || /^[几一二三四五六七八九十两]+点(钟|半)?$/.test(w[i])
  || (w[i] === '点' && i > 0 && PEMBILANG.test(w[i - 1])) || (PEMBILANG.test(w[i]) && w[i + 1] === '点');
export const kerja = (h: string, k: Kamus) => /^kata kerja/.test(kelas(h, k)) || (!k(h) && /^[^不没很太].?(到|完|见|住|在|给|成|走|出|好|错|懂|开|掉|过)$/.test(h));
const sifat = (h: string, k: Kamus) => /^kata sifat/.test(kelas(h, k));
/** nama orang dan tempat ditulis dengan huruf besar di pinyinnya */
const nama = (t: Token) => /^\p{Lu}/u.test(t.p);
const BUKAN_BENDA = set('把 被 这样 那样 这么 那么 怎样 怎么样 怎么');
export const benda = (t: Token, k: Kamus) => {
  const c = kelas(t.h, k);
  if (BUKAN_BENDA.has(t.h) || KETERANGAN.has(t.h) || BANTU.has(t.h)) return false;
  return /^(kata benda|kata ganti|bilangan|kata bantu bilangan)/.test(c) || t.h === '的' || TUNJUK.has(t.h) || PEMBILANG.test(t.h) || (!c && nama(t)) || TEMPAT.has(t.h) || /们$/.test(t.h)
    || (!c && !kerja(t.h, k) && /^[\u4e00-\u9fff]{2,}$/.test(t.h) && !/[不没很太了着过得地]/.test(t.h)
      && (!/^kata kerja/.test(kelas(t.h[0], k)) || /^(来信|学时)$/.test(t.h)));     // 刷牙, 下雨: tidak pasti benda, jadi tidak dianggap subjek
};

/* ── Mengupas kalimat ── */
type Jenis = 'waktu' | 'luwes' | 'tempat' | 'klausa';
interface Satuan { j: Jenis; t: Token[]; pecah?: number }     // pecah: 今天|下午 boleh dipisah subjek
const h = (t: Token | undefined) => t?.h ?? '';
const PREP = set('从 到 在 比 离 等 过 当 是 像');

/** Panjang keterangan waktu yang mulai di i (0 = bukan). `sela` = batas potongan pertamanya. */
function panjangWaktu(t: Token[], i: number): { n: number; sela: number } {
  let a = i, sela = 0;
  for (;;) {
    const x = h(t[a]), y = h(t[a + 1]), z = h(t[a + 2]);
    let n = 0;
    if (x === '什么' && y === '时候') n = 2;
    else if (WAKTU.has(x) || HARI.test(x) || (/^(早饭|午饭|晚饭)$/.test(x) && (y === '吃' || GANTI.test(y)))) n = 1;
    else if (/^[这那]$/.test(x) && y === '时候') n = 2;
    else if (/^[几一二三四五六七八九十两]+点(钟|半)?$/.test(x)) n = 1;
    else if (PEMBILANG.test(x) && y === '点') n = PEMBILANG.test(z) ? (h(t[a + 3]) === '分' ? 4 : 3) : 2;
    else if (PEMBILANG.test(x) && y === '月') n = PEMBILANG.test(z) && /^[号日]$/.test(h(t[a + 3])) ? 4 : 2;
    else if (/^[每这那上下]$/.test(x) && /^(天|月|年|周|星期|晚|晚上)$/.test(y)) n = 2;
    else if (/^[每这那上下]$/.test(x) && y === '个' && /^(月|星期|周末|时候|晚上)$/.test(z)) n = 3;
    else if (PEMBILANG.test(x) && /^(天|年|周)$/.test(y) && /^(后|前|以后|以前|之后|之前)$/.test(z)) n = 3;
    else if (x === '月' && y === '末') n = 2;
    if (!n) break;
    a += n; if (!sela) sela = a - i;
  }
  if (a === i || h(t[a]) === '的' || (i > 0 && PREP.has(h(t[i - 1])))) return { n: 0, sela: 0 };
  return { n: a - i, sela: sela < a - i ? sela : 0 };
}
/** 在 + tempat, bila sesudahnya masih ada kata kerja. */
function panjangTempat(t: Token[], i: number, k: Kamus): number {
  if (h(t[i]) !== '在') return 0;
  let j = i + 1;
  while (j < t.length && (benda(t[j], k) || LOKAL.has(h(t[j])) || (sifat(h(t[j]), k) && h(t[j + 1]) === '的'))) {
    j++;
    if ((LOKAL.has(h(t[j - 1])) || TEMPAT.has(h(t[j - 1]))) && h(t[j]) !== '的' && !LOKAL.has(h(t[j]))) break;
  }
  // 在 学校 学习: kata terakhir yang juga kata kerja adalah perbuatannya
  if (j === t.length && j - i > 2 && !LOKAL.has(h(t[j - 1])) && /kata kerja/.test(kelas(h(t[j - 1]), k))) j--;
  const nx = h(t[j]);
  if (j === i + 1 || j >= t.length || UJUNG.has(nx) || nx === '了' || nx === '的') return 0;
  return kerja(nx, k) || KETERANGAN.has(nx) || /kata kerja/.test(kelas(nx, k)) || sifat(nx, k) || nx === '给' || nx === '跟' ? j - i : 0;
}
/** 长大 后, 年轻 的 时候: anak kalimat tanpa subjek sendiri. */
function panjangKlausa(t: Token[], i: number, k: Kamus): number {
  if (!(kerja(h(t[i]), k) || sifat(h(t[i]), k)) || BANTU.has(h(t[i]))) return 0;
  for (let j = i + 1; j < t.length && j <= i + 4; j++) {
    if (GANTI.test(h(t[j]))) return 0;
    if (/^(后|时|以后|之后|以前|之前)$/.test(h(t[j]))) return j + 1 - i;
    if (h(t[j]) === '的' && h(t[j + 1]) === '时候') return j + 2 - i;
  }
  return 0;
}
function satuan(t: Token[], i: number, k: Kamus): Satuan | null {
  const w = panjangWaktu(t, i);
  if (w.n) return { j: 'waktu', t: t.slice(i, i + w.n), pecah: w.sela };
  const x = h(t[i]), y = h(t[i + 1]);
  if ((LUWES.has(x) && y !== '的' && y !== '是' && !(x === '最后' && PEMBILANG.test(y))) || (x === '怎么' && /^(不|没|没有|还|会)$/.test(y))) return { j: 'luwes', t: [t[i]] };
  const p = panjangTempat(t, i, k);
  if (p) return { j: 'tempat', t: t.slice(i, i + p) };
  const c = panjangKlausa(t, i, k);
  return c ? { j: 'klausa', t: t.slice(i, i + c) } : null;
}
/** Panjang kelompok benda mulai di i: 我 的 朋友, 这 本 书, 山 里 的 水. */
function panjangBenda(t: Token[], i: number, k: Kamus): number {
  let j = i;
  while (j < t.length) {
    const x = t[j], lalu = h(t[j - 1]);
    if (BANTU.has(x.h) || (LUWES.has(x.h) && x.h !== '最后') || (j > i && panjangWaktu(t, j).n)) break;
    if (j > i && GANTI.test(x.h) && x.h !== '自己' && lalu !== '的') break;          // 影片 | 我
    if (benda(x, k) || LOKAL.has(x.h) || (/^(很|最|非常)$/.test(x.h) && sifat(h(t[j + 1]), k) && h(t[j + 2]) === '的') || (sifat(x.h, k) && (h(t[j + 1]) === '的' || (j > i && /^kata benda/.test(kelas(h(t[j + 1]), k)) && PENGGOLONG.includes(lalu)))) || (PENGGOLONG.includes(x.h) && (TUNJUK.has(lalu) || PEMBILANG.test(lalu)))) { j++; continue; }
    break;
  }
  return j - i;
}

interface Kupas { depan: Satuan[]; S: Token[]; tengah: Satuan[]; bantu: Token[]; susul: Satuan[]; sisa: Token[] }
function kupas(t: Token[], k: Kamus): Kupas | null {
  const ambil = (dari: number, boleh: (s: Satuan) => boolean = () => true): [Satuan[], number] => {
    const o: Satuan[] = []; let i = dari;
    for (let s = satuan(t, i, k); s && boleh(s); s = satuan(t, i, k)) { o.push(s); i += s.t.length; }
    return [o, i];
  };
  const [depan, a] = ambil(0);
  const n = panjangBenda(t, a, k);
  if (!n) return null;
  const S = t.slice(a, a + n);
  if (h(S[n - 1]) === '的') return null;      // 这里 的 | 春天, 他 的 | 突然 离职: kata sesudahnya bagian dari bendanya, bukan keterangan
  if (/^[早午晚]餐$/.test(h(S[n - 1])) || PEMBILANG.test(h(S[n - 1])) || (n > 1 && PENGGOLONG.includes(h(S[n - 1])) && !/^(个|家)$/.test(h(S[n - 1])))) return null;
  const [tengah, b] = ambil(a + n);
  let c = b; while (BANTU.has(h(t[c]))) c++;
  // 要 sebagai "ingin (benda)" bukan kata bantu: harus diikuti perbuatan
  const bantu = t.slice(b, c), [susul, d] = bantu.length ? ambil(c, s => s.j === 'waktu') : [[], c];
  const nx = t[d];
  if (!nx || UJUNG.has(nx.h) || /^[的了着过得]$/.test(nx.h) || LOKAL.has(S[0].h)) return null;
  if (tengah.some(s => s.j === 'klausa') && (S.length > 1 || GANTI.test(nx.h))) return null;
  if (bantu.length && !(kerja(nx.h, k) || nx.h === '在' || nx.h === '给' || nx.h === '把' || nx.h === '跟')) return depan.length || tengah.length ? { depan, S, tengah, bantu: [], susul: [], sisa: t.slice(b) } : null;
  return { depan, S, tengah, bantu, susul, sisa: t.slice(d) };
}

/* ── Pindahan ── */
type Urut = Token[];
const lurus = (s: Satuan[]) => s.flatMap(x => x.t);

/** Waktu, tempat, dan keterangan luwes: di depan subjek, sesudahnya, atau (waktu saja) sesudah kata bantu. */
function pindahKeterangan(t: Urut, k: Kamus): Urut[] {
  const u = kupas(t, k); if (!u) return [];
  const semua = [...u.depan, ...u.tengah, ...u.susul]; if (!semua.length || semua.length > 4) return [];
  // 这个 价格, 考试: tanpa pelaku yang jelas, waktu di depan sering menerangkan bendanya
  const o: Urut[] = [];
  const coba = (F: Satuan[], T: Satuan[], M: Satuan[]) => {
    const urut = (s: Satuan[]) => [...s].sort((a, b) => +(a.j === 'tempat') - +(b.j === 'tempat'));   // tempat paling dekat dengan kata kerja
    const waktuT = [...T, ...M].some(x => x.j === 'waktu'), tempatF = F.some(x => x.j === 'tempat');
    // 在 医院 我 工作 terlalu gundul; 在 街上 我 遇到 他 lazim
    if (tempatF && (waktuT || (u.sisa.length < 2 && !u.depan.some(x => x.j === 'tempat')) || F.some(x => x.j === 'tempat' && x.t.some(y => /^(哪|什么)/.test(y.h))))) return;
    o.push([...lurus(urut(F)), ...u.S, ...lurus(urut(T)), ...u.bantu, ...lurus(M), ...u.sisa]);
  };
  const orang = GANTI.test(h(u.S[u.S.length - 1])) || KERABAT.has(h(u.S[u.S.length - 1])), tanya = u.S.some(x => /^(谁|什么|哪)/.test(x.h));
  const bagi = (i: number, F: Satuan[], T: Satuan[], M: Satuan[]): void => {
    if (i === semua.length) { coba(F, T, M); return; }
    const s = semua[i];
    // 今天 mendahului 早上: waktu yang lebih besar tidak pernah tertinggal di belakang
    const lampau = s.j === 'waktu' && [...T, ...M].some(x => x.j === 'waktu');
    if (!lampau && (!(tanya && s.j === 'luwes') || u.depan.includes(s))) bagi(i + 1, [...F, s], T, M);
    if (!(s.j === 'klausa' && !orang) && !(s.j === 'waktu' && M.some(x => x.j === 'waktu'))) bagi(i + 1, F, [...T, s], M);
    if (s.j === 'waktu' && u.bantu.length && !u.bantu.some(x => x.h === '希望')) bagi(i + 1, F, T, [...M, s]);
    if (s.j === 'waktu' && s.pecah && !lampau) bagi(i + 1, [...F, { ...s, t: s.t.slice(0, s.pecah) }], [{ ...s, t: s.t.slice(s.pecah) }, ...T], M);
  };
  bagi(0, [], [], []);
  // 可能 明天 他 来 / 明天 可能 他 来: dua keterangan bertetangga boleh bertukar
  for (const x of o.slice()) {
    for (let i = 0; i + 1 < x.length; i++) if (LUWES.has(x[i].h) && i + 1 < x.length) { const n = panjangWaktu(x, i + 1).n; if (n) o.push([...x.slice(0, i), ...x.slice(i + 1, i + 1 + n), x[i], ...x.slice(i + 1 + n)]); }
  }
  return o;
}

/** Letak kata kerja utama tunggal dan ekornya; null bila kalimatnya bertingkat. */
function inti(t: Urut, k: Kamus) {
  const u = kupas([...t], k) ?? null;
  const awal = u ? t.length - u.sisa.length : panjangBenda(t, 0, k);
  if (!awal) return null;
  let v = awal; while (v < t.length && !(kerja(t[v].h, k) && !BANTU.has(t[v].h) && t[v].h !== '没有')) v++;
  if (v >= t.length || t.slice(awal, v).some(x => /^(在|把|被|给|比|跟|用|对|从|让|请)$/.test(x.h))) return null;
  let akhir = t.length; while (akhir > v + 1 && UJUNG.has(t[akhir - 1].h)) akhir--;
  let e = v + 1; while (e < akhir && (/^(过|着)$/.test(t[e].h) || /^(完|到|见|好|懂|上|下|出来|起来)$/.test(t[e].h))) e++;
  return { awal, v, e, akhir, u };
}
const STATIS = set('是 有 在 叫 姓 像 属于 等于 成为 没有');

/** 我 找到 了 书包 ↔ 我 找到 书包 了 (hanya bila bendanya tanpa jumlah). */
export function pindahLe(t: Urut, k: Kamus): Urut[] {
  const m = inti(t, k); if (!m || m.u?.bantu.length) return [];
  // 我们 去 看 电影 了 ↔ 我们 去 看 了 电影
  if (/^[去来]$/.test(t[m.v].h) && m.e === m.v + 1 && kerja(h(t[m.v + 1]), k) && !BANTU.has(h(t[m.v + 1]))) { m.v++; m.e = m.v + 1; while (/^(完|到|见|好)$/.test(h(t[m.e]))) m.e++; }
  if (STATIS.has(t[m.v].h) || /^(体现|反映|表明|显示|充满|达成|引起|造成|导致)$/.test(t[m.v].h) || t.filter(x => x.h === '了').length !== 1) return [];
  const { v, e, akhir, awal } = m;
  if (t.slice(awal, v).some(x => BANTU.has(x.h) || /^(不|没|没有|别|太|很)$/.test(x.h))) return [];
  const jumlah = (o: Urut) => !o.length || PENGGOLONG.includes(o[0].h) || o.some(x => PEMBILANG.test(x.h) || /^[一两几三四五]/.test(x.h) || /^(很多|多|多久|这么|那么)$/.test(x.h)) || !o.every(x => benda(x, k) && !waktu([x.h], 0)) || panjangBenda(o, 0, k) !== o.length;
  if (h(t[e]) === '了') { const o = t.slice(e + 1, akhir); return jumlah(o) ? [] : [[...t.slice(0, e), ...o, t[e], ...t.slice(akhir)]]; }
  if (h(t[akhir - 1]) === '了' && !t.slice(awal, v).some(x => /^(快|快要|就|就要|又|再|早就)$/.test(x.h))) { const o = t.slice(e, akhir - 1); return jumlah(o) ? [] : [[...t.slice(0, e), t[akhir - 1], ...o, ...t.slice(akhir)]]; }
  return [];
}
/** Benda yang sudah jelas: 这 本 书, 我 的 书, 昨天 的 新闻. */
const tentu = (o: Urut) => o.length > 1 && !PENGGOLONG.includes(h(o[o.length - 1])) && !TEMPAT.has(o[0].h) && !GANTI.test(h(o[o.length - 1])) && h(o[o.length - 1]) !== '的' && (/^(这|那)/.test(o[0].h) || (o.some(x => x.h === '的') && !o.some(x => PEMBILANG.test(x.h)) && (GANTI.test(o[0].h) || /天$/.test(o[0].h))));
const PENDEK = set('喜欢 认识 知道 懂 同意 反对 赞成 需要');

/** 我 看 过 这 本 书 ↔ 这 本 书 我 看 过 */
function topikDepan(t: Urut, k: Kamus): Urut[] {
  const m = inti(t, k); if (!m || !m.u || STATIS.has(t[m.v].h) || PIKIR.has(t[m.v].h) || (/^(写|放|挂|晒|摆|贴|种|装|存|停|坐|站|躺)$/.test(t[m.v].h) && h(t[m.v + 1]) === '着')) return [];      // 墙 上 挂 着 …: bendanya tidak dimajukan
  let { e } = m; const { akhir, awal, v, u } = m;
  if (h(t[e]) === '了') e++;
  const ekor = h(t[akhir - 1]) === '了' && e < akhir - 1 ? akhir - 1 : akhir, o = t.slice(e, ekor);
  if (!tentu(o) || panjangBenda(o, 0, k) !== o.length || u.depan.some(x => x.j === 'klausa') || /^[这那]/.test(u.S[0].h)) return [];
  const badan = [...t.slice(awal, e), ...t.slice(ekor)];
  if (e - v < 2 && ekor === akhir && v === awal && !u.bantu.length && !PENDEK.has(t[v].h)) return [];     // 这个 我 看: belum selesai
  const S = u.S, D = lurus(u.depan), T = lurus(u.tengah), B = [...u.bantu, ...lurus(u.susul)];
  const pelaku = GANTI.test(S[S.length - 1].h) || S.some(x => GANTI.test(x.h));
  const hasil = [[...o, ...D, ...S, ...T, ...B, ...badan]];
  if (D.length) hasil.push([...D, ...o, ...S, ...T, ...B, ...badan]);
  if (pelaku && !GANTI.test(o[0].h) && u.S[0].h !== '谁' && (e - v > 1 || v > awal || u.bantu.length || ekor < akhir)) hasil.push([...D, ...S, ...T, ...o, ...B, ...badan]);
  return hasil;
}
/** 这 个 钱 我 不 能 收 → 我 不 能 收 这 个 钱 */
function topikPulang(t: Urut, k: Kamus): Urut[] {
  if (panjangWaktu(t, 0).n) return [];
  const n = panjangBenda(t, 0, k), o = t.slice(0, n);
  if (!n || !tentu(o) || !GANTI.test(h(t[n]))) return [];
  const sisa = t.slice(n), m = inti(sisa, k);
  if (!m || sisa.some(x => x.h === '都') || STATIS.has(sisa[m.v].h)) return [];
  let e = m.e; if (h(sisa[e]) === '了' && e + 1 <= m.akhir) e++;
  if (e !== m.akhir) return [];
  const hasil = [[...sisa.slice(0, e), ...o, ...sisa.slice(e)]];
  if (h(sisa[e - 1]) === '了') hasil.push([...sisa.slice(0, e - 1), ...o, sisa[e - 1], ...sisa.slice(e)]);
  if (m.u && !GANTI.test(o[0].h) && sisa[0].h !== '谁' && (m.e - m.v > 1 || m.v > m.awal || m.u.bantu.length)) { const a = m.u.S.length; hasil.push([...sisa.slice(0, a), ...o, ...sisa.slice(a)]); }
  return hasil;
}
/** 他 住 在 这里 ↔ 他 在 这里 住 */
function tempatDiam(t: Urut, k: Kamus): Urut[] {
  let akhir = t.length; while (akhir && UJUNG.has(t[akhir - 1].h)) akhir--;
  const v = t.findIndex(x => DIAM.has(x.h)); if (v < 0) return [];
  if (h(t[v + 1]) === '在') { const o = t.slice(v + 2, akhir); return o.length && o.every(x => benda(x, k) || LOKAL.has(x.h) || sifat(x.h, k)) && !o.some(x => x.h === '的') ? [[...t.slice(0, v), ...t.slice(v + 1, akhir), t[v], ...t.slice(akhir)]] : []; }
  const z = t.findIndex(x => x.h === '在');
  if (z > 0 && z < v && v === akhir - 1 && v - z > 1 && t.slice(z + 1, v).every(x => benda(x, k) || LOKAL.has(x.h))) return [[...t.slice(0, z), t[v], ...t.slice(z, v), ...t.slice(akhir)]];
  return [];
}
/** 他 是 我 的 老师 ↔ 我 的 老师 是 他 */
function tukarShi(t: Urut, k: Kamus): Urut[] {
  let akhir = t.length; while (akhir && UJUNG.has(t[akhir - 1].h)) akhir--;
  const z = t.findIndex(x => x.h === '是'); if (z < 1 || t.filter(x => x.h === '是').length > 1) return [];
  const a = t.slice(0, z), b = t.slice(z + 1, akhir);
  if (!b.length || /^(这|那|哪里|哪儿)$/.test(a[a.length - 1].h) || a.some(x => KETERANGAN.has(x.h) || LUWES.has(x.h)) || b.some(x => x.h === '一' || x.h === '了') || /^(的|什么|多少|几)$/.test(b[b.length - 1].h)) return [];
  const utuh = (o: Urut) => panjangBenda(o, 0, k) === o.length || (o.length === 1 && WAKTU.has(o[0].h));
  const milik = b.length > 2 && h(b[b.length - 1]) !== '的' && (GANTI.test(b[0].h) || /^(这|那)/.test(b[0].h)) && b.some(x => x.h === '的');
  const balik = a.length > 2 && a.some(x => x.h === '的') && h(a[a.length - 1]) !== '的' && (GANTI.test(a[0].h) || /^(这|那)/.test(a[0].h)) && b.length <= 2;
  return utuh(a) && utuh(b) && (milik || balik) ? [[...b, t[z], ...a, ...t.slice(akhir)]] : [];
}
/** Potongan kecil yang boleh bertukar tempat dengan tetangganya. */
function tukarKecil(t: Urut, k: Kamus): Urut[] {
  const o: Urut[] = [], tukar = (a: number, b: number, c: number) => o.push([...t.slice(0, a), ...t.slice(b, c), ...t.slice(a, b), ...t.slice(c)]);
  for (let i = 0; i < t.length; i++) {
    const x = h(t[i]), y = h(t[i + 1]), z = h(t[i + 2]);
    // 请 你 … ↔ 你 请 …
    if (i === 0 && x === '请' && /^[你您]$/.test(y) || i === 0 && /^[你您]$/.test(x) && y === '请') tukar(0, 1, 2);
    // 我 的 一些 朋友 ↔ 一些 我 的 朋友
    if (GANTI.test(x) && y === '的') { const n = /^(一些|所有)$/.test(z) ? 1 : /^[一几两三]$/.test(z) && PENGGOLONG.includes(h(t[i + 3]) || '-') ? 2 : 0; if (n && /^kata benda/.test(kelas(h(t[i + 2 + n]), k))) tukar(i, i + 2, i + 2 + n); }
    // 那 件 紫色 的 上衣 ↔ 紫色 的 那 件 上衣
    if (/^[这那]$/.test(x) && PENGGOLONG.includes(y || '-') && y !== '个' && t[i + 2] && (sifat(t[i + 2].h, k) || /色$/.test(t[i + 2].h)) && h(t[i + 3]) === '的' && t[i + 4] && benda(t[i + 4], k)) tukar(i, i + 2, i + 4);
    // 和 di antara dua benda setara
    if (/^(和|与|或|或者|还是)$/.test(x) && i > 0 && t[i + 1]) {
      const n = setara(t, i, k); if (n) o.push([...t.slice(0, i - n), ...t.slice(i + 1, i + 1 + n), t[i], ...t.slice(i - n, i), ...t.slice(i + 1 + n)]);
    }
    if (KERABAT.has(x) && KERABAT.has(y)) tukar(i, i + 1, i + 2);
    // 一起 / 常常 dan 在 …
    const p = panjangTempat(t, i, k);
    if (p && /^(一起|常|常常|经常|一直|总是|一个人)$/.test(h(t[i + p])) && t[i + p + 1]) tukar(i, i + p, i + p + 1);
    if (/^(一起|常常|经常|一直|总是|一个人)$/.test(x)) { const q = panjangTempat(t, i + 1, k); if (q) tukar(i, i + 1, i + 1 + q); }
    if (x === '一' && y === '个' && z === '人') { const q = panjangTempat(t, i + 3, k); if (q) tukar(i, i + 3, i + 3 + q); }
    // 去 过 两 次 北京 ↔ 去 过 北京 两 次; benda biasa (一 次 大赛) tidak bisa
    if (/^[过了]$/.test(x) && PEMBILANG.test(y) && /^[次遍]$/.test(z) && t[i + 3] && (GANTI.test(t[i + 3].h) || KERABAT.has(t[i + 3].h) || TEMPAT.has(t[i + 3].h) || nama(t[i + 3])) && (i + 4 === t.length || UJUNG.has(h(t[i + 4])) || h(t[i + 4]) === '了')) tukar(i + 1, i + 3, i + 4);
    if (/^[过了]$/.test(x) && t[i + 1] && benda(t[i + 1], k) && !PEMBILANG.test(y) && PEMBILANG.test(z) && /^[次遍]$/.test(h(t[i + 3]))) tukar(i + 1, i + 2, i + 4);
    // … 一 个 娃娃 给 她 → 给 她 … 一 个 娃娃
    if (x === '给' && i > 2 && i === t.length - 2 && benda(t[i + 1], k)) { const m = inti(t, k); if (m && m.v === m.awal && /^(买|做|写|寄|送|带|发|画|讲|读|留)$/.test(t[m.v].h) && m.e < i && panjangBenda(t.slice(h(t[m.e]) === '了' ? m.e + 1 : m.e, i), 0, k) > 0) o.push([...t.slice(0, m.v), ...t.slice(i), ...t.slice(m.v, i)]); }
  }
  return o;
}
/** Jumlah token tiap sisi 和 bila kedua sisi sebangun; 0 bila tidak pasti. */
export function setara(t: Token[], i: number, k: Kamus): number {
  const golong = (a: number) => (PEMBILANG.test(h(t[a])) || TUNJUK.has(h(t[a]))) && PENGGOLONG.includes(h(t[a + 1]) || '-') && !!t[a + 2] && benda(t[a + 2], k);
  if (BANTU.has(h(t[i - 2]))) return 0;
  if (i >= 3 && golong(i - 3) && golong(i + 1)) return 3;
  const kiri = t[i - 1], kanan = t[i + 1];
  // 他 和 亲属 们; 王 先生 和 夫人; 推 着 轮椅 和 奶奶 散步 (和 = bersama)
  if (h(t[i + 2]) === '们' || (t[i - 2] && /^(先生|太太|小姐|女士|夫人|老师)$/.test(h(kiri)) && t[i - 2].h !== '的') || (t[i - 2] && nama(t[i - 2])) || (t[i + 2] && kerja(h(t[i + 2]), k) && t.slice(0, i - 1).some(x => kerja(x.h, k)))) return 0;
  const satu = (x: Token | undefined, tepi: Token | undefined, arah: -1 | 1) => !!x && benda(x, k) && !/kata kerja/.test(kelas(x.h, k)) && x.h !== '的' && !(arah < 0 && tepi && (tepi.h === '的' || PENGGOLONG.includes(tepi.h) || /^kata benda/.test(kelas(tepi.h, k)) || sifat(tepi.h, k))) && !(arah > 0 && tepi && (tepi.h === '的' || LOKAL.has(tepi.h) || /^kata benda/.test(kelas(tepi.h, k))));
  return satu(kiri, t[i - 2], -1) && satu(kanan, t[i + 2], 1) && !PEMBILANG.test(kanan!.h) && !TUNJUK.has(kanan!.h) ? 1 : 0;
}

/** 我 知道 | 他 明天 来: isi pikirannya punya susunan sendiri. */
function anak(t: Urut, k: Kamus): Urut[] {
  const v = t.findIndex(x => PIKIR.has(x.h)); if (v < 0 || v > 4 || t.length - v < 4) return [];
  const sisa = t.slice(v + 1); if (sisa[0].h === '了' || sisa[0].h === '过') return [];
  return pindahKeterangan(sisa, k).map(u => [...t.slice(0, v + 1), ...u]);
}

const PINDAHAN = [pindahKeterangan, pindahLe, topikDepan, topikPulang, tempatDiam, tukarShi, tukarKecil, anak];
/** Semua urutan yang dinilai benar; yang pertama = urutan kalimat aslinya, yang paling lazim. */
/** Pindahan yang sah tetapi memberi tekanan khusus: objeknya dimajukan. Selebihnya sama lazimnya. */
const BERTEKANAN: ((t: Urut, k: Kamus) => Urut[])[] = [topikDepan];
export interface Sah { u: string[]; lazim: boolean }
/** Semua urutan yang diterima. Yang pertama = kalimat aslinya. */
export function urutanSah(t: Token[], k: Kamus, maks = 24): Sah[] {
  const kunci = (u: Urut) => u.map(x => x.h).join('|');
  const hasil = new Map<string, { t: Urut; lazim: boolean }>([[kunci(t), { t, lazim: true }]]);
  // 请 你 …: ajakan sopan punya susunan tetap
  if (t[0]?.h === '请') return [{ u: t.map(x => x.h), lazim: true }];
  // dua langkah saja: pindahan yang menumpuk makin jauh dari kebiasaan
  let tepi: Urut[] = [t];
  for (let langkah = 0; langkah < 2; langkah++) {
    const baru: Urut[] = [];
    for (const u of tepi) for (const f of PINDAHAN) for (const v of f(u, k)) {
      if (v.length !== t.length || hasil.has(kunci(v)) || hasil.size >= maks) continue;
      hasil.set(kunci(v), { t: v, lazim: hasil.get(kunci(u))!.lazim && !BERTEKANAN.includes(f) }); baru.push(v);
    }
    tepi = baru;
  }
  return [...hasil.values()].map(x => ({ u: x.t.map(y => y.h), lazim: x.lazim }));
}
