import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { FLAKT } from '../src/regler/kontor/flakten';
import { fritt, HALLEN, HINDER, KROPP, LEDEN, leden, LUFTEN, PUSTAR, REMSOR, UPP } from '../src/regler/kontor/flygning';
import { VECK, VINGE } from '../src/regler/kontor/vikning';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Pappersflygplanet: tre veck, en flygtur genom kontoret och en nosdykning. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, V = INST.kontor.vika, pussel = kontoret.egna!.pussel, HUND = [0, 1] as const;
const skalet = (z: number) => kontoret.skalar.reduce((bast, s, i) => (s.z > z + 2 ? i : bast), 0);
/** Allt före ett pussel är löst, och de börjar vid skålen före det. */
const fore = (id: string) => { const z = pussel.find((p) => p.id === id)!.z; return vidSkal(skalet(z), pussel.filter((q) => q.z > z).map((q) => q.id)); };
const HALL: Styrning = { ...STILLA, hallerFormaga: true }, TRYCK: Styrning = { ...HALL, formaga: 1 }, KLICK: Styrning = { ...STILLA, formaga: 1 };
/** Den lilla är hund 0 och den stora hund 1. */
const kor = (v: Varld, sek: number, e: Styrning | ((t: number) => Styrning), k: Styrning | ((t: number) => Styrning), till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e(t) : e, typeof k === 'function' ? k(t) : k]); return t; };
/** Springer rakt mot en punkt. */
const spring = (v: Varld, i: 0 | 1, [x, z]: readonly [number, number]): Styrning => { const h = v.hundar[i], d = Math.hypot(x - h.x, z - h.z) || 1; return { ...STILLA, x: (x - h.x) / d, z: (z - h.z) / d }; };
const arket = async () => { const v = await skapa(fore('vikningen')), q = laget(v).vikning; stall(v, 0, -5, -220), stall(v, 1, 5, -220); kor(v, V.singlar + 1, STILLA, STILLA, () => q.ligger); return { v, q }; };

test('det första vecket: den stora måste sitta kvar på pappret medan den lilla springer hela strecket', async () => {
  const { v, q } = await arket(), [veck] = VECK;
  expect(q.ligger).toBe(true);
  // Utan henne händer ingenting.
  stall(v, 0, ...veck.fran);
  kor(v, 1.2, () => spring(v, 0, veck.till), STILLA);
  expect([q.nr, q.veck[0]]).toEqual([0, 0]);
  // Släpper hon halvvägs fjädrar det tillbaka.
  stall(v, 0, ...veck.fran), stall(v, 1, ...veck.tynger);
  kor(v, 0.35, () => spring(v, 0, veck.till), HALL);
  expect(q.veck[0]).toBeGreaterThan(0.3);
  kor(v, 1, STILLA, STILLA);
  expect([q.nr, q.veck[0]]).toEqual([0, 0]);
  stall(v, 0, ...veck.fran);
  kor(v, 2, () => spring(v, 0, veck.till), HALL, () => q.nr > 0);
  expect(q.nr).toBe(1);
});
test('har den lilla sprungit för långt framför vecket går han tillbaka till det, i stället för att vänta vid slutet', async () => {
  const { v, q } = await arket(), [veck] = VECK, k = new Kompis(true);
  // Hon sitter på pappret, och vecket har bara börjat när han redan står vid slutet av strecket.
  stall(v, 0, ...veck.till), stall(v, 1, ...veck.tynger), (q.veck[0] = 0.1);
  kor(v, 8, () => k.las(v, 0), HALL, () => q.nr > 0);
  expect(q.nr).toBe(1);
});
test('det andra vecket börjar bara om båda trycker i samma ögonblick, och hinner den lilla inte hela vägen börjar det om', async () => {
  const { v, q } = await arket(), veck = VECK[1];
  Object.assign(q, { nr: 1 }), (q.veck[0] = 1);
  const borja = (mellan: number) => { stall(v, 0, ...veck.fran), stall(v, 1, ...veck.tynger); kor(v, 1.6, STILLA, STILLA); v.steg([KLICK, STILLA]); kor(v, mellan, STILLA, STILLA); v.steg([STILLA, TRYCK]); };
  borja(INST.kontor.ihop.fonster + 0.1);
  expect(q.kvar).toBe(0);
  borja(INST.kontor.ihop.fonster - 0.05);
  expect(q.kvar).toBeGreaterThan(0);
  // Han står still för länge: pappret fjädrar tillbaka, men det första vecket är kvar.
  kor(v, 0.4, () => spring(v, 0, veck.till), HALL);
  kor(v, V.loper + 1, STILLA, HALL);
  expect({ nr: q.nr, veck: [...q.veck] }).toEqual({ nr: 1, veck: [1, 0] });
  borja(0.1);
  kor(v, V.loper, () => spring(v, 0, veck.till), HALL, () => q.nr > 1);
  expect(q.nr).toBe(2);
});
test('efter två missar i rad blir det lugnare, utan att någon behöver be om det', async () => {
  const { v, q } = await arket(), veck = VECK[1];
  Object.assign(q, { nr: 1 }), (q.veck[0] = 1);
  stall(v, 0, ...veck.fran), stall(v, 1, ...veck.tynger);
  const forr = q.ihop.fonster;
  for (let n = 0; n < 2; n++) v.steg([KLICK, STILLA]), kor(v, 1.5, STILLA, STILLA);
  expect(q.ihop.fonster).toBeGreaterThan(forr * 1.4);
  v.steg([KLICK, STILLA]), kor(v, 0.3, STILLA, STILLA), v.steg([STILLA, TRYCK]);
  expect(q.kvar).toBeGreaterThan(V.loper * 1.3);
});
test('vingarna lyfts bara så länge båda håller', async () => {
  const { v, q } = await arket();
  Object.assign(q, { nr: 2 }), q.veck.fill(1);
  stall(v, 0, ...VINGE.liten), stall(v, 1, ...VINGE.stor);
  kor(v, 2, TRYCK, STILLA);
  expect(q.vingar).toBe(0);
  kor(v, 1, STILLA, STILLA);
  v.steg([TRYCK, TRYCK]), kor(v, V.vingar * 0.6, HALL, HALL);
  expect(q.vingar).toBeGreaterThan(0.4);
  kor(v, 1, STILLA, HALL);
  expect(q.vingar).toBe(0);
  v.steg([TRYCK, TRYCK]), kor(v, V.vingar + 0.2, HALL, HALL);
  expect(q.klar).toBe(true);
});

