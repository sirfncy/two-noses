import { expect, test } from 'vitest';
import kod from '../src/spelskarm/ljud.ts?raw';
import { LATER } from '../src/spelskarm/handelseljud';
import { KAPITLETS, VARV } from '../src/spelskarm/inspelat';
import licenser from '../LICENSER.md?raw';

const namnen = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((f) => f.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));

test('varje inspelning som spelet ber om finns', () => {
  const ur = Object.values(LATER).flatMap((f) => (f ? [f(true, 0), f(false, 1)] : [])).flatMap((q) => q.in ?? []).map(([namn]) => namn);
  const direkt = [...kod.matchAll(/(?:riktigt|spela|runt)\('([a-z-]+)'|(?:namn|djur): '([a-z-]+)'|mot = '([a-z]+-[a-z]+)'/g)].map((m) => m[1] ?? m[2] ?? m[3]);
  expect(ur.length).toBeGreaterThan(60);
  expect(direkt.length).toBeGreaterThan(20);
  expect([...new Set([...ur, ...direkt])].filter((n) => !namnen.has(n))).toEqual([]);
});

test('varje inspelning har en källa i LICENSER.md', () => {
  const med = new Set([...licenser.split('## Ljudeffekter')[1].matchAll(/^\| ([a-z, -]+) \| \[/gm)].flatMap((m) => m[1].split(', ')));
  expect([...namnen].filter((n) => !med.has(n))).toEqual([]);
  expect([...med].filter((n) => !namnen.has(n))).toEqual([]);
});

test('slingorna och kapitlens egna ljud finns', () => {
  expect([...Object.keys(VARV), ...Object.values(KAPITLETS).flat()].filter((n) => !namnen.has(n))).toEqual([]);
  // Alla bakgrundsljud är slingor. Utan längd skulle de tystna efter ett varv.
  expect([...namnen].filter((n) => n.startsWith('miljo-') && !VARV[n])).toEqual([]);
});
