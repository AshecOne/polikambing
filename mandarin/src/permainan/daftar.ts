import type { ComponentType } from 'preact';
import type { PropsMain } from '../inti/tipe';

export type IdMain = 'nada' | 'jalur' | 'lima' | 'sisip' | 'tulis' | 'rakit' | 'dikte';
export interface MetaMain { id: IdMain; nama: string; latih: string; cara: string; muat: () => Promise<{ default: ComponentType<PropsMain> }> }
/** Satu permainan, satu keterampilan, satu gerakan. */
export const PERMAINAN: MetaMain[] = [
  { id: 'nada', nama: 'Garis Nada', latih: 'mendengar nada', cara: 'Dengar katanya, lalu gambar naik-turun nadanya dengan jari.', muat: () => import('./nada') },
  { id: 'jalur', nama: 'Jalur', latih: 'susunan kalimat', cara: 'Tarik satu garis tanpa putus melewati kata-kata dengan urutan Mandarin.', muat: () => import('./jalur') },
  { id: 'lima', nama: 'Lima Sebaris', latih: 'arti kata', cara: 'Kuasai lima petak berjajar. Lawan menghadang tiap dua petakmu, dan melangkah saat kamu salah.', muat: () => import('./lima') },
  { id: 'sisip', nama: 'Sisip', latih: 'kata kecil: 个, 的, 了', cara: 'Selipkan kata kecil yang sering terlupa ke tempatnya.', muat: () => import('./sisip') },
  { id: 'tulis', nama: 'Tulis', latih: 'menulis dari ingatan', cara: 'Jiplak sekali, lalu tulis di petak kosong.', muat: () => import('./tulis') },
  { id: 'rakit', nama: 'Rakit', latih: 'bagian penyusun hanzi', cara: 'Seret komponen ke sisi yang benar sampai jadi hanzi utuh.', muat: () => import('./rakit') },
  { id: 'dikte', nama: 'Dikte', latih: 'bunyi ke hanzi', cara: 'Ketuk hanzi sesuai urutan yang kamu dengar.', muat: () => import('./dikte') },
];
