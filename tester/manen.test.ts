import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import type { Rymd } from '../src/regler/rymd';
import { STILLA } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { DALEN, LJUSSTENAR, manen, PLANET, RAVINEN, STIGEN } from '../src/varldar/manen';
import landningskod from '../src/spelskarm/manlandning.ts?raw';
import resekod from '../src/spelskarm/manresa.ts?raw';
import ljudkod from '../src/spelskarm/rymdljud.ts?raw';
import { medKompis, spelare } from './spela';

const { skapa, vidSkal, spela } = spelare(manen);
const skal = (n: number) => vidSkal(n, lostaFore(manen, n));
const R = INST.rymd;

test('två hundar klarar hela kapitlet, lika långt som de andra', async () => {
  const tider: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => { const m = v.moment()?.id ?? 'slut'; if (m !== sist) tider[(sist = m)] = Math.round(v.stegNr * INST.steg); } });
  console.log(tider);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true, moment: undefined });
  expect(r.tid).toBeGreaterThan(205);
  expect(r.tid).toBeLessThan(290);
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('en hund ensam klarar ingen av öarna', async () => {
  // Den första går att hoppa sig igenom fram till landaren, och på den andra stannar man vid berget som ingen kan klyva själv. Sedan behövs båda överallt.
  await Promise.all([[0, 434], [1, 48], [2, RAVINEN.bak], [3, -238], [4, STIGEN[0] - 2]].flatMap(([n, slut]) => ([0, 1] as const).map(async (bara) => {
    const r = await spela({ bara, sparat: skal(n), sekunder: 40 });
    expect({ n, bara, kvar: r.v.hundar[bara].z > slut - 4, klar: r.v.klar }).toEqual({ n, bara, kvar: true, klar: false });
  })));
});
test('samma spel ger exakt samma resultat', async () => {
  const [a, b] = [await spela({ sekunder: 70 }), await spela({ sekunder: 70 })], bild = (v: Varld) => { const e = v.egna as Rymd; return JSON.stringify([v.hundar, e.stenar.map((q) => [q.x, q.y, q.z]), e.planet.hund, e.stjarnan.vand, e.boll]); };
  expect(bild(a.v)).toBe(bild(b.v));
});
test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.length).toBe(manen.skalar.length - 1);
  for (const s of spar) {
    const v = await skapa(s), p = manen.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(manen, s.skal)));
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && Math.abs(h.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
});
test('bara en vattenskål per ö', () => {
  const oar = manen.block.filter((b) => b.typ === 'mark').map((b) => manen.skalar.filter((s) => Math.abs(s.z - b.z) < b.d / 2).length);
  expect(Math.max(...oar)).toBe(1);
  expect(oar.reduce((a, b) => a + b)).toBe(manen.skalar.length);
});
for (const dator of [0, 1] as const)
  test(`kompisen spelar sin del med en spelare som bara gör sin egen: datorn är nummer ${dator}`, async () => {
    const { v, langst } = await medKompis(manen, dator);
    console.log(dator, langst);
    expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
    expect(Math.max(...Object.values(langst))).toBeLessThan(60);
  }, 60000);

