import { defineConfig } from 'vite';

// Relativ bas: samma bygge fungerar lokalt och under /two-noses/ på GitHub Pages.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, rollupOptions: { input: { spel: 'index.html', kontroll: 'kontroll.html' } } },
});
