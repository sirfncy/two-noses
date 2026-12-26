import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import type { Styrning } from '../src/regler/styrning';
import { kontoret } from '../src/varldar/kontoret';
import { spelare } from './spela';

/** Den som alltid trycker för sent, och aldrig lär sig, ska ändå komma vidare. Hjälpen växer för varje miss. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, pussel = kontoret.egna!.pussel;
/** Så många sekunder tar momentet när den ena hundens knapp alltid kommer `sen` sekunder för sent. */
async function tiden(id: string, vem: 0 | 1, sen: number, hogst: number) {
  const nr = pussel.findIndex((q) => q.id === id), skal = kontoret.skalar.filter((q) => q.z > pussel[nr].z).length - 1;
  const v = await skapa(vidSkal(skal, pussel.slice(0, nr).map((q) => q.id))), k = [new Kompis(true), new Kompis(true)], ko: Styrning[] = [];
  let tid = 0;
  for (; tid < hogst && v.moment()?.id === id; tid += DT) {
    const s: [Styrning, Styrning] = [k[0].las(v, 0), k[1].las(v, 1)];
    ko.push(s[vem]);
    const { formaga, hallerFormaga } = ko.length > sen / DT ? ko.shift()! : { formaga: 0, hallerFormaga: false };
    s[vem] = { ...s[vem], formaga, hallerFormaga };
    v.steg(s);
  }
  v.frigor();
  return tid;
}
test.each([
  // Låset är långt, 26 sekunder utan en enda miss. Därför får det ta längre tid än de andra.
  ['vagen', 0, 0.8, 45], ['vagen', 0, 1.1, 45], ['blacket', 0, 0.8, 45], ['blacket', 1, 0.8, 45], ['laset', 0, 0.8, 45], ['laset', 1, 0.3, 45], ['laset', 1, 0.8, 65], ['laset', 1, 1.1, 80],
] as const)('%s går att klara även om hund %i alltid är %f sekunder sen', async (id, vem, sen, hogst) => {
  expect(await tiden(id, vem, sen, hogst + 20)).toBeLessThan(hogst);
});
