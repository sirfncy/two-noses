import { expect, test } from 'vitest';
import { iSkogen } from '../src/regler/skogen';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { STILLA } from '../src/regler/styrning';
import { mot, spelare, stall } from './spela';

/** Vattenfallet i bokskogen: den stora stänger av vattnet, den lilla springer in. */
const S = spelare(bokskogen), { fall } = SKOGEN, LOSTA = ['lianen', 'stigen', 'leden'];
const borja = async () => {
  const v = await S.skapa(S.vidSkal(1, LOSTA));
  stall(v, 0, fall.x, fall.z + 2.6);
  stall(v, 1, fall.rep.x + 0.9, fall.rep.z + 1.4);
  return v;
};
const HALL = { ...STILLA, hallerFormaga: true };

test('vattnet knuffar ut den som försöker gå in, hur länge den än försöker', async () => {
  const v = await borja(), s = iSkogen(v);
  let blot = 0, langst = 99;
  for (let n = 0; n < 600; n++) {
    v.steg([mot(v, 0, fall.x, fall.z - 3), STILLA]);
    blot += v.handelser.splice(0).filter((h) => h.typ === 'skog:blot').length;
    langst = Math.min(langst, v.hundar[0].z);
  }
  expect(blot).toBeGreaterThan(3);
  expect(langst).toBeGreaterThan(fall.z + 0.2);
  expect(s.fall.forsar).toBe(true);
  expect(v.ben.has(fall.ben)).toBe(false);
});

test('den stora stänger av vattnet, den lilla hämtar benet, och den som är inne kommer ut när vattnet är tillbaka', async () => {
  const v = await borja(), s = iSkogen(v);
  let torrt = 0;
  for (let n = 0; n < 60 * 4 && !v.ben.has(fall.ben); n++) {
    v.steg([s.fall.forsar ? STILLA : mot(v, 0, fall.x, fall.z - 2.4), HALL]);
    torrt ||= s.fall.forsar ? 0 : n;
    v.handelser.splice(0);
  }
  expect(torrt).toBeGreaterThan(30);
  expect(torrt).toBeLessThan(60 * 2.2);
  expect(v.ben.has(fall.ben)).toBe(true);
  for (let n = 0; n < 120; n++) v.steg([STILLA, STILLA]);
  expect(s.fall.forsar).toBe(true);
  expect(s.fall.inne(v.hundar[0])).toBe(true);
  for (let n = 0; n < 120; n++) v.steg([mot(v, 0, fall.x, fall.z + 3), STILLA]);
  expect(v.hundar[0].z).toBeGreaterThan(fall.z + 1);
});

test('när ingen håller i repet kommer vattnet tillbaka direkt', async () => {
  const v = await borja(), s = iSkogen(v);
  for (let n = 0; n < 150; n++) v.steg([STILLA, HALL]);
  expect(s.fall.flod).toBe(0);
  let n = 0;
  for (; n < 200 && !s.fall.forsar; n++) v.steg([STILLA, STILLA]);
  expect(n).toBeLessThan(60);
});
