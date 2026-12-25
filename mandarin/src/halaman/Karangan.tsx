import { useEffect, useMemo, useState } from 'preact/hooks';
import type { DataLevel, Kata, Level } from '../inti/tipe';
import { bacaDraf, MIN_AKSARA, periksaKarangan, simpanDraf, teksContoh, tugasLevel } from '../inti/karangan';
import { useKembali } from '../inti/kembali';
import { Bilah, fokuskan, Kaki, Tanda } from '../ui/Dasar';

const SENDIRI = ['Isinya menjawab tugasnya', 'Urutannya enak diikuti sampai akhir', 'Tiap kalimat jelas siapa melakukan apa', 'Sudah dibaca ulang, tidak ada aksara tertukar'];
type Langkah = 'tulis' | 'cek' | 'contoh';

/** Latihan karangan: menulis, mencocokkan sendiri, lalu membandingkan dengan bacaan yang bertema sama. Tidak dinilai dan tidak masuk rapor. */
export function Karangan({ l, d, kata, keluar }: { l: Level; d: DataLevel; kata: ReadonlyMap<string, Kata>; keluar: () => void }) {
  const semua = useMemo(() => tugasLevel(d, kata), [d]), min = MIN_AKSARA[l] ?? 80;
  const [ke, setKe] = useState(() => { const draf = bacaDraf(); return Math.max(0, semua.findIndex(t => !draf[t.id])); }), t = semua[ke];
  const [teks, setT] = useState(() => bacaDraf()[t.id] ?? ''), [langkah, setL] = useState<Langkah>('tulis'), [cocok, setC] = useState<boolean[]>([]);
  const pindah = (x: Langkah) => { setL(x); scrollTo(0, 0); };
  const lain = () => { const n = (ke + 1) % semua.length; setKe(n); setT(bacaDraf()[semua[n].id] ?? ''); setC([]); pindah('tulis'); };
  useKembali(langkah === 'tulis' ? keluar : () => pindah(langkah === 'contoh' ? 'cek' : 'tulis'));
  useEffect(() => { document.documentElement.dataset.tinta = langkah === 'tulis' ? 'hitam' : 'merah'; }, [langkah]);   // menulis dengan pulpen hitam, memeriksa dengan pulpen merah
  useEffect(() => () => { document.documentElement.dataset.tinta = 'merah'; }, []);
  const p = periksaKarangan(teks, t);

  if (langkah === 'tulis') return <><Bilah keluar={keluar} maju={p.aksara / min} hitung={`${p.aksara}/${min}`} /><main class="kertas lmb"><div class="krg">
    <h1 class="tgs" tabIndex={-1} ref={fokuskan} key={t.id}>{t.situasi}</h1>
    <ul class="wjb" aria-label="Pakai kata-kata ini">{t.kata.map(k => { const ada = teks.includes(k.h); return <li key={k.h} class={ada ? 'ada' : ''}><b lang="zh-CN">{k.h}</b> {k.a}{ada && <span class="sr">, sudah dipakai</span>}</li>; })}</ul>
    <textarea lang="zh-CN" value={teks} aria-label="Tulisanmu" autocapitalize="off" autocomplete="off" spellcheck={false} placeholder={`Tulis dengan aksara, paling sedikit ${min}, dan pakai semua kata di atas.\n\nBelum bisa mengetik aksara? Tambahkan papan ketik Pinyin di setelan HP.`} onInput={e => { setT(e.currentTarget.value); simpanDraf(t.id, e.currentTarget.value); }} />
    <Kaki><div class="dua2"><button class="tbl garis" onClick={lain}>Tugas lain</button><button class="tbl" disabled={!p.aksara} onClick={() => pindah('cek')}>Cocokkan</button></div></Kaki>
  </div></main></>;

  if (langkah === 'cek') {
    const mesin: [boolean, string, string][] = [
      [!p.belum.length, `${t.kata.length - p.belum.length} dari ${t.kata.length} kata dipakai`, p.belum.length ? `Belum: ${p.belum.join('、')}` : ''],
      [p.aksara >= min, `${p.aksara} aksara`, p.aksara < min ? `Kurang ${min - p.aksara} dari ${min}` : ''],
      [p.tanda, 'Tanda baca Mandarin', p.tanda ? '' : 'Pakai ，dan 。bukan koma dan titik biasa'],
    ];
    return <><Bilah keluar={keluar} /><main class="kertas lmb"><div class="krg">
      <h1 class="t1" tabIndex={-1} ref={fokuskan}>Cocokkan</h1>
      <ul class="ckm">{mesin.map(([ok, nama, ket]) => <li key={nama}><Tanda jenis={ok ? 'centang' : 'silang'} /><span class="sr">{ok ? 'sudah' : 'belum'}: </span><span>{nama}{ket && <small>{ket}</small>}</span></li>)}</ul>
      <div class="ckm" role="group" aria-label="Periksa sendiri">{SENDIRI.map((x, i) => <label key={x}><input type="checkbox" checked={!!cocok[i]} onChange={e => { const v = e.currentTarget.checked; setC(c => SENDIRI.map((_, j) => (j === i ? v : !!c[j]))); }} />{x}</label>)}</div>
      <Kaki><div class="dua2"><button class="tbl garis" onClick={() => pindah('tulis')}>Ubah tulisan</button><button class="tbl" onClick={() => pindah('contoh')}>Lihat contoh</button></div></Kaki>
    </div></main></>;
  }
  const pecah = teksContoh(t.contoh).split(new RegExp(`(${t.kata.map(k => k.h).join('|')})`));
  return <><Bilah keluar={keluar} /><main class="kertas lmb"><div class="krg">
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>Satu contoh</h1>
    <p class="ket">Dari bacaan <span lang="zh-CN">{t.contoh.j}</span> ({t.contoh.ja}) di Belajar. Tulisanmu tidak harus sama.</p>
    <p class="cth" lang="zh-CN">{pecah.map((x, i) => (i % 2 ? <mark key={i}>{x}</mark> : x))}</p>
    <details class="lagi"><summary>Lihat terjemahannya</summary><p>{t.contoh.k.map(k => k.a).join(' ')}</p></details>
    <details class="lagi"><summary>Lihat tulisanmu</summary><p class="cth" lang="zh-CN">{teks}</p></details>
    <Kaki><div class="dua2"><button class="tbl garis" onClick={lain}>Tugas lain</button><button class="tbl" onClick={keluar}>Selesai</button></div></Kaki>
  </div></main></>;
}
