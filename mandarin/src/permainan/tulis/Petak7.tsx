import HanziWriter from 'hanzi-writer';
import { useEffect, useRef } from 'preact/hooks';
import type { Goresan } from '../../inti/data';
import { tebalPena } from '../../ui/Hanzi';

export interface Kendali { tunjuk: () => void }
interface Props {
  c: string;
  data: Goresan;
  mode: 'jiplak' | 'ingat' | 'lihat';
  kendali?: { current: Kendali | null };
  saatGores?: (benar: boolean, ke: number) => void;
  saatSelesai?: () => void;
}

/* hanzi-writer hanya paham rgb/hex */
function warna(el: Element, v: string) {
  const t = document.createElement('i'); t.style.color = `var(${v})`; el.append(t);
  const s = getComputedStyle(t).color; t.remove();
  const m = s.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
  return m ? `rgb(${m.slice(1, 4).map(x => Math.round(+x * 255)).join(',')})` : s;
}

/** Petak tulis besar: HanziWriter dengan akses ke goresan berikutnya (untuk bantuan). */
export function Petak7({ c, data, mode, kendali, saatGores, saatSelesai }: Props) {
  const el = useRef<HTMLSpanElement>(null);
  const cb = useRef({ saatGores, saatSelesai }); cb.current = { saatGores, saatSelesai };
  useEffect(() => {
    const e = el.current!; e.replaceChildren();
    let hidup = true, ke = 0, t = 0;
    const s = e.clientWidth, tin = warna(e, '--tin');
    const w = HanziWriter.create(e, c, {
      width: s, height: s, padding: s * 0.07, charDataLoader: (_c, ok) => ok(data as never),
      showCharacter: false, showOutline: mode !== 'ingat',
      strokeColor: tin, radicalColor: tin, drawingColor: tin, outlineColor: warna(e, '--jiplak'),
      highlightColor: warna(e, '--merah'), drawingWidth: tebalPena(s, s * 0.07), strokeWidth: 2,
      strokeAnimationSpeed: 1.3, delayBetweenStrokes: 180, strokeFadeDuration: 120, strokeHighlightSpeed: 1,
    });
    if (mode === 'lihat') {
      t = window.setTimeout(() => hidup && void w.animateCharacter(), 200);
    } else {
      void w.quiz({
        showHintAfterMisses: mode === 'jiplak' ? 1 : 2, highlightOnComplete: false, leniency: mode === 'jiplak' ? 1.1 : 1.3,
        onMistake: x => cb.current.saatGores?.(false, x.strokeNum),
        onCorrectStroke: x => { ke = x.strokeNum + 1; cb.current.saatGores?.(true, x.strokeNum); },
        onComplete: () => { if (hidup) cb.current.saatSelesai?.(); },
      });
    }
    if (kendali) kendali.current = { tunjuk: () => void w.highlightStroke(Math.min(ke, data.strokes.length - 1)) };
    const ubah = () => w.updateDimensions({ width: e.clientWidth, height: e.clientWidth, padding: e.clientWidth * 0.07 });
    addEventListener('resize', ubah);
    return () => { hidup = false; clearTimeout(t); removeEventListener('resize', ubah); w.cancelQuiz(); e.replaceChildren(); if (kendali) kendali.current = null; };
  }, [c, data, mode]);
  return <span class="kt tl-papan"><span ref={el} lang="zh-CN" role="img" aria-label="Petak untuk menulis" /></span>;
}
