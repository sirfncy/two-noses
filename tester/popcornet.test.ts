import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { godisfabriken as bana, data } from '../src/varldar/godisfabriken';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), E = 0, K = 1, D = data.popcorn, TRYCK: Styrning = { ...STILLA, formaga: 1 };
/** Båda hundarna på golvet framför kitteln, med det första bandet löst. */
async function framfor() {
  const v = await skapa(vidSkal(0, ['band1'])), p = fabrik(v).popcornet;
  stall(v, E, -2, -27.4), stall(v, K, 1, -27.4);
  return { v, p };
}
function kor(v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) {
  let n = 0;
  for (; n < sek / INST.steg && !till?.(); n++) v.steg(styr(n));
  return n * INST.steg;
}
const tva = (v: Varld, vem: readonly (0 | 1)[] = [0, 1]) => { const k = [new Kompis(true), new Kompis(true)]; return (): [Styrning, Styrning] => [vem.includes(0) ? k[0].las(v, 0) : STILLA, vem.includes(1) ? k[1].las(v, 1) : STILLA]; };
/** Trampar tills kornen hoppar. */
const varm = (v: Varld) => { const p = fabrik(v).popcornet; stall(v, K, D.balg.x, D.balg.z, 0.26); return kor(v, 8, (n) => [STILLA, n % 20 ? STILLA : TRYCK], () => p.hoppar !== null); };

test('två hundar poppar tre gånger, får upp en kulle och kommer båda över hyllan', async () => {
  const { v, p } = await framfor(), tider: number[] = [];
  let forr = 0, sist = 0, tid = 0;
  tid = kor(v, 40, ((s) => (n: number) => { if (p.antal > forr) (tider.push(n * INST.steg - sist), (sist = n * INST.steg), (forr = p.antal)); return s(); })(tva(v)), () => v.hundar.every((h) => h.z < D.trappa.till - 0.6 && h.paMarken));
  expect({ klar: p.klar, over: v.hundar.every((h) => h.z < D.trappa.till && h.y < 0.1), snabbt: tid < 24, antal: tider.length }).toEqual({ klar: true, over: true, snabbt: true, antal: 3 });
  expect(tider[2]).toBeLessThan(tider[0]);
  expect(v.egna.losta!()).toContain('popcornet');
});
test('en ensam kommer inte upp på hyllan', async () => {
  for (const i of [0, 1] as const) {
    const { v, p } = await framfor();
    kor(v, 25, tva(v, [i]));
    expect({ i, klar: p.klar, z: v.hundar[i].z > D.hylla.fran }).toEqual({ i, klar: false, z: true });
  }
});
test('för tidigt blir det ett puff, för sent tutar kitteln, och ett skall strax före räknas', async () => {
  const { v, p } = await framfor();
  stall(v, E, D.lock.x, D.lock.z, 0.2), stall(v, K, D.balg.x, D.balg.z, 0.26);
  kor(v, 1.4, (n) => [STILLA, n % 20 ? STILLA : TRYCK]);
  const fore = p.varme;
  expect(fore).toBeGreaterThan(0.4);
  kor(v, 0.6, (n) => [n ? STILLA : TRYCK, STILLA]);
  expect({ antal: p.antal, missar: p.missar, kallare: p.varme < fore, y: v.hundar[E].y < 0.5 }).toEqual({ antal: 0, missar: 1, kallare: true, y: true });
  const kort = p.fonster;
  varm(v);
  kor(v, kort + 0.1, () => [STILLA, STILLA]);
  expect({ tutar: p.tutar > 0, missar: p.missar, langre: p.fonster > kort }).toEqual({ tutar: true, missar: 2, langre: true });
  kor(v, 1.2, () => [STILLA, STILLA]);
  // Ett tramp kvar: skallet kommer en tiondel före det.
  while (p.varme + 1 / p.tramp < 1) kor(v, 0.35, (n) => [STILLA, n ? STILLA : TRYCK]);
  kor(v, 0.3, (n) => [n ? STILLA : TRYCK, n === 9 ? TRYCK : STILLA]);
  expect({ antal: p.antal, missar: p.missar }).toEqual({ antal: 1, missar: 1 });
});
test('den lilla lyfts var den än står nära locket, och missar den skyn kommer det fler', async () => {
  for (const [dx, dz] of [[2, 1], [-1.2, 1.9], [0, -1.6]]) {
    const { v, p } = await framfor();
    stall(v, E, D.lock.x + dx, D.lock.z + dz);
    varm(v);
    kor(v, 1.6, (n) => [n ? STILLA : TRYCK, STILLA]);
    expect({ dx, uppe: p.uppe(v.hundar[E]), y: Math.round(v.hundar[E].y * 10) / 10 }).toEqual({ dx, uppe: true, y: 2.8 });
  }
  const { v, p } = await framfor();
  stall(v, E, D.lock.x, D.lock.z + 4);
  for (let n = 0; n < 4; n++) varm(v), kor(v, 1.5, (k) => [k ? STILLA : TRYCK, STILLA]);
  expect({ antal: p.antal, uppe: p.uppe(v.hundar[E]), klar: p.klar }).toEqual({ antal: 3, uppe: false, klar: false });
  stall(v, E, D.lock.x, D.lock.z, 0.2), varm(v), kor(v, 1.6, (n) => [n ? STILLA : TRYCK, STILLA]);
  expect(p.uppe(v.hundar[E])).toBe(true);
  const tid = kor(v, 12, tva(v), () => p.klar);
  expect(tid).toBeLessThan(9);
});
test('den som står där kullen växer lyfts av den, och trappan går att gå åt båda hållen', async () => {
  const { v, p } = await framfor();
  Object.assign(p, { antal: 3, drar: true, ranna: 1 });
  stall(v, E, D.kulle.x - 1, D.kulle.z + 1.2);
  let max = 0;
  kor(v, 4, () => { max = Math.max(max, p.ytan(v.hundar[E].x, v.hundar[E].z) - v.hundar[E].y); return [STILLA, STILLA]; }, () => p.klar);
  expect({ klar: p.klar, y: v.hundar[E].y > 1.2, inne: max < 0.35 }).toEqual({ klar: true, y: true, inne: true });
  stall(v, K, 0, -52);
  kor(v, 5, () => [STILLA, mot(v, K, 0, -42.5)], () => v.hundar[K].z < -99 || Math.abs(v.hundar[K].z + 42.5) < 0.3);
  expect({ y: Math.round(v.hundar[K].y * 10) / 10 }).toEqual({ y: 2.8 });
  kor(v, 5, () => [STILLA, mot(v, K, 0, -52)]);
  expect(v.hundar[K].y).toBeLessThan(0.1);
});
test('ingen kommer in under trappan från sidan', async () => {
  const v = await skapa(vidSkal(0, ['band1', 'popcornet'])), kant = D.trappa.b / 2;
  for (const sida of [-1, 1]) for (const z of [-45.6, -46.4, -47.2]) {
    stall(v, K, sida * (kant + 1.6), z), stall(v, E, sida * (kant + 1.2), z - 1.6);
    kor(v, 1.2, () => [mot(v, E, 0, z - 0.4), mot(v, K, 0, z)]);
    for (const h of v.hundar) expect(Math.abs(h.x) > kant || h.y > 0.2, `${sida} ${z}`).toBe(true);
  }
});
test('en gammal sparning efter kitteln är förbi den', async () => {
  const v = await skapa(vidSkal(1, lostaFore(bana, 1).filter((id) => id !== 'popcornet')));
  expect(fabrik(v).popcornet.klar).toBe(true);
});
