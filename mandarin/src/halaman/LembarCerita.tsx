import './lembar.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Cerita, Sambung, SoalBaca, Token } from '../inti/tipe';
import { muatSoalBaca, soalBacaDari } from '../inti/data';
import { atur, tuntas, useSimpan } from '../inti/simpan';
import type { Soal } from '../inti/soal';
import { soalPaham } from '../inti/tes';
import { acak, ambil, HAN, pecahPinyin, tunggu } from '../inti/util';
import { diam, putarKalimat, sfx, siapkan } from '../inti/bunyi';
import { bolehKabar } from '../inti/android';
import { artiAman, Bilah, Dengar, fokuskan, GambarSuara } from '../ui/Dasar';
import { KakiSambung } from '../ui/Hasil';
import { Kambing } from '../ui/Kambing';
import { KuisSoal } from '../ui/Kuis';

/** Bacaan di kertas karangan: satu aksara satu kotak. Ketuk kata untuk arti, kalimatnya ikut tersorot. `lanjut` = bagian sesudah bacaan ini. */
interface PropsCerita { cerita: Cerita; keluar: () => void; lanjut?: Sambung }
export const LembarCerita = (p: PropsCerita) => <Lembar key={p.cerita.id} {...p} />;   // dua bacaan bisa berurutan di jalur
function Lembar({ cerita, keluar, lanjut }: PropsCerita) {
  const s = useSimpan();
  const [pil, setP] = useState<{ k: number; t: number; a: string } | null>(null);
  const [uji, setU] = useState(-1), [benar, setB] = useState(0);
  const [paham, setPaham] = useState<SoalBaca[] | null>(null);
  useEffect(() => { let hidup = true; void muatSoalBaca().then(m => hidup && setPaham(soalBacaDari(m, cerita))); return () => { hidup = false; }; }, [cerita]);
  // soal isi cerita kalau sudah disiapkan; kalau belum, arti tiga kalimatnya
  const soal = useMemo<Soal[]>(() => paham?.length ? paham.map(q => soalPaham(cerita, q, false)) : ambil(cerita.k.filter(k => k.t.length > 3), 3).map((k): Soal => {
    const isi = acak([k, ...ambil(cerita.k.filter(x => x.a !== k.a), 2)]);
    return { j: 'pilih', b: 'baca', perintah: 'Menurut bacaan, kalimat ini berarti…', teks: k.t, isi: isi.map(x => ({ t: x.a })), kunci: isi.indexOf(k), ref: [], bahas: { t: k.t, a: k.a } };
  }), [cerita, paham]);
  const kata = useMemo(() => cerita.k.flatMap((k, ik) => k.t.flatMap((t, it) => (t.p ? [[ik, it] as const] : []))), [cerita]);
  const kotak = useRef<HTMLDivElement>(null);
  // dengarkan semua: kalimat demi kalimat, yang sedang dibacakan tersorot. Hanya kalau seluruh bacaannya punya suara.
  const [suara, setSuara] = useState(-1), putaran = useRef(0);
  const henti = () => { putaran.current++; setSuara(-1); diam(); };
  const semua = async () => {
    henti(); setP(null); bolehKabar();
    const n = putaran.current;
    for (let i = 0; i < cerita.k.length; i++) { setSuara(i); siapkan(cerita.k[i + 1]?.au); await putarKalimat(cerita.k[i]); await tunggu(300); if (putaran.current !== n) return; }
    setSuara(-1);
  };
  useEffect(() => () => { putaran.current++; diam(); }, []);
  useEffect(() => { if (suara >= 0) kotak.current?.querySelectorAll('.klm')[suara]?.querySelector('i')?.scrollIntoView({ block: 'center' }); }, [suara]);

  if (uji >= soal.length) return <><Bilah keluar={keluar} maju={1} /><main class="kertas lmb"><div class="kuis">
    <div class="akh"><Kambing lebar={64} senang /></div>
    <h1 class="t1" tabIndex={-1} ref={fokuskan}>{benar === soal.length ? 'Isinya kamu tangkap semua' : 'Bacaan selesai'}</h1>
    <p class="tanya">{benar} dari {soal.length} soal tepat.</p>
    <p class="lgi"><button class="taut" onClick={() => { setU(-1); setB(0); scrollTo(0, 0); }}>Baca lagi</button></p>
    <KakiSambung lanjut={lanjut} level={cerita.l} keluar={keluar} /></div></main></>;
  if (uji >= 0) return <><Bilah keluar={keluar} maju={uji / soal.length} hitung={`${uji + 1}/${soal.length}`} /><main class="kertas lmb">
    <KuisSoal key={uji} s={soal[uji]} saat={ok => { if (ok) setB(benar + 1); setU(uji + 1); scrollTo(0, 0); if (uji + 1 === soal.length) { tuntas(cerita.id); sfx.tuntas(); } }}>
      {!!paham?.length && <details class="lagi"><summary>Lihat bacaannya lagi</summary><p class="han" lang="zh-CN">{cerita.k.map(k => k.t.map(t => t.h).join('')).join('')}</p></details>}
    </KuisSoal></main></>;

  const ketuk = async (k: number, t: number, x: Token) => { if (suara >= 0) henti(); setP({ k, t, a: '…' }); const a = await artiAman(x.h); setP(p => (p?.k === k && p.t === t ? { k, t, a } : p)); };
  // Satu perhentian Tab untuk seluruh teks: panah kiri dan kanan berpindah kata, Enter membuka artinya.
  const kini = pil ? kata.findIndex(([a, b]) => a === pil.k && b === pil.t) : 0;
  const tombol = (e: KeyboardEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-w]'); if (!el) return;
    const n = +el.dataset.w!, ke = e.key === 'ArrowRight' ? n + 1 : e.key === 'ArrowLeft' ? n - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? kata.length - 1 : e.key === 'Enter' || e.key === ' ' ? n : -1;
    if (ke < 0 || ke >= kata.length) return;
    e.preventDefault();
    const [a, b] = kata[ke]; kotak.current?.querySelector<HTMLElement>(`[data-w="${ke}"]`)?.focus(); void ketuk(a, b, cerita.k[a].t[b]);
  };
  const kalimat = pil ? cerita.k[pil.k] : cerita.k[suara];
  let w = -1;
  return <><Bilah keluar={keluar} /><main class="kertas crt">
    <div class="ats"><div><h1 class="t1" lang="zh-CN" tabIndex={-1} ref={fokuskan}>{cerita.j}</h1><p>{cerita.ja}</p></div>
      {cerita.k.every(k => k.au) && <button class={`spk ${suara < 0 ? '' : 'bunyi'}`} onClick={() => (suara < 0 ? void semua() : henti())} aria-label={suara < 0 ? 'Dengarkan semua' : 'Berhenti'}>{suara < 0 ? <GambarSuara /> : <svg viewBox="0 0 26 26"><path d="M7.5 7.5h11v11h-11z" /></svg>}</button>}
      <button class="taut" onClick={() => atur({ pinyin: !s.atur.pinyin })}>{s.atur.pinyin ? 'Sembunyikan pinyin' : 'Tampilkan pinyin'}</button></div>
    <div class={`kgn ${s.atur.pinyin ? 'dpy' : ''}`} ref={kotak} lang="zh-CN" onKeyDown={tombol} style={s.atur.pinyin ? { paddingTop: 'calc(var(--u)*.5)' } : {}}><i aria-hidden="true" /><i aria-hidden="true" />
      {cerita.k.map((k, ik) => <span key={ik} class={`tb klm ${(pil?.k ?? suara) === ik ? 'kl' : ''}`}>{k.t.map((t, it) => {
        const h = [...t.h], suku = t.p ? pecahPinyin(t.p, h.filter(c => HAN.test(c)).length) : []; let n = 0;
        if (t.p) w++;
        const no = w, aktif = pil?.k === ik && pil.t === it;
        const sel = h.map((c, i) => {
          const ada = HAN.test(c), p = ada ? suku[n++] : '', isi = <>{s.atur.pinyin && p && <small>{p}</small>}{c}</>;
          return t.p && i === 0
            ? <i key={i} class={ada ? '' : 'p'} data-w={no} role="button" tabIndex={no === Math.max(0, kini) ? 0 : -1} aria-label={`${t.h} ${t.p}`} aria-pressed={aktif}>{isi}</i>
            : <i key={i} class={ada ? '' : 'p'} aria-hidden={t.p ? 'true' : undefined}>{isi}</i>;
        });
        return t.p ? <span key={it} class={`tb kt0 ${aktif ? 'kt1' : ''}`} onClick={() => ketuk(ik, it, t)}>{sel}</span> : <span class="tb" key={it}>{sel}</span>;
      })}</span>)}</div>
    <div class="pita"><div aria-live="polite">{pil && kalimat ? <><div class="br"><p class="g"><span class="han" lang="zh-CN">{kalimat.t[pil.t].h}</span> <span class="py">{kalimat.t[pil.t].p}</span> · {pil.a}</p></div>
      <div class="br"><Dengar kalimat={kalimat} label="Dengarkan kalimat ini" /><p>{kalimat.a}</p></div></>
      : kalimat ? <p>{kalimat.a}</p> : <p class="kecil">Ketuk kata mana pun untuk melihat arti dan terjemahan kalimatnya.</p>}</div>
      <button class="tbl penuh" style={{ marginTop: 8 }} disabled={!soal.length || paham === null} onClick={() => { henti(); scrollTo(0, 0); setU(0); }}>{paham?.length ? 'Jawab soal isi bacaan' : 'Uji pemahaman'}, {soal.length} soal</button></div>
  </main></>;
}
