import type { Cerita, Token } from './tipe';
import type { SoalPilih } from './soal';
import { acak, ambil } from './util';

/* Dialog dua giliran untuk tes. Tidak ada yang dikarang: kedua gilirannya kalimat berurutan di bacaan buku ini.
   Daftarnya dipilih satu per satu, karena tanda tanya saja tidak menjamin kalimat berikutnya adalah jawaban orang lain.
   Pasangan sekelompok tidak saling jadi pengecoh, sebab jawabannya bisa sama-sama sah (mis. "siapa kamu" dan "siapa namamu").
   Kalau bacaannya berubah dan pasangannya tidak ditemukan lagi, pasangan itu dilewati. */
const PASANG: [kelompok: string, tanya: string, jawab: string][] = [
  ['orang', '你叫什么名字？', '我叫王小文。'],
  ['milik', '我说：“这个猫是谁的？”', '他说：“是李老师的。”'],
  ['orang', '喂，你好，是小李吗？', '是我，你是谁？'],
  ['orang', '是我，你是谁？', '我是你的同学小王。'],
  ['jam', '好啊，几点？', '晚上七点，老地方。'],
  ['tempat', '请问，地铁站在哪里？', '地铁站在前面。'],
  ['jauh', '请问，从这里到机场远不远？', '不太远，坐公交车三十分钟。'],
  ['sakit', '医生问我：你怎么了？', '我说我头疼，也咳嗽。'],
];
export interface Dialog { g: string; tanya: { t: Token[]; a: string }; jawab: { t: Token[]; a: string } }
const teks = (t: Token[]) => t.map(x => x.h).join('');

export function dialogDari(cerita: readonly Cerita[]): Dialog[] {
  return cerita.flatMap(c => c.k.slice(1).flatMap((jawab, i): Dialog[] => {
    const tanya = c.k[i], p = PASANG.find(x => x[1] === teks(tanya.t) && x[2] === teks(jawab.t));
    return p ? [{ g: p[0], tanya, jawab }] : [];
  }));
}
/** Satu soal: baca pertanyaannya, pilih jawabannya. null bila pengecohnya kurang. */
export function soalDialog(d: Dialog, semua: readonly Dialog[], n: number): SoalPilih | null {
  const lain = ambil(semua.filter(x => x.g !== d.g), n - 1);
  if (lain.length < n - 1) return null;
  const isi = acak([d, ...lain]);
  return { j: 'pilih', b: 'baca', perintah: 'Mana jawaban yang cocok?', teks: d.tanya.t, isi: isi.map(x => ({ h: teks(x.jawab.t) })), kunci: isi.indexOf(d), ref: [], bahas: { t: [...d.tanya.t, ...d.jawab.t], a: `${d.tanya.a} ${d.jawab.a}` } };
}
