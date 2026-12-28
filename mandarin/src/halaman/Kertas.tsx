import { useEffect, useRef, useState } from 'preact/hooks';
import { useKembali } from '../inti/kembali';
import { HANZI_BAGIAN, NAMA_BAGIAN, PUTAR } from '../inti/tes';
import type { BagianTes } from '../inti/soal';
import { catatJalan, type Jalan, type Jawab, type Mode } from '../inti/tesjalan';
import { diam, putarCakap, putarKalimat, putarKata } from '../inti/bunyi';
import { fokuskan } from '../ui/Dasar';
import { IsiSoal, type Berbunyi } from './IsiSoal';

export const NAMA_MODE: Record<Mode, string> = { kilat: 'Tes kilat', penuh: 'Ukuran ujian', penempatan: 'Tes penempatan' };
export const BAGIAN: BagianTes[] = ['dengar', 'baca', 'tulis'];

/** Pertanyaan sebelum keluar dari tes: boleh dilanjutkan nanti, atau dibuang. */
export function TanyaKeluar({ pesan, nanti, buang, tutup }: { pesan: string; nanti: () => void; buang: () => void; tutup: () => void }) {
  return <div class="tny" role="alertdialog" aria-label="Keluar dari tes"><p tabIndex={-1} ref={fokuskan}>{pesan}</p><button class="tbl" onClick={nanti}>Lanjutkan nanti</button><button class="tbl garis" onClick={tutup}>Kembali ke soal</button><button class="taut" onClick={buang}>Buang tes ini</button></div>;
}

