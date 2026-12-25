/* Cara memegang layar: keyboard, pembaca layar, dan jari. */
/* Fokus mengikuti cara main terakhir: pemakai keyboard atau pembaca layar dibawa ke soal baru, jari dan tetikus tidak diganggu. */
import type { RefObject } from 'preact';
import { useEffect } from 'preact/hooks';

let tanpaTunjuk = false;
addEventListener('keydown', e => { if (!e.ctrlKey && !e.metaKey && !e.altKey) tanpaTunjuk = true; }, true);
addEventListener('pointerdown', () => { tanpaTunjuk = false; }, true);
/* pembaca layar menekan tombol tanpa pointer: click dengan detail 0 */
addEventListener('click', e => { if (e.detail === 0) tanpaTunjuk = true; }, true);
export const pakaiKeyboard = () => tanpaTunjuk;

/** Pindahkan fokus ke `ref` tiap kali `kapan` berubah, hanya untuk pemakai keyboard atau pembaca layar. */
export function useFokus(ref: RefObject<HTMLElement | null>, kapan: readonly unknown[]) {
  useEffect(() => { if (tanpaTunjuk) ref.current?.focus({ preventScroll: false }); }, kapan as unknown[]);
}

/**
 * Bidang yang digambari jari. touch-action:none saja tidak cukup: sesudah tarikan cepat, Chrome masih menganggap halaman "meluncur"
 * dan menelan ketukan pertama berikutnya (tombol di bawah papan tampak tidak menanggapi). Menolak touchstart mencegah luncuran itu dibuat.
 * Untuk tombol yang bisa diseret sekaligus diketuk pakai 'touchmove', karena menolak touchstart juga meniadakan click-nya.
 */
export function useBidangJari(ref: RefObject<HTMLElement | SVGElement | null>, kapan: readonly unknown[] = [], pada: 'touchstart' | 'touchmove' = 'touchstart') {
  useEffect(() => {
    const e = ref.current, f = (x: Event) => { if (x.cancelable) x.preventDefault(); };
    e?.addEventListener(pada, f, { passive: false });
    return () => e?.removeEventListener(pada, f);
  }, kapan as unknown[]);
}
