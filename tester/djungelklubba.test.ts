import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(djungeln), N = INST.dino.klubba, FORE = ['melonen', 'melonvagen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2'];
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
async function framme() {
  const v = await skapa(vidSkal(1, FORE)), K = iDjungeln(v).klubba;
  stall(v, 0, -5, -150);
  stall(v, 1, 8, -150);
  v.steg([STILLA, STILLA]);
  return { v, K, L: v.med('skall') as 0 | 1, S: v.med('klibb') as 0 | 1 };
}
const par = (L: 0 | 1, liten: Styrning, stor: Styrning): [Styrning, Styrning] => (L ? [stor, liten] : [liten, stor]);

test.each([null, 0, 1] as const)('tre slag spränger porten, med datorns hund som %s', async (dator) => {
  const { v, K } = await framme(), k = ([0, 1] as const).map((i) => new Kompis(i !== dator)), slag: string[] = [];
  let sist: unknown;
  const tid = kor(v, 60, () => { const e = v.handelser.at(-1); if (e && e !== sist && /slag|miss|svept|sprick|brist/.test(e.typ)) slag.push(e.typ.slice(5)); sist = e; return [k[0].las(v, 0), k[1].las(v, 1)]; }, () => v.hundar.every((h) => h.z < -170.7));
  expect(K.oppen).toBe(true);
  expect(slag.filter((s) => s === 'slaget').length).toBe(3);
  expect(tid).toBeLessThan(32);
  // Ödlan snurrar klart sitt varv och är glad efteråt.
  kor(v, 2, () => [STILLA, STILLA]);
  expect(K.lage).toBe('glad');
  expect(Math.abs(K.vinkel)).toBeLessThan(1.5);
});

test('den stora måste hoppa över klubban, annars blir det en kullerbytta och ingen boll', async () => {
  for (const hoppar of [false, true]) {
    const { v, K, L, S } = await framme(), d = K.d;
    stall(v, L, d.plats[0] - 5.3, d.plats[1] + 0.8);
    stall(v, S, d.start + N.r + 0.7, d.plats[1]);
    const skjut = { ...STILLA, x: -1 };
    kor(v, 4, () => par(L, STILLA, skjut), () => K.haller && K.f > 0.98);
    expect(K.f).toBeGreaterThan(0.97);
    let tryck = 0, hopp = 0;
    kor(v, 4, () => { if (!tryck) tryck = 1; if (hoppar && K.tills(0) < 0.22 && !hopp) hopp = 1; return par(L, { ...STILLA, formaga: tryck }, { ...skjut, hopp, hallerHopp: !!hopp }); }, () => K.traffar > 0 || (K.lage === 'lugn' && K.tid < 0.1 && tryck > 0 && K.f < 0.2));
    expect([hoppar, K.traffar]).toEqual([hoppar, +hoppar]);
  }
});

test('den som skjuter på lite snett hålls bakom stenen och glider inte av den', async () => {
  for (const snett of [-0.35, 0, 0.35]) {
    const { v, K, L, S } = await framme(), d = K.d;
    stall(v, S, d.start + N.r + 0.7, d.plats[1] + snett * 0.6);
    kor(v, 6, () => par(L, STILLA, { ...STILLA, x: -0.93, z: snett }));
    expect(K.haller, `snett ${snett}`).toBe(true);
    expect(K.f).toBeGreaterThan(0.97);
  }
});

test('ingen kommer runt porten, och ödlan går inte att klättra upp på', async () => {
  const { v, L, S } = await framme();
  for (const x of [-12, -6, 0, 2, 5, 12]) {
    stall(v, S, x, -164);
    stall(v, L, x, -166);
    kor(v, 3, (n) => { const s = { ...STILLA, z: -1, hopp: Math.floor(n / 25), hallerHopp: n % 50 < 25 }; return [s, s]; });
    expect(v.hundar.every((h) => h.z > -168.8)).toBe(true);
  }
});
