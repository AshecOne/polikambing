import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import type { Kalimat, Kata, Level, Lingkup, Token } from '../inti/tipe';
import { BUKA, HAN, HANZI_LEVEL, NAMA_LEVEL, pecahPinyin, TANDA } from '../inti/util';
import { bolehKabar } from '../inti/android';
import { diam, putarKalimat, putarKata } from '../inti/bunyi';
import { artiKata } from '../inti/data';
import { TombolTutor, TutorCtx } from './Kambing';

/** Dipakai sebagai `ref` pada judul layar baru (tabIndex -1): fokus pindah ke isinya, jadi papan ketik dan pembaca layar tidak mulai lagi dari atas. */
export const fokuskan = (e: HTMLElement | null) => { e?.focus({ preventScroll: true }); };

/** Tanda pena: gambar dirinya sendiri saat muncul. Centang hijau, yang lain merah, kecuali `warna` diisi. `sisip` = ada yang kurang di sini. */
export function Tanda({ jenis, class: c = '', warna = jenis === 'centang' ? 'var(--hijau)' : undefined }: { jenis: 'centang' | 'silang' | 'lingkar' | 'garis' | 'sisip'; class?: string; warna?: string }) {
  const d = {
    centang: ['M8 27 C13 30 17 36 20 42 C26 26 35 14 45 7'],
    silang: ['M10 9 C20 20 31 31 41 42', 'M41 8 C30 20 20 30 9 43'],
    lingkar: ['M33 6 C12 1 2 16 4 28 C7 47 36 50 45 33 C52 17 36 3 20 7'],
    garis: ['M2 27 C16 23 32 29 48 24'],
    sisip: ['M8 44 C14 32 20 19 25 8 C30 19 36 32 43 43'],
  }[jenis];
  return <svg class={`td ${c}`} viewBox="0 0 50 50" preserveAspectRatio={jenis === 'lingkar' || jenis === 'garis' ? 'none' : undefined} style={warna && { stroke: warna }} aria-hidden="true">{d.map(x => <path key={x} d={x} pathLength={1} />)}</svg>;
}

export const Gembok = () => <svg class="gbk" viewBox="0 0 20 22" role="img" aria-label="terkunci"><path d="M5.5 10V6.5a4.5 4.5 0 0 1 9 0V10" /><rect x="2.5" y="10" width="15" height="10.5" /></svg>;
/** `buka` = level di atas ini diberi gembok; tetap bisa dipilih untuk dilihat-lihat. */
export function PilihLevel({ nilai, ganti, semua = true, buka = 6 }: { nilai: Lingkup; ganti: (l: Lingkup) => void; semua?: boolean; buka?: Level }) {
  const u = [1, 2, 3, 4, 5, 6, ...(semua ? [0] : [])] as Lingkup[];
  return <div class="plv" role="group" aria-label="Pilih level">
    {u.map(l => <button key={l} aria-pressed={l === nilai} class={l > buka ? 'ttp' : ''} aria-label={`${NAMA_LEVEL[l]}${l > buka ? ', terkunci' : ''}`} title={NAMA_LEVEL[l]} onClick={() => ganti(l)}>{HANZI_LEVEL[l]}{l > buka && <Gembok />}</button>)}
  </div>;
}

/** Kata dalam petak 田字格 dengan baris pinyin di atasnya. `s` = sisi petak dalam satuan kotak kertas. */
export function Petak({ h, p, s = 2, pucat, class: c = '' }: { h: string; p?: string; s?: number; pucat?: boolean; class?: string }) {
  const suku = p ? pecahPinyin(p, [...h].filter(x => HAN.test(x)).length) : null;
  return <span class={`pt ${c}`} style={{ '--s': `calc(var(--u)*${s})` }}>
    {suku && <span class="pyb">{suku.map((x, i) => <span key={i}>{x}</span>)}</span>}
    <span class="bar">{[...h].map((x, i) => <span key={i} class={`kt ${pucat ? 'pucat' : ''}`}><span>{x}</span></span>)}</span>
  </span>;
}

export const GambarSuara = () => <svg viewBox="0 0 26 26"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg>;
/** Tombol dengar. Memutar rekaman bila ada, kalau tidak suara perangkat. */
export function Dengar({ kata, kalimat, otomatis, laju = 1, label }: { kata?: Kata; kalimat?: Pick<Kalimat, 't' | 'au'>; otomatis?: boolean; laju?: number; label?: string }) {
  const [b, setB] = useState(false);
  const hidup = useRef(true);
  const main = async () => { setB(true); try { await (kata ? putarKata(kata, laju) : kalimat && putarKalimat(kalimat, laju)); } finally { if (hidup.current) setB(false); } };
  useEffect(() => { hidup.current = true; if (otomatis) void main(); return () => { hidup.current = false; diam(); }; }, [kata, kalimat]);
  return <button class={`spk ${b ? 'bunyi' : ''}`} onClick={e => { e.stopPropagation(); bolehKabar(); void main(); }} aria-label={label ?? 'Dengarkan'}>
    <GambarSuara />
  </button>;
}

