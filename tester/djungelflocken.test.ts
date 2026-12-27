import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { ANTAL, BORTA } from '../src/regler/djungel/flocken';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln, KLIPPA } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

/** Flocken: små dinosaurier rusar tvärs över vägen. Den stora håller emot, och då hör de den lilla skälla. */
const { skapa, vidSkal } = spelare(djungeln), N = INST.dino.flock, HALL = { ...STILLA, hallerFormaga: true };
type Styr = (n: number) => [Styrning, Styrning];
async function vidFlocken(e: [number, number] = [-1, -38], k: [number, number] = [1, -38]) {
  const v = await skapa(vidSkal(0, ['melonen', 'melonvagen'])), F = iDjungeln(v).flock, S = v.med('klibb') as 0 | 1, L = v.med('skall') as 0 | 1;
  stall(v, L, ...e, KLIPPA.b); stall(v, S, ...k, KLIPPA.b);
  /** Vad den lilla och den stora gör, i den ordningen. */
  const de = (l: Styrning, s: Styrning): [Styrning, Styrning] => (S ? [l, s] : [s, l]);
  return { v, F, S, L, de };
}
const kor = (v: Varld, sekunder: number, styr: Styr, till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
const bada = (v: Varld): Styr => { const k = [new Kompis(true), new Kompis(true)]; return () => [k[0].las(v, 0), k[1].las(v, 1)]; };

test('två som gör rätt springer igenom utan att någon välts, och sedan är flocken förbi', async () => {
  const { v, F } = await vidFlocken(), tid = kor(v, 40, bada(v), () => F.klar);
  expect(F.klar).toBe(true);
  expect(tid).toBeLessThan(20);
  expect(v.handelser.filter((h) => h.typ === 'dino:valts').length).toBe(0);
  expect(v.handelser.filter((h) => h.typ === 'dino:flockhor').length).toBe(4);
  kor(v, 9, () => [STILLA, STILLA]);
  expect(F.stigar.every((q) => q.u.every((u) => u === BORTA))).toBe(true);
});

test('strömmarna har aldrig någon lucka att smita igenom, och ingen klarar det ensam', async () => {
  const { v, F } = await vidFlocken();
  for (let n = 0; n < 60 * 12; n++) {
    v.steg([STILLA, STILLA]);
    for (const q of F.stigar) {
      const u = q.u.filter((a) => a > BORTA).sort((a, b) => a - b);
      expect(u.length).toBeLessThan(ANTAL);
      for (let k = 1; k < u.length; k++) expect(u[k] - u[k - 1]).toBeLessThan(N.glest + 0.6);
    }
  }
  for (const i of [0, 1] as const) {
    const w = await vidFlocken(), jag = { ...STILLA, z: -1 };
    kor(w.v, 25, (n) => { const s = { ...jag, hopp: +(n % 50 === 0), hallerHopp: true, formaga: +(n % 20 === 0), hallerFormaga: n % 200 < 90 }; return i ? [STILLA, s] : [s, STILLA]; });
    expect([i, w.F.klar, w.v.hundar[i].z > -52]).toEqual([i, false, true]);
  }
});

test('den som springer hör ingenting: skallet hjälper först när den stora har fått stopp på dem', async () => {
  const { v, F, de } = await vidFlocken([1.6, -42.2], [0, -42.2]), skall = { ...STILLA, formaga: 1 };
  kor(v, 2, (n) => de(n % 30 ? STILLA : skall, STILLA));
  expect(F.stigar[0].fryst).toBe(0);
  kor(v, 1, () => de(STILLA, HALL));
  expect(F.damm?.n).toBe(0);
  // De trängs framför honom, och bakom honom är det fritt.
  const x = F.damm!.x, stig = F.stigar[0], fram = stig.u.flatMap((u, i) => (u > BORTA ? [stig.x(i)] : [])).filter((q) => Math.abs(q - x) < 5);
  expect(fram.filter((q) => q < x).length).toBeGreaterThan(3);
  expect(fram.filter((q) => q > x + 1).length).toBe(0);
  v.steg(de(skall, HALL));
  kor(v, 0.2, () => de(STILLA, STILLA));
  expect(stig.fryst).toBeGreaterThan(1);
});

test('en kort knapptryckning räcker en stund, och den som släpper hoppar undan i stället för att bli vält', async () => {
  const { v, F, S, de } = await vidFlocken([1.6, -42.2], [0, -42.2]);
  v.steg(de(STILLA, { ...HALL, formaga: 1 }));
  kor(v, 0.7, () => de(STILLA, STILLA));
  expect(F.damm?.n).toBe(0);
  kor(v, 1.2, () => de(STILLA, STILLA));
  expect([F.damm, v.hundar[S].z > -43]).toEqual([null, true]);
  expect(v.handelser.some((h) => h.typ === 'dino:valts')).toBe(false);
});

test('den stora orkar inte hur länge som helst, och varje miss ger längre tid', async () => {
  const { v, F, de } = await vidFlocken([1.6, -38], [0, -42.2]), forst = F.haller;
  kor(v, 0.5, () => de(STILLA, HALL));
  expect(kor(v, 12, () => de(STILLA, HALL), () => !F.damm)).toBeLessThan(forst + 0.2);
  expect(v.handelser.some((h) => h.typ === 'dino:valts')).toBe(true);
  for (let k = 0; k < 4; k++) kor(v, 12, () => de(STILLA, HALL), () => !F.damm), kor(v, 3, () => de(STILLA, HALL), () => !!F.damm);
  expect(F.haller).toBeGreaterThan(forst * 1.4);
});

test('har de kommit isär vid de två sista strömmarna kommer de ihop igen', async () => {
  for (const [e, k] of [[-53, -61], [-61, -53]] as const) {
    const { v, F } = await vidFlocken([1.5, e], [0, k]);
    kor(v, 45, bada(v), () => F.klar);
    expect([e, k, F.klar]).toEqual([e, k, true]);
  }
});

test('den stora som håller emot när flocken är förbi släpper taget, och kastas inte av gungan efteråt', async () => {
  const { v, F, S, L, de } = await vidFlocken(), sist = F.d.stigar.at(-1)!, bort = sist.z - sist.halv - 0.8;
  F.forbi[S] = F.d.stigar.length; F.forbi[L] = F.d.stigar.length - 1;
  stall(v, S, 0, bort, KLIPPA.b); stall(v, L, -9, bort - 0.6, KLIPPA.b);
  kor(v, 2, () => de(STILLA, HALL), () => F.klar);
  expect(F.klar).toBe(true);
  kor(v, 0.1, () => de(STILLA, HALL));
  expect(F.damm).toBe(null);
  v.handelser.splice(0);
  kor(v, 8, () => de(STILLA, HALL));
  expect(v.handelser.filter((h) => h.typ === 'dino:valts')).toEqual([]);
});

test('den som något annat tar från långhalsens huvud hoppar upp igen, så att vännen inte gungar ensam', async () => {
  const v = await skapa(vidSkal(0, ['melonen', 'melonvagen', 'skallran'])), G = iDjungeln(v).gunga, styr = bada(v);
  stall(v, 0, -1, G.d.vila[2] + 3, G.d.vila[1]); stall(v, 1, 1, G.d.vila[2] + 3, G.d.vila[1]);
  kor(v, 20, styr, () => G.lage === 'gungar');
  expect(G.lage).toBe('gungar');
  v.hundar[1].ombord = '';
  stall(v, 1, 2, G.d.vila[2] + 5, G.d.vila[1]);
  kor(v, 3, () => [STILLA, STILLA], () => v.hundar[1].ombord === 'gunga');
  expect(v.hundar[1].ombord).toBe('gunga');
  kor(v, 40, styr, () => G.lage === 'klar');
  expect(G.lage).toBe('klar');
});
