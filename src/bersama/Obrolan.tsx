/* Layar "Tanya kambing" untuk semua ruang bahasa. Alur dan susunannya sama; rupanya diatur CSS tiap ruang (.tka dan turunannya). */
import { render, type ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { KepalaKambing } from './Pulang';
import { KOMUNITAS } from './komunitas';
import { ADEGAN, ALASAN, JATAH, MAKS_PESAN, pecah, susun, useTanya, type Bahas, type NamaAdegan, type NamaRuang, type Pesan } from './tanya';

export interface PropsObrolan {
  ruang: NamaRuang; bahasa: string; level: string; langit?: string; bahas?: Bahas;
  /** Pertanyaan yang tinggal ditekan. */
  saran: string[];
  /** Bunyikan kata atau kalimat bahasa ruang ini. */
  ucap: (teks: string) => void; diam: () => void; tutup: () => void; children?: ComponentChildren;
  /** Tombol kembali milik ruangnya. */
  useKembali: (f: () => void) => void;
}
/** Digambar langsung di <body>, supaya aturan CSS tempat tombolnya berada tidak ikut berlaku di dalamnya. */
export function DiBadan({ children }: { children: ComponentChildren }) {
  const w = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => { const e = document.createElement('div'); document.body.append(e); w.current = e; return () => { render(null, e); e.remove(); }; }, []);
  useLayoutEffect(() => render(children, w.current!));
  return null;
}
const Ikon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const KODE = { mandarin: 'zh', jerman: 'de' } as const, BAHASA = { zh: 'zh-CN', de: 'de' } as const;

export function Obrolan(p: PropsObrolan) {
  const [adegan, setAdegan] = useState<NamaAdegan | null>(null), dlg = useRef<HTMLDialogElement>(null), asal = useRef(document.activeElement as HTMLElement | null);
  p.useKembali(() => (adegan ? setAdegan(null) : p.tutup()));
  useLayoutEffect(() => {
    const e = dlg.current!, v = window.visualViewport; if (!e.open) e.showModal();
    // Papan ketik HP menutupi bagian bawah layar: tingginya mengikuti bagian yang masih terlihat
    const f = () => { if (v && v.scale < 1.05) { e.style.setProperty('--tinggi', `${v.height}px`); e.style.setProperty('--geser', `${v.offsetTop}px`); } };
    f(); v?.addEventListener('resize', f); v?.addEventListener('scroll', f);
    return () => { v?.removeEventListener('resize', f); v?.removeEventListener('scroll', f); p.diam(); e.close(); asal.current?.focus?.({ preventScroll: true }); };
  }, []);
  return <dialog ref={dlg} class="tka" data-sky={p.langit} aria-labelledby="tka-j" onCancel={e => { e.preventDefault(); p.tutup(); }} onKeyDown={e => { e.stopPropagation(); /* panah dan angka di sini bukan untuk layar di belakangnya */ if (e.key === 'Escape') { e.preventDefault(); p.tutup(); } }} onClick={e => { if (e.target === e.currentTarget) p.tutup(); }}>
    <Isi key={adegan ?? ''} {...p} adegan={adegan} pilih={setAdegan} />{p.children}
  </dialog>;
}

