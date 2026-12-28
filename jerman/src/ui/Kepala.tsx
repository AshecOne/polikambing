import type { ComponentChildren } from 'preact'
import { Pulang } from '../../../src/bersama/Pulang'
import { dueKeys, patch, useSave } from '../lib/store'
import { BATAS_PERBAIKI } from '../screens/Mix'
import { TombolTanya } from './Tanya'
import { Buku, Ear, Lembar, Mainan, Mute, Putar, Rumah } from './icons'

export type Bagian = 'belajar' | 'main' | 'ulang' | 'tes'
/** Kepala empat halaman utama, urutannya sama dengan ruang Mandarin. Daftar kata lewat tautan kecil di sampingnya, seperti Rapor di sana. Di HP navigasinya bilah bawah; elemen <main> halamannya memakai kelas `ber-nav` dan memberi ruang setinggi var(--nav). */
export function Kepala({ kini, children }: { kini: Bagian | null; children?: ComponentChildren }) {
  const s = useSave(), tempo = Math.min(dueKeys(s).length, BATAS_PERBAIKI)
  const N: [Bagian, string, string, () => preact.JSX.Element, number?][] = [['belajar', s.level, 'Belajar', Rumah], ['main', 'main', 'Main', Mainan], ['ulang', 'ulang', 'Ulang', Putar, tempo], ['tes', 'tes', 'Tes', Lembar]]
  return <header class="kpl"><Pulang /><b>Baukasten</b>{children}
    <nav class="nav" aria-label="Halaman">{N.map(([id, ke, nama, Ikon, n]) => <a key={id} href={'#' + ke} aria-current={id === kini ? 'page' : undefined}><Ikon />{nama}{!!n && <em aria-label={`${n} kata perlu diulang`}>{n}</em>}</a>)}</nav>
    <TombolTanya level={s.level} />
    <a class="icon" href="#kata" aria-label="Daftar kata" title="Daftar kata" aria-current={kini === null ? 'page' : undefined}><Buku /></a>
    <button class="icon" aria-label={s.mute ? 'Nyalakan bunyi balok' : 'Matikan bunyi balok'} onClick={() => patch(d => { d.mute = !d.mute })}>{s.mute ? <Mute /> : <Ear />}</button>
  </header>
}
