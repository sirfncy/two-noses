import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore, type Moment } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { HISS } from '../src/regler/kontor/hissen';
import { STILLA } from '../src/regler/styrning';
import { kontoret as bana, MOBLER } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(bana);

test('85 små ben och 3 stora, jämnt över scenerna, och inget är dolt', async () => {
  expect([0, 1, 2, 3].map((s) => bana.godis.filter((q) => q.scen === s).length)).toEqual([21, 21, 21, 22]);
  expect(bana.godis.length + bana.ben.length * INST.guldben).toBe(100);
  expect(bana.godis.filter((q) => q.dold || q.under || q.jord)).toEqual([]);
  // Allt finns från början. Det enda som väntar är våningen ovanför hissen, som ingen kan se nerifrån.
  const v = await skapa();
  bana.godis.forEach((q, n) => expect({ n, finns: v.finns('godis', n) }).toEqual({ n, finns: q.z > HISS.z - HISS.d }));
  // Ingen blomma stänger in ett ben.
  for (const q of bana.godis) for (const b of bana.blommor) expect(Math.hypot(q.x - b.x, q.z - b.z)).toBeGreaterThan(0.5);
});

test('ingen möbel står mellan kameran och ett ben', () => {
  const skyms: string[] = [];
  bana.godis.forEach((q, n) => {
    // Kameran när hundarna är tre meter ifrån benet.
    const fran = [q.x * 0.85, 8.5, q.z + 15.5], till = [q.x, q.y + 0.2, q.z];
    for (const [namn, b] of Object.entries(MOBLER)) for (let i = 0; i <= 200; i++) {
      const [x, y, z] = fran.map((a, k) => a + ((till[k] - a) * i) / 200);
      if (y < b.topp && y > b.topp - b.h && (b.rund ? Math.hypot(x - b.x, z - b.z) < b.b / 2 : Math.abs(x - b.x) < b.b / 2 && Math.abs(z - b.z) < b.d / 2)) { skyms.push(`${n} (${q.x}, ${q.z}) bakom ${namn}`); break; }
    }
  });
  expect(skyms).toEqual([]);
});

test('vart och ett av de 85 små och de 3 stora benen går att ta', async () => {
  // Två som bara löser pusslen tar en del på vägen. Var de har stått på golvet minns vi.
  const stod: { i: 0 | 1; x: number; y: number; z: number }[] = [];
  const { v } = await spela({ sekunder: 420, extra: true, varje: (w) => w.stegNr % 20 || w.hundar.forEach((h, i) => h.paMarken && !h.ombord && !h.bubbla && stod.push({ i: i as 0 | 1, x: h.x, y: h.y, z: h.z })) }), kvar = bana.godis.flatMap((_, n) => (v.godis.has(n) ? [] : [n])), fel: string[] = [];
  expect({ klar: v.klar, ben: [...v.ben].sort() }).toEqual({ klar: true, ben: [0, 1, 2] });
  // Till de andra går en hund från den närmaste platsen på vägen, när allt före benet är löst, och det som står precis bredvid, som fläkten.
  for (const n of kvar) {
    const g = bana.godis[n], skal = Math.max(0, bana.skalar.filter((s) => s.z > g.z).length - 1);
    let tagen = false;
    for (const [i, forbi] of [[0, 0], [1, 0], [0, 4], [1, 4]] as const) {
      const losta = [...new Set([...lostaFore(bana, skal), ...bana.egna!.pussel!.filter((q) => q.z > g.z - forbi).map((q) => q.id)])];
      const fran = stod.filter((q) => q.i === i && q.z > g.z - 0.5).sort((p, q) => Math.hypot(p.x - g.x, p.z - g.z) - Math.hypot(q.x - g.x, q.z - g.z))[0];
      const w = await skapa(vidSkal(skal, losta)), k = new Kompis(true), mal = { x: g.x, z: g.z, nara: 0.1 }, m = { id: 'benet', scen: g.scen, z: g.z, klar: () => false, skall: () => mal, klibb: () => mal } as unknown as Moment;
      w.moment = () => m;
      w.egna.kompis = undefined;
      stall(w, i ? 0 : 1, fran.x + (fran.x > 0 ? -1.2 : 1.2), fran.z, fran.y);
      stall(w, i, fran.x, fran.z, fran.y);
      for (let t = 0; t < 8 && !w.godis.has(n); t += INST.steg) { const s = k.las(w, i); w.steg(i ? [STILLA, s] : [s, STILLA]); }
      if ((tagen = w.godis.has(n))) break;
    }
    if (!tagen) fel.push(`${n}: ${g.x} ${g.y} ${g.z}`);
  }
  expect(fel).toEqual([]);
}, 400000);
