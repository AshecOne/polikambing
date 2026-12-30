import { useEffect, useState } from 'preact/hooks';
import type { Kata } from '../inti/tipe';
import { goresan } from '../inti/data';
import { sfx } from '../inti/bunyi';
import { HAN, pecahPinyin } from '../inti/util';
import { Dengar, fokuskan, Kaki, Petak } from '../ui/Dasar';
import { Hanzi } from '../ui/Hanzi';

const sisi = (n: number) => Math.min(2.75, 8 / n);
const Nilai = ({ saat }: { saat: (ok: boolean) => void }) => <Kaki><div class="dua2">
  <button class="tbl garis" onClick={() => { sfx.salah(); saat(false); }}>Lupa</button><button class="tbl" ref={fokuskan} onClick={() => { sfx.benar(); saat(true); }}>Ingat</button></div></Kaki>;

/** Mengingat: hanya artinya yang terlihat. Pengguna mengingat hanzi dan bunyinya, membuka, lalu menilai dirinya sendiri. */
export function Ingat({ k, susul, saat }: { k: Kata; susul?: boolean; saat: (ok: boolean) => void }) {
  const [buka, setB] = useState(false), n = [...k.h].length;
  return <main class="kertas lmb"><div class="kuis igt2">
    <h1 class="t2" tabIndex={-1} ref={fokuskan}>{susul ? 'Yang tadi, sekali lagi' : 'Ingat hanzinya, lalu buka'}</h1>
    <p class="art">{k.a}<small>{k.k && `${k.k}, `}{n} aksara</small></p>
    <div class="ptk" role="status">{buka ? <><span class="sr" lang="zh-CN">{k.h}</span><span aria-hidden="true" lang="zh-CN"><Petak h={k.h} p={k.p} s={sisi(n)} /></span><div class="dgr"><Dengar kata={k} otomatis /></div></>
      : <Petak h={' '.repeat(n)} s={sisi(n)} class="kosong2" />}</div>
    {buka ? <><p class="kecil tgh">Apakah ini yang tadi kamu ingat?</p><Nilai saat={saat} /></>
      : <Kaki><button class="tbl penuh" onClick={() => { sfx.gores(); setB(true); }}>Buka hanzinya</button></Kaki>}
  </div></main>;
}

/** Menulis satu aksara dari arti dan pinyinnya. Yang tidak bisa menggambar boleh menulis di kertas, membuka, lalu menilai sendiri. */
export function TulisSatu({ k, ke, saat }: { k: Kata; ke: number; saat: (ok: boolean) => void }) {
  const h = [...k.h], suku = pecahPinyin(k.p, h.filter(c => HAN.test(c)).length);
  const [bisa, setBisa] = useState<boolean | null>(null), [n, setN] = useState<boolean | null>(null), [buka, setB] = useState(false);
  useEffect(() => { let hidup = true; goresan(h[ke]).then(g => hidup && setBisa(!!g), () => hidup && setBisa(false)); return () => { hidup = false; }; }, []);
  if (bisa === false) return <Ingat k={k} saat={saat} />;
  return <main class="kertas lmb"><div class="kuis igt2">
    <h1 class="t2" tabIndex={-1} ref={fokuskan}>Tulis aksara yang kosong</h1>
    <p class="art">{k.a}<small>{k.p}</small></p>
    <p class="besar2 han" lang="zh-CN">{h.map((c, i) => <span key={i} class={i === ke ? 'lob' : ''}>{i !== ke ? c : n !== null || buka ? c : <small>{suku[i]}</small>}</span>)}</p>
    {!buka && bisa && <div class="ptulis" style={{ '--s': 'calc(var(--u)*6)' }}><Hanzi c={h[ke]} mode="kuis" jiplak={false} bantuan={3} saatSelesai={m => { const ok = m <= 3; ok ? sfx.benar() : sfx.salah(); setN(ok); }} /></div>}
    <p class="sr" role="status">{n === null ? '' : n ? 'Tepat.' : 'Banyak goresan meleset.'}</p>
    {n !== null ? <><p class="kecil tgh">{n ? 'Tertulis dari ingatan.' : 'Banyak goresan meleset. Aksara ini akan kembali lebih cepat.'}</p><Kaki><button class="tbl penuh" ref={fokuskan} onClick={() => saat(n)}>Lanjut</button></Kaki></>
      : buka ? <><div class="ptk"><span aria-hidden="true" lang="zh-CN"><Petak h={h[ke]} p={suku[ke]} s={4} /></span></div><p class="kecil tgh">Cocokkan dengan tulisanmu.</p><Nilai saat={saat} /></>
        : <p class="lwt"><button class="taut" onClick={() => setB(true)}>Tulis di kertas saja, lalu cocokkan</button></p>}
  </div></main>;
}
