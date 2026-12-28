import './tanya.css';
import { useState } from 'preact/hooks';
import type { Kata, Level, Pola } from '../inti/tipe';
import { bolehKabar } from '../inti/android';
import { diam, putarKata, ucap } from '../inti/bunyi';
import { kataHanzi } from '../inti/data';
import { useKembali } from '../inti/kembali';
import { useSimpan } from '../inti/simpan';
import { DiBadan, Obrolan } from '../../../src/bersama/Obrolan';
import type { Bahas } from '../../../src/bersama/tanya';
import { KabarSuara } from './KabarSuara';

const SARAN: Record<Level, string[]> = {
  1: ['Kapan pakai 不 dan 没?', 'Apa bedanya 二 dan 两?', 'Cara membedakan nada 2 dan nada 3'],
  2: ['Kapan pakai 了?', 'Bedanya 会, 能, dan 可以', 'Bedanya 想 dan 要'],
  3: ['Bedanya 的, 得, dan 地', 'Kapan pakai 把?', 'Bedanya 刚 dan 刚才'],
  4: ['Bedanya 又 dan 再', 'Kapan pakai 被?', 'Bedanya 本来 dan 原来'],
  5: ['Bedanya 而且 dan 并且', 'Kapan pakai 以致 dan 以至?', 'Cara membedakan 了 di tengah dan di akhir kalimat'],
  6: ['Bedanya 反而 dan 相反', 'Kapan pakai 以免 dan 免得?', 'Cara membuat kalimat lebih resmi'],
};
const SARAN_KATA = ['Jelaskan dengan contoh', 'Apa bedanya dengan kata yang mirip?', 'Kapan kata ini dipakai?'], SARAN_POLA = ['Jelaskan lebih sederhana', 'Beri contoh lain', 'Kesalahan yang sering terjadi'];
export const bahasKata = (k: Kata): Bahas => ({ nama: k.h, isi: `kata ${k.h} (${k.p}): ${k.a}` });
export const bahasPola = (p: Pola): Bahas => ({ nama: 'pola ini', isi: `pola ${p.judul}: ${p.pola.join(' ')}. ${p.inti}` });

function Tanya({ level, bahas, tutup }: { level: Level; bahas?: Bahas; tutup: () => void }) {
  // Kata yang punya rekaman diputar rekamannya; selebihnya dibacakan perangkat
  const bunyikan = (t: string) => { bolehKabar(); const k = kataHanzi(t); void (k ? putarKata(k) : ucap(t)); };
  return <Obrolan ruang="mandarin" bahasa="Mandarin" level={`HSK ${level}`} bahas={bahas} saran={bahas ? (bahas.isi.startsWith('kata') ? SARAN_KATA : SARAN_POLA) : SARAN[level]} ucap={bunyikan} diam={diam} tutup={tutup} useKembali={useKembali}><KabarSuara /></Obrolan>;
}
/** Tombol yang membuka Tanya kambing. Tidak dipasang di tes. */
export function TombolTanya({ kelas = 'taut', level, bahas }: { kelas?: string; level?: Level; bahas?: Bahas }) {
  const [buka, setBuka] = useState(false), s = useSimpan();
  return <><button type="button" class={kelas} aria-haspopup="dialog" onClick={() => { diam(); setBuka(true); }}>Tanya</button>
    {buka && <DiBadan><Tanya level={level ?? ((s.atur.lingkup || s.atur.buka) as Level)} bahas={bahas} tutup={() => setBuka(false)} /></DiBadan>}</>;
}
