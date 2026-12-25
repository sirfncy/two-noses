import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanter, kanterna, lostaFore, skalX, type Bana } from '../src/regler/bana';
import { kant } from '../src/regler/kusten';
import { Kompis } from '../src/regler/kompis';
import { KAPITEL, kapitel } from '../src/varldar';
import { spelare, stall } from './spela';

// Stränderna på öarna som går tvärs över banan. Bilden och reglerna läser samma kurva (`kant` i `kusten.ts`).
const BANOR = KAPITEL.filter((b) => ['tradgard', 'aker', 'skog', 'rymd'].includes(b.miljo));
/** Varje fri strand: ön, var den raka kanten ligger och åt vilket håll vattnet är. */
const strander = (b: Bana) => b.block.flatMap((m) => { const f = m.typ === 'mark' ? kanter(b, m) : { fram: false, bak: false }; return [...(f.fram ? [{ m, z: m.z + m.d / 2, s: 1 }] : []), ...(f.bak ? [{ m, z: m.z - m.d / 2, s: -1 }] : [])]; }).filter(({ z }) => z < b.zMax - 0.5 && z > b.zMin + 4);
const MITT = 3;

test.each(BANOR.map((b) => [b.id, b] as const))('%s: golvet slutar precis där stranden syns', async (_, bana) => {
  const { skapa } = spelare(bana), v = await skapa(), fel: string[] = [];
  for (const { m, z, s } of strander(bana)) for (let x = -13.6; x <= 13.61; x += 0.4) {
    // Kanten är rak mellan varje halvmeter, både i bilden och i fysiken.
    const a = Math.floor(x * 2) / 2, t = (x - a) * 2, k = kant(bana, z, a) * (1 - t) + kant(bana, z, a + 0.5) * t, pa = (ut: number) => { const g = v.golvet(1, x, z + s * (k + ut), m.topp); return g !== null && g > m.topp - 0.3 && (ut < 0 || g < m.topp + 0.3); };
    // Där något annat ligger i vattnet finns det golv ändå.
    const annat = bana.block.some((q) => { const [x0, x1, z0, z1] = kanterna(q); return q !== m && x > x0 - 0.6 && x < x1 + 0.6 && z + s * k > z0 - 1 && z + s * k < z1 + 1; });
    if (!pa(-0.15)) fel.push(`hål ${x.toFixed(1)}, ${z}`);
    if (!annat && pa(0.15) && !bana.hyss.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 4)) fel.push(`luft ${x.toFixed(1)}, ${z}`);
  }
  expect(fel).toEqual([]);
});

test.each(BANOR.map((b) => [b.id, b] as const))('%s: mitt i banan är stranden rak, ingen kan hoppa mellan två uddar, och stränderna är olika', (_, bana) => {
  const alla = strander(bana);
  for (const { z, s } of alla) {
    for (let x = -MITT; x <= MITT; x += 0.5) expect(kant(bana, z, x)).toBe(0);
    const mot = alla.filter((q) => q.s === -s && s * (q.z - z) > 0).sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z))[0];
    if (mot && Math.abs(mot.z - z) > 8) for (let x = -14; x <= 14; x += 0.25) expect(Math.abs(mot.z - z) - kant(bana, z, x) - kant(bana, mot.z, x), `${z} vid ${x}`).toBeGreaterThan(4.7);
  }
  const form = alla.map(({ z }) => Array.from({ length: 57 }, (_, i) => kant(bana, z, i / 2 - 14)));
  form.forEach((a, i) => form.slice(i + 1).forEach((c, j) => expect(Math.max(...a.map((k, n) => Math.abs(k - c[n]))), `${alla[i].z} och ${alla[i + 1 + j].z}`).toBeGreaterThan(0.25)));
});

test('de rundade hörnen tar aldrig bort marken under något', () => {
  for (const b of BANOR) for (const { m, z, s } of strander(b)) {
    if (!m.horn) continue;
    const saker: [string, number, number, number][] = [
      ...b.godis.filter((g) => g.y < m.topp + 1.5).map((g, n): [string, number, number, number] => [`ben ${n}`, g.x, g.z, 0.5]), ...b.ben.map((g, n): [string, number, number, number] => [`guldben ${n}`, g.x, g.z, 0.8]), ...b.skalar.map((q, n): [string, number, number, number] => [`skål ${n}`, skalX(q), q.z, 1.6]),
      ...[...b.runda, ...b.hyss, ...b.tunga].map((q): [string, number, number, number] => ['typ' in q ? q.typ : q.id, q.x, q.z, q.r]), ...b.block.filter((q) => q.typ === 'hylla' && q.b < 20).map((q): [string, number, number, number] => ['hylla', q.x, q.z, Math.max(q.b, q.d) / 2]),
    ];
    for (const [namn, x, sz, r] of saker) if (Math.abs(sz - m.z) < m.d / 2) for (const dx of [-r, 0, r]) expect(s * (z - sz) - r + kant(b, z, Math.max(-14, Math.min(14, x + dx))), `${namn} (${x}, ${sz})`).toBeGreaterThan(0);
  }
});

async function vid(bana: Bana, id: string) {
  const { skapa, vidSkal } = spelare(bana), m = bana.moment.find((q) => q.id === id)!, skal = bana.skalar.reduce((b, s, n) => (s.z > m.z ? n : b), 0), fore = (z: number) => z > m.z + 1;
  const gjort = [...bana.tunga, ...bana.maskiner, ...(bana.egna?.pussel ?? [])].filter((q) => fore(q.z)).map((q) => q.id), portar = bana.portar.flatMap((p, n) => (fore(p.block.z) ? [`port${n}`] : [])), far = bana.vallningar.filter((q) => fore(q.vag.z)).map((q) => q.id);
  return { v: await skapa(vidSkal(skal, [...new Set([...lostaFore(bana, skal), ...gjort, ...portar, ...far])])), m };
}
test.each([['tradgarden', 'blommorna', -15], ['tradgarden', 'bagen', -36], ['storbygget', 'pumpblommorna', -232]] as const)('%s: från uddarna hittar datorns hundar till %s', async (id, moment, z) => {
  const bana = kapitel(id)!;
  for (const leder of [true, false]) for (const [xa, xb] of [[-12, 9], [-7, 7], [-5, 11], [6.3, -3.2], [9.5, 5], [-9.5, 12.5]]) {
    const { v, m } = await vid(bana, moment), k = [new Kompis(leder), new Kompis(true)];
    stall(v, 0, xa, z - kant(bana, z, xa) + 0.8);
    stall(v, 1, xb, z - kant(bana, z, xb) + 0.8);
    let t = 0;
    for (; t < 30 && !m.klar(v); t += INST.steg) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect(t, `${xa} och ${xb}`).toBeLessThan(25);
    v.frigor();
  }
});
