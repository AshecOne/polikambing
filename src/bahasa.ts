/* Daftar bahasa di Polikambing. Menambah bahasa = satu folder baru, satu entri di sini, satu halaman di vite.config.ts. */
import * as mandarin from '../mandarin/src/ringkas';
import * as jerman from '../jerman/src/ringkas';

export interface Ringkas { kata: number; tempo: number }
export interface Bahasa {
  id: string;
  nama: string;      // nama bahasanya
  buku: string;      // nama gamenya: yang paling besar di beranda dan pilih bahasa
  lambang: string;   // logo gamenya, sama dengan ikon tab ruangnya
  level: string;
  isi: string;       // satu kalimat: rasanya seperti apa
  fakta: string[];   // isinya dalam angka, untuk beranda
  href: string;      // harus menyebut index.html: aplikasi Android tidak mengenal alamat folder
  kunci: string;     // kunci localStorage
  ringkas: (simpanan: unknown) => Ringkas;
  sah: (simpanan: unknown) => boolean;
}
export const BAHASA: Bahasa[] = [
  { id: 'mandarin', nama: 'Mandarin', buku: 'Empat Nada', lambang: './mandarin/ikon.svg', level: 'HSK 1–6', isi: 'Menulis dan mendengar nada di atas buku kotak.', fakta: ['5.400 kata, dari HSK 1 sampai 6', '116 pola kalimat dan 47 bacaan', 'Tujuh permainan: nada, menulis hanzi, susunan kalimat, sampai dikte'], href: './mandarin/index.html', kunci: mandarin.KUNCI, ringkas: mandarin.ringkas, sah: mandarin.sah },
  { id: 'jerman', nama: 'Jerman', buku: 'Baukasten', lambang: './jerman/ikon.svg', level: 'A1–C2', isi: 'Membangun kota dari balok kata.', fakta: ['48 gedung dari A1 sampai C2, masing-masing 16 kata', 'Latihan der, die, das, urutan kata, dan akhiran', 'Percakapan, bacaan dari sumber asli, dan tes tiap level'], href: './jerman/index.html', kunci: jerman.KUNCI, ringkas: jerman.ringkas, sah: jerman.sah },
];
export const TERAKHIR = 'polikambing:terakhir';
export const baca = (kunci: string): any => { try { return JSON.parse(localStorage.getItem(kunci) ?? 'null'); } catch { return null; } };
