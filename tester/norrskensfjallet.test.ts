import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { banhojd, BOJ, ramphojd, rannan } from '../src/regler/slade';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { LJUD } from '../src/spelskarm/fjallljud';
import ljudkoden from '../src/spelskarm/fjallljud.ts?raw';
import { FJALL, norrskensfjallet } from '../src/varldar/norrskensfjallet';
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
/** Två nya datorhundar tar över och ska klara så här många moment till. */
async function vidare(v: Varld, antal: number, sekunder: number) {
  const k = [new Kompis(true), new Kompis(true)], klara = () => bana.moment.filter((m) => !m.extra && m.klar(v)).length, fore = klara();
  for (let n = 0; n < sekunder / INST.steg && !v.klar && klara() < fore + antal; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  return v.klar || klara() >= fore + antal;
}
test('den som ramlar ner i ett hål kommer alltid upp och vidare', async () => {
  const is = ['proppen', 'stoppet', 'kroken'], fel: string[] = [];
  // Skålen, det som redan är löst, var båda står, och var den ena ramlar ner.
  const hal: [number, string[], [number, number, number], ...[number, number, number][]][] = [
    [0, [], [-4, 4, -20], [1, 0.2, -31], [3.4, 0.2, -32.5], [7, 0.2, -18]],
    [0, ['snobron', 'slungan'], [-4, 4, -62], [-1.9, 0.2, -71], [9, 0.2, -66], [3.4, 0.2, -65]],
    [1, is, [0, 12.8, -117], [-10, 8, -123.5], [2, 8, -123.5]],
    [2, [], [0, 16.1, -160], [-9, 12.5, -171], [12, 12.5, -175.3]],
    [2, ['bage1'], [0, 16.1, -182], [2, 12.5, -174], [-11, 12, -183], [2, 12, -195]],
    [2, ['bage1', 'bage2'], [4, 16.8, -205], [-8, 12, -203], [4, 12, -213]],
    [2, ['bage1', 'bage2', 'bage3'], [0, 21.4, -226.5], [6, 12, -227], [0, 12, -240]],
  ];
  for (const [n, losta, [x, y, z], ...ner] of hal) for (const [hx, hy, hz] of ner) for (const i of [0, 1] as const) {
    const v = await skapa(vidSkal(n, [...lostaFore(bana, n), ...losta]));
    stall(v, 0, x - 0.7, z, y + 0.05), stall(v, 1, x + 0.7, z, y + 0.05);
    for (let k = 0; k < 60; k++) v.steg([STILLA, STILLA]);
    stall(v, i, hx, hz, hy);
    if (!(await vidare(v, 1, 45))) fel.push(`hund ${i} från ${[hx, hy, hz]} står kvar vid ${v.moment()?.id} ${[v.hundar[i].x, v.hundar[i].y, v.hundar[i].z].map(Math.round)}`);
  }
  expect(fel).toEqual([]);
}, 60000);
test.each([0, 1, 2, 3])('slumpade tryck kan aldrig låsa något (från vattenskål %i)', async (n) => {
  const fel: string[] = [];
  for (let fro = 1; fro <= 6; fro++) {
    let tal = fro * 7919 + n * 104729 + 1;
    const slump = () => (tal = (tal * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, v = await skapa(skal(n));
    // Var och en trycker på måfå en stund, spelar som vanligt en stund och så om igen.
    const gor = [0, 1].map(() => ({ till: 0, styr: (): Styrning => STILLA }));
    for (let k = 0; k < (n === 3 ? 12 : 25) / INST.steg && !v.klar; k++) {
      const s = gor.map((g, i) => {
        if (k >= g.till) {
          const dator = slump() < 0.5, kompis = new Kompis(true), a = slump() * 6.3, hall = slump() < 0.5;
          let tryck = 1;
          g.till = k + (dator ? 60 + slump() * 240 : 12 + slump() * 50);
          g.styr = dator ? () => kompis.las(v, i as 0 | 1) : () => ({ x: Math.cos(a), z: Math.sin(a) - 0.35, hopp: hall ? 0 : tryck, formaga: (tryck ? tryck-- : 0), hallerFormaga: hall });
        }
        return g.styr();
      });
      v.steg([s[0], s[1]]);
    }
    if (!(await vidare(v, 2, 75))) fel.push(`frö ${fro}: ${v.moment()?.id} ${v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join())}`);
  }
  expect(fel).toEqual([]);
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

test('varje händelse på fjället har ett ljud, och varje inspelning finns', () => {
  const regler = Object.values(import.meta.glob('../src/regler/*.ts', { query: '?raw', eager: true, import: 'default' }) as Record<string, string>);
  const typer = new Set(regler.flatMap((kod) => [...kod.matchAll(/'fjall:([a-z]+)'/g)].map((m) => m[1])));
  expect(typer.size).toBeGreaterThan(45);
  expect([...typer].filter((typ) => !LJUD[typ])).toEqual([]);
  const finns = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((f) => f.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  const ur = Object.values(LJUD).flatMap((f) => (f ? [f({ nr: 1 }, true), f({ nr: 0 }, false)] : [])).flatMap((q) => q.in ?? []).map(([namn]) => namn);
  const direkt = [...ljudkoden.matchAll(/(?:spela|runt)\('([a-z-]+)'/g)].map((m) => m[1]);
  expect(direkt.length).toBeGreaterThan(5);
  expect([...new Set([...ur, ...direkt])].filter((namn) => !finns.has(namn))).toEqual([]);
});
