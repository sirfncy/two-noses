import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { hogprofil, maskinhogar } from '../src/regler/hogar';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { storbygget } from '../src/varldar/storbygget';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(storbygget);
/** Går rakt fram från en plats, som en spelare som aldrig hoppar, och berättar hur högt upp hunden kom. */
async function over(skal: number, losta: string[], i: 0 | 1, x: number, z: number, till: [number, number]) {
  const v = await skapa(vidSkal(skal, losta)), h = v.hundar[i], j = i ? 0 : 1;
  v.auto[0] = v.auto[1] = false;
  stall(v, i, x, z);
  stall(v, j as 0 | 1, x + 3, z + 6);
  let hogst = 0, narmast = 99;
  for (let n = 0; n < 2.2 / INST.steg; n++) {
    const dx = till[0] - h.x, dz = till[1] - h.z, l = Math.hypot(dx, dz) || 1, s: Styrning = l < 0.3 ? STILLA : { ...STILLA, x: dx / l, z: dz / l };
    v.steg(i ? [STILLA, s] : [s, STILLA]);
    narmast = Math.min(narmast, l);
    if (l < 0.7) hogst = Math.max(hogst, h.y);
  }
  return { hogst, narmast };
}

test('högen med grus går att springa upp på, från alla håll, och blir lägre för varje lass', async () => {
  const lost = ['lastaren'], sista = 0.61;
  for (const i of [0, 1] as const) for (const [x, z] of [[8, -76.6], [3.6, -81], [8, -85.4]]) {
    const { hogst, narmast } = await over(1, [], i, x, z, [8, -81]);
    expect(narmast, `hund ${i} från ${x}, ${z}`).toBeLessThan(0.7);
    expect(hogst, `hund ${i} från ${x}, ${z}`).toBeGreaterThan(1.9);
    expect(hogst).toBeLessThan(2.6);
  }
  const { hogst } = await over(1, lost, 1, 8, -76.6, [8, -81]);
  expect(hogst).toBeGreaterThan(2.5 * sista ** 1.8 * 0.8);
  expect(hogst).toBeLessThan(2.5 * sista ** 1.8 + 0.1);
});

test('högarna runt rören och vid jättepumpan bär hundarna', async () => {
  const v = await skapa(vidSkal(2, []));
  const alla = maskinhogar(storbygget, v.maskiner);
  expect(alla.length).toBeGreaterThan(15);
  // Mitt på varje hög som syns finns det något att stå på, ungefär lika högt som i bilden.
  for (const q of alla) {
    const [bredd, hojd] = q.lagen[q.nu()];
    if (hojd < 0.1) continue;
    const y = (v as unknown as { stralNer(i: number, x: number, z: number, y: number): number | null }).stralNer(1, q.x, q.z, 9)!;
    expect(y, `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`).toBeGreaterThan(q.h * hojd * 0.75);
    expect(bredd).toBeGreaterThan(0);
  }
  expect(hogprofil(0)).toBe(1);
  expect(hogprofil(1)).toBe(0);
});
