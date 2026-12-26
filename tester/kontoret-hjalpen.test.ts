import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { FLAKT, langsSladden } from '../src/regler/kontor/flakten';
import { MATKNAPP } from '../src/regler/kontor/papper';
import { GANGEN } from '../src/regler/kontor/roboten';
import { TRAPPAN } from '../src/regler/kontor/trappan';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Varje miss gör just det stället lite lättare, utan att det syns. */
const { skapa, vidSkal, skalFore } = spelare(kontoret), DT = INST.steg, pussel = kontoret.egna!.pussel;
const HALL: Styrning = { ...STILLA, hallerFormaga: true };
const borja = async (id: string) => { const n = pussel.findIndex((q) => q.id === id), v = await skapa(vidSkal(skalFore(id), pussel.slice(0, n).map((q) => q.id))); v.auto[0] = v.auto[1] = false; return { v, k: laget(v) }; };
const kor = (v: Varld, sek: number, e = STILLA, s = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([e, s]); return t; };

test('pappret: varje gång det har dragits in igen väntar skrivaren längre och drar långsammare', async () => {
  const { v, k } = await borja('pappret'), tider: number[] = [];
  stall(v, 1, 3, MATKNAPP.z + 6);
  for (let n = 0; n < 4; n++) {
    stall(v, 0, MATKNAPP.x, MATKNAPP.z + 0.9), kor(v, 0.2);
    kor(v, 4, HALL, STILLA, () => k.papper.ut > 0.95);
    expect(k.papper.ut).toBeGreaterThan(0.95);
    tider.push(kor(v, 20, STILLA, STILLA, () => k.papper.ut === 0));
  }
  expect(tider[0]).toBeLessThan(2.4);
  for (const n of [1, 2, 3]) expect(tider[n]).toBeGreaterThan(tider[n - 1] + 0.8);
});
test('fläkten: blåser han bort når läet längre nästa gång, och vinden är svagare', async () => {
  const { v, k } = await borja('flakten'), S = langsSladden(2);
  const bort = () => { stall(v, 1, 9, FLAKT.z + 20), stall(v, 0, 0, FLAKT.z + 8), kor(v, 0.8, { ...STILLA, z: -1 }); return v.hundar[0].z; };
  const forst = bort();
  kor(v, 3);
  for (let n = 0; n < 4; n++) bort(), kor(v, 4.2);
  expect(bort()).toBeLessThan(forst - 1);
  // Så långt bakom henne att han blåste bort den första gången är det nu lä.
  const lage = async (q: Awaited<ReturnType<typeof borja>>) => { stall(q.v, 1, S.x, S.z), kor(q.v, 0.3, STILLA, HALL), stall(q.v, 0, q.v.hundar[1].x, q.v.hundar[1].z + 4.6), kor(q.v, 0.05, STILLA, HALL); return q.k.flakt.la; };
  expect([await lage(await borja('flakten')), await lage({ v, k })]).toEqual([false, true]);
});
test('städroboten: för varje misslyckat försök stängs grindarna långsammare och den väntar längre vid dem', async () => {
  const stangs = async (missar: number) => {
    const { v, k } = await borja('slussen'), q = k.robot as unknown as { grind: number[]; bommar: number };
    q.bommar = missar;
    stall(v, 1, 0, -434), stall(v, 0, ...GANGEN.trampor[0]), kor(v, 1);
    expect(q.grind[0]).toBe(1);
    stall(v, 0, 0, -436);
    return kor(v, 9, STILLA, STILLA, () => q.grind[0] === 0);
  };
  const [a, b, c] = [await stangs(0), await stangs(2), await stangs(9)];
  expect(a).toBeLessThan(0.7);
  expect(b).toBeGreaterThan(a * 2);
  expect(c).toBeGreaterThan(b * 1.5);
  expect(c).toBeLessThan(4);
});
test('böckerna: landar den ena för sent får de längre tid på sig nästa gång', async () => {
  const { v, k } = await borja('bockerna'), q = TRAPPAN[3], f = k.final, landar = (i: 0 | 1) => { stall(v, i, q.x + (i ? 0.8 : -0.8), q.z, q.topp + 0.5); };
  Object.assign(f, { bocker: 1 });
  const forsok = (sen: number) => { stall(v, 0, -6, -920), stall(v, 1, 6, -920), kor(v, 0.5), landar(0), kor(v, sen), landar(1), kor(v, 0.6); return f.overst >= 0; };
  const gick = [1.5, 1.5, 1.5, 1.5].map(forsok);
  expect(gick[0]).toBe(false);
  expect(gick).toContain(true);
});