/** Sisa tinta (jatah salah). */
export const Tetes = ({ sisa, maks = 5 }: { sisa: number; maks?: number }) => <span class="tetes" role="img" aria-label={`Sisa tinta ${sisa} dari ${maks}`}>{Array.from({ length: maks }, (_, i) => <i key={i} class={i >= sisa ? 'habis' : ''} />)}</span>;
/** Bilah atas latihan/permainan. `mundur` = ada halaman sebelumnya: panahnya di kiri, tombol keluarnya pindah ke kanan. `maju` 0..1; `tetes` = sisa tinta. Di layar yang punya peragaan (TutorCtx) ada tombol kambing untuk membukanya lagi. */
export function Bilah({ keluar, mundur, maju, tetes, tetesMaks = 5, hitung }: { keluar: () => void; mundur?: () => void; maju?: number; tetes?: number; tetesMaks?: number; hitung?: string | number }) {
  const tutor = useContext(TutorCtx), silang = <button key="keluar" class="x" onClick={keluar} aria-label="Keluar"><svg viewBox="0 0 22 22" fill="none"><path d="M4 4l14 14M18 4L4 18" /></svg></button>;
  return <header class="bilah"><div>
    {mundur ? <button key="mundur" class="x mdr" onClick={mundur} aria-label="Halaman sebelumnya"><svg viewBox="0 0 22 22" fill="none"><path d="M20 11H3M10 4l-7 7 7 7" /></svg></button> : silang}
    {maju !== undefined ? <div class="refil" role="progressbar" aria-valuenow={Math.round(maju * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `calc((100% - 6px)*${Math.min(1, maju)})` }} /></div> : <span style={{ flex: 1 }} />}
    {tetes !== undefined && <Tetes sisa={tetes} maks={tetesMaks} />}
    {hitung !== undefined && <span class="hit">{hitung}</span>}
    {tutor && <TombolTutor saat={tutor} />}
    {mundur && silang}
  </div></header>;
}

/** Arti sebuah kata untuk ditampilkan; tidak pernah melempar. */
export const artiAman = (h: string) => artiKata(h).then(a => a?.a ?? 'arti belum tersedia', () => 'arti gagal dimuat, coba ketuk lagi');
/** Kalimat yang tiap katanya bisa diketuk untuk melihat arti. `sorot` = yang distabilo: kata yang persis sama, atau nomor hurufnya di kalimat itu (boleh sebagian dari satu kata). */
export function KalimatKetuk({ t, pinyin, sorot, saatKetuk }: { t: Token[]; pinyin?: boolean; sorot?: string | { has: (huruf: number) => boolean }; saatKetuk?: (t: Token, arti: string) => void }) {
  const [n, setN] = useState(-1); let huruf = 0;
  const kata = t.map((x, i) => {
    const dari = huruf; huruf += x.h.length;
    const h = typeof sorot !== 'object' ? x.h : [...x.h].reduce<[boolean, string][]>((r, c, j) => { const k = sorot.has(dari + j), z = r[r.length - 1]; if (z?.[0] === k) z[1] += c; else r.push([k, c]); return r; }, []).map(([k, c], j) => (k ? <span key={j} class="srt">{c}</span> : c));
    const isi = <>{pinyin && x.p && <small>{x.p}</small>}<span>{h}</span></>, kelas = `tk ${n === i || x.h === sorot ? 'nyala' : ''}`;
    return x.p && saatKetuk ? <button key={i} class={kelas} aria-pressed={n === i} onClick={async () => { setN(i); saatKetuk(x, await artiAman(x.h)); }}>{isi}</button> : <span key={i} class={kelas}>{isi}</span>;
  });
  // tanda baca ikut kata di sebelahnya, supaya tidak jatuh sendirian ke baris baru
  const rumpun = t.reduce<number[][]>((g, x, i) => { if (i && (TANDA.test(x.h) || BUKA.test(t[i - 1].h))) g[g.length - 1].push(i); else g.push([i]); return g; }, []);
  return <span class="kal" lang="zh-CN">{rumpun.map(g => (g.length > 1 ? <span key={g[0]} class="rp">{g.map(i => kata[i])}</span> : kata[g[0]]))}</span>;
}

/** Daftar pilihan jawaban. `pilih` = indeks yang dipilih (null = belum). Kunci distabilo, jawaban salah disilang merah. */
export function Pilihan({ isi, kunci, pilih, saat, dua }: { isi: { h?: string; t?: string }[]; kunci: number; pilih: number | null; saat: (i: number) => void; dua?: boolean }) {
  useEffect(() => {
    if (pilih !== null) return;
    const k = (e: KeyboardEvent) => { const i = +e.key - 1; if (i >= 0 && i < isi.length) saat(i); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  return <div class={`pil ${dua ? 'dua' : ''}`}>{isi.map((x, i) => {
    const buka = pilih !== null;
    return <button key={i} disabled={buka} class={buka ? (i === kunci ? 'kunci' : i === pilih ? 'keliru' : 'lain') : ''} onClick={() => saat(i)}>
      {!dua && <span class="no" aria-hidden="true">{'甲乙丙丁'[i]}</span>}
      {x.h && <span class="h" lang="zh-CN">{x.h}</span>}{x.t && <span>{x.t}</span>}
      {buka && i === pilih && <Tanda jenis={i === kunci ? 'centang' : 'silang'} />}
    </button>;
  })}</div>;
}

export function Kaki({ children }: { children: ComponentChildren }) { return <div class="kaki">{children}</div>; }
