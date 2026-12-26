import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { spelare, stall } from './spela';

/** Lövvallen mellan mossarna: båda hoppar på var sin röksvamp, nästan samtidigt. */
const { skapa, vidSkal } = spelare(bokskogen), { vall: V } = SKOGEN, U = INST.skog.lovvall, FORE = ['lianen', 'stigen'];
const vid = (v: Varld, i: 0 | 1, n: number, ut = 0.6) => stall(v, i, V.bollar[n][0], V.bollar[n][1] + V.bollar[n][2] + ut);
/** Stegar och ger händelserna. tryck: steget då var och en trycker. */
function kor(v: Varld, sekunder: number, tryck: [number, number] = [-1, -1], spak: Partial<Styrning> = {}) {
  const ut: string[] = [];
  for (let n = 0; n < sekunder * 60; n++) {
    v.steg([0, 1].map((i) => ({ ...STILLA, ...spak, formaga: n === tryck[i] ? 1 : 0 })) as [Styrning, Styrning]);
    ut.push(...v.handelser.splice(0).map((h) => h.typ));
  }
  return ut;
}

test('ett hopp i taget räcker inte, men landar båda nästan samtidigt far löven i väg', async () => {
  const v = await skapa(vidSkal(0, FORE)), { vall } = iSkogen(v);
  vid(v, 0, 0), vid(v, 1, 1);
  const forst = kor(v, 4, [10, 150]);
  expect(forst.filter((h) => h === 'skog:poff')).toHaveLength(2);
  expect(forst).toContain('skog:lovfaller');
  expect(vall.klar).toBe(false);
  // Båda står kvar på var sin svamp. Knappen får dem att hoppa på stället.
  expect(kor(v, 1.5, [5, 25])).toContain('skog:lovvall');
  expect([vall.klar, v.egna.losta!().includes('loven')]).toEqual([true, true]);
  // Nu går det att gå rakt igenom.
  vid(v, 0, 0, 1.4), stall(v, 1, 0, -62.6);
  kor(v, 1.2, [-1, -1], { z: -1 });
  expect(v.hundar[1].z).toBeLessThan(V.z - 1);
}, 60_000);

test('ett vanligt hopp upp på svampen puffar också', async () => {
  const v = await skapa(vidSkal(0, FORE)), sedda: string[] = [];
  vid(v, 1, 1, 0.8), stall(v, 0, -1, -59);
  let mest = 0;
  for (let n = 0; n < 90; n++) {
    v.steg([STILLA, { ...STILLA, z: v.hundar[1].z > V.bollar[1][1] + 0.3 ? -0.6 : 0, hopp: n === 2 ? 1 : 0, hallerHopp: n >= 2 && n < 30 }]);
    mest = Math.max(mest, v.hundar[1].y);
    sedda.push(...v.handelser.splice(0).map((h) => h.typ));
  }
  expect(mest).toBeGreaterThan(1);
  expect(sedda).toContain('skog:poff');
}, 60_000);

test('ingen tar sig över vallen på något annat sätt, inte ens från sin väns rygg', async () => {
  for (const x of [-9, -2.2, 0, 2.2, 9]) {
    const v = await skapa(vidSkal(0, FORE));
    stall(v, 1, x, V.z + 1.6);
    stall(v, 0, x, V.z + 1.7, 1.2);
    for (let n = 0; n < 300; n++) v.steg([{ ...STILLA, z: -1, hopp: n % 40 === 5 ? 1 : 0, hallerHopp: n % 40 > 4 } as Styrning, n < 150 ? STILLA : { ...STILLA, z: -1, hopp: n % 40 === 5 ? 1 : 0 }]);
    expect(Math.min(v.hundar[0].z, v.hundar[1].z), `x ${x}`).toBeGreaterThan(V.z);
    // De kom ända fram till den.
    expect(Math.min(v.hundar[0].z, v.hundar[1].z), `x ${x}`).toBeLessThan(V.z + 2);
  }
}, 60_000);

test('har någon ändå hamnat på andra sidan blåser löven bort av sig själva', async () => {
  const v = await skapa(vidSkal(0, FORE)), { vall } = iSkogen(v);
  vid(v, 0, 0), stall(v, 1, 0, V.z - 1.6);
  kor(v, 1.2);
  expect([vall.klar, vall.oppen]).toEqual([true, 1]);
}, 60_000);

test('löven hänger kvar lite längre för varje miss, tills det räcker för den som alltid är två sekunder sen', async () => {
  const v = await skapa(vidSkal(0, FORE)), { vall } = iSkogen(v), tider: number[] = [];
  vid(v, 0, 0), vid(v, 1, 1);
  while (!vall.klar && tider.length < 12) tider.push(vall.svavar), kor(v, 6, [5, 5 + 120]);
  expect(vall.klar).toBe(true);
  expect(tider.length).toBeLessThan(8);
  expect(tider[1] - tider[0]).toBeCloseTo(U.mer);
}, 60_000);

test('datorns hund hoppar med, vilken av dem man än spelar och vilken svamp man än tar', async () => {
  for (const jag of [0, 1] as const) for (const n of [0, 1]) for (const tryck of [true, false]) {
    const v = await skapa(vidSkal(0, FORE)), k = new Kompis(), i = jag, { vall } = iSkogen(v);
    v.auto[jag ? 0 : 1] = true;
    vid(v, i, n), stall(v, jag ? 0 : 1, 0, -59.6);
    let t = 0;
    for (; t < 12 && !vall.klar; t += INST.steg) {
      // Den som inte trycker själv ser hur datorns hund gör, och hänger på en halv sekund senare.
      const van = vall.tid[1 - n], nu = tryck ? Math.round(t * 60) % 120 === 100 : van > 0.4 && van < 0.42;
      const s = { ...STILLA, formaga: nu ? 1 : 0 }, dator = k.las(v, jag ? 0 : 1);
      v.steg(jag ? [dator, s] : [s, dator]);
    }
    expect(vall.klar, `spelaren är hund ${jag} på svamp ${n}, ${tryck ? 'börjar själv' : 'väntar'}`).toBe(true);
  }
}, 120_000);
