import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Kata } from '../inti/tipe';
import type { Sisi } from '../inti/sesi';
import { putarKata, sfx, siapkan } from '../inti/bunyi';
import { acak } from '../inti/util';
import { fokuskan } from '../ui/Dasar';

/** Satu halaman menjodohkan: tarik garis dari kiri ke kanan, atau ketuk dua sisinya. */
export function Jodoh({ kata, pola, usai }: { kata: Kata[]; pola: [Sisi, Sisi]; usai: (salah: Set<Kata>) => void }) {
  const kanan = useMemo(() => acak(kata), [kata]);
  const [jadi, setJ] = useState<Set<Kata>>(new Set());
  const [pilih, setP] = useState<Kata | null>(null);
  const [ujung, setU] = useState<[number, number] | null>(null);
  const [keliru, setK] = useState<[Kata, Kata] | null>(null);
  const salah = useRef(new Set<Kata>());
  const papan = useRef<HTMLDivElement>(null);
  const [kabar, setKabar] = useState('');   // untuk pembaca layar
  const tm = useRef(0);
  useEffect(() => { kata.forEach(k => siapkan(k.au)); return () => clearTimeout(tm.current); }, []);
  const titik = (sisi: 'ki' | 'ka', k: Kata): [number, number] => {
    const e = papan.current?.querySelector(`[data-${sisi}="${k.i}"]`), r = papan.current!.getBoundingClientRect(), q = e!.getBoundingClientRect();
    return [(sisi === 'ki' ? q.right : q.left) - r.left, q.top + q.height / 2 - r.top];
  };
  const coba = (a: Kata, b: Kata) => {
    setP(null); setU(null);
    setKabar(a === b ? `Tepat: ${a.h}, ${a.a}.` : 'Belum cocok.');
    if (a === b) {
      sfx.benar(); if (pola[0] !== 's') void putarKata(a);
      const j = new Set(jadi).add(a); setJ(j);
      if (j.size === kata.length) tm.current = window.setTimeout(() => usai(salah.current), 1100);
    } else { sfx.salah(); salah.current.add(a); setK([a, b]); clearTimeout(tm.current); tm.current = window.setTimeout(() => setK(null), 900); }
  };
  const turun = (e: PointerEvent, k: Kata) => {
    if (jadi.has(k)) return;
    if (pola[0] === 's') void putarKata(k);
    sfx.gores(); setP(k); setKabar(''); (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
  };
  // papan ketik dan pembaca layar menekan tanpa pointer: `click` datang dengan detail 0
  const tekan = (e: MouseEvent, k: Kata) => { if (e.detail !== 0 || jadi.has(k)) return; if (pola[0] === 's') void putarKata(k); setP(k); setKabar(''); };
  const gerak = (e: PointerEvent) => { if (pilih && e.buttons) { const r = papan.current!.getBoundingClientRect(); setU([e.clientX - r.left, e.clientY - r.top]); } };
  const naik = (e: PointerEvent) => {
    if (!pilih || !ujung) return;
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-ka]'); const b = t && kata.find(k => String(k.i) === t.getAttribute('data-ka'));
    setU(null); if (b && !jadi.has(b)) coba(pilih, b);
  };
  const [versi, setV] = useState(0);
  useEffect(() => { const f = () => setV(v => v + 1); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const garis = (a: [number, number], b: [number, number]) => `M${a[0]} ${a[1]}C${a[0] + (b[0] - a[0]) * 0.45} ${a[1]} ${b[0] - (b[0] - a[0]) * 0.45} ${b[1]} ${b[0]} ${b[1]}`;
  const muka = (k: Kata, s: Sisi) => s === 'h' ? <span class="han" lang="zh-CN">{k.h}</span> : s === 'a' ? <span class="ar">{k.a}</span> : <svg class="gl" viewBox="0 0 26 26" aria-hidden="true"><path d="M4 10v6h4l6 5V5L8 10z" /><path d="M18 9.5c1.6 2 1.6 5 0 7" /><path d="M21 6.5c3.2 3.8 3.2 9.2 0 13" /></svg>;
  return <main class="kertas jdh"><h1 class="t2" tabIndex={-1} ref={fokuskan}>{pola[0] === 's' ? 'Tarik dari bunyi ke hanzinya' : pola[0] === 'h' ? 'Tarik dari hanzi ke artinya' : 'Tarik dari arti ke hanzinya'}</h1>
    <p class="sr" role="status">{kabar}</p>
    <div class="papan" ref={papan} onPointerMove={gerak} onPointerUp={naik} onPointerCancel={() => setU(null)}>
      <div class="kol ki">{kata.map(k => <button key={k.i} data-ki={k.i} class={`${pola[0]} ${pilih === k ? 'pl' : ''} ${jadi.has(k) ? 'ok' : ''}`} onPointerDown={e => turun(e, k)} aria-pressed={pilih === k} aria-disabled={jadi.has(k)} aria-label={pola[0] === 's' ? `Bunyi ${kata.indexOf(k) + 1}${jadi.has(k) ? `, ${k.h}, sudah cocok` : ''}` : undefined} onClick={e => tekan(e, k)}>{muka(k, pola[0])}<b /></button>)}</div>
      <div class="kol ka">{kanan.map(k => <button key={k.i} data-ka={k.i} class={`${pola[1]} ${jadi.has(k) ? 'ok' : ''}`} aria-disabled={jadi.has(k)} onClick={() => pilih && !jadi.has(k) && coba(pilih, k)}><b />{muka(k, pola[1])}{jadi.has(k) && pola[1] === 'h' && <small class="py">{k.p}</small>}</button>)}</div>
      <svg class="grs" aria-hidden="true" data-v={versi}>{papan.current && <>
        {[...jadi].map(k => <path key={k.i} class="ya" pathLength={1} d={garis(titik('ki', k), titik('ka', k))} />)}
        {keliru && <path class="no" pathLength={1} d={garis(titik('ki', keliru[0]), titik('ka', keliru[1]))} />}
        {pilih && ujung && <path class="tr" d={`M${titik('ki', pilih).join(' ')}L${ujung.join(' ')}`} />}</>}</svg>
    </div>
  </main>;
}
