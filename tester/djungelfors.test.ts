import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

/** Lavaforsen: båda åker på en sten som blir varmare och varmare. De styr med sin tyngd, hoppar över vågorna, puttar av klumparna och kyler stenen med vattnet. */
const { skapa, vidSkal, skalFore } = spelare(djungeln), N = INST.dino.fors, FORE = djungeln.moment.slice(0, djungeln.moment.findIndex((m) => m.id === 'lavan')).map((m) => m.id);
async function vidStranden(ivag = true) {
  const v = await skapa(vidSkal(skalFore('lavan'), FORE)), F = iDjungeln(v).fors;
  [-1.4, 1.4].forEach((x, n) => stall(v, v.med(n ? 'klibb' : 'skall') as 0 | 1, x, ivag ? F.z : F.d.z0 + 3));
  return { v, F };
}
type Styr = (n: number) => [Styrning, Styrning];
const kor = (v: Varld, sekunder: number, styr: Styr, till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
const bada = (v: Varld): Styr => { const k = [new Kompis(true), new Kompis(true)]; return () => [k[0].las(v, 0), k[1].las(v, 1)]; };
/** Den ena är datorn, och den andra gör som `gor` säger. */
const med = (v: Varld, i: number, gor: (n: number) => Styrning): Styr => { const k = new Kompis(false); return (n) => { const den = gor(n), dator = k.las(v, (i ? 0 : 1)); return i ? [dator, den] : [den, dator]; }; };

test('två som gör rätt kommer fram på första stenen, och det är fart hela vägen', async () => {
  const { v, F } = await vidStranden(false), styr = bada(v), sett = new Set<string>();
  expect(kor(v, 20, styr, () => F.far)).toBeLessThan(12);
  const tid = kor(v, 90, (n) => { for (const h of v.handelser) sett.add(h.typ); return styr(n); }, () => F.lage === 'framme');
  expect([F.lage, F.spruckit, F.missar]).toEqual(['framme', 0, 0]);
  expect(tid).toBeGreaterThan(26);
  expect(tid).toBeLessThan(48);
  for (const q of ['skutt', 'puttar', 'kannan', 'fraser', 'klumpen', 'vagen']) expect(sett.has(`dino:${q}`), q).toBe(true);
  kor(v, 2, () => [STILLA, STILLA]);
  expect(v.hundar.every((h) => h.paMarken && !h.ombord && h.z < F.d.z1)).toBe(true);
});

test('det finns alltid en väg förbi pelarna, även när stenen är som störst', async () => {
  const { F } = await vidStranden();
  let x = [0];
  for (const q of F.d.hinder) {
    if (q.typ !== 'pelare') continue;
    const fria = Array.from({ length: 145 }, (_, i) => -7.2 + i * 0.1).filter((a) => a <= F.d.halv && q.x.every((p) => Math.abs(p - a) > N.r[0] + N.pelare + N.fritt));
    expect(fria.length * 0.1, `s ${q.s}`).toBeGreaterThan(0.6);
    x = fria;
  }
  expect(x.length).toBeGreaterThan(0);
});

test('en ensam svänger bara lite, två åt samma håll svänger ordentligt', async () => {
  const efter = async (a: number, b: number) => {
    const { v, F } = await vidStranden();
    kor(v, 5, () => [STILLA, STILLA], () => F.lage === 'far');
    F.pa[0].x = F.pa[1].x = 0;
    F.pa[1].z = 1;
    kor(v, 1.5, () => [{ ...STILLA, x: a }, { ...STILLA, x: b }]);
    return F.x;
  };
  const [en, tva, emot] = [await efter(1, 0), await efter(1, 1), await efter(1, -1)];
  expect(tva).toBeGreaterThan(2.2);
  expect(en).toBeLessThan(tva * 0.62);
  expect(Math.abs(emot)).toBeLessThan(0.6);
});

test('den som inte gör något alls kommer ändå fram, och ingen blir kvar', async () => {
  for (const i of [0, 1]) {
    const { v, F } = await vidStranden(), tid = kor(v, 240, med(v, i, () => STILLA), () => F.lage === 'framme');
    expect(F.lage).toBe('framme');
    expect(tid).toBeLessThan(150);
  }
});

test('gör ingen något alls spricker den, men till slut kommer de fram ändå', async () => {
  const { v, F } = await vidStranden(), tid = kor(v, 300, () => [STILLA, STILLA], () => F.lage === 'framme');
  expect(F.lage).toBe('framme');
  expect(F.spruckit).toBeGreaterThan(1);
  expect(tid).toBeLessThan(200);
});

test('stenen spricker, och de börjar om från den senaste platsen med en ny', async () => {
  const { v, F } = await vidStranden(), styr = bada(v);
  kor(v, 60, styr, () => F.s > 100);
  F.varme = 0.999;
  kor(v, 2, styr, () => F.lage === 'spricker');
  expect([F.spruckit, F.lage]).toEqual([1, 'spricker']);
  const latt = F.hjalp;
  expect(latt).toBeGreaterThan(0.15);
  kor(v, 6, styr, () => F.lage === 'far');
  expect([F.s >= 88 && F.s < 90, F.varme < 0.2, v.hundar.every((h) => h.ombord === 'forsen')]).toEqual([true, true, true]);
  kor(v, 60, styr, () => F.lage === 'framme');
  expect([F.lage, F.spruckit]).toEqual(['framme', 1]);
});

test('de skakar av sig vattnet, och sedan står de stilla', async () => {
  const { v, F } = await vidStranden(), styr = bada(v);
  kor(v, 60, styr, () => F.forbi[8]);
  expect(v.hundar.every((h) => (h.skakar ?? 0) > 0)).toBe(true);
  kor(v, 2.5, styr);
  expect(v.hundar.every((h) => !((h.skakar ?? 0) > 0))).toBe(true);
});
