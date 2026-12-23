import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// base relatif: hasil build bisa ditaruh di subfolder mana pun (GitHub Pages, artifact, dll.)
export default defineConfig({
  base: './',
  plugins: [preact()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
