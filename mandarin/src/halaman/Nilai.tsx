import { useMemo, useState } from 'preact/hooks';
import type { Cakap, Level } from '../inti/tipe';
import { atur, LULUS, type HasilTes } from '../inti/simpan';
import { HANZI_BAGIAN, NAMA_BAGIAN, UJIAN, type Butir } from '../inti/tes';
import type { BagianTes, SoalPilih } from '../inti/soal';
import { namaGambar } from '../inti/gambar';
import type { Jawab } from '../inti/tesjalan';
import { angka, NAMA_LEVEL } from '../inti/util';
import { fokuskan, Tanda } from '../ui/Dasar';

const sebut = (o: SoalPilih['isi'][number]) => o.h ?? o.t ?? `gambar ${namaGambar(o.g!)}`;
const LATIH: Record<BagianTes, string> = { dengar: 'Latih dengan Dikte dan Garis Nada.', baca: 'Latih dengan Lima Sebaris dan bacaan di Belajar.', tulis: 'Latih dengan Tulis dan Jalur.' };
const hanzi = (t: { h: string }[]) => t.map(x => x.h).join('');
/** Yang tadi hanya terdengar: percakapan per tokoh, pertanyaannya, dan jawaban yang benar. */
const Percakapan = ({ d }: { d: Cakap }) => <>
  <ul class="ckp">{d.k.map((x, i) => <li key={i} class={d.i[0] === 'm' ? 'satu' : ''}>{d.i[0] === 'd' && <><b class="han" lang="zh-CN" aria-hidden="true">{x.s === 'p' ? '女' : '男'}</b><span class="sr">{x.s === 'p' ? 'Perempuan: ' : 'Laki-laki: '}</span></>}<div><p class="han" lang="zh-CN">{hanzi(x.t)}</p><p>{x.a}</p></div></li>)}</ul>
  <p class="han tyc" lang="zh-CN">{hanzi(d.q.t)}</p><p>{d.q.a}</p>
  <p class="jwb"><b class="han" lang="zh-CN">{d.o[d.b].h}</b> {d.o[d.b].a}</p></>;
