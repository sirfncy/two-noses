import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { HYLLA, HYLLFOT, HYLLOR, LAMPOR, liggande } from '../src/regler/kontor/raseriet';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Kung Katt blir mer rasande för varje omgång: lampor slocknar, bokhyllor välter och golvet blir mindre. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, HUND = [0, 1] as const, T = INST.kontor.katten.raseri;
const FORE = kontoret.egna!.pussel.filter((q) => q.id !== 'katten').map((q) => q.id), start = () => skapa(vidSkal(kontoret.skalar.length - 1, FORE));
/** Två datorhundar spelar tills något har hänt. */
function spela(v: Varld, tills: () => boolean | void, sekunder = 240) {
  const k = HUND.map(() => new Kompis(true));
  for (let t = 0; t < sekunder && !v.klar; t += DT) {
    v.handelser.length = 0;
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (tills()) return t;
  }
  return NaN;
}
/** Hur långt in i en liggande hylla hunden är, och 0 om den går fri. */
const inuti = (v: Varld, i: 0 | 1) => {
  const h = v.hundar[i], R = laget(v).katt.ras;
  return Math.max(0, ...HYLLOR.map((_, n) => { const q = liggande(n); return R.hyllor[n].ligger && h.y < HYLLA.d - 0.1 ? Math.min(q.b / 2 - Math.abs(h.x - q.x), q.d / 2 - Math.abs(h.z - q.z)) : 0; }));
};

test('för varje omgång slocknar lampor och en hylla välter, och när kronan är av tänds allt igen', async () => {
  const v = await start(), q = laget(v).katt, R = q.ras, slocknat: number[] = [], valt: number[] = [], tant: number[] = [], pagick = [0, 0];
  let djupast = 0;
  spela(v, () => {
    if (R.pa) pagick[R.nr] += DT;
    for (const h of v.handelser) {
      if (h.typ === 'kontor:lampan') (h.nr ? tant : slocknat).push(q.del);
      if (h.typ === 'kontor:hyllan') valt.push(q.del);
    }
    for (const i of HUND) djupast = Math.max(djupast, inuti(v, i));
    // Katten går runt hyllorna, aldrig igenom dem.
    if (q.kropp.lage === 'jagar' && q.del === 3 && !R.pa && q.sedan > 6) for (const n of [0, 1]) { const g = liggande(n); expect(Math.hypot(Math.max(0, Math.abs(q.kropp.x - g.x) - g.b / 2), Math.max(0, Math.abs(q.kropp.z - g.z) - g.d / 2))).toBeGreaterThan(2.4); }
  });
  expect(v.klar).toBe(true);
  expect(slocknat).toEqual([2, 2, 2, 3, 3, 3]);
  expect(valt).toEqual([2, 3]);
  expect(tant).toEqual(LAMPOR.map(() => 4));
  // Varje utbrott är kort: ingen väntar länge.
  for (const s of pagick) expect(s).toBeGreaterThan(2), expect(s).toBeLessThan(4.2);
  expect(djupast).toBeLessThan(0.15);
});
test('den som står där hyllan faller hamnar aldrig under den, var den än står', async () => {
  for (const n of [0, 1]) {
    const v = await start(), R = laget(v).katt.ras;
    spela(v, () => R.pa && R.nr === n);
    expect({ n, pa: R.pa, nr: R.nr }).toEqual({ n, pa: true, nr: n });
    const q = liggande(n), { s } = HYLLOR[n];
    // Mitt i, vid tippen, i hörnen och alldeles intill väggen. De står kvar och trycker inte på något.
    for (const [a, b] of [[0, 0], [-0.8, 0.7], [0.75, -0.8], [0.9, 0]] as const) {
      const w = await start(), r = laget(w).katt.ras;
      spela(w, () => r.pa && r.nr === n && r.t > T.stampar - 0.2);
      stall(w, 0, q.x + (s * a * q.b) / 2, q.z + (b * q.d) / 2);
      stall(w, 1, q.x + (s * a * q.b) / 2 - s * 0.9, q.z + (b * q.d) / 2 - Math.sign(b || 1) * 0.6);
      for (let t = 0; t < 2.4; t += DT) w.steg([STILLA, STILLA]);
      for (const i of HUND) expect(inuti(w, i), `hylla ${n}, plats ${a},${b}, hund ${i}`).toBeLessThan(0.1), expect(w.hundar[i].paMarken).toBe(true);
    }
  }
});
test('vrålet blåser hundarna bakåt, men den som springer emot kommer ändå framåt', async () => {
  const v = await start(), R = laget(v).katt.ras;
  spela(v, () => R.pa && R.t > T.vral[0] - 0.1 && HUND.every((i) => v.hundar[i].paMarken && !v.hundar[i].ombord));
  const fran = v.hundar.map((h) => h.z);
  while (R.t < T.vral[1] + 0.1) v.steg([STILLA, { ...STILLA, z: -1 }]);
  expect(v.hundar[0].z - fran[0]).toBeGreaterThan(1.2);
  expect(v.hundar[1].z - fran[1]).toBeLessThan(0);
});
test('nystanen studsar mot hyllan i stället för att rulla igenom den', async () => {
  const v = await start(), q = laget(v).katt, g = liggande(0), k = HUND.map(() => new Kompis(true));
  let duns = 0, inne = 0;
  spela(v, () => q.garn.lage === 'rullar');
  while (q.garn.lage === 'rullar') {
    v.handelser.length = 0;
    // Den stora ställer sig bakom hyllan och är lockbete.
    if (q.garn.t < 0.1) stall(v, 1, g.x, g.z + 4);
    v.steg([k[0].las(v, 0), STILLA]);
    duns += v.handelser.filter((h) => h.typ === 'kontor:garnduns').length;
    for (const b of q.garn.bollar) inne = Math.max(inne, Math.min(g.b / 2 + b.r - Math.abs(b.x - g.x), g.d / 2 + b.r - Math.abs(b.z - g.z)));
  }
  expect(duns).toBeGreaterThan(0);
  expect(inne).toBeLessThan(0.15);
  expect(Math.abs(g.x) + g.b / 2).toBeCloseTo(HYLLFOT, 5);
});