/** Båda sitter i planet och fläkten har precis nyst. */
const luften = async () => {
  const v = await skapa(fore('flygturen')), f = laget(v).flyg;
  stall(v, 0, ...UPP.liten), stall(v, 1, ...UPP.stor);
  kor(v, 1.2, STILLA, STILLA), v.steg([KLICK, KLICK]), kor(v, 1, STILLA, STILLA);
  expect(f.redoAttFlyga).toBe(true);
  // Bara den lillas skall väcker fläkten.
  v.steg([STILLA, KLICK]), kor(v, 0.6, STILLA, STILLA);
  expect(f.fas).toBe('star');
  v.steg([KLICK, STILLA]);
  expect(f.fas).toBe('andas');
  kor(v, 4, STILLA, STILLA, () => f.fas === 'flyger');
  return { v, f };
};
test('leden går fri från allt, och planet får plats överallt där den går', () => {
  for (let z = LEDEN[0][2]; z > HALLEN.z1 + 6; z -= 0.5) for (const h of HINDER) {
    if (z - KROPP.l > h.z + h.d / 2 || z + KROPP.l < h.z - h.d / 2) continue;
    const [x, y] = leden(z), [fx, fy] = fritt(h, x, y);
    expect({ typ: h.typ, z, bort: +Math.hypot(fx - x, fy - y).toFixed(2) }).toEqual({ typ: h.typ, z, bort: 0 });
    expect(Math.abs(x) <= LUFTEN.x && y >= LUFTEN.ner && y <= LUFTEN.upp).toBe(true);
  }
});
test('planet kommer fram även om ingen styr, och en krock kostar bara en studs', async () => {
  const { v, f } = await luften(), ai = [new Kompis(true), new Kompis(true)];
  let djupast = 99, n = 0;
  // De håller emot i vindpustarna men rör aldrig spaken.
  for (; n < 90 / DT && !f.klar; n++) { const s = HUND.map((i) => ({ ...ai[i].las(v, i), x: 0, z: 0 })) as [Styrning, Styrning]; v.steg(s); if (f.fas === 'flyger' && f.tid > 1) djupast = Math.min(djupast, f.y); }
  expect({ klar: f.klar, slog: f.krockar > 0, uppe: djupast >= LUFTEN.ner - 0.01 }).toEqual({ klar: true, slog: true, uppe: true });
  expect(n * DT).toBeLessThan(75);
  kor(v, 1.2, STILLA, STILLA);
  v.hundar.forEach((h) => expect({ ombord: h.ombord, nere: Math.abs(h.y) < 0.2, framme: h.z < HALLEN.z1 }).toEqual({ ombord: '', nere: true, framme: true }));
});
test('den lilla styr upp och ner och den stora åt sidorna, och spelar någon ensam styr den båda', async () => {
  for (const ensam of [null, 0, 1] as const) {
    const { v, f } = await luften();
    v.ensam = ensam;
    kor(v, 1.4, STILLA, STILLA);
    const [x, y] = [f.x, f.y];
    // Var och en drar spaken snett uppåt höger.
    const upp: Styrning = { ...STILLA, x: 1, z: -1 };
    kor(v, 0.5, ensam === 1 ? STILLA : upp, ensam === 0 ? STILLA : upp);
    expect({ ensam, hoger: f.x > x + 0.8, upp: f.y > y + 0.6 }).toEqual({ ensam, hoger: true, upp: true });
  }
  const { v, f } = await luften();
  kor(v, 1.4, STILLA, STILLA);
  const x = f.x;
  kor(v, 0.5, { ...STILLA, x: 1 }, STILLA);
  expect(Math.abs(f.x - x)).toBeLessThan(0.2);
});
test('i en vindpust måste de hålla emot i samma ögonblick, annars blåser planet bakåt en bit', async () => {
  const { v, f } = await luften();
  Object.assign(f, { x: 0.8, y: 4.5, z: PUSTAR[0].z + 5, tid: 9 });
  kor(v, 3, STILLA, STILLA, () => f.i_pusten);
  expect(f.i_pusten).toBe(true);
  kor(v, 0.5, STILLA, STILLA);
  v.steg([KLICK, STILLA]), kor(v, INST.kontor.ihop.fonster + 0.15, STILLA, STILLA);
  expect({ i_pusten: f.i_pusten, bakat: f.fart < 0, pust: f.pust }).toEqual({ i_pusten: false, bakat: true, pust: 0 });
  // Den kommer tillbaka av sig själv, och de får försöka igen.
  const t = kor(v, 8, STILLA, STILLA, () => f.i_pusten);
  expect(t).toBeLessThan(6);
  kor(v, 0.5, STILLA, STILLA);
  v.steg([STILLA, KLICK]), kor(v, INST.kontor.ihop.fonster - 0.06, STILLA, STILLA), v.steg([KLICK, STILLA]);
  expect({ i_pusten: f.i_pusten, pust: f.pust }).toEqual({ i_pusten: false, pust: 1 });
});
test('ensam kommer ingen iväg, och den som har satt sig kan hoppa av igen', async () => {
  for (const i of HUND) {
    const v = await skapa(fore('flygturen')), f = laget(v).flyg, plats = i ? UPP.stor : UPP.liten, s = (q: Styrning) => (i ? [STILLA, q] : [q, STILLA]) as [Styrning, Styrning];
    stall(v, i, ...plats), stall(v, i ? 0 : 1, 6, FLAKT.z - 3);
    kor(v, 1.2, STILLA, STILLA), v.steg(s(KLICK)), kor(v, 0.8, STILLA, STILLA);
    expect(v.hundar[i].ombord).toBe('planet');
    for (let n = 0; n < 5; n++) v.steg(s(KLICK)), kor(v, 1, STILLA, STILLA);
    expect(f.fas).toBe('star');
    v.steg(s({ ...STILLA, hopp: 1 })), kor(v, 0.8, STILLA, STILLA);
    expect({ i, ombord: v.hundar[i].ombord, nere: v.hundar[i].paMarken && v.hundar[i].y < 0.1 }).toEqual({ i, ombord: '', nere: true });
  }
});
test('efter landningen ligger hundarna i högen med pappersremsor och kommer ut på var sin sida', async () => {
  const { v, f } = await luften(), ai = [new Kompis(true), new Kompis(true)];
  kor(v, 60, () => ai[0].las(v, 0), () => ai[1].las(v, 1), () => f.fas === 'fast');
  kor(v, 0.6, STILLA, STILLA);
  v.hundar.forEach((h) => expect(Math.hypot(h.x - REMSOR.x, h.z - REMSOR.z)).toBeLessThan(1.4));
  kor(v, 2.4, STILLA, STILLA, () => f.klar && v.hundar.every((h) => h.paMarken));
  expect(Math.sign(v.hundar[0].x - REMSOR.x)).toBe(-Math.sign(v.hundar[1].x - REMSOR.x));
  v.hundar.forEach((h) => expect(Math.hypot(h.x - REMSOR.x, h.z - REMSOR.z)).toBeGreaterThan(REMSOR.r));
});
