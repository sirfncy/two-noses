import { expect, test } from 'vitest';
import { HUNDAR } from '../src/karaktarer';
import { lostaFore } from '../src/regler/bana';
import { STILLA } from '../src/regler/styrning';
import { Varld, type Sparat } from '../src/regler/varld';
import { hamta, spara } from '../src/spelskarm/sparning';
import { tradgarden } from '../src/varldar/tradgarden';

const lager = () => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const s = (skal: number, godis: number[] = []): Sparat => ({ v: 1, bana: 'tradgarden', skal, losta: lostaFore(tradgarden, skal), godis, ben: [], klar: false });

test('sparningen kommer tillbaka, och den förra används om den nya är skadad', () => {
  const l = lager();
  expect(hamta('tradgarden', l)).toBeNull();
  spara(s(1, [3]), l);
  spara(s(2, [3, 7]), l);
  expect(hamta('tradgarden', l)).toEqual(s(2, [3, 7]));
  l.m.set('tva-nosar-spar', '{"v":1,"bana":"tradg');
  expect(hamta('tradgarden', l)).toEqual(s(1, [3]));
});

test('det går att börja vid varje vattenskål', async () => {
  for (let i = 0; i < tradgarden.skalar.length; i++) {
    const v = await Varld.skapa(HUNDAR, tradgarden, s(i));
    for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.abs(h.y - tradgarden.skalar[i].y)).toBeLessThan(0.1));
    expect(v.skal).toBe(i);
    expect(Math.abs(v.moment()!.z - tradgarden.skalar[i].z)).toBeLessThan(32); // längst är det från åkern till vattenkannan
  }
});
