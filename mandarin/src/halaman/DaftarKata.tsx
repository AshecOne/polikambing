import './lembar.css';
import { useMemo } from 'preact/hooks';
import type { Bab } from '../inti/tipe';
import { kataDari } from '../inti/data';
import { jatuhTempo, tinta } from '../inti/simpan';
import { Bilah, Dengar, fokuskan, Kaki } from '../ui/Dasar';

const STATUS = ['belum', 'sedang dihafal', 'sudah kuat'];
/** Isi satu bab sebagai daftar: hanzi, pinyin, arti, dan keadaannya. Untuk melihat-lihat, dan untuk pembaca layar. `terkunci`: `mulai` membuka jalan lewat tes, bukan pelajarannya. */
export function DaftarKata({ bab, mulai, keluar, terkunci }: { bab: Bab; mulai: () => void; keluar: () => void; terkunci?: boolean }) {
  const kata = useMemo(() => bab.kata.map(i => kataDari(i)!).filter(Boolean), [bab]);
  const n = kata.filter(k => tinta(k.i)).length;
  return <><Bilah keluar={keluar} /><main class="kertas dfk">
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>{bab.judul}</h1>
    <p class="ket">{kata.length} kata{n ? `, ${n} sudah dipelajari` : ''}.</p>
    <ul class="dk">{kata.map(k => <li key={k.i}><Dengar kata={k} label={`Dengarkan ${k.h}`} /><span class={`h han s${tinta(k.i)}`} lang="zh-CN">{k.h}</span>
      <span class="ar"><span class="py">{k.p}</span><br />{k.a}<br /><small>{STATUS[tinta(k.i)]}{tinta(k.i) > 0 && jatuhTempo(k.i) ? ', perlu diulang' : ''}</small></span></li>)}</ul>
    <Kaki><button class="tbl penuh" onClick={mulai}>{terkunci ? 'Buka lewat tes' : !n ? 'Mulai belajar' : n < kata.length ? 'Lanjut belajar' : 'Uji lagi'}</button></Kaki>
  </main></>;
}
