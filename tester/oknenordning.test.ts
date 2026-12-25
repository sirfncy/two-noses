import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { iOknen } from '../src/regler/oknen';
import { Lugnet } from '../src/regler/samspel';
import { STILLA } from '../src/regler/styrning';
import { oken } from '../src/varldar/oknen';
import { spelare, stall } from './spela';

/** Det som bara händer när människor spelar i Öknen: sena tryck, och en som missar gång på gång. */
const { skapa, vidSkal } = spelare(oken);
const steg = (sekunder: number) => Math.round(sekunder / INST.steg);

test('den som missar varannan gång får också hjälp till slut', () => {
  const l = new Lugnet();
  for (let n = 0; n < 5; n++) l.miss(), l.traff();
  expect(l.hjalper).toBe(true);
  // Men den som träffar några gånger i rad klarar sig själv igen.
  for (let n = 0; n < 8; n++) l.traff();
  expect(l.hjalper).toBe(false);
});

test('visan: efter några missar börjar versen om vid tonen som missades', async () => {
  const v = await skapa(vidSkal(2, ['visaren', 'timmarna', 'dynen', 'solporten', 'saften', 'facklan', 'hogen', 'gallret', 'fladdermossen', 'dagsljuset', 'skaraben', 'lossanden'])), O = iOknen(v).orm, ai = new Kompis(true), missat: number[] = [];
  stall(v, 0, ...(O.d.liten as [number, number]));
  stall(v, 1, ...(O.d.stor as [number, number]));
  let fran = -1;
  // Kåda spelar rätt hela tiden, men Echo missar sin andra ton varje gång.
  for (let n = 0; n < steg(60) && fran < 0; n++) {
    const fore = O.lage, e = ai.las(v, 0), k = ai.las(v, 1);
    v.steg([O.vers || O.ton < 1 ? e : { ...e, formaga: 0 }, k]);
    if (O.lage === 'gaspar' && fore !== 'gaspar') missat.push(O.ton);
    if (O.lage === 'spelar' && fore === 'gaspar' && missat.length === 3) fran = O.ton;
  }
  expect(missat.length).toBe(3);
  expect(fran).toBe(2);
}, 60000);

test('timglaset: datorns Kåda håller i snöret var hon än står under det', async () => {
  const v = await skapa(vidSkal(3, [])), G = iOknen(v).glas;
  for (const x of [0.9, 1.5, 2.1]) {
    G.lage = 'klattrar';
    G.inne[0] = { x: -3, y: G.d.start, vx: 0, vy: 0, mark: true, sand: 0, plopp: 0, a: 0, fran: [-3, G.d.start] };
    G.inne[1] = { ...G.inne[0], x };
    expect([x, G.kompis(1, STILLA, false)?.hallerFormaga]).toEqual([x, true]);
  }
}, 60000);
