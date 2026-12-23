import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { slaIhop, STILLA, type Styrning } from '../src/regler/styrning';
import { bokskogen } from '../src/varldar/bokskogen';
import { storbygget } from '../src/varldar/storbygget';
import { tradgarden } from '../src/varldar/tradgarden';
import { mot, spelare, stall } from './spela';

// Datorns hund får aldrig vara i vägen för den som spelar ensam, och vägvisningen går runt det som står i vägen.

const steg = (sek: number, f: () => void) => { for (let t = 0; t < sek; t += INST.steg) f(); };

test('den som spelar ensam springer rakt fram, även när datorns hund står i vägen', async () => {
  const { skapa, vidSkal } = spelare(tradgarden);
  for (const jag of [0, 1] as const) {
    const v = await skapa(vidSkal(0)), van = jag ? 0 : 1;
    v.auto[jag] = false;
    v.ensam = jag;
    stall(v, jag, 0, 2);
    stall(v, van, 0, -0.5);
    const s: [Styrning, Styrning] = [STILLA, STILLA];
    s[jag] = { ...STILLA, z: -1 };
    steg(0.8, () => v.steg(s));
    expect(v.hundar[jag].z, `hund ${jag}`).toBeLessThan(2 - 0.7 * INST.rorelse.fart);
    expect(Math.abs(v.hundar[jag].x), `hund ${jag}`).toBeLessThan(0.05);
  }
});

test('ett rop på bubblan försvinner inte när telefon och tangentbord slås ihop', () => {
  expect(slaIhop({ ...STILLA, hamtas: true }, { ...STILLA, x: 1 })).toMatchObject({ x: 1, hamtas: true });
  expect(slaIhop(STILLA, { ...STILLA, hamtas: true }).hamtas).toBe(true);
  expect(slaIhop(STILLA, STILLA).hamtas).toBeFalsy();
});

test('vägen som tassarna visar går runt det som står i vägen, och ligger på marken', async () => {
  let provade = 0;
  for (const bana of [storbygget, bokskogen]) for (const q of bana.runda.filter((r) => r.r > 0.3 && Math.abs(r.x) < 9).filter((r) => r.z > bana.moment.at(-1)!.z + 12)) for (const i of [0, 1] as const) {
    const { skapa, vidSkal } = spelare(bana);
    const v = await skapa(vidSkal(0)), ut = q.r + 1.4, fran: [number, number] = [q.x, q.z + ut], till = { x: q.x, z: q.z - ut }, kropp = v.typer[i].kropp.radie;
    if ([fran, [till.x, till.z]].some(([x, z]) => Math.abs(v.golvet(i, x, z, 0) ?? 9) > 0.05)) continue;
    stall(v, i, fran[0], fran[1]);
    // Hundarna kan aldrig komma långt från varandra, så vännen står strax bakom.
    stall(v, i ? 0 : 1, fran[0], fran[1] + 1.6);
    v.steg([STILLA, STILLA]);
    // Finns det ingen väg alls dit i närheten är det något annat än det här som är i vägen.
    const vag = v.omvag(i, till);
    if (!vag) continue;
    expect(v.omvag(i, till, true)).toEqual(vag);
    provade++;
    const sist = vag.at(-1)!;
    expect(Math.hypot(sist[0] - till.x, sist[1] - till.z), `${q.typ} vid ${q.x}, ${q.z}`).toBeLessThan(0.7);
    for (const [x, z, y] of vag) {
      expect(Math.hypot(x - q.x, z - q.z), `${q.typ} vid ${q.x}, ${q.z}`).toBeGreaterThan(q.r + kropp - 0.12);
      expect(Math.abs((v.golvet(i, x, z, y) ?? 99) - y)).toBeLessThan(0.1);
    }
    // Den som följer vägen kommer fram.
    v.auto[i] = false;
    for (const [x, z] of vag) steg(0.5, () => { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[i] = mot(v, i, x, z); v.steg(s); });
    expect(Math.hypot(v.hundar[i].x - till.x, v.hundar[i].z - till.z), `${q.typ} vid ${q.x}, ${q.z}, hund ${i}`).toBeLessThan(0.9);
  }
  expect(provade).toBeGreaterThan(4);
});
