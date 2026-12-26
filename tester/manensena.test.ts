import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import type { Styrning } from '../src/regler/styrning';
import { manen } from '../src/varldar/manen';
import { spelare, stall } from './spela';

/** Den som alltid trycker för sent. Hjälpen växer för varje försök, så att det går till slut hur sen man än är. */
const { skapa, vidSkal } = spelare(manen), DT = INST.steg;
const SENA: [moment: string, skal: number, sen: number, vem: (0 | 1)[], hogst: number][] = [
  ['landaren', 0, 1.5, [0], 30], ['bilen', 0, 0.7, [0], 95], ['meteorerna', 1, 1.5, [0], 60], ['meteorerna', 1, 1.8, [0], 65], ['meteorerna', 1, 0.8, [1], 80], ['meteorerna', 1, 0.8, [0, 1], 85],
  ['lyktan', 1, 0.8, [0], 20], ['hoppbanan', 2, 0.6, [1], 55], ['hoppbanan', 2, 0.8, [1], 65], ['hoppbanan', 2, 1.2, [1], 65], ['lyktan2', 2, 1.5, [0], 30], ['tefatet', 3, 1.2, [0, 1], 25], ['fyren', 4, 1.5, [0], 25], ['fyren', 4, 1, [1], 25],
];
test.each(SENA)('%s från skål %i går att klara %f s för sent för hund %j på högst %i s', async (moment, skal, sen, vem, hogst) => {
  const v = await skapa(vidSkal(skal, manen.moment.slice(0, manen.moment.findIndex((m) => m.id === moment)).map((m) => m.id)));
  const k = [new Kompis(true), new Kompis(true)], ko: Styrning[][] = [[], []], n = Math.round(sen / DT);
  let inne = 0;
  while (v.moment()?.id !== moment) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  for (; inne < hogst + 5 && v.moment()?.id === moment; inne += DT) {
    const s: [Styrning, Styrning] = [k[0].las(v, 0), k[1].las(v, 1)];
    for (const i of vem) {
      ko[i].push(s[i]);
      const forr = ko[i].length > n ? ko[i].shift() : undefined;
      s[i] = { ...s[i], formaga: forr?.formaga ?? 0, hallerFormaga: forr?.hallerFormaga ?? false };
    }
    v.steg(s);
  }
  expect(inne).toBeLessThan(hogst);
  v.frigor();
}, 400_000);

test('datorns Kåda tar tyngdstenen vid fyren så fort Echo är full av stoft, även om han har hoppat upp på stenen', async () => {
  const v = await skapa(vidSkal(4, [])), q = (v.egna as Rymd).krafter, { sten: [x, z] } = q.d.vippor[1], k = [new Kompis(true), new Kompis(true)];
  stall(v, 1, x, z, INST.rymd.kraft.sten * 1.8 + 0.05);
  let t = 0;
  for (; t < 12 && q.tung <= 0; t += DT) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(t).toBeLessThan(10);
  for (; t < 40 && !q.fyrklar; t += DT) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(q.fyrklar).toBe(true);
  v.frigor();
}, 60_000);
