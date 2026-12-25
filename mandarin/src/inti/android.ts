import { useEffect, useReducer } from 'preact/hooks';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { pulang } from '../../../src/bersama/halaman';
import { tutupAtas } from './kembali';
import { tunggu } from './util';

/* Semua yang hanya berlaku di aplikasi Android ada di berkas ini. Di browser, semuanya diam. */
export const diHP = Capacitor.isNativePlatform();

/** Dipasang sekali di App. `naik` pindah ke halaman induk; false = sudah di halaman utama, jadi pulang ke pilihan bahasa. */
export function pasangHP({ naik, jeda }: { naik: () => boolean; jeda: () => void }) {
  if (!diHP) return;
  // WebView baru membesarkan halaman saat HP diputar, sampai pulpen keluar layar. Cubit-perbesar memang mati di aplikasi, jadi skalanya dikunci.
  document.querySelector<HTMLMetaElement>('meta[name=viewport]')!.content += ', minimum-scale=1, maximum-scale=1';
  void App.addListener('backButton', () => { if (!tutupAtas() && !naik()) pulang(); });
  void App.addListener('pause', jeda);
  // Warna jam dan baterai: Capacitor mengaturnya saat aplikasi dibuka, tetapi tidak saat tema HP berganti di tengah jalan
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => void SystemBars.setStyle({ style: SystemBarsStyle.Default }).catch(() => {}));
}

/* ── Suara Mandarin milik HP: WebView tidak punya speechSynthesis ── */
/** 'tanpa' = HP tidak punya suara Mandarin; 'gagal' = punya, tetapi tidak bisa berbunyi sekarang. */
export type Kabar = '' | 'tanpa' | 'gagal';
let kabar: Kabar = '', ditutup = false;
const pendengar = new Set<() => void>();
const kabarkan = (k: Kabar) => { if (k !== kabar) { kabar = k; pendengar.forEach(f => f()); } };
export function useKabarSuara(): [Kabar, () => void] {
  const [, r] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { const f = () => r(0); pendengar.add(f); return () => { pendengar.delete(f); }; }, []);
  return [kabar, () => { ditutup = true; kabarkan(''); }];
}
/** Tombol dengar ditekan sendiri: pesan yang tadi ditutup boleh muncul lagi. */
export const bolehKabar = () => { ditutup = false; };

let akhiri: (() => void) | null = null;
export function hentikanUcap() {
  if (!akhiri) return;
  akhiri();
  void TextToSpeech.stop().catch(() => {});
}
/** Selesai saat suaranya habis, dihentikan, atau gagal (kegagalan masuk ke useKabarSuara). */
export function ucapHP(teks: string, laju: number): Promise<void> {
  hentikanUcap();
  return new Promise(selesai => {
    const akhir = (k?: Kabar) => {
      if (akhiri !== henti) return;
      akhiri = null; clearTimeout(batas);
      if (k !== undefined && !(k && ditutup)) kabarkan(k);
      selesai();
    };
    const henti = () => akhir();
    akhiri = henti;
    const batas = setTimeout(() => akhir('gagal'), 6000 + teks.length * 450);
    void (async () => {
      // mesin suara HP baru siap sesaat setelah aplikasi dibuka
      for (let sisa = 10; akhiri === henti; sisa--) {
        try { await TextToSpeech.speak({ text: teks, lang: 'zh-CN', rate: laju }); return akhir(''); } catch (e) {
          const belumSiap = (e as { code?: string }).code === 'UNAVAILABLE';
          if (!belumSiap || !sisa) return akhir(belumSiap || /not supported/i.test(String((e as Error).message)) ? 'tanpa' : 'gagal');
          await tunggu(300);
        }
      }
    })();
  });
}
