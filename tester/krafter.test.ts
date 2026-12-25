import { expect, test } from 'vitest';
import { HUNDAR } from '../src/karaktarer';
import { STILLA } from '../src/regler/styrning';
import type { Kraft } from '../src/regler/tillagg';
import { Varld } from '../src/regler/varld';
import { yta } from '../src/varldar/yta';

/** En hund springer rakt fram i en sekund, eller hoppar, med en kraft. */
async function prova(kraft: Kraft | null, i: 0 | 1 = 0) {
  const v = await Varld.skapa(HUNDAR, yta), h = v.hundar[i], styr = (s: object) => [0, 1].map((n) => (n === i ? { ...STILLA, ...s } : STILLA)) as [typeof STILLA, typeof STILLA];
  let nu: Kraft | null = kraft;
  (v.egna as { kraft?: (n: 0 | 1) => Kraft | null }).kraft = (n) => (n === i ? nu : null);
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 60; n++) v.steg(styr({}));
  const z = h.z, skala = h.skala ?? 1, y = h.y;
  for (let n = 0; n < 24; n++) v.steg(styr({ z: -1 }));
  const langt = z - h.z;
  // Tillbaka mot mitten, bort från väggen.
  for (let n = 0; n < 24; n++) v.steg(styr({ z: 1 }));
  let topp = 0;
  for (let n = 0; n < 60; n++) v.steg(styr({ hopp: n ? 0 : 1 })), (topp = Math.max(topp, h.y - y));
  nu = null;
  for (let n = 0; n < 90; n++) v.steg(styr({}));
  return { langt, topp, skala, efter: h.skala ?? 1, radie: v.typer[i].kropp.radie, storlek: v.typer[i].storlek, y: h.y };
}

test('en kraft gör hunden snabbare och spänstigare, och sedan är allt som vanligt', async () => {
  const vanlig = await prova(null), stark = await prova({ fart: 1.8, hopp: 1.5 });
  expect(stark.langt / vanlig.langt).toBeGreaterThan(1.6);
  expect(stark.topp / vanlig.topp).toBeCloseTo(1.5, 1);
  expect(stark.radie).toBe(vanlig.radie);
  expect(stark.efter).toBe(1);
});
test('den lilla blir stor och den stora liten, och båda står kvar på marken', async () => {
  for (const [i, skala, storlek] of [[0, 1.6, 'stor'], [1, 0.6, 'liten']] as const) {
    const q = await prova({ skala, storlek }, i);
    expect(q.skala).toBeCloseTo(skala, 2);
    expect(q.efter).toBe(1);
    expect(q.radie).toBeCloseTo(HUNDAR[i].kropp.radie, 5);
    expect(q.storlek).toBe(HUNDAR[i].storlek);
    expect(Math.abs(q.y)).toBeLessThan(0.05);
  }
});