function Isi({ adegan, pilih, ...p }: PropsObrolan & { adegan: NamaAdegan | null; pilih: (a: NamaAdegan | null) => void }) {
  const { pesan, sisa, sibuk, tanya, lapor, berhenti, baru } = useTanya({ ruang: p.ruang, level: p.level, mode: adegan ?? 'tanya', bahas: adegan ? undefined : p.bahas });
  const [teks, setTeks] = useState(''), isi = useRef<HTMLDivElement>(null), kotak = useRef<HTMLTextAreaElement>(null), judul = useRef<HTMLHeadingElement>(null), ikut = useRef(true);
  const kosong = !pesan.length, habis = !sisa && !sibuk, galat = pesan.at(-1)?.st === 'galat' ? pesan.at(-1)! : null;
  useEffect(() => { if (adegan && kosong) tanya(''); if (matchMedia('(hover:hover) and (pointer:fine)').matches) kotak.current?.focus(); else judul.current?.focus({ preventScroll: true }); }, []);
  // Ikut turun selama jawabannya ditulis, sampai pertanyaannya menyentuh tepi atas: jawaban panjang dibaca dari awalnya, bukan dari ekornya.
  // Pembaca yang menggulir sendiri tidak ditarik kembali.
  const tuju = (e: HTMLElement) => { const x = [...e.querySelectorAll<HTMLElement>('.tka-t,.tka-j')], a = x.at(-2)?.matches('.tka-t') ? x.at(-2) : x.at(-1), bawah = e.scrollHeight - e.clientHeight; return a ? Math.min(bawah, e.scrollTop + a.getBoundingClientRect().top - e.getBoundingClientRect().top - 12) : bawah; };
  useLayoutEffect(() => { const e = isi.current; if (e && ikut.current && !kosong) e.scrollTop = tuju(e); }, [pesan]);
  useLayoutEffect(() => { const e = isi.current; if (!e) return; const o = new ResizeObserver(() => { if (ikut.current && e.querySelector('.tka-t,.tka-j')) e.scrollTop = tuju(e); }); o.observe(e); return () => o.disconnect(); }, []);
  useLayoutEffect(() => { const e = kotak.current; if (!e) return; e.style.height = '0'; e.style.height = `${Math.min(e.scrollHeight, 120)}px`; }, [teks]);
  const kirim = (t: string) => { t = t.trim(); if (!t || sibuk) return; p.diam(); ikut.current = true; setTeks(''); if (!adegan && matchMedia('(pointer:coarse)').matches) kotak.current?.blur(); /* papan ketik menutup supaya jawabannya terbaca */ tanya(t); };
  const [nama, peran] = adegan ? ADEGAN[adegan] : ['Tanya kambing', p.bahas ? `Soal ${p.bahas.nama}` : `${p.bahasa}, ${p.level}`];
  return <>
    <header class="tka-atas">
      <button type="button" class="tka-ikon" aria-label={adegan ? 'Kembali ke Tanya kambing' : 'Tutup'} onClick={() => (adegan ? pilih(null) : p.tutup())}><Ikon d="M14 5L7 12L14 19" /></button>
      <div><h2 id="tka-j" tabIndex={-1} ref={judul}>{nama}</h2><p>{peran}</p></div>
      {!kosong && !sibuk && !(adegan && habis) && <button type="button" class="tka-baru" onClick={() => { p.diam(); baru(); if (adegan) tanya(''); }}>Mulai baru</button>}
    </header>
    <div class="tka-isi" ref={isi} role="log" aria-live="polite" aria-busy={sibuk} onScroll={e => { const x = e.currentTarget; ikut.current = Math.abs(x.scrollTop - tuju(x)) < 60; }}>
      {kosong && !adegan ? <Awal {...p} habis={habis} kirim={kirim} pilih={pilih} /> : pesan.map(x => <Satu key={x.no} x={x} p={p} lapor={a => lapor(x.no, a)} />)}
      {galat && !habis && <button type="button" class="tka-tbl" onClick={() => { ikut.current = true; tanya(galat.t); }}>Coba lagi</button>}
    </div>
    {habis ? <div class="tka-kaki habis"><p role="status">Jatah {JATAH} pertanyaan hari ini sudah habis. Besok terisi lagi.</p><a class="tka-tbl" href={KOMUNITAS} target="_blank" rel="noopener">Tanya di Discord</a></div> : <form class="tka-kaki" onSubmit={e => { e.preventDefault(); kirim(teks); }}>
      {sisa <= 5 && <p class="tka-sisa" role="status">{sisa ? `Sisa ${sisa} pertanyaan hari ini` : 'Ini pertanyaan terakhir hari ini'}</p>}
      <textarea ref={kotak} rows={1} maxLength={MAKS_PESAN} value={teks} enterkeyhint="send" autocomplete="off" aria-label="Tulis pertanyaan" placeholder={adegan ? 'Balas, boleh bahasa Indonesia' : 'Tulis pertanyaan'}
        onInput={e => setTeks(e.currentTarget.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); kirim(teks); } }} />
      {sibuk ? <button type="button" class="tka-kirim" aria-label="Berhenti menjawab" onClick={berhenti}><Ikon d="M7 7H17V17H7Z" /></button> : <button class="tka-kirim" disabled={!teks.trim()} aria-label="Kirim"><Ikon d="M12 20V5M5 12L12 5L19 12" /></button>}
    </form>}
  </>;
}

