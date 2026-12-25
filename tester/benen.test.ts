import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { fullt, lostaFore, type Moment } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import { KAPITEL } from '../src/varldar';
import { storbygget } from '../src/varldar/storbygget';
import { tradgarden } from '../src/varldar/tradgarden';
import { mot, spelare, stall } from './spela';

test('varje kapitel är värt exakt 100 ben, och inget ben är gömt', () => {
  for (const b of KAPITEL) expect({ id: b.id, antal: b.godis.length + b.ben.length * INST.guldben, fullt: fullt(b), dolda: b.godis.filter((g) => g.dold).length }).toEqual({ id: b.id, antal: 100, fullt: 100, dolda: 0 });
});

/** De som bara går att ta från humlan, båten, pumpan, svampen, krukan, hallonet och gungbrädan prövas i kapitlets egna test och i `krafter.test.ts`. De i jorden prövas i `jordhogar.test.ts`. */
const FLYGER = { tradgarden: (z: number, y: number, x: number) => (z < -199 && z > -312) || (z < -117 && z > -133) || tradgarden.hyss.some((s) => s.typ === 'svamp' && y > 2 && Math.hypot(x - s.x, z - s.z) < (s.hopp ? 4 : 1.2)) || tradgarden.vippor.some((w) => z === w.z) || (y > 3.4 && [-107.6, -154.5].includes(z)) || y === 4, storbygget: (z: number) => z < -272 && z > -370 } as const;

for (const bana of [tradgarden, storbygget]) test(`varje ben i ${bana.id} går att gå och ta`, async () => {
  const { skapa, vidSkal, spela } = spelare(bana), { v } = await spela({ sekunder: 420, extra: true }), fel: string[] = [];
  expect({ klar: v.klar, ben: [...v.ben].sort() }).toEqual({ klar: true, ben: [0, 1, 2] });
  for (const [n, g] of bana.godis.entries()) {
    if (v.godis.has(n) || g.jord || FLYGER[bana.id as keyof typeof FLYGER](g.z, g.y, g.x)) continue;
    const skal = Math.max(0, bana.skalar.filter((s) => s.z > g.z).length - 1), losta = [...new Set([...lostaFore(bana, skal), ...bana.moment.filter((m) => m.z > g.z).map((m) => m.id), ...bana.tunga.filter((q) => q.z > g.z || q.id === g.under).map((q) => q.id)])];
    let tagen = false;
    for (const [i, nara] of [[0, true], [1, true], [0, false], [1, false]] as const) {
      const z0 = bana.skalar[skal].z, z = nara ? Math.min(g.z + 7, z0) : z0;
      const w = await skapa(vidSkal(skal, losta)), k = [new Kompis(true), new Kompis(true)], mal = { x: g.x, z: g.z, nara: 0.1 }, m = { id: 'benet', scen: g.scen, z: g.z, klar: () => false, skall: () => mal, klibb: () => mal } as unknown as Moment;
      w.moment = () => m;
      stall(w, i, 0, z);
      stall(w, i ? 0 : 1, 1.6, z);
      for (let t = 0; t < (nara ? 8 : 20) && !w.godis.has(n); t += INST.steg) { const s = ([0, 1] as const).map((q) => (nara && q !== i ? STILLA : k[q].las(w, q))); w.steg([s[0], s[1]]); }
      if (w.godis.has(n)) { tagen = true; break; }
    }
    // Det som ligger högt eller bakom ett hopp når man från benet före, eller från marken strax intill.
    const steg = [...bana.godis.filter((q) => q !== g && Math.hypot(q.x - g.x, q.z - g.z) < 5.5 && q.y <= g.y).map((q) => [q.x, q.z]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((q) => [g.x + Math.cos((q * Math.PI) / 4) * 3, g.z + Math.sin((q * Math.PI) / 4) * 3])];
    for (const [x, z] of steg) for (const i of [1, 0] as const) {
      if (tagen) break;
      const w = await skapa(vidSkal(skal, losta)), y = w.golvet(i, x, z, g.y);
      if (y === null || y > g.y || !(w as unknown as { fritt: (i: number, x: number, y: number, z: number) => boolean }).fritt(i, x, y, z)) continue;
      w.auto[0] = w.auto[1] = false;
      stall(w, i, x, z, y), stall(w, i ? 0 : 1, bana.skalar[skal].x || 1.6, Math.min(z + 6, bana.skalar[skal].z));
      for (let t = 0; t < 4 && !w.godis.has(n); t += INST.steg) { const s = mot(w, i, g.x, g.z, true); w.steg(i ? [STILLA, s] : [s, STILLA]); }
      tagen = w.godis.has(n);
    }
    if (!tagen) fel.push(`${n}: ${g.x} ${g.y} ${g.z}`);
  }
  expect(fel).toEqual([]);
}, 400000);
