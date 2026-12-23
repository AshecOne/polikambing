import './kuis.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Soal } from '../inti/soal';
import { catat, catatJurus } from '../inti/simpan';
import { sfx } from '../inti/bunyi';
import { Dengar, Kaki, KalimatKetuk, Pilihan } from './Dasar';
import { Susun } from './Susun';
import { Hanzi } from './Hanzi';

/** Teks soal: kata tunggal ditulis besar, kalimat mengalir, bagian kosong jadi petak. */
export function TeksSoal({ s, isi }: { s: Extract<Soal, { teks?: unknown }>; isi?: string }) {
  const t = s.teks; if (!t) return null;
  if (t.length === 1) return <p class="besar han" lang="zh-CN">{t[0].h}</p>;
  return <p class="kal soalkal" lang="zh-CN">{t.map((x, i) => i !== s.kosong ? <span key={i} class="tk">{x.h}</span>
    : s.j === 'tulis' ? <span key={i} class="tk">{[...x.h].map((c, j) => j === s.ke ? <span class="lob" key={j}>{isi ?? <small>{s.pinyin}</small>}</span> : c)}</span>
      : <span key={i} class="tk"><span class="lob" style={{ minWidth: `${Math.max(1.4, x.h.length)}em` }}>{isi}</span></span>)}</p>;
}

/** Satu soal dengan umpan balik langsung (dipakai di pelajaran). Untuk tes, lihat halaman Tes. */
export function KuisSoal({ s, saat, catatan = true }: { s: Soal; saat: (benar: boolean) => void; catatan?: boolean }) {
  const [p, setP] = useState<number | null>(null);
  const [n, setN] = useState<boolean | null>(null);
  const tm = useRef(0);
  useEffect(() => { setP(null); setN(null); return () => clearTimeout(tm.current); }, [s]);
  const nilai = (ok: boolean) => {
    setN(ok); ok ? sfx.benar() : sfx.salah();
    if (catatan) { if (s.ref.length === 1) catat(s.ref[0], ok, s.b === 'dengar' ? 'dengar' : s.b === 'tulis' ? 'tulis' : 'arti'); else catatJurus(s.b === 'dengar' ? 'dengar' : 'baca', ok); }
    if (ok && s.j === 'pilih' && !s.bahas) tm.current = window.setTimeout(() => saat(true), 750);
  };
  const tunggu = n !== null && !(n && s.j === 'pilih' && !s.bahas);
  const k = s.ref[0];
  return <div class="kuis">
    <h2 class="t2">{s.perintah}</h2>
    {s.j === 'pilih' && s.suara && <div class="bigspk"><Dengar kata={s.suara.kata} kalimat={s.suara.kalimat} otomatis /></div>}
    {s.j !== 'susun' && <TeksSoal s={s} isi={n !== null ? (s.j === 'tulis' ? s.aksara : s.kosong !== undefined ? s.teks![s.kosong].h : undefined) : undefined} />}
    {s.j !== 'tulis' && s.tanya && <p class="tanya">{s.tanya}</p>}
    {s.j === 'pilih' && <Pilihan isi={s.isi} kunci={s.kunci} pilih={p} dua={s.dua} saat={i => { setP(i); nilai(i === s.kunci); }} />}
    {s.j === 'susun' && <Susun potong={s.potong} benar={s.benar} saatJawab={nilai} />}
    {s.j === 'tulis' && <div class="ptulis" style={{ '--s': 'calc(var(--u)*6)' }}><Hanzi c={s.aksara} mode="kuis" jiplak={false} bantuan={3} saatSelesai={m => nilai(m <= 3)} /></div>}
    {n !== null && <div class="bahas">
      {s.bahas && (n === false || s.j !== 'pilih' || s.suara) ? <><KalimatKetuk t={s.bahas.t} pinyin /><p>{s.bahas.a}</p></>
        : k && <p><span class="han" lang="zh-CN">{k.h}</span> <span class="py">{k.p}</span> · {k.a}</p>}
    </div>}
    {tunggu && <Kaki><button class="tbl penuh" autofocus onClick={() => saat(n!)}>Lanjut</button></Kaki>}
  </div>;
}