/** Layar kosong: pertanyaan siap tekan, dan latihan ngobrol kalau tidak sedang membahas sesuatu. */
const Awal = ({ saran, bahas, bahasa, habis, kirim, pilih }: PropsObrolan & { habis: boolean; kirim: (t: string) => void; pilih: (a: NamaAdegan) => void }) => <div class="tka-awal">
  <p class="tka-sapa"><span class="tka-kmb" aria-hidden="true"><KepalaKambing lebar={52} /></span><b>{bahas ? <>Mau tahu apa soal {bahas.nama}?</> : <>Ada yang bikin bingung?</>}</b></p>
  <div class="tka-saran">{saran.map(s => <button type="button" key={s} class="tka-tbl" disabled={habis} onClick={() => kirim(s)}>{s}</button>)}</div>
  {!bahas && <><h3>Latihan ngobrol {bahasa}</h3><div class="tka-adegan">{(Object.keys(ADEGAN) as NamaAdegan[]).map(a => <button type="button" key={a} class="tka-tbl" disabled={habis} onClick={() => pilih(a)}>{ADEGAN[a][0]}</button>)}</div></>}
  <p class="tka-ket">Sehari {JATAH} pertanyaan. Dijawab AI, jadi bisa keliru. Jangan tulis nama atau data pribadi. <a href="../privasi.html">Privasi</a></p>
</div>;

function Satu({ x, p, lapor }: { x: Pesan; p: PropsObrolan; lapor: (alasan: string) => void }) {
  const [buka, setBuka] = useState(false), alasan = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (buka) { alasan.current?.scrollIntoView({ block: 'end' }); alasan.current?.querySelector('button')?.focus({ preventScroll: true }); } }, [buka]);
  return <>
    {x.t && <p class="tka-t"><span class="sr">Kamu: </span>{x.t}</p>}
    <article class={`tka-j ${x.st}`}>
      {x.j ? <Teks isi={x.j} p={p} /> : <p class="tka-kunyah"><span class="tka-kmb" aria-hidden="true"><KepalaKambing lebar={34} /></span>Mengunyah pertanyaanmu</p>}
      {x.potong && <p class="tka-kecil">Jawabannya terpotong karena terlalu panjang.</p>}
      {x.st === 'jadi' && (x.lapor === 'sudah' ? <p class="tka-kecil" role="status">Terima kasih, laporannya sudah masuk.</p> : x.lapor === 'kirim' ? <p class="tka-kecil" role="status">Mengirim laporan</p>
        : buka ? <div class="tka-lapor" ref={alasan} role="group" aria-label="Apa yang salah?">{ALASAN.map(([a, nama]) => <button type="button" key={a} class="tka-tbl" onClick={() => lapor(a)}>{nama}</button>)}</div>
          : <button type="button" class="tka-kecil" aria-expanded={false} onClick={() => setBuka(true)}>{x.lapor === 'gagal' ? 'Laporan gagal terkirim, coba lagi' : 'Laporkan jawaban'}</button>)}
    </article>
  </>;
}

function Teks({ isi, p }: { isi: string; p: PropsObrolan }) {
  const kode = KODE[p.ruang];   // <span>, bukan <button>: kalimat panjang harus bisa pindah baris di tengah
  return <>{susun(isi).map((b, i) => <p key={i} class={`tka-${b.j}`}>{b.j === 'li' && <i aria-hidden="true">{b.awal ? `${b.awal}.` : ''}</i>}{b.j === 'betul' && <b>{b.awal}</b>}<span>{pecah(b.isi).map((x, k) => (x.j === 'teks' ? x.t
    : x.j === kode ? <span role="button" tabIndex={0} key={k} class="tka-ucap" lang={BAHASA[x.j]} title="Dengarkan" onClick={() => p.ucap(x.t)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.ucap(x.t); } }}>{x.t}</span> : <b key={k} lang={BAHASA[x.j]}>{x.t}</b>))}</span></p>)}</>;
}
