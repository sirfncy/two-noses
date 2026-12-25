import { expect, test } from 'vitest';

// Det som läggs i nollpunkten och flyttas efteråt måste också tala om var det hör hemma. Annars ritas det bara i kapitlets början.
const FILER = import.meta.glob<string>('../src/spelskarm/**/*.ts', { eager: true, query: '?raw', import: 'default' });

test('allt som läggs ut säger var det hör hemma', () => {
  const fel: string[] = [];
  for (const [fil, kod] of Object.entries(FILER)) {
    const rader = kod.split('\n');
    rader.forEach((rad, i) => {
      if (!/vy\.(lagg|ring)\(.*, ?0, ?0, ?0(, \d+)?\)/.test(rad)) return;
      // Platsen sätts på samma rad, på raden efter eller i funktionen på raden före.
      const nara = rader.slice(Math.max(0, i - 1), i + 2).join('\n');
      if (!/vy\.bitar(\.at\(-1\)|\[vy\.bitar\.length - 1\]|\.pop\(\))/.test(nara)) fel.push(`${fil.replace('../src/spelskarm/', '')}:${i + 1}`);
    });
  }
  expect(fel).toEqual([]);
});
