import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iOknen } from '../src/regler/oknen';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { oken, OKEN } from '../src/varldar/oknen';
import { lostaFore } from '../src/regler/bana';
import { mot, spelare, stall } from './spela';

/** Varje ben i Öknen syns från början, och för vart och ett finns det ett prov här som visar att det går att ta. */
const { skapa, vidSkal, spela } = spelare(oken), G = oken.godis, golvet = (v: Varld, x: number, y: number, z: number) => (v.egna as unknown as { bygg: { golv(x: number, y: number, z: number): number | null } }).bygg.golv(x, y, z);
const tagna = new Set<number>();
test('det är 85 små och 3 stora, och inget är gömt', async () => {
  expect([G.length, oken.ben.length]).toEqual([85, 3]);
  expect(G.filter((g) => g.dold || g.under || g.jord)).toEqual([]);
  const v = await skapa();
  expect(G.filter((_g, n) => !v.finns('godis', n))).toEqual([]);
});
test('två som går omvägarna tar alla tre stora ben och många små', async () => {
  const { v } = await spela({ extra: true, sekunder: 420 });
  expect(v.klar).toBe(true);
  expect([...v.ben].sort()).toEqual([0, 1, 2]);
  v.godis.forEach((n) => tagna.add(n));
}, 60000);
test('i timglaset tar den stora sina ben när hon springer på sanden som stiger', async () => {
  const v = await skapa(vidSkal(3, [...lostaFore(oken, 3), 'solsalen'])), k = [new Kompis(true), new Kompis(true)], q = iOknen(v).glas;
  stall(v, 0, -3, -394, 9);
  stall(v, 1, 3, -394, 9);
  for (let t = 0; t < 70 && !q.klart; t += INST.steg) {
    const s = ([0, 1] as const).map((i) => k[i].las(v, i)), stor = q.inne[1];
    if (stor && q.gong > 0) s[1] = { ...s[1], x: stor.x < 6.8 ? 1 : 0.4 - 0.8 * (v.stegNr % 2), hallerFormaga: false };
    v.steg([s[0], s[1]]);
  }
  expect(q.klart).toBe(true);
  const deras = G.flatMap((g, n) => (Math.abs(g.z - OKEN.glas.z) < 0.5 ? [n] : []));
  expect(deras.length).toBe(5);
  expect(deras.filter((n) => !v.godis.has(n))).toEqual([]);
  deras.forEach((n) => tagna.add(n));
});
test.each([0, 1, 2, 3, 4])('scen %i: resten når en hund med vanliga steg och hopp', async (scen) => {
  const sista = oken.skalar.reduce((m, s, n) => ((s.scen ?? 0) <= scen ? n : m), 0), v = await skapa(vidSkal(sista, lostaFore(oken, sista)));
  for (const [n, g] of G.entries()) {
    if ((g.scen ?? 0) !== scen || g.egen || tagna.has(n)) continue;
    // Från åtta håll, 2,2 meter bort. Den går rakt mot benet och hoppar när den är nästan framme. Det som ligger i timglaset har sitt eget prov.
    for (let k = 0; k < 16 && !v.godis.has(n); k++) {
      const i = (k >> 3) as 0 | 1, a = (k * Math.PI) / 4, x = g.x + Math.sin(a) * 2.2, z = g.z + Math.cos(a) * 2.2, y = golvet(v, x, g.y + 0.4, z), under = golvet(v, g.x, g.y + 0.4, g.z);
      if (y === null || under === null || (g.y > 12 && g.y < 40) || Math.abs(y - under) > 1 || y < -0.5) continue;
      stall(v, i, x, z, y);
      stall(v, i ? 0 : 1, x + Math.sin(a) * 1.5, z + Math.cos(a) * 1.5, y);
      for (let t = 0; t < 1.6 && !v.godis.has(n); t += INST.steg) { const s = mot(v, i, g.x, g.z, t > 0.15 && t < 0.35); v.steg(i ? [STILLA, s] : [s, STILLA]); }
    }
    if (v.godis.has(n)) tagna.add(n);
  }
});
test('alla går att ta', () => {
  expect(G.flatMap((g, n) => (tagna.has(n) ? [] : [`${n}: scen ${g.scen} ${[g.x, g.y, g.z].map((q) => q.toFixed(1)).join(' ')}${g.egen ? ' egen' : ''}`]))).toEqual([]);
});
