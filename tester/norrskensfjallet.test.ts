import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { banhojd, BOJ, ramphojd, rannan } from '../src/regler/slade';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { FJALL, HOJD, norrskensfjallet } from '../src/varldar/norrskensfjallet';
import { medKompis, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(norrskensfjallet), bana = norrskensfjallet;
const skal = (n: number) => vidSkal(n, lostaFore(bana, n)), f = (v: Varld) => v.egna as Fjallet;

test('två hundar klarar hela kapitlet på ungefär två och en halv minut', async () => {
  const tider: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => { const m = v.moment()?.id ?? 'slut'; if (m !== sist) tider[(sist = m)] = Math.round(v.stegNr * INST.steg); } });
  console.log(tider);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true });
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('en hund ensam klarar ingen av scenerna', async () => {
  for (const [n, slut] of [[0, -33], [1, -93], [2, -176], [3, -268]]) for (const bara of [0, 1] as const) {
    const r = await spela({ bara, sparat: skal(n), sekunder: 40 });
    expect({ n, bara, kvar: r.v.hundar[bara].z > slut - 1, klar: r.v.klar }).toEqual({ n, bara, kvar: true, klar: false });
  }
}, 30000);
test('samma spel ger exakt samma resultat', async () => {
  const [a, b] = await Promise.all([spela({ sekunder: 70 }), spela({ sekunder: 70 })]), bild = (v: Varld) => JSON.stringify([v.hundar, f(v).isen.block, f(v).slunga.boll, f(v).sken.bagar.map((q) => q.bitar)]);
  expect(bild(a.v)).toBe(bild(b.v));
}, 20000);
test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.length).toBe(bana.skalar.length - 1);
  for (const s of spar) {
    const v = await skapa(s), p = bana.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(bana, s.skal)));
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && Math.abs(h.y - p.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
}, 30000);
test('bara en vattenskål per ö', () => {
  const oar = bana.block.filter((b) => b.typ === 'mark').map((b) => bana.skalar.filter((s) => Math.abs(s.z - b.z) < b.d / 2).length);
  expect(oar).toEqual(oar.map(() => 1));
  expect(oar.length).toBe(bana.skalar.length);
});
test.each([0, 1] as const)('kompisen spelar sin del med en spelare som bara gör sin egen (datorn är hund %i)', async (dator) => {
  const { v, langst } = await medKompis(bana, dator);
  expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
  expect(Math.max(...Object.values(langst))).toBeLessThan(60);
}, 60000);
/** Högsta marken under en punkt, av allt som går att stå på när allt är löst. */
function markhojd(x: number, z: number, under: number) {
  return Math.max(-99, ...bana.block.filter((b) => { const [x0, x1, z0, z1] = kanterna(b); return x >= x0 && x <= x1 && z >= z0 && z <= z1 && (!b.rund || Math.hypot(x - b.x, z - b.z) < b.b / 2); }).map((b) => {
    if (b.slutt === undefined) return b.topp;
    const s = Math.sin(b.vrid ?? 0), k = Math.cos(b.vrid ?? 0), langs = (z - b.z) * k + (x - b.x) * s;
    return b.topp + (b.slutt - b.topp) * (0.5 - langs / b.d);
  }).filter((y) => y < under + 0.4));
}
test('100 godisar, 25 i varje scen och 15 gömda, och alla går att nå', async () => {
  const g = bana.godis;
  expect([0, 1, 2, 3].map((s) => g.filter((q) => q.scen === s).length)).toEqual([25, 25, 25, 25]);
  expect(g.filter((q) => q.dold).length).toBe(15);
  for (const q of g) for (const s of bana.skalar) expect(Math.hypot(skalX(s) - q.x, s.z - q.z)).toBeGreaterThan(1);
  // Det som hundarna inte tog på vägen ska ligga en bit över marken, eller mitt på slädens bana.
  const tagna = (await spela({ extra: true })).v.godis, fel: string[] = [];
  // Den som åker isrutschkanan får det som ligger i den.
  const v = await skapa();
  stall(v, v.med('skall'), 11.4, -43.3, 6.3);
  for (let n = 0; n < 200; n++) v.steg([STILLA, STILLA]);
  v.godis.forEach((n) => tagna.add(n));
  g.forEach((q, n) => {
    if (tagna.has(n)) return;
    const slade = FJALL.slade, paBanan = q.scen === 3 && q.z < -268 && q.z > slade.hopp.fran[2], topp = paBanan ? banhojd(slade, q.z) + BOJ * q.x * q.x * rannan(slade, q.z) : markhojd(q.x, q.z, q.y), ramp = slade.sprickor.find((k) => Math.abs(k.z - q.z) < 2);
    const over = q.y - topp - (paBanan && ramp ? ramphojd(ramp, q.z) : 0);
    if (over < 0.3 || over > 1.3 || (paBanan && Math.abs(q.x) > slade.bredd)) fel.push(`${n}: ${[q.x, q.y, q.z].map((k) => k.toFixed(1))} är ${over.toFixed(1)} över marken`);
  });
  expect(fel).toEqual([]);
});
void [FJALL, HOJD, stall, Kompis];
type _ = Styrning;
