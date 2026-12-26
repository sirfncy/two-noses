import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

const { skapa, vidSkal, skalFore } = spelare(djungeln), N = INST.dino.krok, EFTER = ['krokodilerna', 'rexen', 'jakten', 'plattan', 'bonorna'], FORE = djungeln.egna!.pussel!.map((q) => q.id).filter((q) => !EFTER.includes(q));
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
async function framme() {
  const v = await skapa(vidSkal(skalFore('chilin'), FORE)), R = iDjungeln(v).krok;
  stall(v, 0, -1.5, -757);
  stall(v, 1, 1.5, -757);
  v.steg([STILLA, STILLA]);
  return { v, R, L: v.med('skall') as 0 | 1, S: v.med('klibb') as 0 | 1 };
}
const par = (L: 0 | 1, liten: Styrning, stor: Styrning): [Styrning, Styrning] => (L ? [stor, liten] : [liten, stor]);

test.each([null, 0, 1] as const)('de kommer över floden, med datorns hund som %s', async (dator) => {
  const { v, R } = await framme(), k = ([0, 1] as const).map((i) => new Kompis(i !== dator));
  let hopp = 0, bubblor = 0;
  const forr = R.krokar.map((q) => [q.x, q.y]);
  const tid = kor(v, 60, () => {
    R.krokar.forEach((q, n) => { hopp = Math.max(hopp, Math.hypot(q.x - forr[n][0], q.y - forr[n][1])); forr[n] = [q.x, q.y]; });
    bubblor += +v.hundar.some((h) => h.bubbla > 0);
    return [k[0].las(v, 0), k[1].las(v, 1)];
  }, () => R.klar);
  expect(R.klar).toBe(true);
  expect(tid).toBeLessThan(30);
  expect(bubblor).toBe(0);
  expect(hopp).toBeLessThan(0.16);
});

test('den lilla får stå hur länge som helst, men under den stora sjunker den och hon hamnar på stranden igen', async () => {
  const { v, R, L, S } = await framme();
  R.krokar.forEach((q) => { q.stangt = 99; q.gap = 0; });
  stall(v, L, 0, R.krokar[1].z, 0.26);
  kor(v, 6, () => [STILLA, STILLA]);
  expect(R.pa(v.hundar[L])).toBe(1);
  stall(v, S, 0, R.krokar[0].z, 0.26);
  const tid = kor(v, 4, () => [STILLA, STILLA], () => R.krokar[0].dyker > 0);
  expect(tid).toBeGreaterThan(N.sjunker - 0.1);
  expect(tid).toBeLessThan(N.sjunker + 0.3);
  kor(v, 1.5, () => [STILLA, STILLA]);
  expect(v.hundar[S].z).toBeGreaterThan(-760);
  expect(v.hundar[S].bubbla).toBe(0);
  // För varje miss orkar de lite längre.
  const forr = R.orkar;
  for (let n = 0; n < 3; n++) { R.krokar[0].dyker = 0; kor(v, 0.5, () => [STILLA, STILLA]); stall(v, S, 0, R.krokar[0].z, 0.3); R.krokar[0].stangt = 99; kor(v, 6, () => [STILLA, STILLA], () => R.krokar[0].dyker > 0); kor(v, 1.5, () => [STILLA, STILLA]); }
  expect(R.orkar).toBeGreaterThan(forr * 1.5);
});

test('ingen kommer förbi ett öppet gap, och den som faller i kommer inte längre fram i bubblan', async () => {
  const { v, R, L, S } = await framme();
  for (const i of [L, S]) {
    stall(v, i, 0, -759);
    kor(v, 3, (n) => { const s = { ...STILLA, z: -1, hopp: Math.floor(n / 25), hallerHopp: n % 50 < 25 }; return i ? [STILLA, s] : [s, STILLA]; }, () => v.hundar[i].bubbla > 0);
    expect(v.hundar[i].z).toBeGreaterThan(R.krokar[0].z);
    stall(v, i, i ? 1.5 : -1.5, -757);
  }
  // Den lilla är på första ön när den stora ramlar i.
  stall(v, L, 0, -778);
  kor(v, 0.3, () => [STILLA, STILLA]);
  // I spelet är den senaste trygga platsen alltid en strand, men `stall` sparar platsen den ställer på.
  stall(v, S, 1.5, -758.8);
  kor(v, 0.2, () => [STILLA, STILLA]);
  const trygg = [...(v as unknown as { inre: { trygg: number[] }[] }).inre[S].trygg];
  stall(v, S, 4, -768, 0.3);
  (v as unknown as { inre: { trygg: number[] }[] }).inre[S].trygg = trygg;
  kor(v, 9, () => [STILLA, STILLA]);
  expect(v.hundar[S].bubbla).toBe(0);
  expect(v.hundar[S].paMarken).toBe(true);
  expect(v.hundar[S].z).toBeGreaterThan(-760.2);
});

test('den lilla blir inte kvar på andra sidan när repet släpps', async () => {
  const { v, R, L, S } = await framme();
  stall(v, S, 0, -758);
  kor(v, 0.3, () => [STILLA, STILLA]);
  stall(v, L, 1, -788);
  kor(v, 9, () => [STILLA, STILLA]);
  expect(R.fast).toBe(false);
  expect(v.hundar[L].z).toBeGreaterThan(-781);
  expect(v.hundar[L].bubbla).toBe(0);
  expect(par(L, STILLA, STILLA).length).toBe(2);
});
