import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { BITAR, KEXET, KOPPAR, KORKEN, KRANEN, SJON } from '../src/regler/kontor/kaffet';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { mot, spelare, stall } from './spela';

/** Kaffesjön: den stora håller emot kranen, och den lilla måste ha druckit kaffe för att nå mellan sockerbitarna. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, FORE = ['svangdorren', 'sparrarna', 'glasdorrarna', 'blommorna', 'halslagaren', 'lampa0', 'lampa1'];
const KLICK: Styrning = { ...STILLA, formaga: 1 }, HALL: Styrning = { ...STILLA, hallerFormaga: true };
type S = Styrning | (() => Styrning);
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
const borja = async () => { const v = await skapa(vidSkal(2, FORE)), k = laget(v), q = k.kaffe; v.auto[0] = v.auto[1] = false; stall(v, 0, KOPPAR[0].x, KOPPAR[0].z + 0.9), stall(v, 1, KRANEN.x + 1.3, KRANEN.z - 0.4); return { v, k, q }; };
/** Den lilla springer från sats och hoppar mot målet. */
const hoppa = (v: Varld, [fx, fz]: readonly [number, number], [tx, tz]: readonly [number, number], k: S) => {
  let hoppat = false, n = 0;
  const forr = laget(v).kaffe.missar;
  kor(v, 2.5, () => { const h = v.hundar[0]; if (!hoppat && h.z < fz) return (hoppat = true), { ...mot(v, 0, tx, tz), hopp: ++n }; return hoppat && h.paMarken && h.z < fz - 0.8 ? STILLA : mot(v, 0, hoppat ? tx : fx, hoppat ? tz : fz - 1); }, k, () => hoppat && v.hundar[0].paMarken && v.hundar[0].z < fz - 1 || laget(v).kaffe.missar > forr);
};

test('båda behövs, och tre par klarar det på rimlig tid', async () => {
  for (const spelare of [[true, true], [true, false], [false, true]] as const) {
    const v = await skapa(vidSkal(2, FORE)), q = laget(v).kaffe, k = [new Kompis(spelare[0]), new Kompis(spelare[1])];
    const tid = kor(v, 60, () => k[0].las(v, 0), () => k[1].las(v, 1), () => q.klar && v.hundar.every((h) => h.z < SJON.z1));
    expect({ spelare, klar: q.klar, tid: tid < 40 }).toEqual({ spelare, klar: true, tid: true });
  }
});
test('utan kaffe når den lilla aldrig sockerbiten, och utan den stora bär den inte', async () => {
  const { v, k, q } = await borja(), sats = [BITAR[0].x, SJON.z0 + 0.3] as const, mal = [BITAR[0].x, BITAR[0].z] as const;
  // Kranen är stängd, men ingen har druckit.
  stall(v, 0, BITAR[0].x, SJON.z0 + 3), kor(v, 0.6, STILLA, HALL);
  expect(q.lugnt).toBe(true);
  hoppa(v, sats, mal, HALL);
  kor(v, 1.2, STILLA, HALL);
  expect({ missar: q.missar, z: v.hundar[0].z > SJON.z0, brun: q.brun[0] > 0.3 }).toEqual({ missar: 1, z: true, brun: true });
  // Med kaffe men utan den stora trycker strålen ner biten.
  stall(v, 0, BITAR[0].x, SJON.z0 + 3), k.krafter.drick(0, 8), hoppa(v, sats, mal, STILLA), kor(v, 1.2);
  expect({ missar: q.missar, z: v.hundar[0].z > SJON.z0 }).toEqual({ missar: 2, z: true });
  // Båda tillsammans: den bär, men bara en liten stund.
  kor(v, 3), stall(v, 0, BITAR[0].x, SJON.z0 + 3), kor(v, 0.6, STILLA, HALL), k.krafter.drick(0, 8), hoppa(v, sats, mal, HALL);
  expect({ y: v.hundar[0].y > 0.2, pa: q.bitar[0].pa }).toEqual({ y: true, pa: true });
  kor(v, 2.5, STILLA, HALL);
  expect({ missar: q.missar, strand: v.hundar[0].z > SJON.z0 }).toEqual({ missar: 3, strand: true });
});
test('kaffet ger fart och högre hopp, tonar ut i tre steg och räcker bara för den lilla', async () => {
  const { v, k } = await borja();
  kor(v, 0.3, KLICK, KLICK);
  expect(k.krafter.kaffe.map((q) => q > 5)).toEqual([true, false]);
  stall(v, 0, 8, -141), stall(v, 1, 6, -141);
  kor(v, 0.7, { ...STILLA, x: -1 });
  expect(Math.abs(v.hundar[0].vx)).toBeGreaterThan(INST.rorelse.fart * 1.4);
  const steg: number[] = [];
  kor(v, 9, () => { const s = k.krafter.steget(k.krafter.kaffe[0]); if (s !== steg.at(-1)) steg.push(s); return STILLA; });
  expect(steg.map((q) => Math.round(q * 3))).toEqual([3, 2, 1, 0]);
  kor(v, 0.7, { ...STILLA, x: 1 });
  expect(Math.abs(v.hundar[0].vx)).toBeLessThan(INST.rorelse.fart * 1.05);
});
test('ventilen släpper trycket, och efter två missar blir allt lugnare', async () => {
  const { v, q } = await borja(), forsta = kor(v, 12, STILLA, HALL, () => q.pyser > 0);
  kor(v, 3), (q.missar = 2);
  const sen = kor(v, 14, STILLA, HALL, () => q.pyser > 0);
  expect({ forsta: forsta > 3 && forsta < 6, sen: sen > forsta * 1.3 }).toEqual({ forsta: true, sen: true });
});
test('två skall får loss korken, sjön rinner ut och då går båda torrskodda', async () => {
  const { v, q } = await borja();
  // Från fel sida händer ingenting.
  stall(v, 0, KORKEN.x, SJON.z0 + 1), kor(v, 0.4, KLICK);
  expect(q.kork).toBe(0);
  stall(v, 0, KORKEN.x - 1, SJON.z1 - 1), kor(v, 0.3), kor(v, 0.1, { ...STILLA, formaga: 2 });
  expect({ kork: q.kork, klar: q.klar }).toEqual({ kork: 0.5, klar: false });
  kor(v, 1.2), kor(v, 0.2, { ...STILLA, formaga: 3 });
  expect(q.klar).toBe(true);
  kor(v, INST.kontor.kaffet.toms + 0.2);
  const nad = kor(v, 6, STILLA, () => mot(v, 1, 0, SJON.z1 - 2), () => v.hundar[1].z < SJON.z1 - 1);
  expect({ nad: nad < 5, brun: q.brun[1], kexet: KEXET.r > 1 }).toEqual({ nad: true, brun: 0, kexet: true });
});
