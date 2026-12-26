import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore, type Bana } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { djungeln } from '../src/varldar/djungeln';
import { oken } from '../src/varldar/oknen';
import { spelare } from './spela';

/** Den som alltid trycker för sent ska komma vidare ändå: varje miss gör det lättare, tills det går för vem som helst. */
const DT = INST.steg;

/** Spelar ett moment med en hund vars knappar alltid är så här många sekunder sena. Svarar hur lång tid det tog. */
async function sen(bana: Bana, id: string, hund: 0 | 1, sekunder: number, langst: number) {
  const { skapa, vidSkal } = spelare(bana), nr = bana.moment.findIndex((m) => m.id === id);
  let v = await skapa(vidSkal(0, []));
  // Börja vid den sista skålen före momentet.
  for (let n = bana.skalar.length - 1; n >= 0; n--) {
    v = await skapa(vidSkal(n, lostaFore(bana, n)));
    for (let k = 0; k < 20; k++) v.steg([STILLA, STILLA]);
    const m = v.moment();
    if (m && bana.moment.indexOf(m) <= nr) break;
  }
  const a = [new Kompis(true), new Kompis(true)], ko: Styrning[] = [], vantar = Math.round(sekunder / DT);
  for (let t = 0; t < 150 && v.moment()?.id !== id; t += DT) v.steg([a[0].las(v, 0), a[1].las(v, 1)]);
  expect(v.moment()?.id).toBe(id);
  let t = 0;
  for (; t < langst && v.moment()?.id === id; t += DT) {
    const s: [Styrning, Styrning] = [a[0].las(v, 0), a[1].las(v, 1)];
    ko.push(s[hund]);
    const forr = ko.length > vantar ? ko.shift()! : STILLA;
    s[hund] = { ...s[hund], formaga: forr.formaga, hallerFormaga: forr.hallerFormaga, hopp: forr.hopp };
    v.steg(s);
  }
  return t;
}

test.each<[string, 0 | 1, number, Bana]>([
  ['visan', 0, 75, oken], ['visan', 1, 75, oken], ['oasritten', 0, 35, oken], ['oasritten', 1, 35, oken], ['vakterna', 0, 40, oken], ['vakterna', 1, 40, oken], ['salen', 0, 65, oken], ['salen', 1, 65, oken], ['timglaset', 0, 75, oken], ['timglaset', 1, 75, oken],
  ['skallran', 0, 60, djungeln], ['klubban', 0, 45, djungeln], ['klubban', 1, 45, djungeln], ['ritten', 0, 80, djungeln], ['rovodlorna', 0, 60, djungeln], ['flygodlorna', 0, 90, djungeln], ['flygodlorna', 1, 90, djungeln], ['rovodlorna', 1, 60, djungeln], ['krokodilerna', 0, 60, djungeln], ['krokodilerna', 1, 60, djungeln], ['lianerna', 0, 70, djungeln], ['lianerna', 1, 70, djungeln], ['rexen', 0, 65, djungeln], ['helikoptern', 0, 65, djungeln],
])('%s: hund %i är alltid sen men kommer vidare inom %i s', async (id, hund, langst, bana) => {
  expect(await sen(bana, id, hund, 0.8, langst)).toBeLessThan(langst - 1);
});
