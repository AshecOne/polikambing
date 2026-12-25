import type { ComponentType } from 'preact'
import type { LangkahId } from '../../lib/types'
import { WORK } from '../meta'

/** Satu adegan untuk tiap langkah yang dimainkan. `cara` hanya dibacakan pembaca layar, karena adegannya tidak bisa dilihat di sana.
 * "Aturannya" dan "Kenalan kata" tidak punya adegan: keduanya sudah berupa penjelasan. */
export interface Contoh { nama: string; cara: string; muat: () => Promise<{ default: ComponentType }> }
const nama = (id: LangkahId) => WORK.find(w => w.id === id)!.name
export const CONTOH: Partial<Record<LangkahId | 'ingat', Contoh>> = {
  artikel: { nama: nama('artikel'), cara: 'Ketuk warna yang cocok untuk katanya: der, die, atau das.', muat: () => import('./artikel') },
  satz: { nama: nama('satz'), cara: 'Susun kata jadi kalimat: ketuk satu per satu, atau seret ke tempatnya. Di kalimat berita, kata kerja ada di tempat kedua.', muat: () => import('./satz') },
  endung: { nama: nama('endung'), cara: 'Ketuk bentuk yang cocok untuk mengisi bagian kosong.', muat: () => import('./endung') },
  hoeren: { nama: nama('hoeren'), cara: 'Dengarkan, lalu susun kata yang kamu dengar.', muat: () => import('./hoeren') },
  jamak: { nama: nama('jamak'), cara: 'Pilih akhiran yang mengubah satu menjadi banyak.', muat: () => import('./jamak') },
  werk: { nama: nama('werk'), cara: 'Sambungkan potongan kata sampai artinya cocok.', muat: () => import('./werk') },
  fehler: { nama: nama('fehler'), cara: 'Ketuk bagian yang salah, lalu tulis gantinya. Kalau tidak ada yang salah, tekan tombolnya.', muat: () => import('./fehler') },
  gespraech: { nama: nama('gespraech'), cara: 'Baca ucapannya, lalu pilih balasan yang pas.', muat: () => import('./gespraech') },
  lesen: { nama: nama('lesen'), cara: 'Baca teksnya, lalu ketuk kalimat yang berisi jawabannya.', muat: () => import('./lesen') },
  schreiben: { nama: nama('schreiben'), cara: 'Tulis sendiri dulu, lalu bandingkan dengan contohnya.', muat: () => import('./schreiben') },
  ingat: { nama: 'Tulis dari ingatan', cara: 'Tulis kata Jermannya, lengkap dengan artikelnya.', muat: () => import('./ingat') },
}
