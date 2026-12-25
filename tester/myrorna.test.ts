import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { spridare } from '../src/regler/spridaren';
import { STILLA } from '../src/regler/styrning';
import { tradgarden } from '../src/varldar/tradgarden';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(tradgarden), NR = tradgarden.godis.findIndex((g) => g.egen), vid = async () => {
  const v = await skapa(vidSkal(3, ['droppe', 'snigel', 'arta']));
  stall(v, 0, 5, -90), stall(v, 1, -5, -90);
  return { v, m: spridare(v).myror! };
};

test('myrorna bär på ett enda ben, mitt på vägen, och det syns från början', async () => {
  const { v, m } = await vid();
  expect(tradgarden.godis.filter((g) => g.egen)).toHaveLength(1);
  expect([m.nr, m.tappat, v.finns('godis', NR)]).toEqual([NR, -1, true]);
  for (let t = 0, vander = 0, forr = 0; t < 40; t += INST.steg) {
    v.steg([STILLA, STILLA]);
    expect(Math.abs(m.ben[0])).toBeLessThan(INST.myror.ut + 1.2);
    if (m.fart * forr < 0) vander++;
    forr = m.fart;
    if (t > 38) expect(vander).toBeGreaterThan(1);
  }
});

test('den stora får inte loss benet, men den lillas skall får dem att tappa det, och då kan vem som helst ta det', async () => {
  for (const tar of [0, 1] as const) {
    const { v, m } = await vid();
    for (let t = 0; t < 4; t += INST.steg) v.steg([STILLA, mot(v, 1, m.ben[0], m.ben[2], true)]);
    expect(v.godis.has(NR)).toBe(false);
    stall(v, 0, m.ben[0] + 3, m.ben[2] + 1.5);
    v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
    for (let t = 0; t < 1; t += INST.steg) v.steg([STILLA, STILLA]);
    expect(m.framme).toBe(true);
    for (let t = 0; t < 6 && !v.godis.has(NR); t += INST.steg) { const s = mot(v, tar, m.ben[0], m.ben[2], true); v.steg(tar ? [STILLA, s] : [s, STILLA]); }
    expect(v.godis.has(NR)).toBe(true);
  }
});

test('datorns lilla hund skäller loss benet när den stora går dit', async () => {
  const { v, m } = await vid(), k = new Kompis(false);
  for (let t = 0; t < 25 && !v.godis.has(NR); t += INST.steg) v.steg([k.las(v, 0), mot(v, 1, m.ben[0], m.ben[2] + 1.2, true)]);
  expect(v.godis.has(NR)).toBe(true);
});

test('är benet taget när spelet sparades har myrorna gått hem', async () => {
  const v = await skapa({ ...vidSkal(3, ['droppe', 'snigel', 'arta']), godis: [NR], antal: tradgarden.godis.length });
  v.steg([STILLA, STILLA]);
  expect(spridare(v).myror!.tappat).toBeGreaterThan(10);
});
