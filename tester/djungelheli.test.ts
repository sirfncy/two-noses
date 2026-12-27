import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { fritt, utat } from '../src/regler/djungel/helikoptern';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln, HYLLOR, TOPPEN } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

/** På toppen av vulkanen: lavan stiger hela tiden medan de tar loss helikoptern och startar den. */
const { skapa, vidSkal, skalFore } = spelare(djungeln), FORE = djungeln.moment.slice(0, djungeln.moment.findIndex((m) => m.id === 'helikoptern')).map((m) => m.id);
async function paToppen() {
  const v = await skapa(vidSkal(skalFore('bonorna'), FORE)), H = iDjungeln(v).heli, z = (HYLLOR[6].z0 + HYLLOR[6].z1) / 2;
  for (const i of [0, 1] as const) stall(v, i, i ? 1.2 : -1.2, z + 5, TOPPEN);
  return { v, H, z };
}
type Styr = (n: number) => [Styrning, Styrning];
const kor = (v: Varld, sekunder: number, styr: Styr, till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
const bada = (v: Varld): Styr => { const k = [new Kompis(true), new Kompis(true)]; return () => [k[0].las(v, 0), k[1].las(v, 1)]; };
const antal = (v: Varld, typ: string) => v.handelser.filter((h) => h.typ === typ).length;

test('två som gör rätt lyfter i god tid, men lavan har hunnit en bit', async () => {
  const { v, H } = await paToppen();
  let hogst = 0;
  kor(v, 90, bada(v), () => ((hogst = Math.max(hogst, H.stiger)), H.lage === 'flyger'));
  expect(H.lage).toBe('flyger');
  expect(antal(v, 'dino:svallar')).toBe(0);
  expect(hogst).toBeGreaterThan(0.2);
  expect(hogst).toBeLessThan(0.8);
});

test('det fria på toppen blir bara mindre, och där helikoptern står finns alltid plats', () => {
  let forr = [99, 99];
  for (let s = 0; s <= 1; s += 0.05) {
    const [b, d] = fritt(s);
    expect(b <= forr[0] && d <= forr[1]).toBe(true);
    expect(Math.min(b, d)).toBeGreaterThan(3);
    forr = [b, d];
  }
  expect(utat(0, 0, fritt(1))).toBeLessThan(1);
});

test('den som väntar för länge får se lavan svalla över, men det som är gjort är kvar, och nästa gång går det långsammare', async () => {
  const { v, H } = await paToppen(), svall: number[] = [];
  let t = 0, sett = 0;
  for (; svall.length < 3 && t < 200; t += INST.steg) {
    v.steg([STILLA, STILLA]);
    if (antal(v, 'dino:svallar') > sett) (sett = antal(v, 'dino:svallar')), svall.push(t);
  }
  expect(svall.length).toBe(3);
  expect(svall[2] - svall[1]).toBeGreaterThan(svall[1] - svall[0]);
  expect(v.hundar.every((h) => h.y > TOPPEN - 1)).toBe(true);
  // Efteråt går det att klara ändå.
  kor(v, 120, bada(v), () => H.lage === 'flyger');
  expect(H.lage).toBe('flyger');
});

test('den som springer ut i lavan far upp och landar på det fria igen', async () => {
  const { v, H } = await paToppen();
  kor(v, 16, () => [STILLA, STILLA]);
  expect(H.stiger).toBeGreaterThan(0.3);
  stall(v, 0, 5.8, v.hundar[0].z, TOPPEN);
  v.auto[0] = false;
  kor(v, 3, () => [STILLA, STILLA]);
  const [b] = fritt(H.stiger);
  expect(Math.abs(v.hundar[0].x)).toBeLessThan(b + 0.2);
  expect(v.hundar[0].y).toBeGreaterThan(TOPPEN - 0.2);
});

test('vulkanens topp är tät: den som hoppar för lågt far inte in i berget', async () => {
  const { v } = await paToppen(), z0 = HYLLOR[6].z0;
  v.auto[0] = false;
  for (const y of [0, 0.8, 1.6, 2.2]) {
    stall(v, 0, 0, z0 + 1.2, HYLLOR[5].topp + y);
    let inne = false;
    kor(v, 1.2, () => ((inne ||= v.hundar[0].z < z0 - 0.4 && v.hundar[0].y < TOPPEN - 0.5), [{ ...STILLA, z: -1 }, STILLA]));
    expect([y, inne]).toEqual([y, false]);
  }
});
