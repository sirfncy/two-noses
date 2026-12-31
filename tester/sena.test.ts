import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore, type Bana } from '../src/regler/bana';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { djungeln } from '../src/varldar/djungeln';
import { kontoret } from '../src/varldar/kontoret';
import { oken } from '../src/varldar/oknen';
import { spelare } from './spela';

/** Den som alltid trycker för sent ska komma vidare ändå: varje miss gör det lättare, tills det går för vem som helst. */
const DT = INST.steg;

/** Världen vid ett moment, med två datorhundar som har gått dit från skålen före. */
async function framme(bana: Bana, id: string) {
  const { skapa, vidSkal } = spelare(bana), nr = bana.moment.findIndex((m) => m.id === id);
  let v = await skapa(vidSkal(0, []));
  // Börja vid den sista skålen före momentet.
  for (let n = bana.skalar.length - 1; n >= 0; n--) {
    v = await skapa(vidSkal(n, lostaFore(bana, n)));
    for (let k = 0; k < 20; k++) v.steg([STILLA, STILLA]);
    const m = v.moment();
    if (m && bana.moment.indexOf(m) <= nr) break;
  }
  const a = [new Kompis(true), new Kompis(true)];
  for (let t = 0; t < 150 && v.moment()?.id !== id; t += DT) v.steg([a[0].las(v, 0), a[1].las(v, 1)]);
  expect(v.moment()?.id).toBe(id);
  return { v, a };
}
/** Spelar ett moment med en hund vars knappar alltid är så här många sekunder sena. Svarar hur lång tid det tog. */
async function sen(bana: Bana, id: string, hund: 0 | 1 | 'båda', sekunder: number, langst: number) {
  const { v, a } = await framme(bana, id), ko: [Styrning[], Styrning[]] = [[], []], vantar = Math.round(sekunder / DT);
  let t = 0;
  for (; t < langst && v.moment()?.id === id; t += DT) {
    const s: [Styrning, Styrning] = [a[0].las(v, 0), a[1].las(v, 1)];
    for (const i of [0, 1] as const) {
      if (hund !== 'båda' && hund !== i) continue;
      ko[i].push(s[i]);
      const forr = ko[i].length > vantar ? ko[i].shift()! : STILLA;
      s[i] = { ...s[i], formaga: forr.formaga, hallerFormaga: forr.hallerFormaga, hopp: forr.hopp };
    }
    v.steg(s);
  }
  return t;
}

// I lössanden kom trycken annars varje gång just när bubblan var nere, och på kopiatorn åkte hunden ner igen av trycket som bar upp den.
test.each<[string, number, number, Bana]>([['lossanden', 0.6, 45, oken], ['lossanden', 0.9, 45, oken], ['kopian', 0.6, 60, kontoret], ['kopian', 0.9, 60, kontoret]])('%s: båda är %f s sena men kommer vidare inom %i s', async (id, sekunder, langst, bana) => {
  expect(await sen(bana, id, 'båda', sekunder, langst)).toBeLessThan(langst - 1);
});

test.each<[string, 0 | 1, number, Bana]>([
  ['kamelryggar', 0, 40, oken], ['kamelryggar', 1, 40, oken], ['visan', 0, 75, oken], ['visan', 1, 75, oken], ['oasritten', 0, 35, oken], ['oasritten', 1, 35, oken], ['vakterna', 0, 40, oken], ['vakterna', 1, 40, oken], ['salen', 0, 65, oken], ['salen', 1, 65, oken], ['timglaset', 0, 75, oken], ['timglaset', 1, 75, oken],
  ['skallran', 0, 45, djungeln], ['skallran', 1, 45, djungeln], ['lavan', 0, 130, djungeln], ['lavan', 1, 130, djungeln], ['klubban', 0, 45, djungeln], ['klubban', 1, 45, djungeln], ['ritten', 0, 80, djungeln], ['rovodlorna', 0, 60, djungeln], ['flygodlorna', 0, 90, djungeln], ['flygodlorna', 1, 90, djungeln], ['rovodlorna', 1, 60, djungeln], ['krokodilerna', 0, 60, djungeln], ['krokodilerna', 1, 60, djungeln], ['lianerna', 0, 70, djungeln], ['lianerna', 1, 70, djungeln], ['rexen', 0, 65, djungeln], ['helikoptern', 0, 65, djungeln],
])('%s: hund %i är alltid sen men kommer vidare inom %i s', async (id, hund, langst, bana) => {
  expect(await sen(bana, id, hund, 0.8, langst)).toBeLessThan(langst - 1);
});

// Det sista draget kräver fyra skall i takt. Den som inte hinner så många innan foten kommer ner får behålla mer och mer av dem.
test.each([[1, 0], [2, 0], [1, 0.8], [2, 0.8]])('rexen: den som bara hinner %i skall i takt per lyft, och är %f s sen, får ändå loss taggen', async (mest, sekunder) => {
  const { v, a } = await framme(djungeln, 'rexen'), R = iDjungeln(v).rex, ko: Styrning[] = [], vantar = Math.round(sekunder / DT);
  let t = 0, takt = 0;
  for (; t < 75 && v.moment()?.id === 'rexen'; t += DT) {
    const s: [Styrning, Styrning] = [a[0].las(v, 0), a[1].las(v, 1)];
    ko.push(s[0]);
    const forr = ko.length > vantar ? ko.shift()! : STILLA;
    if (R.lyft <= 0) takt = 0;
    s[0] = { ...s[0], formaga: R.sista && takt >= mest ? 0 : forr.formaga, hopp: forr.hopp };
    v.handelser.length = 0;
    v.steg(s);
    takt += v.handelser.filter((h) => h.typ === 'dino:takt').length;
  }
  expect(t).toBeLessThan(74);
});
