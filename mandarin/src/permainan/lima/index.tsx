import './gaya.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Kata, Lingkup, PropsMain } from '../../inti/tipe';
import { useBahan } from '../../inti/data';
import { pengecoh } from '../../inti/soal';
import { pilihKata } from '../../inti/pilih';
import { baca, catat, tinta } from '../../inti/simpan';
import { acak, pecahPinyin } from '../../inti/util';
import { putarKata, sfx, siapkan, diam } from '../../inti/bunyi';
import { Bilah, Dengar, Tanda } from '../../ui/Dasar';
import { pakaiKeyboard, useFokus } from '../fokus';
import { titip } from '../uji';
import { ancaman, JATAH, langkahLawan, lima, N, type Isi } from './papan';

const bagian = (a: string) => a.toLowerCase().split(/[;,(/)]/).map(x => x.trim()).filter(Boolean);
/** dua makna pertama saja, supaya pilihan muat di dua baris */
const ringkas = (a: string) => a.split(';').slice(0, 2).join(';');
const kelas = (k: Kata) => k.k.split(',')[0];

/** Antrean kata untuk satu partai: ±2/3 yang sudah dikenal bila ada. */
function antrean(kata: Kata[], lingkup: Lingkup, pakai: Set<number>): Kata[] {
  let kolam = kata.filter(k => !pakai.has(k.i));
  if (kolam.length < 30) kolam = kata;
  if (!lingkup) {
    // semua level: kata lama dari level mana pun; kata baru tidak melompat jauh di atas yang sudah dikenal
    const atas = Math.max(2, ...kata.filter(k => tinta(k.i)).map(k => k.l));
    kolam = kolam.filter(k => tinta(k.i) || k.l <= atas);
  }
  const q = pilihKata(kolam, 30, 0.35, 'arti');
  // soal pertama yang mudah: sudah dikenal, atau kata terpendek dari level terendah
  const mudah = q.findIndex(k => tinta(k.i) > 0);
  const i = mudah >= 0 ? mudah : q.reduce((m, k, n) => (k.l * 10 + k.h.length < q[m].l * 10 + q[m].h.length ? n : m), 0);
  q.unshift(...q.splice(i, 1));
  return q;
}

function pilihan(k: Kata, semua: Kata[]): Kata[] {
  const arti = bagian(k.a);
  const beda = semua.filter(x => x.i !== k.i && !bagian(x.a).some(a => arti.includes(a)));
  const selevel = beda.filter(x => x.l === k.l);
  const dekat = k.l >= 4 ? selevel.filter(x => x.t === k.t && kelas(x) === kelas(k)) : [];
  const o = pengecoh(k, dekat.length >= 3 ? dekat : selevel.length >= 20 ? selevel : beda, 3);
  return acak([k, ...o]);
}

interface Soal { petak: number; k: Kata; isi: Kata[]; pilih: number | null }

