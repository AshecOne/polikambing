import { useState } from 'preact/hooks';
import type { Soal } from '../inti/soal';
import type { Jawab } from '../inti/tesjalan';
import { alamatGambar, namaGambar } from '../inti/gambar';
import { sfx } from '../inti/bunyi';
import { acak } from '../inti/util';
import { fokuskan, GambarSuara } from '../ui/Dasar';
import { Hanzi } from '../ui/Hanzi';
import { TeksSoal } from '../ui/Kuis';
import { Susun } from '../ui/Susun';

/** Bagian dialog yang sedang terdengar: isinya, atau pertanyaannya di akhir. */
export type Berbunyi = '' | 'isi' | 'tanya';
/** Satu soal di kertas ujian: tanpa umpan balik, jawabannya masih bisa diganti. `sisa` = berapa kali lagi rekamannya boleh diputar. */
export function IsiSoal({ x, no, j, isi, sisa = 0, bagian = '', dengar }: { x: Soal; no: number; j?: Jawab | null; isi: (v: Jawab) => void; sisa?: number; bagian?: Berbunyi; dengar?: () => void }) {
  const [pilihan, setP] = useState<string[] | null>(null);   // menulis tanpa menggambar
  const bunyi = x.j === 'pilih' && !!x.suara;
  const pilih = (k: number) => { if (x.j !== 'pilih') return; sfx.gores(); isi({ i: k, ok: k === x.kunci }); };
  // seperti radio biasa: Tab masuk sekali, panah berpindah pilihan, angka langsung memilih
  const tombol = (e: KeyboardEvent) => {
    if (x.j !== 'pilih') return;
    const r = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=radio]')], n = x.isi.length, kini = j?.i ?? r.indexOf(document.activeElement as HTMLElement), arah = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    const ke = arah ? (kini < 0 ? (arah > 0 ? 0 : n - 1) : (kini + arah + n) % n) : /^[1-4]$/.test(e.key) && +e.key <= n ? +e.key - 1 : -1;
    if (ke < 0) return;
    e.preventDefault(); pilih(ke); r[ke]?.focus();
  };
  return <section class={`kuis ${x.j === 'pilih' && x.isi[0].g ? 'bgb' : ''}`}><h1 class="t2" tabIndex={-1} ref={fokuskan}>{no}. {x.perintah}</h1>
    {bunyi && <div class="bigspk"><button class={`spk ${bagian ? 'bunyi' : ''}`} disabled={!sisa && !bagian} aria-disabled={!!bagian} onClick={dengar} aria-label="Dengarkan lagi"><GambarSuara /></button><small class="kecil" role="status" aria-live={bagian ? 'off' : 'polite'}>{bagian === 'isi' ? 'Sedang diputar' : bagian ? 'Sekarang pertanyaannya' : sisa > 1 ? 'Bisa diputar dua kali' : sisa ? 'Bisa diputar sekali lagi' : 'Rekamannya sudah habis diputar'}</small></div>}
    {x.j !== 'susun' && <TeksSoal s={x} isi={x.j === 'pilih' && x.kosong !== undefined && j?.i !== undefined ? x.isi[j.i].h : x.j === 'tulis' && j ? j.teks : undefined} />}
    {x.j !== 'tulis' && x.tanya && <p class="tanya">{x.tanya}</p>}
    {x.j === 'tulis' && <p class="tanya">{x.bahas.a}</p>}
    {x.j === 'pilih' && <div class={`pil ${x.dua ? 'dua' : x.isi[0].g ? 'gbr' : ''}`} role="radiogroup" aria-label="Pilihan jawaban" onKeyDown={tombol}>{x.isi.map((o, k) => <button key={k} role="radio" aria-checked={j?.i === k} tabIndex={k === (j?.i ?? 0) ? 0 : -1} class={j?.i === k ? 'kunci' : ''} onClick={() => pilih(k)}>{!x.dua && !o.g && <span class="no" aria-hidden="true">{'甲乙丙丁'[k]}</span>}{o.h && <span class="h" lang="zh-CN">{o.h}</span>}{o.t && <span>{o.t}</span>}{o.g && <i role="img" aria-label={namaGambar(o.g)} style={`-webkit-mask-image:url(${alamatGambar(o.g)});mask-image:url(${alamatGambar(o.g)})`} />}</button>)}</div>}
    {x.j === 'susun' && <Susun tes potong={x.potong} benar={x.benar} juga={x.juga} awal={j?.urut} saatJawab={(ok, teks, urut) => isi({ ok, teks, urut })} />}
    {x.j === 'tulis' && (j && !pilihan ? <p class="ket">Aksara ini sudah ditulis.</p>
      : pilihan ? <div class="pil dua" role="group" aria-label="Pilih aksaranya">{pilihan.map(c => <button key={c} aria-pressed={j?.teks === c} class={j?.teks === c ? 'kunci' : ''} onClick={() => { sfx.gores(); isi({ ok: c === x.aksara, teks: c }); }}><span class="h" lang="zh-CN">{c}</span></button>)}</div>
        : <><div class="ptulis" style={{ '--s': 'calc(var(--u)*6)' }}><Hanzi c={x.aksara} mode="kuis" jiplak={false} bantuan={false} saatSelesai={n => isi({ ok: n <= 3, teks: x.aksara })} /></div>
          {x.lain.length > 0 && <p class="lwt"><button class="taut" onClick={() => setP(acak([x.aksara, ...x.lain]))}>Tidak bisa menggambar? Pilih dari empat aksara</button></p>}</>)}
  </section>;
}
