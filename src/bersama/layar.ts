import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core';

/** Sebelum WebView 140, halaman tidak digambar di belakang jam, jadi warna ikonnya biar ikut tema HP. */
const tembus = Capacitor.isNativePlatform() && +(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0) >= 140;
/** Jam dan baterai: putih di atas latar gelap, hitam di atas latar terang, atau ikut tema HP. */
export function warnaJam(latar: 'gelap' | 'terang' | 'tema') {
  if (!Capacitor.isNativePlatform()) return;
  const style = !tembus || latar === 'tema' ? SystemBarsStyle.Default : latar === 'gelap' ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
  void SystemBars.setStyle(latar === 'tema' ? { style } : { style, bar: SystemBarType.StatusBar }).catch(() => {});
}
