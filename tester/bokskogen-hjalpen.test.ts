import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { hjalpen } from '../src/regler/skogsmorker';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { bokskogen } from '../src/varldar/bokskogen';
import { spelare } from './spela';

/** Hjälpen i skogen växer för varje miss, tills det går för vem som helst. */
const { skapa, vidSkal } = spelare(bokskogen), S = INST.skog, vid = (skal: number) => skapa(vidSkal(skal, [...lostaFore(bokskogen, skal)]));

test('de två första missarna märks inte, och sedan växer hjälpen för varje gång', () => {
  const h = [0, 1, 2, 3, 4, 5, 6, 7, 20].map(hjalpen);
  expect(h.slice(0, 3)).toEqual([0, 0, 1]);
  for (let n = 2; n < 7; n++) expect(h[n + 1]).toBeGreaterThan(h[n]);
  expect(h.at(-1)).toBe(4);
});

test('den som blir rädd om och om igen vågar sig längre ut i mörkret', async () => {
  const v = await vid(4), s = iSkogen(v), tal: number[] = [];
  Object.assign(s.lab.lykta, { vack: true, tand: 1 });
  for (const n of [0, 2, 5, 20]) {
    s.ljuset.skramd[0] = n;
    s.ljuset.radd[0] = 0;
    const h = v.hundar[0];
    Object.assign(h, { x: 0, z: SKOGEN_MORK, paMarken: true });
    let t = 0;
    while (t < 200 && s.ljuset.skramd[0] === n) (s.ljuset.spaken(h, 0, { ...STILLA, z: -1 })), t++;
    tal.push(t);
  }
  for (let n = 0; n < 3; n++) expect(tal[n + 1]).toBeGreaterThan(tal[n]);
  expect(tal[0] / 60).toBeCloseTo(S.mork.radd, 1);
}, 60_000);
/** Långt inne i labyrinten, där inget lyser. */
const SKOGEN_MORK = -452;

test('den som blir sedd av ugglan gång på gång får mer tid för varje gång', async () => {
  const v = await vid(3), u = iSkogen(v).uggla, varning: number[] = [];
  for (u.miss = 0; u.miss < 8; u.miss++) varning.push(u.varning);
  expect(varning[1]).toBe(varning[0]);
  expect(varning[2]).toBeCloseTo(varning[0] * S.uggla.lugnare);
  for (let n = 2; n < 6; n++) expect(varning[n + 1]).toBeGreaterThan(varning[n]);
}, 60_000);

test('svamparna över mossen är vakna längre för den som har ramlat i flera gånger', async () => {
  const v = await vid(0), s = iSkogen(v), stig = s.stigar.find((q) => q.s.klocka)!, kvar: number[] = [];
  for (const n of [0, 1, 2, 4]) {
    s.plums = n;
    const h = v.hundar[0];
    Object.assign(h, { x: stig.s.klocka![0], z: stig.s.klocka![1] });
    s.formaga(h, 0, 'skall');
    kvar.push(stig.kvar);
  }
  expect(kvar[1]).toBe(kvar[0]);
  expect(kvar[2]).toBeGreaterThan(kvar[1]);
  expect(kvar[3]).toBeGreaterThan(kvar[2]);
}, 60_000);

test('den som alltid trycker två och en halv sekund för sent klarar ändå varje pussel', async () => {
  for (const [id, skal] of [['stam1', 1], ['stam2', 1], ['gangarna', 4], ['skilda', 4]] as const) for (const i of [0, 1] as const) {
    const v = await vid(skal), k = [new Kompis(true), new Kompis(true)], ko: Styrning[] = [];
    let n = 0, fran = -1;
    for (; n < 60 * 200; n++) {
      const s = ([0, 1] as const).map((q) => k[q].las(v, q)), nu = v.moment()?.id === id;
      if (nu && fran < 0) fran = n;
      if (fran >= 0 && (!nu || n - fran > 60 * 45)) break;
      if (nu) {
        ko.push({ ...s[i] });
        const g = ko[ko.length - 1 - 150];
        s[i] = { ...s[i], formaga: g?.formaga ?? 0, hallerFormaga: !!g?.hallerFormaga };
      }
      v.steg([s[0], s[1]]);
    }
    expect((n - fran) / 60, `${id}, hund ${i}`).toBeLessThan(40);
  }
}, 240_000);
