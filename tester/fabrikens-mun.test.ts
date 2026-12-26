import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana);

test('den stora tar snören och deg i munnen och håller i det tunga med svansen, och den lilla biter av det som ska av', async () => {
  const v = await skapa(), k = [new Kompis(true), new Kompis(true)], mun = new Set<string>(), svans = new Set<string>(), bett: string[] = [];
  for (let n = 0; n < 380 / INST.steg && !v.klar; n++) {
    v.handelser.length = 0;
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    const [e, h] = v.hundar;
    if (h.fast) (h.mun ? mun : svans).add(h.fast);
    // Bettet kommer i samma steg som det som går av.
    if (v.handelser.some((q) => q.typ === 'bett')) bett.push(v.handelser.find((q) => q.typ.startsWith('fabrik:'))?.typ ?? `inget vid ${e.z.toFixed(0)}`);
  }
  expect(v.klar).toBe(true);
  expect([...mun].sort()).toEqual(['degen', 'hammare1', 'hammare2', 'lakrits0', 'lakrits1']);
  expect([...mun].filter((id) => svans.has(id))).toEqual([]);
  expect(svans.size).toBeGreaterThan(4);
  expect(bett.sort()).toEqual(['fabrik:rannan', 'fabrik:snoretav', 'fabrik:snoretav', 'fabrik:snoretav']);
});
test('degen på armen sitter kvar längre för varje gång den har lossnat, så att även den som alltid är sen hinner', async () => {
  const F = INST.fabrik.maskin, v = await skapa(vidSkal(3, lostaFore(bana, 3))), { maskin } = fabrik(v), arm = maskin.armar[0];
  const kladdar = () => {
    Object.assign(arm, { lage: 'kladdar', t: 0, stelnar: 0 });
    let n = 0;
    while (arm.lage === 'kladdar' && n < 1200) n++, v.steg([STILLA, STILLA]);
    return n * INST.steg;
  };
  stall(v, 0, -6, -411);
  stall(v, 1, 6, -411);
  const forsta = kladdar(), andra = kladdar();
  for (let n = 0; n < 4; n++) kladdar();
  expect(forsta).toBeCloseTo(F.kladd, 1);
  expect(andra).toBeCloseTo(F.kladd + F.latt, 1);
  // En spelare som är tre sekunder sen till stolpen får fast armen till slut.
  expect(kladdar()).toBeGreaterThan(F.kladd + 3);
  const hall: Styrning = { ...STILLA, hallerFormaga: true };
  Object.assign(arm, { lage: 'kladdar', t: 0, stelnar: 0 });
  stall(v, 1, arm.a.x + 0.8, arm.a.z + 1.4);
  for (let n = 0; n < 6 / INST.steg && arm.lage !== 'fast'; n++) v.steg([STILLA, n * INST.steg < 3 ? STILLA : hall]);
  expect(arm.lage).toBe('fast');
});
