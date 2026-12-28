import './rapor.css';
import { useState } from 'preact/hooks';
import type { PropsHal } from '../app';
import type { Jurus, Level } from '../inti/tipe';
import { useBahan } from '../inti/data';
import { atur, hapusSemua, kartuDari, KUAT, kuatKah, NAMA_TERAMPIL, nomorPunya, TERAMPIL, tinta, useSimpan } from '../inti/simpan';
import { hapusDraf } from '../inti/karangan';
import { hapusJalan } from '../inti/tesjalan';
import { angka, NAMA_LEVEL } from '../inti/util';
import { Gagal } from '../ui/Gagal';
import { Kepala } from '../ui/Kepala';
import { daftarLapor } from '../permainan/lapor';
import { SalinLaporan } from '../permainan/Laporan';
import { Cadangan } from './Cadangan';

const JURUS: [Jurus[], string][] = [[['nada'], 'Mendengar nada'], [['dengar', 'dikte', 'embus'], 'Menangkap bunyi'], [['arti', 'lima'], 'Tahu artinya'], [['tulis'], 'Menulis hanzi'], [['rakit'], 'Bagian hanzi'], [['jalur'], 'Susunan kalimat'], [['sisip'], 'Kata kecil'], [['baca'], 'Membaca']];
const Batang = ({ kuat, sedang, dari }: { kuat: number; sedang: number; dari: number }) => <span class="btg" role="img" aria-label={`${angka(kuat)} kuat, ${angka(sedang)} sedang dihafal, dari ${angka(dari)}`}><i class="b" style={{ width: `${(kuat / (dari || 1)) * 100}%` }} /><i class="a" style={{ width: `${(sedang / (dari || 1)) * 100}%` }} /></span>;

export function Rapor({ ke }: PropsHal) {
  const s = useSimpan(), { bahan, galat, ulangi } = useBahan(0);
  const [pesan, setP] = useState(''), [yakin, setY] = useState(false);
  const [adaLapor] = useState(() => daftarLapor().length > 0);
  const punya = nomorPunya();
  return <main class="kertas rpr">
    <Kepala ke={ke} level={false} />
    <h1 class="t1">Rapor</h1>
    {galat ? <Gagal pesan="Daftar kata gagal dibuka." ulangi={ulangi} /> : <ul class="lvl">{([1, 2, 3, 4, 5, 6] as Level[]).map(l => {
      const k = bahan?.kata.filter(x => x.l === l) ?? [], a = k.filter(x => tinta(x.i) === 1).length, b = k.filter(x => tinta(x.i) === 2).length;
      return <li key={l}><span class="han">{NAMA_LEVEL[l]}</span><Batang kuat={b} sedang={a} dari={k.length} /><span class="n">{angka(a + b)}/{angka(k.length)}</span></li>;
    })}</ul>}
    <div class="kecil ct"><p class="ktr"><span><i class="b" />Kuat</span><span><i class="a" />Sedang dihafal</span></p>
      <p>Kuat berarti kemungkinan besar masih kamu ingat {KUAT} hari setelah ulangan terakhir. Perlu beberapa kali tepat di hari yang berbeda, dan warnanya turun lagi kalau terlalu lama tidak diulang.</p></div>
    {punya.length > 0 && <><h2 class="t2">Yang diingat</h2>
      <ul class="lvl">{TERAMPIL.map(t => {
        const k = punya.map(i => kartuDari(i, t)).filter(x => !!x), b = k.filter(x => kuatKah(x)).length;
        return <li key={t}><span class="han">{NAMA_TERAMPIL[t]}</span><Batang kuat={b} sedang={k.length - b} dari={punya.length} /><span class="n">{angka(k.length)}/{angka(punya.length)}</span></li>;
      })}</ul>
      <p class="kecil ct">Arti, bunyi, dan tulisan dijadwalkan sendiri-sendiri, dari kata yang pernah kamu latih. Bunyi mulai ditanya setelah artinya bertahan beberapa hari; tulisan setelah pernah dilatih di Tulis atau Rakit.</p></>}
    <h2 class="t2">Keterampilan</h2>
    <ul class="jrs">{JURUS.map(([js, nama]) => {
      const [y, t] = js.reduce(([p, q], j) => [p + (s.jurus[j]?.[0] ?? 0), q + (s.jurus[j]?.[1] ?? 0)], [0, 0]), n = y + t, p = n ? y / n : 0;
      return <li key={nama}><span>{nama}</span><span class="sep" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} class={n && i < Math.round(p * 10) ? 'y' : ''} />)}</span><span class="n">{n ? `${Math.round(p * 100)}% dari ${angka(n)}` : 'belum ada'}</span></li>;
    })}</ul>
    <h2 class="t2">Pengaturan</h2>
    <div class="atr">
      <label><input type="checkbox" id="atur-suara" checked={s.atur.suara} onChange={e => atur({ suara: e.currentTarget.checked })} /> Bunyi pulpen dan umpan balik</label>
      <label><input type="checkbox" id="atur-kontras" checked={s.atur.kontras} onChange={e => atur({ kontras: e.currentTarget.checked })} /> <span>Kontras tinggi<small>Hanzi pucat, garis bantu, dan tulisan kecil dibuat lebih gelap</small></span></label>
    </div>
    <h2 class="t2">Cadangan</h2>
    <div class="atr"><Cadangan /></div>
    {adaLapor && <><h2 class="t2">Jawaban yang kamu tandai</h2>
      <div class="atr"><p>Jawaban di Jalur dan Sisip yang menurutmu juga benar. Salin daftarnya kalau mau menanyakannya ke guru.</p><SalinLaporan bisaHapus /></div></>}
    <h2 class="t2">Mulai dari kosong</h2>
    <div class="atr"><p>Hanya progres Mandarin yang dihapus. Salin cadangan dulu kalau ragu.</p>
      <div class="br"><button class="taut mrh" onClick={() => { if (yakin) { hapusSemua(); hapusJalan(); hapusDraf(); setP('Buku kosong lagi.'); } setY(!yakin); }}>{yakin ? 'Ya, hapus semua progres Mandarin' : 'Hapus progres Mandarin'}</button>{yakin && <button class="taut" onClick={() => setY(false)}>Batal</button>}</div>
      <p role="status">{pesan}</p>
    </div>
    <h2 class="t2">Dari mana materinya</h2>
    <p class="ct">Semua kata, kalimat, audio, dan pola diambil dari sumber terbuka. <button class="taut" onClick={() => ke('sumber')}>Lihat daftar sumber dan lisensi</button></p>
  </main>;
}
