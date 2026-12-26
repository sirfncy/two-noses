import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { GODISNR, STALLEN } from '../src/regler/godiskrafter';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), E = 0, K = 1;
const ZON = bana.moment.filter((m) => (STALLEN as readonly string[]).includes(m.id)).map((m) => m.z - 5);
/** Båda hundarna framför en av murarna, med allt före den löst. */
async function framfor(n: 0 | 1 | 2) {
  const skal = [1, 2, 4][n];
  const v = await skapa(vidSkal(skal, [...lostaFore(bana, skal), ...fabrikens().slice(0, fabrikens().indexOf(STALLEN[n]))].filter((id) => id !== STALLEN[n]))), f = fabrik(v);
  stall(v, E, -1.5, ZON[n] + 9.4);
  stall(v, K, 1.5, ZON[n] + 9.4);
  return { v, k: f.krafter, d: f.data.krafter };
}
const fabrikens = () => [...bana.egna!.pussel].sort((a, b) => b.z - a.z).map((p) => p.id);
function kor(v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) {
  let n = 0;
  for (; n < sek / INST.steg && !till?.(); n++) v.steg(styr(n));
  return n * INST.steg;
}
const tva = (v: Varld, vem: readonly (0 | 1)[] = [0, 1]) => { const k = [new Kompis(true), new Kompis(true)]; return (): [Styrning, Styrning] => [vem.includes(0) ? k[0].las(v, 0) : STILLA, vem.includes(1) ? k[1].las(v, 1) : STILLA]; };

