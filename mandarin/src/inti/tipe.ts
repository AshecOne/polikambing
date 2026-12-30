export type Level = 1 | 2 | 3 | 4 | 5 | 6;
/** 0 = semua level */
export type Lingkup = Level | 0;
/** potongan audio: [nama paket, mulai (detik), lama (detik)] */
export type Potong = [paket: string, mulai: number, lama: number];

export interface Kata {
  i: number;        // nomor resmi di silabus HSK 2025
  l: Level;
  h: string;        // hanzi
  p: string;        // pinyin (bertanda nada)
  k: string;        // kelas kata, dalam bahasa Indonesia
  a: string;        // arti
  t: string;        // kode tema
  au?: Potong;      // rekaman (kalau ada)
  sin?: 1;          // `au` suara sintetis: tidak dipakai di Garis Nada dan Dikte
  c?: string[];     // id kalimat contoh
}
export interface Token { h: string; p: string } // p kosong = tanda baca
/** Satu kalimat di bacaan atau contoh pola; suaranya boleh belum ada. */
export interface Baris { t: Token[]; a: string; au?: Potong; sin?: 1 }
export interface Kalimat {
  i: string;
  l: Level;
  t: Token[];
  a: string;        // terjemahan Indonesia
  au?: Potong;
  sin?: 1;
  s: 'hsa' | 'tat' | 'sus'; // sumber: hsk-sentences-audio | Tatoeba | disusun untuk aplikasi ini
}
export interface Sumber { nama: string; url: string }
/** Contoh pola: `c` = yang perlu diperhatikan di contoh ini, `s` = kata polanya, untuk distabilo. */
export interface ContohPola extends Baris { c?: string; s?: string[] }
/** Satu contoh dipotong menurut slot polanya. `ke` = nomor contohnya; `n` = nama slot, `g` = tugasnya di kalimat itu. */
export interface Urai { ke: number; b: { t: Token[]; n: string; g: string }[] }
/** Kesalahan yang sering terjadi: `s` kalimat yang salah, `b` yang benar, `a` artinya, `k` mengapa. `t` = bagian yang salah dan penggantinya; kosong = tidak ada yang ditandai. */
export interface Kasus { s: Token[]; b: Token[]; a: string; k: string; t?: [salah: string, benar: string]; au?: Kalimat['au']; sin?: 1 }
export interface Pola {
  id: string;
  l: Level;
  judul: string;
  pola: string[];
  inti: string;
  awas?: string;
  awasDari?: 'penyusun' | Sumber;   // asal catatan `awas`; tidak ada = tidak ditampilkan
  level2025?: number;               // tempat pola ini di silabus HSK 2025, hanya kalau berbeda dari `l`
  catatanLevel?: string;            // kalimat siap tampil tentang perbedaan itu
  contoh: ContohPola[];
  urai?: Urai;
  kasus?: Kasus;                    // kalau ada, menggantikan `awas` di halaman "Hati-hati"
  sumber: Sumber[];
}
export interface Cerita {
  id: string;
  l: Level;
  j: string; jp: string; ja: string;  // judul: hanzi, pinyin, arti
  k: Baris[];
}
/** Satu giliran bicara: p = perempuan, l = laki-laki. */
export interface Giliran extends Baris { s: 'p' | 'l' }
/** Soal menyimak. `i` diawali d = dialog dua orang, atau m = monolog. `q` pertanyaan yang dibacakan di akhir, `o` pilihannya, `b` indeks yang benar. */
export interface Cakap { i: string; l: Level; k: Giliran[]; q: Baris; o: { h: string; a: string }[]; b: number }
/** Soal pemahaman: pertanyaan, empat pilihan, indeks yang benar, indeks kalimat buktinya di bacaan. */
export interface SoalBaca { t: string; o: string[]; b: number; k: number }
export interface Bab { id: string; l: Level; judul: string; tema: string; kata: number[] }
export interface DataLevel {
  l: Level;
  kata: Kata[];
  bab: Bab[];
  kalimat: Kalimat[];
  pola: Pola[];
  cerita: Cerita[];
}

export type Jurus = 'nada' | 'embus' | 'tulis' | 'rakit' | 'lima' | 'sisip' | 'jalur' | 'dikte' | 'arti' | 'dengar' | 'baca';

/** Hasil satu putaran permainan / latihan. */
export interface HasilMain {
  judul: string;             // kalimat hasil, mis. "Lima sebaris!"
  menang?: boolean;
  skor: number;              // angka besar di lembar hasil
  satuan: string;            // mis. "nada tepat", "kalimat"
  benar: Kata[];
  salah: Kata[];
  catatan?: string;          // satu kalimat tip yang spesifik
}
export interface PropsMain {
  lingkup: Lingkup;
  onSelesai: (h: HasilMain) => void;
  onKeluar: () => void;
}
/** Bagian berikutnya di jalur Belajar, ditawarkan begitu sebuah lembar selesai. Tidak ada = sudah di ujung level. */
export interface Sambung { judul: string; buka: () => void }
