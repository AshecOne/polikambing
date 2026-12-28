import type { ComponentType } from 'preact';
import type { PropsMain } from '../inti/tipe';

export type IdMain = 'nada' | 'embus' | 'jalur' | 'lima' | 'sisip' | 'tulis' | 'rakit' | 'dikte';
export interface MetaMain { id: IdMain; nama: string; latih: string; cara: string; muat: () => Promise<{ default: ComponentType<PropsMain> }>; contoh: () => Promise<{ default: ComponentType }> }
/** Satu permainan, satu keterampilan, satu gerakan. `contoh` = peragaannya (permainan/<id>/contoh.tsx); `cara` dibacakan pembaca layar. */
export const PERMAINAN: MetaMain[] = [
  { id: 'nada', nama: 'Garis Nada', latih: 'mendengar nada', cara: 'Dengar katanya, lalu gambar naik-turun nadanya dengan jari.', muat: () => import('./nada'), contoh: () => import('./nada/contoh') },
  { id: 'embus', nama: 'Embus', latih: 'bunyi yang mirip: b, p, z, zh', cara: 'Dengar satu bunyi, lalu pilih kartunya: berembus atau tidak, lidah rata atau ujungnya naik.', muat: () => import('./embus'), contoh: () => import('./embus/contoh') },
  { id: 'jalur', nama: 'Jalur', latih: 'susunan kalimat', cara: 'Tarik satu garis tanpa putus melewati kata-kata dengan urutan Mandarin.', muat: () => import('./jalur'), contoh: () => import('./jalur/contoh') },
  { id: 'lima', nama: 'Lima Sebaris', latih: 'arti kata', cara: 'Kuasai lima petak berjajar. Lawan menghadang tiap dua petakmu, dan melangkah saat kamu salah.', muat: () => import('./lima'), contoh: () => import('./lima/contoh') },
  { id: 'sisip', nama: 'Sisip', latih: 'kata kecil: 个, 的, 了', cara: 'Selipkan kata kecil yang sering terlupa ke tempatnya.', muat: () => import('./sisip'), contoh: () => import('./sisip/contoh') },
  { id: 'tulis', nama: 'Tulis', latih: 'menulis dari ingatan', cara: 'Jiplak sekali, lalu tulis di petak kosong.', muat: () => import('./tulis'), contoh: () => import('./tulis/contoh') },
  { id: 'rakit', nama: 'Rakit', latih: 'bagian penyusun hanzi', cara: 'Seret komponen ke sisi yang benar sampai jadi hanzi utuh.', muat: () => import('./rakit'), contoh: () => import('./rakit/contoh') },
  { id: 'dikte', nama: 'Dikte', latih: 'bunyi ke hanzi', cara: 'Ketuk hanzi sesuai urutan yang kamu dengar.', muat: () => import('./dikte'), contoh: () => import('./dikte/contoh') },
];
