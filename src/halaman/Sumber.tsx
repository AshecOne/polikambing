import './rapor.css';
import type { PropsHal } from '../app';
import { Kepala } from '../ui/Kepala';

const S: { n: string; u: string; l: string; p: string }[] = [
  { n: 'Silabus HSK 3.0, November 2025', u: 'https://www.chinesetest.cn/', l: 'Daftar resmi; salinan digital hsk30 (MIT)', p: '5.400 kata HSK 1 sampai 6 beserta level, pinyin, dan kelas katanya. Salinan digital: github.com/harukicoder/hsk30.' },
  { n: 'CC-CEDICT', u: 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict', l: 'CC BY-SA 4.0', p: 'Definisi kata (Inggris) yang menjadi dasar arti bahasa Indonesia.' },
  { n: 'Tatoeba', u: 'https://tatoeba.org/', l: 'CC BY 2.0 FR', p: '1.183 kalimat Mandarin yang ditulis orang, dipasangkan dengan kalimat Indonesia dari Tatoeba. Sebagian terjemahannya disunting agar maknanya tepat.' },
  { n: 'hsk-sentences-audio', u: 'https://github.com/no7z/hsk-sentences-audio', l: 'CC BY-SA 4.0', p: 'Sekitar 1.900 kalimat berjenjang beserta suaranya. Suaranya sintetis (CosyVoice2), bukan rekaman orang.' },
  { n: 'Audio-cmn, Yue Tan dan Chen Wang', u: 'https://github.com/hugolpz/audio-cmn', l: 'CC BY-SA 4.0', p: 'Rekaman suara manusia untuk 4.477 kata dan suku kata bernada. Oleh Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, 2015.' },
  { n: 'GF0025-2021, standar nasional tata bahasa', u: 'http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/W020210329527301787356.pdf', l: 'Dokumen Kementerian Pendidikan Tiongkok', p: '96 pola kalimat dan semua contohnya.' },
  { n: 'Chinese Grammar Wiki', u: 'https://resources.allsetlearning.com/chinese/grammar/', l: 'CC BY-NC-SA 3.0', p: 'Rujukan penjelasan pola. Isinya ditulis ulang dalam bahasa Indonesia; tautan tiap halaman ada di bawah polanya.' },
  { n: 'HSK 3.0 Graded Reader Corpus, Alvaro Serrano', u: 'https://github.com/harukicoder/hsk30/tree/main/corpus', l: 'CC BY 4.0', p: '47 bacaan. Menurut pembuatnya, teks disusun dengan bantuan model bahasa lalu disunting dan diperiksa levelnya.' },
  { n: 'Make Me a Hanzi dan Hanzi Writer', u: 'https://github.com/skishore/makemeahanzi', l: 'Arphic Public License, LGPL; Hanzi Writer MIT', p: 'Urutan goresan 1.940 aksara dan uraian komponennya.' },
  { n: 'LXGW WenKai dan Onest', u: 'https://github.com/lxgw/LxgwWenKai', l: 'SIL OFL 1.1', p: 'Huruf hanzi, pinyin, dan teks.' },
  { n: 'Struktur ujian HSK 3.0', u: 'https://www.chinesetest.cn/HSK/1', l: 'Halaman resmi per level', p: 'Jumlah soal, waktu, dan batas lulus untuk halaman Tes. Soal ujian resminya tidak dipakai.' },
];
export function SumberHal({ ke }: PropsHal) {
  return <main class="kertas smb"><Kepala ke={ke} level={false} /><h1 class="t1">Sumber materi</h1>
    <p class="ct">Materi di buku ini dikumpulkan, bukan dikarang. Terjemahan Indonesia untuk arti kata, kalimat berjenjang, pola, dan bacaan dibuat dengan bantuan AI dari sumber di bawah, dan belum diperiksa penutur asli. Kalau ada yang janggal, percayai sumbernya.</p>
    {S.map(x => <article key={x.n}><h2><a href={x.u} target="_blank" rel="noopener">{x.n}</a></h2><p>{x.p}</p><p class="kecil">{x.l}</p></article>)}
  </main>;
}