export default function LimaSebaris({ lingkup, onSelesai, onKeluar }: PropsMain) {
  const { bahan, galat } = useBahan(lingkup);
  const [p, setP] = useState<Isi[]>(() => Array(N * N).fill(0));
  const [s, setS] = useState<Soal | null>(null);
  const [langkah, setLangkah] = useState(0);
  const [akhir, setAkhir] = useState<{ j: number[] | null; siapa: 0 | 1 | 2 } | null>(null);
  const [baru, setBaru] = useState(-1);                     // silang lawan terakhir
  const [fokus, setFokus] = useState(27);
  const [rebut, setRebut] = useState(0);                    // petak yang direbut sejak lawan terakhir menghadang
  const [hadang, setHadang] = useState(0);                  // berapa kali lawan menghadang
  const papanEl = useRef<HTMLDivElement>(null), tblLanjut = useRef<HTMLButtonElement>(null);
  const q = useRef<Kata[]>([]), dipakai = useRef(new Set<number>());
  const benar = useRef<Kata[]>([]), salah = useRef<Kata[]>([]), tip = useRef('');
  const sudahJawab = useRef(-1), tamat = useRef(false), timer = useRef(0);
  useEffect(() => () => { clearTimeout(timer.current); diam(); }, []);

  const isiAntrean = () => {
    q.current.push(...antrean(bahan!.kata, lingkup, dipakai.current));
  };
  useEffect(() => {
    if (!bahan) return;
    q.current = []; isiAntrean();
    q.current.slice(0, 6).forEach(k => siapkan(k.au));
  }, [bahan]);

  const menunggu = !!s && s.pilih === null;
  const keliru = !!s && s.pilih !== null && s.isi[s.pilih].i !== s.k.i;

  const selesai = (siapa: 0 | 1 | 2) => {
    if (tamat.current) return;
    tamat.current = true;
    const n = salah.current.length, menang = siapa === 1;
    onSelesai({
      judul: menang ? (n ? 'Lima sebaris!' : 'Lima sebaris tanpa meleset') : siapa === 2 ? 'Lawan lebih dulu lima' : 'Papan penuh, seri',
      menang, skor: menang ? Math.max(10, 100 - 5 * n) : benar.current.length, satuan: menang ? 'poin' : 'kata tepat',
      benar: benar.current, salah: salah.current,
      catatan: tip.current || (hadang ? `Semua arti kamu ingat. Lawan hanya sempat menghadang ${hadang} kali.` : 'Semua arti kamu ingat.'),
    });
  };

  const buka = (c: number) => {
    if (!bahan || akhir || menunggu || keliru || p[c]) return;
    if (!q.current.length) isiAntrean();
    const k = q.current.shift()!;
    dipakai.current.add(k.i);
    q.current.slice(0, 2).forEach(x => siapkan(x.au));
    siapkan(k.au); sfx.gores();
    setFokus(c); setBaru(-1);
    setS({ petak: c, k, isi: pilihan(k, bahan.kata), pilih: null });
  };

  const jawab = (i: number) => {
    if (!s || s.pilih !== null || sudahJawab.current === langkah) return;
    sudahJawab.current = langkah;
    const ok = s.isi[i].i === s.k.i, papan = p.slice();
    setLangkah(langkah + 1);
    setS({ ...s, pilih: i });
    catat(s.k, ok, 'lima');
    (ok ? benar : salah).current.push(s.k);
    if (ok) {
      sfx.benar(); papan[s.petak] = 1;
      // tiap JATAH petak, lawan menghadang satu kali; bukan hukuman, jadi tidak pernah membuat pemain kalah
      const penuh = rebut + 1 >= JATAH && !lima(papan, 1), c = penuh ? langkahLawan(papan, -1, true) : -1;
      if (c >= 0) { papan[c] = 2; setBaru(c); setHadang(hadang + 1); }
      setRebut(penuh ? 0 : rebut + 1);
    }
    else {
      sfx.salah();
      tip.current = `${s.k.h} (${s.k.p}) berarti “${s.k.a}”, bukan “${s.isi[i].a}”.`;
      q.current.splice(Math.min(2, q.current.length), 0, s.k);      // kata yang meleset kembali lagi
      const c = langkahLawan(papan, s.petak);
      if (c >= 0) { papan[c] = 2; setBaru(c); }
    }
    void putarKata(s.k);
    setP(papan);
    const menang = lima(papan, 1), kalah = lima(papan, 2);
    const a = menang ? { j: menang, siapa: 1 as const } : kalah ? { j: kalah, siapa: 2 as const } : papan.every(Boolean) ? { j: null, siapa: 0 as const } : null;
    if (a) {
      setAkhir(a);
      if (a.siapa !== 2 && ok) timer.current = window.setTimeout(() => selesai(a.siapa), 1900);
    }
  };

  useEffect(() => {
    if (!menunggu) return;
    const f = (e: KeyboardEvent) => { const i = +e.key - 1; if (i >= 0 && i < 4) jawab(i); };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });

  const panah = (e: KeyboardEvent) => {
    const d = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N } as Record<string, number>)[e.key];
    if (!d) return;
    e.preventDefault();
    const n = fokus + d;
    if (n < 0 || n >= N * N || (Math.abs(d) === 1 && Math.floor(n / N) !== Math.floor(fokus / N))) return;
    setFokus(n);
    (e.currentTarget as HTMLElement).querySelectorAll('button')[n]?.focus();
  };

  const lanjut = () => { if (akhir) { selesai(akhir.siapa); return; } diam(); setS(null); if (pakaiKeyboard()) papanEl.current?.querySelectorAll('button')[fokus]?.focus(); };
  useFokus(tblLanjut, [keliru]);
  useEffect(() => { titip({ main: 'lima', papan: p, tanya: menunggu, kunci: s ? s.isi.findIndex(x => x.i === s.k.i) : -1, akhir: !!akhir }); }, [p, s, akhir]);

  if (galat) return <><Bilah keluar={onKeluar} /><p class="muat">{galat}</p></>;
  if (!bahan) return <><Bilah keluar={onKeluar} /><p class="muat">Menggaris papan…</p></>;

  const tengah = (c: number) => [c % N + .5, Math.floor(c / N) + .5];
  const garis = (j: number[], geser: number) => {
    const [x1, y1] = tengah(j[0]), [x2, y2] = tengah(j[j.length - 1]);
    const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l;
    let nx = -uy, ny = ux; if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
    const e = geser ? .28 : .42;
    return `M${x1 - ux * e + nx * geser} ${y1 - uy * e + ny * geser} Q${(x1 + x2) / 2 + nx * (geser + .07)} ${(y1 + y2) / 2 + ny * (geser + .07)} ${x2 + ux * e + nx * geser} ${y2 + uy * e + ny * geser}`;
  };
  const k = s?.k, dibuka = !!s && s.pilih !== null;
  const huruf = k ? [...k.h] : [];
  const py = k && (dibuka || (k.l === 1 && baca().atur.pinyin)) ? pecahPinyin(k.p, huruf.length) : null;
  const petunjuk = akhir ? (akhir.siapa === 1 ? 'Lima sebaris!' : akhir.siapa === 2 ? 'Lawan dapat lima.' : 'Papan penuh.')
    : !s ? 'Ketuk petak kosong. Lima sebaris menang.' : '';

  return <>
    <Bilah keluar={onKeluar} hitung={langkah} />
    <main class="kertas lm">
      <div ref={papanEl} class={`lm-papan ${menunggu || keliru || akhir ? 'tahan' : ''}`} role="group" aria-label="Papan lima sebaris. Panah untuk bergerak, Enter untuk memilih petak." onKeyDown={panah}>
        {p.map((v, c) => <button key={c} tabIndex={c === fokus ? 0 : -1} onClick={() => buka(c)}
          class={s?.petak === c && menunggu ? 'pilih' : s?.petak === c && keliru && !v ? 'luput' : c === baru ? 'baru' : ''}
          aria-label={`Baris ${Math.floor(c / N) + 1} kolom ${c % N + 1}: ${v === 1 ? 'milikmu' : v === 2 ? 'milik lawan' : 'kosong'}`}>
          {v === 1 && <Tanda jenis="lingkar" warna="var(--tin)" />}
          {v === 2 && <Tanda jenis="silang" />}
        </button>)}
        <svg class="lm-garis" viewBox={`0 0 ${N} ${N}`} aria-hidden="true">
          {!akhir && ancaman(p).map(j => <path key={j.join()} class="awas" d={garis(j, .42)} pathLength={1} />)}
          {akhir?.j && <path class={`menang ${akhir.siapa === 2 ? 'lawan' : ''}`} d={garis(akhir.j, 0)} pathLength={1} />}
        </svg>
      </div>

      {!k ? <p class="lm-petunjuk">{petunjuk}<br /><span>Jawab artinya dengan benar, petak jadi milikmu. Tiap dua petak yang kamu dapat, lawan menghadang satu kali. Kalau kamu salah, lawan juga melangkah.</span></p> : <>
        <p class="lm-giliran"><span aria-hidden="true">{Array.from({ length: JATAH }, (_, i) => <i key={i} class={i < rebut ? 'isi' : ''} />)}</span>{akhir ? petunjuk : keliru ? 'Kamu meleset, lawan melangkah.' : baru >= 0 ? 'Lawan menghadang.' : `Lawan menghadang ${JATAH - rebut} petak lagi.`}</p>
        <div class="lm-kata" style={{ '--s': `calc(var(--u)*${Math.min(1.5, 4.2 / huruf.length)})` }}>
          <div class="lm-hz">
            <div class="lm-py">{huruf.map((_, i) => <span key={i}>{py?.[i] ?? ''}</span>)}</div>
            <div class="bar" lang="zh-CN">{huruf.map((x, i) => <span key={i} class="kt"><span>{x}</span></span>)}</div>
          </div>
          <div class="lm-sisi">
            {dibuka && <Dengar kata={k} />}
            {keliru ? <button ref={tblLanjut} class="tbl" onClick={lanjut}>{akhir ? 'Hasil' : 'Lanjut'}</button> : <span>{!dibuka ? 'Apa artinya?' : akhir ? '' : 'Petak milikmu'}</span>}
            <span class="sr" aria-live="polite">{!dibuka ? <>Apa arti <span lang="zh-CN">{k.h}</span>?</> : keliru ? `Belum tepat. Artinya ${ringkas(k.a)}.` : 'Benar.'}</span>
          </div>
        </div>
        <div class="lm-pil" role="group" aria-label="Pilihan arti, tekan 1 sampai 4">
          {s!.isi.map((x, i) => <button key={x.i} disabled={dibuka} onClick={() => jawab(i)}
            class={!dibuka ? '' : x.i === k.i ? 'kunci' : i === s!.pilih ? 'keliru' : 'lain'}>
            <span>{ringkas(x.a)}</span>{keliru && i === s!.pilih && <Tanda jenis="silang" />}
          </button>)}
        </div>
      </>}
    </main>
  </>;
}
