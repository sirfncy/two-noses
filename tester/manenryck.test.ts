import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { BILEN, KRATERN, manen, RINGEN } from '../src/varldar/manen';
import { spelare, stall } from './spela';

/** Inget på månen rycker till, blir hängande i luften eller byter läge tvärt, inte heller när någon gör saker i fel ordning. */
const { skapa, vidSkal } = spelare(manen), R = (v: Varld) => v.egna as Rymd, alla = lostaFore(manen, manen.skalar.length - 1);
const fore = (id: string, skal: number) => skapa(vidSkal(skal, alla.slice(0, alla.includes(id) ? alla.indexOf(id) : undefined)));
type Punkt = { x: number; y: number; z: number };
/** Det längsta rycket: hur mycket längre, i meter, något flyttar sig i en bildruta än i den förra. */
const ryck = (vad: () => Punkt) => {
  let forr: Punkt | undefined, steg = 0, varst = 0;
  return { matt: () => { const { x, y, z } = vad(), d = forr ? Math.hypot(x - forr.x, y - forr.y, z - forr.z) : 0; if (forr) varst = Math.max(varst, d - steg); (steg = d), (forr = { x, y, z }); return varst; }, get varst() { return varst; } };
};

test('hundarna rycker aldrig till på bilen, varken utför stupet eller när den landar', async () => {
  const v = await skapa(vidSkal(0, ['landningen', 'landaren'])), k = [new Kompis(true), new Kompis(true)], b = R(v).bilen, r = v.hundar.map((h) => ryck(() => h));
  stall(v, 0, 3.4, BILEN.z), stall(v, 1, -3.4, BILEN.z + 1);
  let nick = 0, tvart = 0;
  for (let t = 0; t < 100 && b.lage !== 'klar'; t += INST.steg) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    tvart = Math.max(tvart, Math.abs(b.nick - nick));
    nick = b.nick;
    r.forEach((q) => q.matt());
  }
  expect(b.lage).toBe('klar');
  expect(tvart).toBeLessThan(0.16);
  r.forEach((q) => expect(q.varst).toBeLessThan(0.25));
});
