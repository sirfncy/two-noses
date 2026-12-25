import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { havet, type Havet } from '../src/regler/havet';
import type { H2 } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { botten, korallrevet as b } from '../src/varldar/korallrevet';
import { Kompis } from '../src/regler/kompis';
import { spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(b), hav = (v: Varld): Havet => havet(v)!, ALLT = [...lostaFore(b, 3), 'hajen'];

/** En spelare och datorns hund: ett anrop ger bådas styrning. */
const medDator = (v: Varld, i: H2, jag: (nr: number) => Styrning) => {
  const ai = new Kompis();
  let nr = 0;
  return () => { const s: [Styrning, Styrning] = [STILLA, STILLA]; (s[i] = jag(nr++)), (s[i ? 0 : 1] = ai.las(v, i ? 0 : 1)); return s; };
};
/** Spaken mot en plats, och ett simtag när den ligger högre upp. */
const mot = (v: Varld, i: H2, x: number, y: number, z: number): Styrning => {
  const h = v.hundar[i], dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz), k = l > 0.3 ? Math.min(1, 0.3 + l) / l : 0;
  return { ...STILLA, x: dx * k, z: dz * k, hopp: h.y < y - 0.5 && h.vy < 0.7 && hav(v).simning.sim[i].tag > 0.42 ? 1 : 0 };
};

test('varje ben syns från början, och inget av dem är gömt', () => {
  expect(b.godis.length).toBe(85);
  expect(b.ben.length).toBe(3);
  expect(b.godis.filter((g) => g.dold || g.under || g.jord)).toEqual([]);
});

test('varje litet ben som ligger framme går att simma till och ta', async () => {
  const fel: unknown[] = [], { propp, maneter } = hav(await skapa()).plan;
  for (const [n, g] of b.godis.entries()) {
    if (g.egen) continue;
    let tagen = false;
    // Den ena simmar dit från tre håll, och vännen följer med. Benen högt uppe når man i bubblorna, från en manet eller med blåsfisken.
    const manet = maneter.find((m) => g.y > 4.5 && g.scen === 2 && Math.hypot(m.x - g.x, m.z - g.z) < 8);
    if (g.y > 8 && g.scen === 3) continue;
    for (const [dx, dz] of [[0, 3], [-2.6, 1], [2.6, 1], [0, -3]]) for (const i of [0, 1] as const) {
      if (tagen) continue;
      const v = await skapa(vidSkal(g.z < b.skalar[4].z + 4 ? 4 : g.scen, g.z < b.skalar[4].z + 4 ? [...ALLT, 'ubaten'] : ALLT)), hog = g.scen === 0 && g.y > 5, [x, z] = hog ? [propp!.x, propp!.z] : manet ? [manet.x, manet.z] : [Math.max(-11.6, Math.min(11.6, g.x + dx)), g.z + dz];
      const mark = botten(x, z) + (g.y > 20 ? 24.4 : 0), y = manet ? manet.y + 1.2 : mark ? mark + 0.15 : 0;
      stall(v, i, x, z, y), stall(v, i ? 0 : 1, x + (x > 0 ? -1.5 : 1.5), z + (manet ? 1.5 : 0.6), manet ? manet.y : botten(x, z) || g.y > 20 ? mark + 0.15 : 0);
      const spelar = medDator(v, i, () => (hog || manet) && v.hundar[i].y < g.y - 1 && v.stegNr < 300 ? { ...mot(v, i, x, 0, z) } : mot(v, i, g.x, g.y, g.z));
      for (let q = 0; q < 60 * 9 && !tagen; q++) v.steg(spelar()), (tagen = v.godis.has(n));
    }
    if (!tagen) fel.push([n, g.scen, g.x, +g.y.toFixed(1), g.z]);
  }
  expect(fel).toEqual([]);
}, 240000);

test('benet över kammen tar man med blåsfisken', async () => {
  const n = b.godis.findIndex((g) => g.scen === 3 && g.y > 8 && g.y < 10), v = (await spela({ sparat: vidSkal(2, ALLT), sekunder: 120, till: (v) => v.godis.has(n) })).v;
  expect(v.godis.has(n)).toBe(true);
});

test('klockorna: den stora drar ner spöet och den lilla skäller loss benet. Ingen klarar det själv', async () => {
  for (const [n, p] of hav(await skapa()).plan.spon.entries()) {
    const v = await skapa(), q = hav(v).revet.spon[n], liten = v.med('skall'), stor = v.med('klibb'), steg = (o: { hall?: boolean; skall?: boolean }, sek: number) => {
      for (let k = 0; k < sek * 60; k++) { const s = [{ ...STILLA }, { ...STILLA }] as [Styrning, Styrning]; (s[stor].hallerFormaga = !!o.hall), (s[liten].formaga = o.skall && !k ? 1 : 0), v.steg(s); }
    };
    stall(v, stor, p.x + p.at * 4.2, p.z), stall(v, liten, q.under[0], p.z);
    steg({ skall: true }, 1.5);
    expect(v.godis.has(p.godis)).toBe(false);
    steg({ hall: true }, 1.5);
    expect(q.ner).toBeGreaterThan(0.9);
    expect(v.godis.has(p.godis)).toBe(false);
    steg({ hall: true, skall: true }, 1.6);
    expect({ n, tagen: v.godis.has(p.godis) }).toEqual({ n, tagen: true });
  }
});
test('håller spelaren i snöret kommer datorns lilla hund och skäller, och tvärtom', async () => {
  for (const i of [0, 1] as const) {
    const v = await skapa(), p = hav(v).plan.spon[0], q = hav(v).revet.spon[0], stor = v.typer[i].formaga === 'klibb';
    const [x, z] = stor ? [p.x + p.at * 4.2, p.z] : q.under;
    stall(v, i, x, z), stall(v, i ? 0 : 1, x + 1.5, z + 2);
    const spelar = medDator(v, i, (nr) => ({ ...STILLA, hallerFormaga: stor, formaga: !stor && q.ner > 0.85 && nr % 90 === 0 ? 1 : 0 }));
    let tid = 0;
    for (; tid < 12 * 60 && !v.godis.has(p.godis); tid++) v.steg(spelar());
    expect({ i, tagen: v.godis.has(p.godis) }).toEqual({ i, tagen: true });
  }
});
