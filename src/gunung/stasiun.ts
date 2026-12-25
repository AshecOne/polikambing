/* Stasiun = satu layar: satu tempat berdiri kambing, satu sudut kamera, satu warna langit, satu topik. */
import data from './stasiun.json';
export type Zona = 'utama' | 'tentang';
export type NamaStasiun = Exclude<keyof typeof data, '_'>;
export type Bahan = 'rumput' | 'kertas' | 'balok' | 'salju';
export interface Stasiun { zona: Zona; bahan: Bahan[]; pijak: number[]; hadap: number; bidik: number[]; kotak: number[]; putar: number; naik: number; langit: string; jalur?: number[][] }
const { _, ...isi } = data; void _;
export const STASIUN = isi as Record<NamaStasiun, Stasiun>;
/** Bahasa yang belum punya monumen di gunung dibuka dari kaki gunung. */
export const stasiunBahasa = (id: string): NamaStasiun => id in STASIUN ? id as NamaStasiun : 'dasar';

export type Halaman = 'utama' | 'tentang' | 'belajar';
export const BERKAS: Record<Halaman, string> = { utama: './index.html', tentang: './tentang.html', belajar: './belajar.html' };
export const JUDUL: Record<Halaman, string> = { utama: 'Polikambing: belajar Mandarin dan Jerman dalam bahasa Indonesia', tentang: 'Tentang Polikambing', belajar: 'Pilih bahasa di Polikambing' };
/** Tulisan gelap di langit yang terang. */
export const TERANG: ReadonlySet<NamaStasiun> = new Set(['jerman']);