/** Kertas ujian dengan lembar jawaban dan waktu. Tiap perubahan langsung disimpan, jadi tesnya bertahan kalau halamannya tertutup. */
export function Kertas({ jalan, nanti, buang, kumpul }: { jalan: Jalan; nanti: () => void; buang: () => void; kumpul: (j: (Jawab | null)[]) => void }) {
  const { b, m } = jalan;
  const [i, setI] = useState(jalan.i), [j, setJ] = useState(jalan.j);
  const [sisa, setS] = useState(jalan.sisa), [tanya, setT] = useState<'' | 'keluar' | 'kumpul'>('');
  const putar = useRef([...jalan.putar]); const [, segar] = useState(0);
  const [bagian, setB] = useState<Berbunyi>(''), berbunyi = useRef(false);   // dialog yang sedang diputar
  const usai = () => { berbunyi.current = false; setB(''); };
  const akhir = useRef(Date.now() + jalan.sisa * 1000), beres = useRef(false), kini = useRef({ j, i, sisa }); kini.current = { j, i, sisa };
  const simpan = () => { if (!beres.current) catatJalan(jalan.w, { ...kini.current, putar: putar.current }); };
  const serah = () => { if (beres.current) return; simpan(); beres.current = true; diam(); kumpul(kini.current.j); };
  useEffect(() => {
    document.documentElement.dataset.tinta = 'hitam';
    const hitung = () => { const x = Math.max(0, Math.round((akhir.current - Date.now()) / 1000)); kini.current.sisa = x; setS(x); if (!x) serah(); else if (x % 5 === 0) simpan(); };
    let t = window.setInterval(hitung, 500);
    // waktu berhenti selama aplikasinya tidak terlihat (telepon masuk, pindah aplikasi); dialog yang terpotong karenanya tidak dihitung sebagai satu putaran
    const tampak = () => { clearInterval(t); if (document.hidden) { if (berbunyi.current) { putar.current[kini.current.i]--; usai(); } simpan(); diam(); } else { akhir.current = Date.now() + kini.current.sisa * 1000; t = window.setInterval(hitung, 500); } };
    document.addEventListener('visibilitychange', tampak); addEventListener('pagehide', simpan);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tampak); removeEventListener('pagehide', simpan); diam(); document.documentElement.dataset.tinta = 'merah'; };
  }, []);
  useEffect(simpan, [i, j]);
  const x = b[i].s, bunyi = x.j === 'pilih' ? x.suara : undefined, jatah = PUTAR(b[i].l) - (putar.current[i] ?? 0);
  const dengar = () => {
    if (!bunyi || jatah <= 0 || berbunyi.current) return;
    putar.current[i] = (putar.current[i] ?? 0) + 1; simpan(); segar(n => n + 1);
    if (!bunyi.cakap) { void (bunyi.kata ? putarKata(bunyi.kata) : putarKalimat(bunyi.kalimat!)); return; }
    berbunyi.current = true; setB('isi'); void putarCakap(bunyi.cakap, tanya => setB(tanya ? 'tanya' : 'isi')).then(tuntas => { if (tuntas) usai(); });
  };
  useEffect(() => { diam(); usai(); if (!putar.current[i]) dengar(); }, [i]);
  const pindah = (n: number) => { setT(''); setI(n); scrollTo(0, 0); };
  const keluar = () => { setT('keluar'); scrollTo(0, 0); };
  useKembali(tanya ? () => setT('') : keluar);
  const kosong = j.filter(y => !y).length, hal = BAGIAN.filter(q => b.some(y => y.s.b === q)), ringkas = b.length > 20;   // tes panjang: nomor bagian lain diringkas, supaya soalnya tetap terlihat
  return <><header class="bilah tsb"><div><button class="x" onClick={keluar} aria-label="Keluar"><svg viewBox="0 0 22 22" fill="none"><path d="M4 4l14 14M18 4L4 18" /></svg></button>
    <span class="nm">{NAMA_MODE[m]}</span><span class={`hit ${sisa < 60 ? 'gawat' : ''}`} role="timer" aria-label={`Sisa waktu ${Math.floor(sisa / 60)} menit ${sisa % 60} detik`}>{Math.floor(sisa / 60)}.{String(sisa % 60).padStart(2, '0')}</span></div></header>
    <main class="kertas krt">
      {tanya === 'keluar' && <TanyaKeluar pesan="Keluar dulu? Jawabanmu tersimpan, dan waktunya berhenti sampai kamu kembali." nanti={() => { simpan(); nanti(); }} buang={() => { beres.current = true; buang(); }} tutup={() => setT('')} />}
      {tanya === 'kumpul' && <div class="tny" role="alertdialog" aria-label="Kumpulkan tes"><p tabIndex={-1} ref={fokuskan}>{kosong ? `Masih ada ${kosong} soal kosong. Kumpulkan?` : 'Kumpulkan kertasnya?'}</p><button class="tbl" onClick={serah}>Kumpulkan</button><button class="tbl garis" onClick={() => setT('')}>Kembali ke soal</button></div>}
      <div class="ljk" role="group" aria-label="Lembar jawaban">{(ringkas ? [x.b] : hal).map(q => <span key={q} class="grp"><i class="han" aria-hidden="true" title={NAMA_BAGIAN[q]}>{HANZI_BAGIAN[q]}</i>{b.map((y, k) => y.s.b === q && <button key={k} class={`${j[k] ? 'isi' : ''} ${k === i ? 'kini' : ''}`} aria-current={k === i ? 'true' : undefined} aria-label={`Soal ${k + 1}, ${NAMA_BAGIAN[q]}${j[k] ? ', terjawab' : ''}`} onClick={() => pindah(k)}>{k + 1}</button>)}</span>)}
        {ringkas && <div class="bln">{hal.filter(q => q !== x.b).map(q => { const no = b.flatMap((y, k) => (y.s.b === q ? k : [])), isi = no.filter(k => j[k]).length; return <button key={q} aria-label={`${NAMA_BAGIAN[q]}, soal ${no[0] + 1} sampai ${no.at(-1)! + 1}, ${isi} terjawab`} onClick={() => pindah(no.find(k => !j[k]) ?? no[0])}><b class="han">{HANZI_BAGIAN[q]}</b>{isi}/{no.length}</button>; })}</div>}</div>
      <IsiSoal key={i} x={x} no={i + 1} j={j[i]} sisa={jatah} bagian={bagian} dengar={dengar} isi={v => setJ(a => a.map((y, k) => (k === i ? v : y)))} />
      <div class="kaki dua">{i > 0 && <button class="tbl garis" onClick={() => pindah(i - 1)}>Sebelumnya</button>}{i + 1 < b.length ? <button class="tbl" onClick={() => pindah(i + 1)}>{j[i] ? 'Berikutnya' : 'Lewati'}</button> : <button class="tbl" onClick={() => { setT('kumpul'); scrollTo(0, 0); }}>Kumpulkan</button>}</div>
    </main></>;
}