export interface PropsNilai { j: (Jawab | null)[]; b: Butir[]; h: HasilTes; saran?: { level: Level; lain?: Level }; terbuka?: Level }   // `terbuka` = level yang baru saja dibuka oleh kelulusan ini
/** Kertas yang sudah diperiksa pulpen merah. */
export function Nilai({ j, b, h, saran, terbuka, selesai, ke }: PropsNilai & { selesai: () => void; ke: (r: 'belajar' | 'main') => void }) {
  const [semua, setS] = useState(false);
  const u = h.l ? UJIAN[h.l] : null, batas = u ? LULUS * h.maks : 0, lulus = h.n >= batas;
  const lemah = useMemo(() => [...h.b].sort((a, c) => a[1] / a[2] - c[1] / c[2])[0], [h]);
  const tampil = b.map((x, i) => ({ x, i, j: j[i] })).filter(q => semua || !q.j?.ok);
  const perLevel = saran ? ([1, 2, 3, 4, 5, 6] as Level[]).map(l => { const q = b.map((x, i) => (x.l === l ? !!j[i]?.ok : null)).filter(x => x !== null); return [l, q.filter(Boolean).length, q.length] as const; }).filter(x => x[2]) : [];
  const Baris = ({ nama, y, n }: { nama: preact.ComponentChildren; y: number; n: number }) => <li><span>{nama}</span><span class="strip" aria-hidden="true">{Array.from({ length: n }, (_, k) => <i key={k} class={k < y ? 'y' : ''} />)}</span><b>{y}/{n}</b></li>;
  return <main class="kertas nil">
    <div class="nilai"><span class="angka han">{h.n}</span><svg viewBox="0 0 120 16" class="td" aria-hidden="true"><path pathLength={1} d="M3 6C40 2 80 8 117 3" /><path pathLength={1} d="M9 13C46 9 78 14 110 10" /></svg><span class="satuan">dari {h.maks}</span></div>
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>{saran ? `Mulai dari ${NAMA_LEVEL[saran.level]}` : lulus ? 'Lulus' : 'Belum lulus'}</h1>
    <p class="ket">{saran
      ? <>{saran.level === 1 ? 'HSK 1 adalah tempat mulai yang pas.' : `Soal di bawah ${NAMA_LEVEL[saran.level]} sebagian besar kamu jawab benar.`}{saran.lain ? ` Hasilnya belum tegas: ${NAMA_LEVEL[saran.lain]} juga mungkin cocok. Coba bab pertamanya, lalu pilih yang terasa pas.` : ''}</>
      : <>{terbuka && <><b>{NAMA_LEVEL[terbuka]} sekarang terbuka.</b> </>}{u?.lulus ? `Batas lulus HSK ${h.l} adalah ${u.lulus} dari ${u.maks}.` : 'HSK tidak mencantumkan batas lulus level ini; garis di sini memakai 60%.'} {lemah[1] < lemah[2] && `Bagian terlemah: ${NAMA_BAGIAN[lemah[0] as BagianTes].toLowerCase()}. ${LATIH[lemah[0] as BagianTes]}`}</>}</p>
    <ul class="bgn">{saran ? perLevel.map(([l, y, n]) => <Baris key={l} nama={<span class="han">{NAMA_LEVEL[l]}</span>} y={y} n={n} />)
      : h.b.map(x => <Baris key={x[0]} nama={<><span class="han" lang="zh-CN" aria-hidden="true">{HANZI_BAGIAN[x[0] as BagianTes]}</span> {NAMA_BAGIAN[x[0] as BagianTes]}</>} y={x[1]} n={x[2]} />)}</ul>
    <div class="jd"><h2 class="t2">{semua ? 'Semua jawaban' : tampil.length ? `${angka(tampil.length)} coretan` : 'Tidak ada coretan merah'}</h2><button class="taut" onClick={() => setS(!semua)}>{semua ? 'Hanya yang salah' : 'Lihat semua'}</button></div>
    <ol class="prs">{tampil.map(({ x: { s }, i, j: v }) => <li key={i}><span class="no">{i + 1}</span><div>
      {s.j === 'pilih' && s.bukti && <p><b>{s.tanya}</b> {s.isi[s.kunci].h ?? s.isi[s.kunci].t}</p>}
      {s.j === 'pilih' && s.suara?.cakap ? <Percakapan d={s.suara.cakap} /> : s.bahas ? <><p class="han hz1" lang="zh-CN">{s.bahas.t.map(t => t.h).join('')}</p><p>{s.bahas.a}</p></> : <><p class="han hz1" lang="zh-CN">{s.ref[0].h} <span class="py">{s.ref[0].p}</span></p><p>{s.ref[0].a}</p></>}
      {!v?.ok && <p class="slh">{!v || (s.j === 'pilih' && v.i === undefined) ? (saran ? 'Dijawab “Tidak tahu”.' : 'Tidak dijawab.') : s.j === 'pilih' ? <>Jawabanmu: <s>{sebut(s.isi[v.i!])}</s>{s.suara?.cakap && ` ${s.suara.cakap.o.find(o => o.h === s.isi[v.i!].h)?.a ?? ''}`}{(s.kosong !== undefined || s.isi[0].g) && <>, seharusnya {sebut(s.isi[s.kunci])}</>}</> : s.j === 'susun' ? <>Susunanmu: <s>{v.teks}</s></> : v.teks !== s.aksara ? <>Pilihanmu: <s>{v.teks}</s>, seharusnya {s.aksara}</> : 'Terlalu banyak goresan meleset.'}</p>}
    </div><Tanda jenis={v?.ok ? 'centang' : 'silang'} /><span class="sr">{v?.ok ? 'benar' : 'salah'}</span></li>)}</ol>
    <div class="kaki dua">{saran ? <button class="tbl" onClick={() => { atur({ lingkup: saran.level }); ke('belajar'); }}>Buka {NAMA_LEVEL[saran.level]}</button> : terbuka ? <button class="tbl" onClick={() => { atur({ lingkup: terbuka }); ke('belajar'); }}>Buka {NAMA_LEVEL[terbuka]}</button> : <button class="tbl" onClick={() => ke('main')}>Latih di Main</button>}<button class="tbl garis" onClick={selesai}>Selesai</button></div>
  </main>;
}
