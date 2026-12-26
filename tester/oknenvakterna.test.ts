import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iOknen } from '../src/regler/oknen';
import { STILLA } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { oken, PYRAMID, VAKTPLATTOR } from '../src/varldar/oknen';
import { spelare, stall } from './spela';

// Stenhundarna vid pyramiden härmar hundarna: båda ska hoppa på en gång för att porten ska sjunka.
const { skapa, vidSkal } = spelare(oken), q = (v: Varld) => iOknen(v).vakt, N = INST.oken.vakt, G = PYRAMID.golv, DT = INST.steg;
async function framme(byt = false) {
  const v = await skapa(vidSkal(2, lostaFore(oken, 2)));
  for (const i of [0, 1] as const) { const [x, z] = VAKTPLATTOR[byt ? 1 - i : i]; stall(v, i, x, z, G); }
  for (let n = 0; n < 20; n++) v.steg([STILLA, STILLA]);
  return v;
}
/** Hundarna hoppar varannan sekund, den andra så många sekunder efter den första. */
function hoppa(v: Varld, sekunder: number, efter: number | null) {
  let n = 0;
  for (; n < sekunder / DT && !q(v).oppen; n++) {
    const t = n % 120;
    v.steg([{ ...STILLA, hopp: +(t === 0) }, { ...STILLA, hopp: +(efter !== null && t === Math.round(efter / DT)) }]);
  }
  return n * DT;
}

test('hoppar de tillsammans tre gånger är porten öppen, och först då går det att komma in', async () => {
  const v = await framme(), genom = (w: Varld) => { for (let n = 0; n < 150; n++) w.steg([{ ...STILLA, x: n < 40 ? 0.8 : 0, z: -1 }, { ...STILLA, x: n < 40 ? -0.8 : 0, z: -1 }]); return w.hundar.map((h) => h.z < PYRAMID.port - 1); };
  expect(genom(await framme())).toEqual([false, false]);
  expect(hoppa(v, 20, 0.1)).toBeLessThan(6);
  expect(q(v).slag).toBe(N.slag);
  expect(genom(v)).toEqual([true, true]);
});

test('den ena klarar det aldrig ensam, och på vännens platta händer ingenting', async () => {
  const v = await framme();
  hoppa(v, 20, null);
  expect(q(v).slag).toBe(0);
  const w = await framme(true);
  hoppa(w, 12, 0);
  expect(q(w).slag).toBe(0);
});

test('den som alltid hoppar en sekund för sent kommer in ändå, men inte på första försöket', async () => {
  const v = await framme();
  hoppa(v, 5, 1);
  expect(q(v).slag).toBe(0);
  hoppa(v, 30, 1);
  expect(q(v).oppen).toBeGreaterThan(0);
});

test.each([0, 1] as const)('datorns hund %i hoppar med spelaren', async (dator) => {
  const v = await framme(), ai = new Kompis();
  for (let n = 0; n < 900 && !q(v).oppen; n++) {
    const jag = { ...STILLA, hopp: +(n % 100 === 60) }, den = ai.las(v, dator);
    v.steg(dator ? [jag, den] : [den, jag]);
  }
  expect(q(v).oppen).toBeGreaterThan(0);
  expect(q(v).ihop.missar).toBeLessThan(2);
});

test('en sparning från skålen inne i pyramiden har porten öppen', async () => {
  const n = oken.skalar.findIndex((s) => s.z < PYRAMID.port), v = await skapa(vidSkal(n, lostaFore(oken, n)));
  expect(q(v).oppen).toBeGreaterThan(0);
});