test('85 godisar, 17 i varje scen, och alla går att nå', async () => {
  const g = manen.godis, b = manen, { bilen } = (await skapa()).egna as Rymd;
  expect(g.length).toBe(85);
  expect([0, 1, 2, 3, 4].map((s) => g.filter((q) => q.scen === s).length)).toEqual([17, 17, 17, 17, 17]);
  expect(g.filter((q) => q.dold || q.under || q.jord).length).toBe(0);
  const fel: string[] = [];
  g.forEach((q, i) => {
    const namn = `${i}: ${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}`;
    // Runt planeten når man det som svävar en bit ovanför ytan.
    if (q.egen) {
      const avst = PLANET.z.some((z) => Math.abs(z - q.z) < 0.01) ? Math.hypot(q.x - PLANET.x, q.y - PLANET.y) - R.planet.r : 9;
      // Genom dalen tar månbilen det: lågt över marken, i ringarna eller i det stora hoppet.
      const over = q.z < DALEN.fram && q.z > DALEN.bak ? q.y - (bilen.mark(q.x, q.z) ?? DALEN.golv) : 9;
      if ((avst < 0.4 || avst > 1.8) && (over < 0.6 || over > 13)) fel.push(namn);
      return;
    }
    // Under stjärnan, och över kratrarna där man flyger ihop eller hoppar.
    if (q.z < -300 && q.z > -410 && q.y > 2) return;
    const inuti = b.block.some((k) => { const [x0, x1, z0, z1] = kanterna(k); return k.typ !== 'mark' && k.typ !== 'hylla' && q.x > x0 - 0.3 && q.x < x1 + 0.3 && q.z > z0 - 0.3 && q.z < z1 + 0.3 && q.y < k.topp && q.y > k.topp - k.h && k.b > 2; });
    const vidSkal = b.skalar.some((s) => Math.hypot(skalX(s) - q.x, s.z - q.z) < 1);
    const toppar = [
      ...b.block.filter((k) => (k.typ === 'mark' || k.typ === 'hylla') && Math.abs(q.x - k.x) <= k.b / 2 && Math.abs(q.z - k.z) <= k.d / 2).map((k) => k.topp),
      ...LJUSSTENAR.filter(([x, z]) => Math.hypot(x - q.x, z - q.z) < 0.5).map(() => 0),
    ];
    if (inuti || vidSkal) return void fel.push(`${namn} inuti`);
    // Rakt ovanför mark ska det ligga i noshöjd. Högre upp, och över en krater, når man det bara i ett hopp eller i luften.
    const topp = Math.max(...toppar, -9);
    if (toppar.length && q.y - topp > 0.3 && q.y - topp < 1.2) return;
    if (!(q.y > topp + 0.3 && q.y < (toppar.length ? topp : 0) + 8)) fel.push(`${namn} topp ${topp}`);
  });
  expect(fel).toEqual([]);
});
test('godiset i luften ligger där man flyger', async () => {
  // Två hundar som spelar som vanligt tar minst en tredjedel av allt utan att leta, och en hel del av det i luften.
  const r = await spela(), i = (a: number, b: number) => manen.godis.filter((g, n) => r.v.godis.has(n) && g.y > a && g.y < b).length;
  expect(r.v.godis.size).toBeGreaterThan(33);
  expect(i(1.3, 20)).toBeGreaterThan(9);
});

test('varje händelse på månen har ett eget ljud, och varje inspelning finns och hämtas till kapitlet', async () => {
  const { KAPITLETS } = await import('../src/spelskarm/inspelat'), regler = Object.values(import.meta.glob('../src/regler/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');
  const handelser = [...new Set([...regler.matchAll(/'(rymd:[a-z]+)'/g)].map((m) => m[1]))], rader = new Map([...ljudkod.matchAll(/\n {2}'(rymd:[a-z]+)': ([^]*?)(?=\n {2}(?:\/\/|')|\n};)/g)].map((m) => [m[1], m[2]]));
  expect(handelser.length).toBeGreaterThan(40);
  // Melodin hem är musik, så den är bara toner. Den mjuka dunsen är grus.
  expect(handelser.filter((h) => h !== 'rymd:ton' && !/\bin: |mjukduns\(/.test(rader.get(h) ?? ''))).toEqual([]);
  const filer = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((f) => f.replace(/^.*\/|(-\d+)?\.m4a$/g, ''))), andras = new Set(Object.entries(KAPITLETS).flatMap(([k, n]) => (k === 'rymd' ? [] : n)));
  const bett = new Set([...[...ljudkod.matchAll(/\['([a-z-]+)', [\d.]/g)], ...[ljudkod, resekod, landningskod].join('\n').matchAll(/(?:spela|runt)\('([a-z-]+)'/g)].map((m) => m[1]));
  expect(bett.size).toBeGreaterThan(20);
  expect([...bett].filter((n) => !filer.has(n) || (andras.has(n) && !KAPITLETS.rymd.includes(n)))).toEqual([]);
  // Inget hämtas i onödan.
  expect(KAPITLETS.rymd.filter((n) => !bett.has(n) && !andras.has(n))).toEqual([]);
});
