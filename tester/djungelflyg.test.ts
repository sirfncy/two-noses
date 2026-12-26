import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { spelare } from './spela';

const { skapa, vidSkal, skalFore } = spelare(djungeln), N = INST.dino.odla, ALLA = djungeln.egna!.pussel!.map((q) => q.id), FORE = ALLA.slice(0, ALLA.indexOf('flygodlorna'));
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
/** Båda sitter på och flyger. */
async function uppe() {
  const v = await skapa(vidSkal(skalFore('flygodlorna'), FORE)), R = iDjungeln(v).odla, k = [new Kompis(true), new Kompis(true)];
  v.steg([STILLA, STILLA]);
  kor(v, 8, () => [k[0].las(v, 0), k[1].las(v, 1)], () => R.lage === 'flyger');
  expect(R.lage).toBe('flyger');
  return { v, R, k, L: v.med('skall') as 0 | 1, S: v.med('klibb') as 0 | 1 };
}
const par = (L: 0 | 1, liten: Styrning, stor: Styrning): [Styrning, Styrning] => (L ? [stor, liten] : [liten, stor]);

test.each([null, 0, 1] as const)('de flyger genom ravinen med lianen mellan sig, med datorns hund som %s', async (dator) => {
  const v = await skapa(vidSkal(skalFore('flygodlorna'), FORE)), R = iDjungeln(v).odla, k = ([0, 1] as const).map((i) => new Kompis(i !== dator));
  const forr = R.odlor.map((q) => ({ ...q }));
  let hopp = 0;
  const tid = kor(v, 80, () => {
    R.odlor.forEach((q, n) => { hopp = Math.max(hopp, Math.hypot(q.x - forr[n].x, q.y - forr[n].y, q.z - forr[n].z)); forr[n] = { ...q }; });
    return [k[0].las(v, 0), k[1].las(v, 1)];
  }, () => R.lage === 'klar' && v.hundar.every((h) => !h.ombord && h.paMarken));
  expect(R.lage).toBe('klar');
  expect(tid).toBeLessThan(55);
  // Alla frukter kom med, och ingenting hoppade till.
  expect(R.frukter).toBe(R.d.hinder.filter((q) => q.typ === 'frukt').length);
  expect(hopp).toBeLessThan(0.25);
  expect(v.hundar.every((h) => h.z < -624 && h.bubbla === 0)).toBe(true);
});

test('hänger lianen slapp går frukten inte att ta, och utan båda kommer de aldrig förbi stenen', async () => {
  const { v, R, L } = await uppe();
  // Båda in mot mitten: lianen hänger under frukten.
  const mot = (n: number): Styrning => ({ ...STILLA, x: n });
  kor(v, 14, () => par(L, mot(0.8), mot(-0.8)), () => R.nu === 3);
  expect(R.frukter).toBeLessThan(2);
  // Bara den ena rycker.
  kor(v, 12, (n) => par(L, { ...mot(-0.3), formaga: +(n % 40 === 0) }, mot(0.3)));
  expect(R.nu).toBe(3);
  expect(R.z).toBeGreaterThan(R.d.hinder[3].z);
});

test('släpper ingen fastnar lianen på pelaren, och efter några missar väntar de tills någon gör det', async () => {
  const { v, R, k, L, S } = await uppe();
  kor(v, 30, () => [k[0].las(v, 0), k[1].las(v, 1)], () => R.nu === 4);
  let missar = 0;
  kor(v, 30, () => { missar += +v.handelser.some((h) => h.typ === 'dino:lianpelare'); v.handelser.length = 0; return [STILLA, STILLA]; });
  expect(missar).toBe(3);
  expect(R.z).toBeGreaterThan(R.d.hinder[4].z + 1);
  // Nu räcker ett enda tryck, och kastet väntar framför nosen på den som ska fånga.
  kor(v, 0.1, (n) => par(L, STILLA, { ...STILLA, formaga: +(n === 0) }));
  expect(R.haller[1]).toBe(false);
  kor(v, 8, () => [STILLA, STILLA], () => R.kan(0) === 'kasta');
  kor(v, 3, (n) => par(L, { ...STILLA, formaga: +(n === 0) }, STILLA));
  expect(R.kan(1)).toBe('fanga');
  kor(v, 0.2, (n) => par(L, STILLA, { ...STILLA, formaga: +(n === 0) }));
  expect(R.bada).toBe(true);
  expect(R.nu).toBe(5);
  expect(v.hundar[S].ombord).toBe('odla');
});

test('de är aldrig längre isär än lianen är lång', async () => {
  const { v, R, L } = await uppe();
  let mest = 0;
  kor(v, 6, () => { mest = Math.max(mest, R.isar); return par(L, { ...STILLA, x: -1 }, { ...STILLA, x: 1 }); });
  expect(mest).toBeLessThan(N.lian + 1);
  expect(mest).toBeGreaterThan(N.lian - 1);
});

test('en sparning efter ravinen börjar på andra sidan', async () => {
  const v = await skapa(vidSkal(skalFore('rovodlorna'), [...FORE, 'flygodlorna']));
  expect(iDjungeln(v).odla.lage).toBe('klar');
  expect(v.hundar.every((h) => h.z < -624)).toBe(true);
});
