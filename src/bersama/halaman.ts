/* Dipakai semua ruang bahasa: pulang ke halaman pilih bahasa, mencatat bahasa yang terakhir dibuka, dan mode tanpa internet di web. */
import { Capacitor } from '@capacitor/core';
import { warnaJam } from './layar';
const TERAKHIR = 'polikambing:terakhir';
export const PULANG = '../belajar.html';
export const pulang = () => { location.href = PULANG; };
export function masuk(id: string) {
  pasangLuring('../');
  warnaJam('tema');   // lepaskan warna yang dipasang halaman depan
  try { localStorage.setItem(TERAKHIR, id); } catch { /* penyimpanan diblokir */ }
  // Halaman yang dihidupkan lagi dari ingatan browser memegang progres lama; muat ulang supaya cadangan yang baru dipulihkan tidak tertimpa.
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}

/** Mode tanpa internet di web (public/sw.js). Aplikasi Android tidak memakainya: semua berkasnya sudah ada di HP. `akar` = letak halaman depan dari halaman ini. */
export function pasangLuring(akar: './' | '../') {
  const sw = navigator.serviceWorker as ServiceWorkerContainer | undefined;   // tidak ada di situs tanpa https
  if (!import.meta.env.PROD || !sw || Capacitor.isNativePlatform()) return;
  addEventListener('load', () => void sw.register(akar + 'sw.js').catch(() => {}));
  sw.addEventListener('message', e => { if (e.data === 'usang') kabarRilis(); });
}
/** Halaman ini dari rilis lama, dan berkas yang barusan diminta sudah tidak ada di server. Tidak pernah memuat ulang sendiri: jawaban yang sedang dikerjakan bisa hilang. */
function kabarRilis() {
  if (document.getElementById('rilis-baru')) return;
  const k = document.createElement('div'), tombol = (teks: string, f: () => void, isi: string) => { const t = document.createElement('button'); t.type = 'button'; t.textContent = teks; t.onclick = f; t.style.cssText = `min-height:44px;padding:0 16px;border:2px solid #f4fbf1;font:600 16px/1.2 system-ui,sans-serif;cursor:pointer;${isi}`; return t; };
  k.id = 'rilis-baru'; k.setAttribute('role', 'status'); k.append('Ada versi baru. Selesaikan dulu latihanmu, lalu muat ulang.', tombol('Muat ulang', () => location.reload(), 'background:#f4fbf1;color:#14422b'), tombol('Nanti', () => { k.hidden = true; k.style.display = 'none'; }, 'background:none;color:#f4fbf1'));
  k.style.cssText = 'position:fixed;inset:0 0 auto;z-index:999;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 12px;background:#1f6b45;color:#f4fbf1;font:400 16px/1.4 system-ui,sans-serif';
  document.body.append(k);
}
