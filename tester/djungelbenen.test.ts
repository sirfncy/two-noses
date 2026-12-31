import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln, SVAMPARNA } from '../src/varldar/djungeln';
import { mot, spelare, stall } from './spela';

/** Varje ben i djungeln syns från början, och för vart och ett finns det ett prov här som visar att det går att ta. */
const { skapa, vidSkal, spela, skalFore } = spelare(djungeln), G = djungeln.godis, golvet = (v: Varld, x: number, y: number, z: number) => (v.egna as unknown as { bygg: { golv(x: number, y: number, z: number): number | null } }).bygg.golv(x, y, z);
const tagna = new Set<number>();
test('det är 85 små och 3 stora, och inget är gömt', async () => {
  expect([G.length, djungeln.ben.length]).toEqual([85, 3]);
  expect(G.filter((g) => g.under || g.jord || g.egen)).toEqual([]);
  const v = await skapa();
  expect(G.filter((_g, n) => !v.finns('godis', n))).toEqual([]);
});
test('två som går omvägarna tar alla tre stora ben', async () => {
  const { v } = await spela({ extra: true, sekunder: 480 });
  expect(v.klar).toBe(true);
  expect([...v.ben].sort()).toEqual([0, 1, 2]);
  v.godis.forEach((n) => tagna.add(n));
});
test('på ryggen tar de benen vid sidan av spåret när de lutar sig', async () => {
  const v = await skapa(vidSkal(skalFore('ritten'), lostaFore(djungeln, skalFore('ritten')))), k = [new Kompis(true), new Kompis(true)], r = iDjungeln(v).ritt;
  for (let t = 0; t < 80 && r.lage !== 'klar'; t += INST.steg) {
    const s = ([0, 1] as const).map((i) => {
      const q = k[i].las(v, i), h = v.hundar[i];
      if (h.ombord !== 'dino') return q;
      const nasta = G.findIndex((g, n) => !v.godis.has(n) && g.scen === 1 && g.y > 2 && Math.abs(g.x - r.d.spar[r.nr(i)]) < 2.5 && g.z < h.z + 0.5);
      const forst = G.reduce((b, g, n) => (!v.godis.has(n) && g.scen === 1 && g.y > 2 && Math.abs(g.x - r.d.spar[r.nr(i)]) < 2.5 && g.z < h.z + 0.5 && (b < 0 || g.z > G[b].z) ? n : b), nasta);
      return { ...q, x: forst < 0 ? 0 : Math.max(-1, Math.min(1, (G[forst].x - h.x) * 3)) };
    });
    v.steg([s[0], s[1]]);
  }
  expect(r.lage).toBe('klar');
  expect(G.flatMap((g, n) => (g.scen === 1 && g.y > 2 && !v.godis.has(n) ? [`${n}: ${g.x} ${g.z}`] : []))).toEqual([]);
  v.godis.forEach((n) => tagna.add(n));
});
test('på flygödlorna tar de benen i ravinen när de styr mot dem', async () => {
  const fore = skalFore('flygodlorna'), v = await skapa(vidSkal(fore, lostaFore(djungeln, fore))), k = [new Kompis(true), new Kompis(true)], r = iDjungeln(v).odla;
  for (let t = 0; t < 80 && r.lage !== 'klar'; t += INST.steg) {
    const s = ([0, 1] as const).map((i) => {
      const q = k[i].las(v, i), h = v.hundar[i], sida = r.nr(i) ? 1 : -1;
      const n = G.reduce((b, g, m) => (!v.godis.has(m) && g.scen === 7 && g.x * sida > 0 && g.z < h.z && g.z > h.z - 14 && (b < 0 || g.z > G[b].z) ? m : b), -1);
      return n < 0 || h.ombord !== 'odla' ? q : { ...q, x: Math.max(-1, Math.min(1, (G[n].x - h.x) * 3)) };
    });
    v.steg([s[0], s[1]]);
  }
  expect(r.lage).toBe('klar');
  expect(G.flatMap((g, n) => (g.scen === 7 && !v.godis.has(n) ? [`${n}: ${g.x} ${g.z}`] : []))).toEqual([]);
  v.godis.forEach((n) => tagna.add(n));
});
test('i lavaforsen tar de benen som ligger vid sidan när de styr mot dem', async () => {
  const fore = skalFore('lavan'), klara = djungeln.moment.slice(0, djungeln.moment.findIndex((m) => m.id === 'lavan')).map((m) => m.id), v = await skapa(vidSkal(fore, klara)), F = iDjungeln(v).fors;
  for (const i of [0, 1] as const) stall(v, i, i ? 1.4 : -1.4, F.z);
  const mina = G.flatMap((g, n) => (g.scen === 4 && g.z < F.d.z0 - 4 && g.z > F.d.z1 + 4 ? [n] : [])), k = [new Kompis(true), new Kompis(true)];
  expect(mina.length).toBeGreaterThan(4);
  for (let t = 0; t < 160 && F.lage !== 'framme'; t += INST.steg) {
    const s = ([0, 1] as const).map((i) => {
      const q = k[i].las(v, i), h = v.hundar[i], n = mina.reduce((b, m) => (!v.godis.has(m) && G[m].z < h.z + 0.4 && G[m].z > h.z - 13 && (b < 0 || G[m].z > G[b].z) ? m : b), -1);
      return n < 0 || F.lage !== 'far' ? q : { ...q, x: Math.max(-1, Math.min(1, (G[n].x - h.x) * 2)) };
    });
    v.steg([s[0], s[1]]);
  }
  expect(F.lage).toBe('framme');
  expect(mina.filter((n) => !v.godis.has(n)).map((n) => `${n}: ${G[n].x} ${G[n].z}`)).toEqual([]);
  v.godis.forEach((n) => tagna.add(n));
});
test('på svamparna tar de benen när var och en hoppar på sina', async () => {
  const S = G.flatMap((g, n) => (g.scen === 4 && g.z < SVAMPARNA[0][1] && g.z > SVAMPARNA[2][0] && !(g.z < SVAMPARNA[1][0] && g.z > SVAMPARNA[1][1]) ? [n] : [])), skal = djungeln.skalar.findIndex((s) => s.z < SVAMPARNA[0][0] && s.z > SVAMPARNA[0][1]);
  const v = await skapa(vidSkal(skal, lostaFore(djungeln, skal))), k = [new Kompis(true), new Kompis(true)];
  expect(S.length).toBe(5);
  for (let t = 0; t < 40 && iDjungeln(v).svamp.lage !== 'klar'; t += INST.steg) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(S.filter((n) => !v.godis.has(n))).toEqual([]);
  v.godis.forEach((n) => tagna.add(n));
});
test.each([0, 1, 2, 3, 4, 5, 6])('scen %i: resten når en hund med vanliga steg och hopp', async (scen) => {
  const forsta = djungeln.skalar.findIndex((s) => s.scen === scen), v = await skapa(vidSkal(forsta, lostaFore(djungeln, forsta)));
  for (const [n, g] of G.entries()) {
    if ((g.scen ?? 0) !== scen || tagna.has(n)) continue;
    // Från åtta håll, 2,2 meter bort. Den går rakt mot benet och hoppar när den är nästan framme.
    for (let k = 0; k < 16 && !v.godis.has(n); k++) {
      const i = (k >> 3) as 0 | 1, a = (k * Math.PI) / 4, x = g.x + Math.sin(a) * 2.2, z = g.z + Math.cos(a) * 2.2, y = golvet(v, x, g.y + 0.4, z), under = golvet(v, g.x, g.y + 0.4, g.z);
      if (y === null || under === null || Math.abs(y - under) > 1 || y < -0.5) continue;
      stall(v, i, x, z, y);
      stall(v, i ? 0 : 1, x + Math.sin(a) * 1.5, z + Math.cos(a) * 1.5, y);
      for (let t = 0; t < 1.6 && !v.godis.has(n); t += INST.steg) { const s = mot(v, i, g.x, g.z, t > 0.15 && t < 0.35); v.steg(i ? [STILLA, s] : [s, STILLA]); }
    }
    if (v.godis.has(n)) tagna.add(n);
  }
});
test('alla går att ta', () => {
  expect(G.flatMap((g, n) => (tagna.has(n) ? [] : [`${n}: scen ${g.scen} ${[g.x, g.y, g.z].map((q) => q.toFixed(1)).join(' ')}`]))).toEqual([]);
});