test('två hundar klarar varje ställe på en stund, och sedan är de sig själva igen', async () => {
  for (const n of [0, 1, 2] as const) {
    const { v, k } = await framfor(n), tid = kor(v, 25, tva(v), () => v.hundar.every((h) => h.z < ZON[n] - 1));
    expect({ n, klar: k.klar[n], over: v.hundar.map((h) => h.z < ZON[n] - 1), snabbt: tid < 14, missar: k.missar[n] }).toEqual({ n, klar: true, over: [true, true], snabbt: true, missar: 0 });
    kor(v, 2, () => [STILLA, STILLA]);
    expect(v.hundar.map((h, i) => [h.skala ?? 1, v.typer[i].storlek])).toEqual([[1, 'liten'], [1, 'stor']]);
    expect(v.egna.losta!()).toContain(STALLEN[n]);
  }
});
test('en ensam kommer inte förbi någon av murarna', async () => {
  for (const n of [0, 1, 2] as const) for (const i of [0, 1] as const) {
    const { v, k } = await framfor(n);
    kor(v, 20, tva(v, [i]));
    expect({ n, i, klar: k.klar[n], z: v.hundar[i].z > ZON[n] }).toEqual({ n, i, klar: false, z: true });
  }
});
test('utan godiset räcker de inte till: vågen, hålet, kuddarna och brädan', async () => {
  const { v, k, d } = await framfor(0);
  // Den lilla är för lätt, och den stora är för tjock.
  stall(v, E, d.byte.vag.x, d.byte.vag.z);
  kor(v, 1, () => [STILLA, STILLA]);
  expect(k.byte.lucka).toBe(0);
  stall(v, E, d.byte.vag.x + 4, d.byte.vag.z), stall(v, K, d.byte.vag.x, d.byte.vag.z);
  kor(v, 1, () => [STILLA, STILLA]);
  expect(k.byte.lucka).toBe(1);
  // Springer den lilla in då kommer han ut igen på egen hand.
  stall(v, E, d.byte.hal.x, d.byte.z + 1.2);
  kor(v, 1.2, () => [mot(v, E, d.byte.hal.x, d.byte.z - 1.6), STILLA]);
  expect(v.hundar[E].z).toBeLessThan(d.byte.z - 0.8);
  stall(v, K, 0, d.byte.z + 4);
  kor(v, 1, () => [STILLA, STILLA]);
  kor(v, 2.5, () => [mot(v, E, d.byte.hal.x, d.byte.z + 1.6), STILLA]);
  expect(v.hundar[E].z).toBeGreaterThan(d.byte.z + 0.8);
  const p = await framfor(1);
  p.v.auto[0] = p.v.auto[1] = false;
  p.d.pump.kuddar.forEach((q, i) => stall(p.v, i as 0 | 1, q.x, q.z, 0.2));
  kor(p.v, 5, () => [0, 1].map((i) => mot(p.v, i as 0 | 1, p.d.pump.kuddar[i].x, p.d.pump.kuddar[i].z)).map((s, i) => ({ ...s, hopp: +p.v.hundar[i].paMarken })) as [Styrning, Styrning]);
  expect(p.k.pump.tryck).toBe(0);
  const q = await framfor(2), { hog, lag, z } = q.d.kast.brada;
  q.v.auto[0] = q.v.auto[1] = false;
  stall(q.v, E, hog + 0.2, z, 0.9), stall(q.v, K, lag - 0.2, z, 0.3);
  kor(q.v, 4, () => [{ ...mot(q.v, E, hog + 0.2, z), hopp: +q.v.hundar[E].paMarken }, STILLA]);
  expect({ kast: q.k.kast.flyger, ihink: q.k.kast.ihink, mark: q.v.hundar[K].y < 0.6 }).toEqual({ kast: false, ihink: null, mark: true });
});
test('på brädan räcker inte tuggummit om vännen är tung', async () => {
  const { v, k, d } = await framfor(2), { hog, lag, z } = d.kast.brada;
  v.auto[0] = v.auto[1] = false;
  stall(v, E, hog + 0.2, z, 0.9), stall(v, K, lag - 0.2, z, 0.3);
  v.frukt.har[E] = { sort: 'tuggummi', nr: GODISNR[2][0], kvar: 7 };
  let tungt = 0;
  kor(v, 3, () => { if (k.kast.tung && k.kast.slag < 0.02) tungt++; return [{ ...mot(v, E, hog + 0.2, z), hopp: +v.hundar[E].paMarken }, STILLA]; });
  expect({ flyger: k.kast.flyger, tungt: tungt > 0 }).toEqual({ flyger: false, tungt: true });
  v.frukt.har[K] = { sort: 'krympkola', nr: GODISNR[2][1], kvar: 7 };
  kor(v, 2.5, () => [{ ...mot(v, E, hog + 0.2, z), hopp: +v.hundar[E].paMarken }, STILLA], () => k.kast.ihink === K);
  expect(k.kast.ihink).toBe(K);
});
test('varannan gång går fortare än på samma gång på kuddarna', async () => {
  const tid = async (varannan: boolean) => {
    const { v, k, d } = await framfor(1);
    v.auto[0] = v.auto[1] = false;
    d.pump.kuddar.forEach((q, i) => (stall(v, i as 0 | 1, q.x, q.z, 0.2), (v.frukt.har[i as 0 | 1] = { sort: 'tuggummi', nr: GODISNR[1][i], kvar: 20 })));
    // Den som hoppar varannan gång börjar när vännen är på väg ner.
    return kor(v, 20, (n) => [0, 1].map((i) => { const q = d.pump.kuddar[i]; return { ...mot(v, i as 0 | 1, q.x, q.z), hopp: +(v.hundar[i].paMarken && !(varannan && i && n < 18)) }; }) as [Styrning, Styrning], () => k.pump.tryck >= 1);
  };
  const a = await tid(true), b = await tid(false);
  expect({ a, b, ok: a < b * 0.8 && b < 12 }).toMatchObject({ ok: true });
});
test('tar kraften slut i hålet får hon komma ut först, och efter två missar räcker godiset längre', async () => {
  const { v, k, d } = await framfor(0);
  stall(v, K, d.byte.hal.x, d.byte.z + 1.2);
  v.frukt.har[K] = { sort: 'krympkola', nr: GODISNR[0][1], kvar: 1.4 };
  kor(v, 0.7, () => [STILLA, STILLA]);
  k.byte.lucka = 1;
  let vidast = 0;
  kor(v, 2.4, (n) => { if (Math.abs(v.hundar[K].z - d.byte.z) < 0.5) vidast = Math.max(vidast, v.hundar[K].skala ?? 1); return [STILLA, n < 9 ? mot(v, K, d.byte.hal.x, d.byte.z) : n < 100 ? STILLA : mot(v, K, d.byte.hal.x, d.byte.z - 2.4)]; });
  expect({ smal: vidast < 0.75, ute: v.hundar[K].z < d.byte.z - 1 }).toEqual({ smal: true, ute: true });
  kor(v, 1.5, () => [STILLA, STILLA]);
  expect({ skala: v.hundar[K].skala, missar: k.missar[0] }).toEqual({ skala: 1, missar: 1 });
  k.missar[0] = 2;
  const g = v.frukt.lista[GODISNR[0][0]];
  stall(v, E, g.x, g.z);
  kor(v, 0.1, () => [STILLA, STILLA]);
  expect(v.frukt.har[E]!.kvar).toBeGreaterThan(INST.frukt.tid + 2 * INST.fabrik.krafter.latt - 0.3);
});
test('var och en äter bara sitt eget godis, och det är borta när muren är öppen', async () => {
  const { v } = await framfor(0), [a, b] = GODISNR[0].map((n) => v.frukt.lista[n]);
  stall(v, E, b.x, b.z), stall(v, K, a.x, a.z);
  kor(v, 0.5, () => [STILLA, STILLA]);
  expect(v.frukt.har).toEqual([null, null]);
  kor(v, 25, tva(v), () => fabrik(v).krafter.klar[0]);
  kor(v, 0.1, () => [STILLA, STILLA]);
  expect(GODISNR[0].map((n) => v.frukt.mogen[n])).toEqual([0, 0]);
});

test('den som har krupit genom hålet och går förbi spaken kan inte sätta sig i spritsens kula medan vännen är kvar bakom muren', async () => {
  const { v, k } = await framfor(0), q = fabrik(v).sprits, tryck: Styrning = { ...STILLA, formaga: 1 }, haller: Styrning = { ...STILLA, hallerFormaga: true };
  stall(v, K, ...q.dorr);
  kor(v, 2, (n) => [STILLA, n % 30 ? haller : tryck]);
  expect({ ombord: v.hundar[K].ombord, klar: k.klar[0] }).toEqual({ ombord: '', klar: false });
  // Är muren öppen går det som förut.
  const tid = kor(v, 40, tva(v), () => k.klar[0]);
  expect(tid).toBeLessThan(39);
  stall(v, K, ...q.dorr);
  kor(v, 2, (n) => [STILLA, n % 30 ? haller : tryck]);
  expect(v.hundar[K].ombord).toBe('spritsen');
});
