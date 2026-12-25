import { defineConfig } from 'vitest/config';

// Relativ bas: samma bygge fungerar lokalt och under /two-noses/ på GitHub Pages.
export default defineConfig({
  base: './',
  // Reglernas tester spelar igenom hela banor. Det får ta tid när datorn har mycket att göra.
  // Bara den här mappens tester, inte de som ligger i andra arbetskopior under .claude.
  test: { testTimeout: 120000, dir: 'tester' },
  // Ljuden blir alltid egna filer, även de korta. Annars skulle alla kapitlens ljud ligga i koden som hämtas vid start.
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: (fil) => (fil.endsWith('.m4a') ? false : undefined), rollupOptions: { input: { spel: 'index.html', kontroll: 'kontroll.html' } } },
});
