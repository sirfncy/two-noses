import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Fysikmotorn ligger inbakad som text i sin kod och är då större än resten av spelet ihop. I bygget blir den en egen fil,
 * precis samma motor. Då har webbläsaren hälften så mycket kod att läsa in, och motorn hämtas och görs i ordning vid sidan av.
 */
const egenMotorfil: Plugin = {
  name: 'egen-motorfil',
  apply: 'build',
  enforce: 'pre',
  transform(kod, id) {
    if (!/rapier3d-compat[\\/]dist[\\/]rapier\.mjs$/.test(id)) return;
    const ny = kod.replace(/\w+\.toByteArray\("[A-Za-z0-9+/=]{100000,}"\)\.buffer/, '__motorfil');
    if (ny === kod) throw new Error('Fysikmotorn ser inte ut som förut, se vite.config.ts');
    return { code: `import __motorfil from './rapier_wasm3d_bg.wasm?url';\n${ny}`, map: null };
  },
};

// Relativ bas: samma bygge fungerar lokalt och under /two-noses/ på GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [egenMotorfil],
  // Reglernas tester spelar igenom hela banor. Det får ta tid när datorn har mycket att göra, och på GitHub går allt långsammare. Sätt aldrig en egen, kortare gräns i ett prov: då stoppas publiceringen utan att något är fel.
  // Bara den här mappens tester, inte de som ligger i andra arbetskopior under .claude.
  test: { testTimeout: 240000, dir: 'tester' },
  // Ljuden blir alltid egna filer, även de korta. Annars skulle alla kapitlens ljud ligga i koden som hämtas vid start.
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: (fil) => (fil.endsWith('.m4a') ? false : undefined), rollupOptions: { input: { spel: 'index.html', kontroll: 'kontroll.html' } } },
});
