import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { luring } from './alat/luring.mjs';
import { kambing } from './alat/kambing.mjs';

/* Satu situs, beberapa halaman. Tiap bahasa punya halaman HTML sendiri, jadi CSS, huruf, dan keadaannya tidak pernah bercampur.
   Menambah bahasa: buat foldernya, daftarkan di src/bahasa.ts, lalu tambahkan halamannya di sini. */
export default defineConfig({
  base: './',   // alamat relatif: hasil build jalan di hosting mana pun dan di dalam aplikasi Android
  plugins: [preact(), luring(), kambing()],
  build: {
    target: 'es2022', assetsInlineLimit: 0,
    rollupOptions: { input: { utama: 'index.html', tentang: 'tentang.html', belajar: 'belajar.html', privasi: 'privasi.html', mandarin: 'mandarin/index.html', jerman: 'jerman/index.html' } },
  },
});
