import './kuis.css';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Soal } from '../inti/soal';
import { catat, catatJurus } from '../inti/simpan';
import { sfx } from '../inti/bunyi';
import { Dengar, fokuskan, Kaki, KalimatKetuk, Pilihan } from './Dasar';
import { Susun } from './Susun';
import { Hanzi } from './Hanzi';

/** Teks soal: kata tunggal ditulis besar, kalimat mengalir, bagian kosong jadi petak. */
const TANDA = /^[，。！？；：、）》”’…]+$/;   // ikut kata di depannya, supaya tidak jatuh sendirian ke baris baru
export function TeksSoal({ s, isi }: { s: Extract<Soal, { teks?: unknown }>; isi?: string }) {
  const t = s.teks; if (!t) return null;
  if (t.length === 1) return <p class="besar han" lang="zh-CN">{t[0].h}</p>;
  return <p class="kal soalkal" lang="zh-CN">{t.map((x, i) => i > 0 && TANDA.test(x.h) ? null : <span key={i} class="tk">{i !== s.kosong ? x.h
    : s.j === 'tulis' ? [...x.h].map((c, j) => j === s.ke ? <span class="lob" key={j}>{isi ?? <small>{s.pinyin}</small>}</span> : c)
      : <span class="lob" style={{ minWidth: `${Math.max(1.4, x.h.length)}em` }}>{isi}</span>}{TANDA.test(t[i + 1]?.h ?? '') && t[i + 1].h}</span>)}</p>;
}

/** Satu soal dengan umpan balik langsung (dipakai di pelajaran). Untuk tes, lihat halaman Tes.
    `jawab` dipanggil begitu dijawab, `saat` begitu lanjut: catat progres di `jawab`, supaya tidak hilang kalau halamannya ditutup saat pembahasan masih terbuka. */
export function KuisSoal({ s, saat, jawab, catatan = true, children }: { s: Soal; saat: (benar: boolean) => void; jawab?: (benar: boolean) => void; catatan?: boolean; children?: ComponentChildren }) {
  const [p, setP] = useState<number | null>(null);
  const [n, setN] = useState<boolean | null>(null);
  const tm = useRef(0);
  useEffect(() => { setP(null); setN(null); return () => clearTimeout(tm.current); }, [s]);
  const nilai = (ok: boolean) => {
    setN(ok); ok ? sfx.benar() : sfx.salah();
    if (catatan) { if (s.ref.length === 1) catat(s.ref[0], ok, s.b === 'dengar' ? 'dengar' : s.b === 'tulis' ? 'tulis' : 'arti'); else catatJurus(s.b === 'dengar' ? 'dengar' : 'baca', ok); }
    jawab?.(ok);
    if (ok && s.j === 'pilih' && !s.bahas) tm.current = window.setTimeout(() => saat(true), 750);
  };
  const tunggu = n !== null && !(n && s.j === 'pilih' && !s.bahas);
  const k = s.ref[0], kunci = s.j === 'pilih' ? s.isi[s.kunci].h ?? s.isi[s.kunci].t : s.j === 'susun' ? s.benar : s.aksara;
  return <div class="kuis">
    <h2 class="t2" tabIndex={-1} ref={fokuskan}>{s.perintah}</h2>
    <p class="sr" role="status">{n === null ? '' : n ? 'Tepat.' : `Belum tepat. Jawabannya ${kunci}.`}</p>
    {s.j === 'pilih' && s.suara && <div class="bigspk"><Dengar kata={s.suara.kata} kalimat={s.suara.kalimat} otomatis /></div>}
    {s.j !== 'susun' && <TeksSoal s={s} isi={n !== null ? (s.j === 'tulis' ? s.aksara : s.kosong !== undefined ? s.teks![s.kosong].h : undefined) : undefined} />}
    {s.j !== 'tulis' && s.tanya && <p class="tanya">{s.tanya}</p>}
    {s.j === 'pilih' && <Pilihan isi={s.isi} kunci={s.kunci} pilih={p} dua={s.dua} saat={i => { setP(i); nilai(i === s.kunci); }} />}
    {s.j === 'susun' && <Susun potong={s.potong} benar={s.benar} juga={s.juga} saatJawab={nilai} />}
    {s.j === 'tulis' && <div class="ptulis" style={{ '--s': 'calc(var(--u)*6)' }}><Hanzi c={s.aksara} mode="kuis" jiplak={false} bantuan={3} saatSelesai={m => nilai(m <= 3)} /></div>}
    {n !== null && <div class="bahas">
      {s.j === 'pilih' && s.bukti && <p class="kecil">Buktinya di bacaan:</p>}
      {s.bahas && (n === false || s.j !== 'pilih' || s.suara || s.bukti) ? <><KalimatKetuk t={s.bahas.t} pinyin /><p>{s.bahas.a}</p></>
        : k && <p><span class="han" lang="zh-CN">{k.h}</span> <span class="py">{k.p}</span> · {k.a}</p>}
    </div>}
    {children}
    {tunggu && <Kaki><button class="tbl penuh" ref={fokuskan} onClick={() => saat(n!)}>Lanjut</button></Kaki>}
  </div>;
}
