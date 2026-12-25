import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import { bokskogen } from '../src/varldar/bokskogen';
import { spelare } from './spela';

/** Datorns hund tillsammans med en riktig spelare, som inte alltid gör rätt sak med en gång. */
const { skapa } = spelare(bokskogen);

test.each([[0, 1], [0, 2], [0, 3], [1, 1], [1, 2], [1, 3]] as const)('kompisen klarar också en spelare som stannar, hoppar i onödan och går långsamt (dator %i, frö %i)', async (dator, fro) => {
  const v = await skapa(), jag = new Kompis(true), ai = new Kompis(), i = dator ? 0 : 1, langst: Record<string, number> = {};
  let slump = fro * 7919, paus = 0;
  const s = () => (slump = (slump * 48271) % 2147483647) / 2147483647;
  for (let n = 0; n < 60 * 480 && !v.klar; n++) {
    const las = ([0, 1] as const).map((q) => (q === dator ? ai : jag).las(v, q)), m = v.moment(), h = v.hundar[i];
    if (m && !las[i].x && !las[i].z && !las[i].formaga && !las[i].hallerFormaga && !h.ombord && h.z > m.z + 6) las[i] = { ...las[i], z: -1, x: Math.max(-1, Math.min(1, -h.x * 0.4)) };
    if (paus-- <= 0 && s() < 0.004) paus = 20 + s() * 80;
    if (paus > 0) las[i] = { ...STILLA, hallerFormaga: las[i].hallerFormaga };
    else las[i] = { ...las[i], x: las[i].x * 0.75, z: las[i].z * 0.75, hopp: las[i].hopp || (s() < 0.002 ? 1 : 0) };
    v.steg([las[0], las[1]]);
    if (m) langst[m.id] = (langst[m.id] ?? 0) + INST.steg;
  }
  expect({ dator, fro, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()), langst: v.klar ? 0 : langst }).toEqual({ dator, fro, klar: true, moment: undefined, lage: 0, langst: 0 });
}, 180000);
