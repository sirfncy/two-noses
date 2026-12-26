import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import type { Styrning } from '../src/regler/styrning';
import { kontoret } from '../src/varldar/kontoret';
import { spelare } from './spela';

/** Den som alltid trycker för sent, och aldrig lär sig, ska ändå komma vidare. Hjälpen växer för varje miss. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, pussel = kontoret.egna!.pussel;
const HOPPA = ['blacket', 'jalusin'];
/**
 * Så många sekunder tar momentet när den ena hundens knapp alltid kommer `sen` sekunder för sent. Med `dator` är vännen datorns hund.
 * Då trycker spelaren som med en tumme: ett tryck i taget, och den som har börjat hålla håller i minst en sekund.
 */
async function tiden(id: string, vem: 0 | 1, sen: number, hogst: number, dator = false) {
  const nr = pussel.findIndex((q) => q.id === id), skal = kontoret.skalar.filter((q) => q.z > pussel[nr].z).length - 1;
  const v = await skapa(vidSkal(skal, pussel.slice(0, nr).map((q) => q.id))), k = ([0, 1] as const).map((i) => new Kompis(!dator || i === vem)), ko: Styrning[] = [];
  if (dator) v.ensam = vem;
  let tid = 0, paus = 0, hall = 0;
  for (; tid < hogst && v.moment()?.id === id; tid += DT) {
    const s: [Styrning, Styrning] = [k[0].las(v, 0), k[1].las(v, 1)];
    ko.push(s[vem]);
    const { formaga, hallerFormaga, hopp } = ko.length > sen / DT ? ko.shift()! : { formaga: 0, hallerFormaga: false, hopp: 0 };
    hall = hallerFormaga || (hall > 0 && hall < 1) ? hall + DT : 0;
    paus = formaga && paus <= 0 ? 0.3 : paus - DT;
    s[vem] = { ...s[vem], ...(dator ? { formaga: paus === 0.3 ? 1 : 0, hallerFormaga: hall > 0 } : { formaga, hallerFormaga }) };
    // Vågen i bläcket och pennorna på bandet hoppar man över. Där är hoppet lika sent.
    if (HOPPA.includes(id)) s[vem].hopp = hopp;
    v.steg(s);
  }
  v.frigor();
  return tid;
}
test.each([
  // Låset är långt, 26 sekunder utan en enda miss. Därför får det ta längre tid än de andra.
  ['vagen', 0, 0.8, 45], ['vagen', 0, 1.1, 45], ['blacket', 0, 0.8, 45], ['blacket', 1, 0.8, 45], ['jalusin', 0, 0.8, 45], ['jalusin', 1, 0.8, 45], ['laset', 0, 0.8, 45], ['laset', 1, 0.3, 45], ['laset', 1, 0.8, 65], ['laset', 1, 1.1, 80],
] as const)('%s går att klara även om hund %i alltid är %f sekunder sen', async (id, vem, sen, hogst) => {
  expect(await tiden(id, vem, sen, hogst + 20)).toBeLessThan(hogst);
});
test.each([
  // Låset och stolsracet är långa, 26 och 62 sekunder utan en enda miss.
  ['halslagaren', 1, 45], ['kaffet', 1, 45], ['blacket', 0, 45], ['blacket', 1, 45], ['jalusin', 0, 45], ['jalusin', 1, 45], ['laset', 1, 65], ['stolsracet', 0, 105], ['stolsracet', 1, 105],
] as const)('%s går att klara med datorns hund, fast spelaren som hund %i alltid är 0,8 sekunder sen', async (id, vem, hogst) => {
  expect(await tiden(id, vem, 0.8, hogst + 20, true)).toBeLessThan(hogst);
});
