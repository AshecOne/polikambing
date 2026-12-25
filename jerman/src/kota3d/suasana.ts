import type { Level } from '../lib/types'
/** Cahaya dan tanah tiap level: satu hari di kota, dari subuh sampai malam. arah = dari mana mataharinya. */
export interface Suasana { matahari: string; kuat: number; langit: string; pantul: string; kubah: number; arah: [number, number, number]; tanah: string; tepi: string; jalan: string; daun: [string, string]; malam?: boolean }
export const SUASANA: Record<Level, Suasana> = {
  a1: { matahari: '#ffe2bf', kuat: 2.25, langit: '#ffe9dd', pantul: '#e2a184', kubah: 0.98, arah: [-0.75, 0.85, 0.7], tanah: '#86c07f', tepi: '#5b9a63', jalan: '#f4d9b8', daun: ['#3d9a63', '#2c7f52'] },
  a2: { matahari: '#fff1d6', kuat: 2.3, langit: '#eefaf6', pantul: '#7fb7a4', kubah: 1.0, arah: [-0.55, 0.95, 0.65], tanah: '#7cc473', tepi: '#4f9e58', jalan: '#f6e2c0', daun: ['#2f9a5d', '#23794b'] },
  b1: { matahari: '#fffaf0', kuat: 2.35, langit: '#eaf5ff', pantul: '#83b79a', kubah: 1.02, arah: [-0.25, 1, 0.6], tanah: '#83c76c', tepi: '#57a052', jalan: '#f5e6c8', daun: ['#3a9c50', '#2a7d44'] },
  b2: { matahari: '#ffd9a0', kuat: 2.3, langit: '#fff0dc', pantul: '#c98f5a', kubah: 0.92, arah: [0.6, 0.8, 0.7], tanah: '#a9b354', tepi: '#7f8a3c', jalan: '#f3d6a6', daun: ['#7a9440', '#c77b32'] },
  c1: { matahari: '#ffb489', kuat: 2.0, langit: '#d9b8e0', pantul: '#6b4470', kubah: 0.95, arah: [0.85, 0.6, 0.65], tanah: '#5f6f7e', tepi: '#454f63', jalan: '#d9b9b4', daun: ['#4c6a78', '#3c5468'], malam: true },
  c2: { matahari: '#bcd0ff', kuat: 1.75, langit: '#8fa4e6', pantul: '#2b3768', kubah: 1.1, arah: [0.5, 0.95, 0.6], tanah: '#3a5a78', tepi: '#2a4262', jalan: '#8d9cc4', daun: ['#2f5d73', '#264a66'], malam: true },
}
