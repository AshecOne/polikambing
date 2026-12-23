import './rapor.css';
import { h } from 'preact';
import { useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { Jurus, Level } from '../inti/tipe';
import { diHP } from '../inti/android';
import { useBahan } from '../inti/data';
import { atur, eksporTeks, hapusSemua, imporTeks, tinta, useSimpan } from '../inti/simpan';
import { angka, NAMA_LEVEL } from '../inti/util';
import { Kepala } from '../ui/Kepala';

const JURUS: [Jurus[], string][] = [[['nada'], 'Mendengar nada'], [['dengar', 'dikte'], 'Menangkap kata'], [['arti', 'lima'], 'Tahu artinya'], [['tulis'], 'Menulis hanzi'], [['rakit'], 'Bagian hanzi'], [['jalur'], 'Susunan kalimat'], [['sisip'], 'Kata kecil'], [['baca'], 'Membaca']];
export function Rapor({ ke }: PropsHal) {
  const s = useSimpan(), { bahan } = useBahan(0);
  const [pesan, setP] = useState(''), [tempel, setT] = useState<string | null>(null), [yakin, setY] = useState(false);
  return <main class="kertas rpr">
    <Kepala ke={ke} level={false} />
    <h1 class="t1">Rapor</h1>
    <ul class="lvl">{([1, 2, 3, 4, 5, 6] as Level[]).map(l => {
      const k = bahan?.kata.filter(x => x.l === l) ?? [], a = k.filter(x => tinta(x.i) === 1).length, b = k.filter(x => tinta(x.i) === 2).length, n = k.length || 1;
      return <li key={l}><span class="han">{NAMA_LEVEL[l]}</span><span class="btg" role="img" aria-label={`${b} kuat, ${a} sedang dihafal, dari ${k.length}`}><i class="b" style={{ width: `${(b / n) * 100}%` }} /><i class="a" style={{ width: `${(a / n) * 100}%` }} /></span><span class="n">{angka(a + b)}/{angka(k.length)}</span></li>;
    })}</ul>
    <p class="kecil ct">Hitam: ingatan bertahan 14 hari atau lebih. Abu-abu: sedang dihafal.</p>
    <h2 class="t2">Keterampilan</h2>
    <ul class="jrs">{JURUS.map(([js, nama]) => {
      const [y, t] = js.reduce(([p, q], j) => [p + (s.jurus[j]?.[0] ?? 0), q + (s.jurus[j]?.[1] ?? 0)], [0, 0]), n = y + t, p = n ? y / n : 0;
      return <li key={nama}><span>{nama}</span><span class="sep" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} class={n && i < Math.round(p * 10) ? 'y' : ''} />)}</span><span class="n">{n ? `${Math.round(p * 100)}% dari ${angka(n)}` : 'belum ada'}</span></li>;
    })}</ul>
    <h2 class="t2">Pengaturan</h2>
    <div class="atr">
      <label><input type="checkbox" id="atur-suara" checked={s.atur.suara} onChange={e => atur({ suara: e.currentTarget.checked })} /> Bunyi pulpen dan umpan balik</label>
      <p>Progres tersimpan di {diHP ? 'aplikasi' : 'browser'} ini saja. Untuk pindah perangkat, salin cadangannya lalu tempel di sana.</p>
      <div class="br"><button class="taut" onClick={() => navigator.clipboard.writeText(eksporTeks()).then(() => setP('Cadangan tersalin.'), () => setT(eksporTeks()))}>Salin cadangan</button><button class="taut" onClick={() => setT('')}>Tempel cadangan</button>
        <button class="taut" style={{ color: 'var(--merah)' }} onClick={() => { if (yakin) { hapusSemua(); setP('Buku kosong lagi.'); } setY(!yakin); }}>{yakin ? 'Yakin? Hapus semua progres' : 'Hapus progres'}</button></div>
      {tempel !== null && <div><textarea id="cadangan" rows={4} value={tempel} onInput={e => setT(e.currentTarget.value)} aria-label="Teks cadangan" /><button class="tbl" disabled={!tempel} onClick={() => { try { imporTeks(tempel); setP('Cadangan dipulihkan.'); setT(null); } catch { setP('Teks itu bukan cadangan Empat Nada.'); } }}>Pulihkan</button></div>}
      {pesan && <p role="status">{pesan}</p>}
    </div>
    {/* hanya muncul bila dibuka sebagai artifact di claude.ai */ h('claude-share' as 'div', {})}
    <h2 class="t2">Dari mana materinya</h2>
    <p class="ct">Semua kata, kalimat, audio, dan pola diambil dari sumber terbuka. <button class="taut" onClick={() => ke('sumber')}>Lihat daftar sumber dan lisensi</button></p>
  </main>;
}
