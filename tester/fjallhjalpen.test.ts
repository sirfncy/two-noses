import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { norrskensfjallet as bana, FJALL, HOJD } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

/** Den som alltid trycker lika sent. Hjälpen ska växa tills det räcker även för den. */
const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => v.egna as Fjallet;
const FORE = lostaFore(bana, 1);

async function sen(skal: number, losta: string[], platser: [P: readonly [number, number, number], S: readonly [number, number, number]], vem: 'skall' | 'klibb', sekunder: number, klar: (v: Varld) => boolean) {
  const v = await skapa(vidSkal(skal, losta)), k = [new Kompis(true), new Kompis(true)], i = v.med(vem), ko: Styrning[] = [], n = Math.round(sekunder / INST.steg);
  platser.forEach(([x, z, y], nr) => stall(v, v.med(nr ? 'klibb' : 'skall'), x, z, y));
  for (let t = 0; t < 90; t += INST.steg) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
    ko.push(s[i]);
    const da = ko.length > n ? ko.shift()! : STILLA;
    s[i] = { ...s[i], formaga: da.formaga, hallerFormaga: da.hallerFormaga };
    v.steg(s);
    if (klar(v)) return t;
  }
  return 99;
}

test.each([0.8, 1.2, 1.6])('isblocket: den lilla som alltid skäller %s s för sent får ändå stopp på det', async (s) => {
  expect(await sen(1, [...FORE, 'proppen'], [[2, -100, HOJD.T], [-3, -100, HOJD.T]], 'skall', s, (v) => f(v).isen.block.find((q) => q.d.id === 'stoppet')!.klar)).toBeLessThan(75);
}, 240000);

test.each([0.45, 0.8])('isväggen: den som vevar %s s för sent får ändå upp vännen', async (s) => {
  const [x, y, z] = FJALL.vinsch.vev;
  expect(await sen(0, ['kulan', 'snobron', 'slungan', 'snobollen'], [[x, z, y], [-2, -66, HOJD.A]], 'skall', s, (v) => f(v).vinsch.klar())).toBeLessThan(75);
}, 240000);
