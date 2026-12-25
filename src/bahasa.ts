/* Daftar bahasa di Polikambing. Menambah bahasa = satu folder baru, satu entri di sini, satu halaman di vite.config.ts. */
import * as mandarin from '../mandarin/src/ringkas';
import * as jerman from '../jerman/src/ringkas';

export interface Ringkas { kata: number; tempo: number }
export interface Bahasa {
  id: string;
  nama: string;      // nama bahasanya
  buku: string;      // nama ruang belajarnya
  level: string;
  isi: string;       // satu kalimat: rasanya seperti apa
  href: string;      // harus menyebut index.html: aplikasi Android tidak mengenal alamat folder
  kunci: string;     // kunci localStorage
  ringkas: (simpanan: unknown) => Ringkas;
  sah: (simpanan: unknown) => boolean;
}
export const BAHASA: Bahasa[] = [
  { id: 'mandarin', nama: 'Mandarin', buku: 'Empat Nada', level: 'HSK 1–6', isi: 'Menulis dan mendengar nada di atas buku kotak.', href: './mandarin/index.html', kunci: mandarin.KUNCI, ringkas: mandarin.ringkas, sah: mandarin.sah },
  { id: 'jerman', nama: 'Jerman', buku: 'Baukasten', level: 'A1–C2', isi: 'Membangun kota dari balok kata.', href: './jerman/index.html', kunci: jerman.KUNCI, ringkas: jerman.ringkas, sah: jerman.sah },
];
export const TERAKHIR = 'polikambing:terakhir';
export const baca = (kunci: string): any => { try { return JSON.parse(localStorage.getItem(kunci) ?? 'null'); } catch { return null; } };
