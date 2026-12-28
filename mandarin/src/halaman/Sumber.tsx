import './rapor.css';
import { useEffect, useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import { Kepala } from '../ui/Kepala';

/* Angka di sini dicocokkan dengan datanya oleh mandarin/tes/data.mjs */
const S: { n: string; u: string; l: string; p: string }[] = [
  { n: 'Silabus HSK 3.0, November 2025', u: 'https://www.chinesetest.cn/', l: 'Daftar resmi; salinan digital hsk30 (MIT)', p: '5.400 kata HSK 1 sampai 6 beserta level, pinyin, dan kelas katanya, juga level pola menurut daftar tata bahasanya. Salinan digital: github.com/harukicoder/hsk30.' },
  { n: 'CC-CEDICT', u: 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict', l: 'CC BY-SA 4.0', p: 'Definisi kata (Inggris) yang menjadi dasar arti bahasa Indonesia, dan rujukan catatan kata bantu bilangan di Sisip.' },
  { n: 'Tatoeba', u: 'https://tatoeba.org/', l: 'CC BY 2.0 FR', p: '1.290 kalimat Mandarin yang ditulis orang, tidak diubah. 1.127 di antaranya dipasangkan dengan kalimat Indonesia dari Tatoeba, sebagian disunting agar maknanya tepat. 163 lainnya diterjemahkan dengan bantuan AI untuk aplikasi ini. Nama semua penulisnya ada di bagian bawah halaman ini.' },
  { n: 'hsk-sentences-audio', u: 'https://github.com/no7z/hsk-sentences-audio', l: 'CC BY-SA 4.0', p: '4.147 kalimat berjenjang beserta suaranya. Suaranya sintetis (CosyVoice2), bukan rekaman orang.' },
  { n: 'Disusun untuk aplikasi ini', u: 'https://github.com/AshecOne/polikambing/blob/main/mandarin/materi/kalimat-susun.tsv', l: 'CC BY-SA 4.0', p: '82 kalimat contoh yang ditulis AI, hanya untuk kata yang tidak punya kalimat di dua sumber di atas. Belum diperiksa penutur asli.' },
  { n: 'Percakapan di Tes', u: 'https://github.com/AshecOne/polikambing/blob/main/mandarin/materi/dialog.json', l: 'CC BY-SA 4.0', p: '143 percakapan dan 32 monolog untuk bagian Mendengar. Isinya, pertanyaannya, pilihan jawabannya, dan terjemahannya ditulis AI, dan belum diperiksa penutur asli. Suaranya sintetis.' },
  { n: 'Audio-cmn, Yue Tan dan Chen Wang', u: 'https://github.com/hugolpz/audio-cmn', l: 'CC BY-SA 4.0', p: 'Rekaman suara manusia untuk 4.477 kata dan suku kata bernada. Oleh Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, 2015.' },
  { n: 'Lingua Libre, lewat Wikimedia Commons', u: 'https://lingualibre.org/', l: 'CC BY-SA 4.0 atau CC0, tergantung perekamnya', p: '17 kata yang tidak ada di Audio-cmn, termasuk 手机, 你好, dan 哪儿, dibacakan relawan. Tiap relawan punya suara dan logat sendiri. Rekamannya dipotong dan disamakan kerasnya; nama perekam dan tautan tiap rekaman ada di bagian bawah halaman ini.' },
  { n: 'GF0025-2021, standar nasional tata bahasa', u: 'http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/W020210329527301787356.pdf', l: 'Dokumen Kementerian Pendidikan Tiongkok', p: '136 pola kalimat: 96 disusun menurut standar ini, 40 lagi menurut daftar tata bahasa di silabus HSK 2025. Sebagian besar contohnya dari standar ini juga. Contoh tambahan dari Tatoeba dan hsk-sentences-audio disebut di bawah polanya, bersama penulisnya.' },
  { n: 'Chinese Grammar Wiki', u: 'https://resources.allsetlearning.com/chinese/grammar/', l: 'CC BY-NC-SA 3.0, hanya untuk pemakaian nonkomersial', p: 'Rujukan utama penjelasan dan catatan pola. Isinya ditulis ulang dalam bahasa Indonesia; tautan tiap halaman ada di bawah polanya.' },
  { n: 'Mandarin Temple', u: 'https://mandarintemple.com/chinese-grammar/hsk-6/x-lai-x-qu-doushi', l: 'Dirujuk, isinya tidak disalin', p: 'Rujukan 60 catatan pola, termasuk semua pola yang ditambahkan menurut silabus HSK 2025.' },
  { n: 'Laoshi', u: 'https://laoshi.io/grammar/en/653/', l: 'Dirujuk, isinya tidak disalin', p: 'Rujukan beberapa pola HSK 5 dan 6.' },
  { n: 'Universitas Oxford, CTCFL', u: 'https://www.ctcfl.ox.ac.uk/materials_grammar-exercises_bei2', l: 'Dirujuk, isinya tidak disalin', p: 'Rujukan pola kalimat pasif tanpa 被.' },
  { n: 'Wiktionary', u: 'https://en.wiktionary.org/wiki/%E5%9C%A8', l: 'CC BY-SA 4.0', p: 'Rujukan beberapa kata hubung dan kata keterangan.' },
  { n: 'Trihardini 2015, Lingua Cultura 9(1)', u: 'https://journal.binus.ac.id/index.php/Lingua/article/view/755', l: 'Artikel penelitian, dirujuk', p: 'Kesalahan pelajar Indonesia pada kata bantu bilangan. Dipakai di catatan pola dan di Sisip.' },
  { n: 'Go 2014, Humaniora', u: 'https://journal.binus.ac.id/index.php/humaniora/article/view/3250', l: 'Artikel penelitian, dirujuk', p: 'Kesalahan urutan kata mahasiswa Indonesia: letak tempat dan pemilik.' },
  { n: 'Nahnu dan Marsuki 2026, Longda Xiaokan', u: 'https://journal.unnes.ac.id/journals/longdaxiaokan/article/view/49013', l: 'Artikel penelitian, dirujuk', p: 'Kesalahan urutan kata pemula Indonesia: letak kata tanya.' },
  { n: 'HSK 3.0 Graded Reader Corpus, Alvaro Serrano', u: 'https://github.com/harukicoder/hsk30/tree/main/corpus', l: 'CC BY 4.0', p: '47 bacaan. Menurut pembuatnya, teks disusun dengan bantuan model bahasa lalu disunting dan diperiksa levelnya.' },
  { n: 'Suara sintetis Kokoro-82M', u: 'https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh', l: 'Apache 2.0', p: 'Percakapan di Tes, serta kata, bacaan, contoh pola, dan kalimat yang tidak punya rekaman. Dibuat dari pinyin dengan data suara Mandarin dari LongMaoData, diperiksa komputer, dan belum diperiksa penutur asli. Yang tidak lulus pemeriksaan memakai suara bawaan perangkat.' },
  { n: 'OpenMoji', u: 'https://openmoji.org/', l: 'CC BY-SA 4.0', p: '175 gambar garis di soal bergambar Tes HSK 1 sampai 3, dirapikan dan dipotong pas ke gambarnya.' },
  { n: 'Make Me a Hanzi dan Hanzi Writer', u: 'https://github.com/skishore/makemeahanzi', l: 'Arphic Public License, LGPL; Hanzi Writer MIT', p: 'Urutan goresan 1.940 aksara dan uraian komponennya.' },
  { n: 'LXGW WenKai dan Onest', u: 'https://github.com/lxgw/LxgwWenKai', l: 'SIL OFL 1.1', p: 'Huruf hanzi, pinyin, dan teks.' },
  { n: 'Struktur ujian HSK 3.0', u: 'https://www.chinesetest.cn/HSK/1', l: 'Halaman resmi per level', p: 'Jumlah soal, waktu, dan batas lulus untuk halaman Tes. Berapa kali rekaman diputar disimpulkan dari rekaman contoh ujian resminya (HSK3.0.zip di chinesetest.cn, Juli 2026), karena aturan tertulisnya tidak kami temukan. Porsi percakapannya juga dilihat dari contoh itu. Soal dan rekaman resmi itu tidak disertakan di sini.' },
];

type Orang = [nama: string, ...id: number[]];
type Suara = [nama: string, lisensi: string, ...kata: [hanzi: string, berkas: string][]];
interface Kontributor { zh: Orang[]; id: Orang[]; rekaman: Suara[] }
const BARIS = { display: 'flex', flexWrap: 'wrap', columnGap: '20px', listStyle: 'none', margin: 0, padding: 0 } as const;

function Penulis({ judul, orang }: { judul: string; orang: Orang[] }) {
  const [buka, setB] = useState('');
  return <article><h2>{judul}</h2><ul style={BARIS}>{orang.map(([n, ...id]) => <li key={n} style={buka === n ? { flex: '1 0 100%' } : undefined}>
    <button class="taut" style={{ minWidth: '44px' }} aria-expanded={buka === n} onClick={() => setB(b => b === n ? '' : n)}>{n}</button> <span class="kecil">{id.length}</span>
    {buka === n && <p style={{ ...BARIS, paddingBottom: '10px' }}><a class="taut" href={`https://tatoeba.org/en/user/profile/${encodeURIComponent(n)}`} target="_blank" rel="noopener">Halaman penulis</a>{id.map(i => <a key={i} class="taut" style={{ minWidth: '44px', fontWeight: 400 }} href={`https://tatoeba.org/en/sentences/show/${i}`} target="_blank" rel="noopener">{i}</a>)}</p>}
  </li>)}</ul></article>;
}
const Perekam = ({ suara }: { suara: Suara[] }) => <><h2 class="t2">Perekam Lingua Libre</h2>
  {suara.map(([n, l, ...k]) => <article key={n + l}><h2>{n.replace(/_/g, ' ')}</h2><p class="kecil">{k.length} kata, {l}</p><p style={BARIS}>{k.map(([h, b]) => <a key={h} class="taut" lang="zh-CN" style={{ minWidth: '44px', fontWeight: 400 }} href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(b)}`} target="_blank" rel="noopener">{h}</a>)}</p></article>)}
</>;
/** Nama penulis dan perekam dimuat dari berkas data saat halaman ini dibuka, jadi tidak ikut di berkas aplikasi. */
function DaftarPenulis() {
  const [d, setD] = useState<Kontributor | null>(null), [gagal, setG] = useState(false), [coba, setC] = useState(0);
  useEffect(() => {
    let hidup = true; setG(false);
    fetch('./data/kontributor.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(x => hidup && setD(x), () => hidup && setG(true));
    return () => { hidup = false; };
  }, [coba]);
  return <section aria-label="Daftar nama"><h2 class="t2">Penulis kalimat Tatoeba</h2>
    {gagal ? <p class="ct" role="status">Daftar nama gagal dimuat. <button class="taut" onClick={() => setC(n => n + 1)}>Coba lagi</button></p>
      : !d ? <p class="ct" role="status">Memuat daftar nama.</p>
        : <><p class="ct">Angka di samping nama adalah jumlah kalimatnya di sini. Ketuk sebuah nama untuk melihat halaman penulis dan nomor kalimatnya di Tatoeba.</p>
          <Penulis judul="Kalimat Mandarin" orang={d.zh} /><Penulis judul="Kalimat Indonesia" orang={d.id} /></>}
    {d && <Perekam suara={d.rekaman} />}
  </section>;
}

export function SumberHal({ ke }: PropsHal) {
  return <main class="kertas smb"><Kepala ke={ke} level={false} /><h1 class="t1">Sumber materi</h1>
    <p class="ct">Polikambing gratis dan nonkomersial: tidak ada iklan dan tidak ada yang dijual.</p>
    <p class="ct">Kata, kalimat Mandarin, pola, bacaan, dan rekaman di buku ini dikumpulkan dari sumber di bawah. Yang disusun dengan bantuan AI adalah terjemahan Indonesia untuk arti kata, kalimat berjenjang, sebagian kalimat Tatoeba, pola, dan bacaan, soal pemahaman bacaan, percakapan di Tes beserta soalnya, dan penjelasan pola. Semua itu belum diperiksa penutur asli. Kalau ada yang janggal, percayai sumbernya.</p>
    <p class="ct">Rujukan di bawah catatan pola mendukung aturan bahasa Mandarinnya. Perbandingan dengan bahasa Indonesia umumnya disusun untuk aplikasi ini. Catatan tanpa rujukan diberi tanda “Catatan penyusun”.</p>
    {S.map(x => <article key={x.n}><h2><a href={x.u} target="_blank" rel="noopener">{x.n}</a></h2><p>{x.p}</p><p class="kecil">{x.l}</p></article>)}
    <DaftarPenulis />
  </main>;
}
