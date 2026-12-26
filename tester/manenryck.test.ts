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

test('bilen står redan rätt inne i landaren, den snurrar inte runt när luckan har gått upp', async () => {
  const v = await skapa(vidSkal(0, ['landningen'])), k = [new Kompis(true), new Kompis(true)], b = R(v).bilen;
  let forr = b.vinkel, mest = 0;
  for (let t = 0; t < 90 && b.lage !== 'vantar'; t += INST.steg) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    mest = Math.max(mest, Math.abs(Math.atan2(Math.sin(b.vinkel - forr), Math.cos(b.vinkel - forr))));
    forr = b.vinkel;
  }
  expect([b.lage, mest < 0.2]).toEqual(['vantar', true]);
});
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
test('svansen lyfter mjukt fast den ena är mitt i sitt hopp', async () => {
  for (const del of [0.15, 0.5, 0.9]) {
    // Så sent hoppar den andra, räknat i hur långt det får gå mellan hoppen.
    const v = await fore('svansen', 1), q = R(v).svans('svansen'), sen = q.fonster * del, r = v.hundar.map((h) => ryck(() => h));
    v.auto[0] = v.auto[1] = false;
    v.hundar.forEach((h, i) => { const [x, y, z] = q.plats(i as 0 | 1); stall(v, i as 0 | 1, x, z, y); void h; });
    for (let t = 0, n = 0; t < 2.6; t += INST.steg, n++) {
      const hoppar = (nar: number): Styrning => ({ ...STILLA, formaga: n === 5 ? 1 : 0, hopp: n === Math.round(nar / INST.steg) ? 1 : 0 });
      v.steg([hoppar(1), hoppar(1 + sen)]);
      if (t > 0.6) r.forEach((h) => h.matt());
    }
    expect(q.f).toBeGreaterThan(0);
    r.forEach((h) => expect(h.varst).toBeLessThan(0.2));
  }
});
test('Echo far mjukt från fyrens sista stjärna ner i virveln', async () => {
  const v = await fore('fyren', 4), k = [new Kompis(true), new Kompis(true)], r = ryck(() => v.hundar[0]), x = R(v).krafter;
  let flog = false;
  for (let t = 0; t < 60 && !(flog && v.hundar[0].paMarken); t += INST.steg) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    flog ||= x.flyg[0]?.typ === 'fyr';
    if (flog) r.matt();
  }
  expect(flog).toBe(true);
  expect(r.varst).toBeLessThan(0.25);
});
test('den som ylar mitt i ett hopp landar, och blir inte hängande i luften', async () => {
  const v = await fore('muggen', 4);
  v.auto[0] = v.auto[1] = false;
  v.sakHittad = true;
  stall(v, 0, RINGEN.x - 1.6, RINGEN.z + 1), stall(v, 1, RINGEN.x + 1.6, RINGEN.z + 1);
  let hangt = 0;
  for (let n = 0; n < 1.6 / INST.steg; n++) {
    const h = v.hundar[1], fore = h.y;
    v.steg([{ ...STILLA, formaga: n === 34 ? 1 : 0 }, { ...STILLA, hopp: n === 10 ? 1 : 0, formaga: n === 34 ? 1 : 0 }]);
    if (n === 34) expect(h.y).toBeGreaterThan(1);
    if (h.y > 0.1 && Math.abs(h.y - fore) < 0.001) hangt++;
  }
  expect(R(v).doften.lage).toBe('tyst');
  expect(hangt).toBeLessThan(5);
  expect(v.hundar[1].y).toBeLessThan(0.05);
});
test('den som hoppar in mellan en sten och kraterns vall glider ner, även med spaken kvar', async () => {
  const v = await fore('stjarnan', 3), h = v.hundar[1], q = R(v).sten('proppen');
  v.auto[0] = v.auto[1] = false;
  let varst = 0;
  for (let k = 0; k < 24; k++) {
    Object.assign(q, { x: -4.73, z: -302.98, vx: 0, vz: 0 });
    stall(v, 0, -6, KRATERN.z + 3.7), stall(v, 1, -4.1 - (k % 4) * 0.06, -304.43);
    Object.assign(h, { vx: -3.1, vz: 3.5 });
    for (let n = 0, still = 0; n < 1.8 / INST.steg; n++) {
      const y = h.y;
      v.steg([STILLA, { ...STILLA, x: -0.45, z: 0.51, hopp: n === 3 + (k >> 2) ? 1 : 0 }]);
      varst = Math.max(varst, (still = !h.paMarken && Math.abs(h.y - y) < 0.004 ? still + 1 : 0));
    }
  }
  expect(varst * INST.steg).toBeLessThan(0.3);
});
test('den som tar en tugga av osten vänder sig dit, i stället för att byta håll tvärt', async () => {
  const v = await fore('kratern', 1), { ost } = R(v).d, h = v.hundar[0];
  stall(v, 1, ost.x - 4, ost.z), stall(v, 0, ost.x, ost.z + ost.r + 0.6);
  h.vinkel = 0.3;
  let varst = 0;
  for (let n = 0; n < 40; n++) { const fore = h.vinkel; v.steg([{ ...STILLA, formaga: n === 3 ? 1 : 0 }, STILLA]); varst = Math.max(varst, Math.abs(h.vinkel - fore)); }
  expect(R(v).ost.bett[0]).toBe(1);
  expect(Math.cos(h.vinkel)).toBeLessThan(-0.95);
  expect(varst).toBeLessThan(0.8);
});
