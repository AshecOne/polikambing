import HanziWriter from 'hanzi-writer';
import { useEffect, useRef } from 'preact/hooks';
import { goresan } from '../inti/data';
import { minimGerak } from '../inti/util';

export interface PropsHanzi {
  c: string;
  /** diam: aksara pucat; animasi: goresan ditulis satu per satu; kuis: pengguna menulis */
  mode: 'diam' | 'animasi' | 'kuis';
  jiplak?: boolean;          // kuis: tampilkan bayangan pucat untuk dijiplak
  bantuan?: number | false;  // kuis: tunjukkan goresan setelah n kali salah
  saatSelesai?: (salah: number) => void;
  saatGores?: (benar: boolean, ke: number) => void;
  tunda?: number;
}
const warna = (el: Element, v: string) => { const t = document.createElement('i'); t.style.color = `var(${v})`; el.append(t); const c = getComputedStyle(t).color; t.remove(); return c; };
/* hanzi-writer hanya paham rgb/hex; browser bisa mengembalikan color(srgb …) */
const rgb = (s: string) => { const m = s.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/); return m ? `rgb(${m.slice(1, 4).map(x => Math.round(+x * 255)).join(',')})` : s; };

/** Tebal tinta pengguna. Satuannya milik hanzi-writer (1024 per petak), bukan piksel: 60 sedikit di atas goresan aslinya (rata-rata 52), dan di petak kecil tidak pernah di bawah 5 piksel. */
export const tebalPena = (sisi: number, tepi: number) => Math.max(60, 5 * 1024 / (sisi - 2 * tepi));

/** Satu petak 田字格 berisi aksara yang bisa ditulis. Mengisi lebar induknya (--s). */
export function Hanzi({ c, mode, jiplak = true, bantuan = 2, saatSelesai, saatGores, tunda = 150 }: PropsHanzi) {
  const el = useRef<HTMLSpanElement>(null);
  const cb = useRef({ saatSelesai, saatGores }); cb.current = { saatSelesai, saatGores };
  useEffect(() => {
    const e = el.current; if (!e) return;
    let hidup = true, w: HanziWriter | null = null; e.replaceChildren();
    void goresan(c).catch(() => null).then(d => {
      if (!hidup) return;
      if (!d) { e.textContent = c; cb.current.saatSelesai?.(0); return; }
      const s = e.clientWidth, tin = rgb(warna(e, '--tin')), pucat = rgb(warna(e, '--jiplak')), merah = rgb(warna(e, '--merah'));
      w = HanziWriter.create(e, c, {
        width: s, height: s, padding: s * 0.09, charDataLoader: (_c, ok) => ok(d as never), showCharacter: false, showOutline: mode !== 'kuis' || jiplak,
        strokeColor: tin, radicalColor: tin, outlineColor: pucat, drawingColor: tin, highlightColor: merah, drawingWidth: tebalPena(s, s * 0.09), strokeWidth: 2,
        strokeAnimationSpeed: 1.7, delayBetweenStrokes: 70, strokeFadeDuration: 0,
      });
      if (mode === 'animasi') { if (minimGerak()) w.showCharacter(); else setTimeout(() => hidup && w?.animateCharacter({ onComplete: () => hidup && cb.current.saatSelesai?.(0) }), tunda); }
      if (mode === 'kuis') void w.quiz({
        showHintAfterMisses: bantuan, highlightOnComplete: false, leniency: 1.15,
        onMistake: x => cb.current.saatGores?.(false, x.strokeNum), onCorrectStroke: x => cb.current.saatGores?.(true, x.strokeNum),
        onComplete: x => hidup && cb.current.saatSelesai?.(x.totalMistakes),
      });
    });
    return () => { hidup = false; w?.cancelQuiz(); e.replaceChildren(); };
  }, [c, mode, jiplak]);
  return <span class="kt hz"><span ref={el} lang="zh-CN" role="img" aria-label={c} /></span>;
}
