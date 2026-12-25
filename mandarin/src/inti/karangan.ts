import type { Cerita, DataLevel, Kata, Level } from './tipe';
import { hanSaja } from './util';

/* Latihan karangan HSK 4 sampai 6. Tidak dinilai: komputer hanya memeriksa yang pasti (kata wajib, jumlah aksara, tanda baca), sisanya dicocokkan sendiri.
   Tiap tugas menumpang satu bacaan di level itu: kata wajibnya ada di sana, dan bacaannya menjadi contoh jawaban. Jadi tidak ada kalimat Mandarin yang dikarang untuk latihan ini.
   Bacaan ci9 (HSK 5, 85 aksara) tidak dipakai karena lebih pendek daripada karangan yang diminta. */
const TUGAS: readonly [cerita: string, situasi: string, kata: string][] = [
  ['cc2', 'Kenalkan panda kepada orang yang belum pernah melihatnya: rupanya, makanannya, dan kebiasaannya.', '大熊猫 世界 游客 可爱'],
  ['cc3', 'Ceritakan apa saja yang dilakukan sebuah keluarga saat Tahun Baru Imlek.', '节日 打扫 红包 亲戚 热闹'],
  ['cc6', 'Ceritakan musim di suatu tempat, dan musim mana yang paling kamu sukai.', '季节 天气 舒服 特别 散步'],
  ['ci1', 'Ceritakan satu perjalanan yang tidak bisa kamu lupakan.', '风景 美丽 热情 永远 忘记'],
  ['ci7', 'Tinggal di kota atau di desa? Bandingkan keduanya, lalu pilih.', '机会 交通 方便 压力 安静'],
  ['ci14', 'Ceritakan pengalamanmu belajar sesuatu yang baru, misalnya menyetir.', '经验 耐心 紧张 放松 打算'],
  ['cu3', 'Ceritakan pengalaman mencari kerja, dari melamar sampai diterima.', '毕业 面试 机会 紧张 终于'],
  ['cu10', 'Ceritakan pengalaman mencari tempat tinggal, dan alasanmu memilihnya.', '房租 厨房 电梯 决定 家具'],
  ['cu4', 'Ceritakan perjalanan naik kereta pada jam berangkat kerja yang penuh sesak.', '车厢 乘客 提醒 抱怨 座位'],
  ['cu5', 'Jelaskan tradisi sebuah hari raya dan arti di baliknya.', '传统 象征 风俗 重视 家庭'],
  ['cu6', 'Kenalkan satu bangunan bersejarah: untuk apa dibangun, dan bagaimana sekarang.', '建筑 最初 防止 连接 如今'],
  ['cu7', 'Jelaskan kebiasaan minum teh: jenisnya, caranya, dan artinya dalam pergaulan.', '种类 方式 讲究 态度 茶叶'],
  ['ca3', 'Gambarkan pagi di sebuah lingkungan: siapa saja yang ada dan apa yang mereka lakukan.', '早晨 窗户 之间 声音 彼此'],
  ['cv10', 'Jelaskan cara orang dulu membaca pergantian musim, dan gunanya sekarang.', '日历 农民 观察 记忆 准确'],
  ['cv11', 'Ceritakan seorang penyair atau tokoh yang kamu kagumi: hidupnya dan karyanya.', '据说 一生 心情 继续 似乎'],
  ['ca5', 'Ceritakan asal-usul sebuah hari raya, dan bagaimana orang merayakannya sekarang.', '传说 纪念 风俗 象征 至今'],
  ['ca6', 'Jelaskan mengapa Jalur Sutra penting, dan apa saja yang berpindah lewat jalur itu.', '古代 贸易 连接 商业 保存'],
  ['ca7', 'Jelaskan ujian kekaisaran di Tiongkok kuno dan pengaruhnya pada hidup orang.', '制度 官员 命运 现实 延续'],
  ['cv4', 'Kota berubah dan bangunan lama dibongkar. Ceritakan apa yang hilang dan apa yang tersisa.', '胡同 拆除 代替 消失 从前'],
  ['cv6', 'Gambarkan sebuah tempat bersejarah dan perasaanmu saat berada di sana.', '建筑 代表 象征 依然 记忆'],
  ['cv9', 'Sebuah bendungan besar dibangun. Ceritakan manfaatnya dan apa yang dikorbankan.', '巨大 修建 上升 淹没 土地'],
  ['cv5', 'Ceritakan seseorang yang tetap berkarya saat hidupnya sulit.', '陷入 命运 反而 成就 伟大'],
];
/** Jumlah aksara paling sedikit, sama dengan karangan pertama di contoh ujian resminya. */
export const MIN_AKSARA: Partial<Record<Level, number>> = { 4: 80, 5: 100, 6: 150 };
export interface Tugas { id: string; situasi: string; kata: { h: string; p: string; a: string }[]; contoh: Cerita }
export function tugasLevel(d: DataLevel, kata: ReadonlyMap<string, Kata>): Tugas[] {
  return TUGAS.flatMap(([id, situasi, k]) => {
    const contoh = d.cerita.find(c => c.id === id); if (!contoh) return [];
    return [{ id, situasi, contoh, kata: k.split(' ').map(h => ({ h, p: kata.get(h)?.p ?? '', a: (kata.get(h)?.a ?? '').replace(/\s*\([^)]*\)/g, '').split(/[;,]/)[0].trim() })) }];
  });
}
export const teksContoh = (c: Cerita) => c.k.map(k => k.t.map(t => t.h).join('')).join('');
/** Hanya yang pasti bisa diperiksa. Isi dan tata bahasanya tidak dinilai. */
export function periksaKarangan(teks: string, t: Tugas) {
  return { aksara: hanSaja(teks).length, belum: t.kata.filter(k => !teks.includes(k.h)).map(k => k.h), tanda: /[，。！？]/.test(teks) && !/[,.!?]/.test(teks) };
}

/* Tulisannya disimpan di perangkat saja, terpisah dari progres, supaya tidak hilang kalau halamannya tertutup. */
const DRAF = 'empatnada:karangan';
export function bacaDraf(): Record<string, string> { try { const o = JSON.parse(localStorage.getItem(DRAF) ?? '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).filter((x): x is [string, string] => typeof x[1] === 'string')) : {}; } catch { return {}; } }
export function simpanDraf(id: string, teks: string) { try { const o = bacaDraf(); if (teks.trim()) o[id] = teks; else delete o[id]; localStorage.setItem(DRAF, JSON.stringify(o)); } catch { /* penyimpanan penuh atau ditolak */ } }
export function hapusDraf() { try { localStorage.removeItem(DRAF); } catch { /* abaikan */ } }
