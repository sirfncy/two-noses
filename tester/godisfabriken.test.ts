import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { STILLA } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { medKompis, mot, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(bana);
const skal = (n: number) => vidSkal(n, lostaFore(bana, n));

test('två hundar klarar hela kapitlet', async () => {
  const tider: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => { const m = v.moment()?.id ?? 'slut'; if (m !== sist) tider[(sist = m)] = Math.round(v.stegNr * INST.steg); } });
  console.log(tider);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true });
  expect(r.tid).toBeGreaterThan(135);
  expect(r.tid).toBeLessThan(195);
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('en hund ensam kommer inte vidare någonstans', async () => {
  for (const [n, slut] of [[0, -26], [1, -118], [2, -208], [3, -338], [4, -372]]) for (const bara of [0, 1] as const) {
    const r = await spela({ bara, sparat: skal(n), sekunder: 45 });
    expect({ n, bara, kvar: r.v.hundar[bara].z > slut - 4, klar: r.v.klar }).toEqual({ n, bara, kvar: true, klar: false });
  }
});
test('samma spel ger exakt samma resultat', async () => {
  const [a, b] = [await spela({ sekunder: 60 }), await spela({ sekunder: 60 })], bild = (v: Varld) => JSON.stringify([v.hundar, fabrik(v).band.lage, fabrik(v).klo.klo, fabrik(v).press.varv]);
  expect(bild(a.v)).toBe(bild(b.v));
});
test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.map((s) => s.skal)).toEqual(bana.skalar.slice(1).map((_, n) => n + 1));
  for (const s of spar) {
    const v = await skapa(s), p = bana.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(bana, s.skal)));
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && Math.abs(h.y - p.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
});
test('en vattenskål i början av varje scen och en före slutet, aldrig fler än en per ö', () => {
  const oar = bana.block.filter((b) => b.typ === 'mark').map((b) => bana.skalar.filter((s) => Math.abs(s.z - b.z) < b.d / 2 && Math.abs(s.x - b.x) < b.b / 2).length);
  expect(Math.max(...oar)).toBe(1);
  expect(bana.skalar.map((s) => s.scen)).toEqual([0, 1, 2, 3, 3]);
});
test('kompisen spelar sin del med en spelare som bara gör sin egen', async () => {
  for (const dator of [0, 1] as const) {
    const { v, langst } = await medKompis(bana, dator);
    expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
    expect(Math.max(...Object.values(langst))).toBeLessThan(60);
  }
}, 60000);
test('godiset: hundra, tjugofem per scen och femton gömda, och inget ligger inne i något', () => {
  expect(bana.godis.length).toBe(100);
  for (const n of [0, 1, 2, 3]) expect(bana.godis.filter((g) => g.scen === n).length).toBe(25);
  expect(bana.godis.filter((g) => g.dold).length).toBe(15);
  for (const g of bana.godis) for (const b of bana.block.filter((q) => q.typ === 'mur')) {
    const [x0, x1, z0, z1] = kanterna(b);
    expect({ g, inne: g.x > x0 - 0.3 && g.x < x1 + 0.3 && g.z > z0 - 0.3 && g.z < z1 + 0.3 }).toEqual({ g, inne: false });
  }
});
void skalX, void mot, void stall;
