import { expect, test } from 'vitest';
import { lostaFore, tomBana, type Block } from '../src/regler/bana';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Tillagg } from '../src/regler/tillagg';
import { spelare, stall } from './spela';

/** Ett kapitel med egna regler: ett skall tänder en hylla, handlingsknappen räknar tryck och den stora hunden går att lyfta. */
const mark: Block = { x: 0, topp: 0, z: -10, b: 20, h: 2, d: 40, typ: 'mark' }, vagg: Block = { x: 0, topp: 5, z: -20, b: 20, h: 5, d: 1, typ: 'osynlig' };
const lage = { tryck: 0, tand: false, lyft: false };
const bana = tomBana({
  id: 'prov', namn: 'Prov', nr: 'Prov', bredd: 20, zMin: -30, zMax: 10, block: [mark, vagg], skalar: [{ x: 0, y: 0, z: 5, scen: 0 }, { x: 0, y: 0, z: -15, scen: 1 }],
  egna: {
    pussel: [{ id: 'ljuset', z: -8 }],
    skapa: (v, bygg): Tillagg => {
      const hylla = bygg.block({ x: 5, topp: 1, z: -5, b: 2, h: 1, d: 2, typ: 'hylla' });
      const satt = (pa: boolean) => hylla.form.setEnabled((lage.tand = pa));
      satt(bygg.lost('ljuset'));
      return {
        formaga: (h, _i, vad) => { if (vad === 'skall' && Math.hypot(h.x - 5, h.z + 5) < 6) satt(true), bygg.hand('skog:tand', 5, 1, -5), bygg.framsteg(); },
        handling: (h) => (Math.hypot(h.x + 5, h.z + 5) < 1.5 ? { typ: 'egen', id: 'spaken' } : null),
        gor: (_h, _i, id) => { if (id === 'spaken') lage.tryck++; },
        styr: (h, i, s) => {
          if (!lage.lyft || v.typer[i].storlek !== 'stor') return false;
          const m = bygg.glid(i, s.x * 0.1, 0.02, s.z * 0.1);
          Object.assign(h, { x: h.x + m.x, y: h.y + m.y, z: h.z + m.z, paMarken: m.mark });
          return true;
        },
        losta: () => (lage.tand ? ['ljuset'] : []),
        runt: () => [[-5, -5, 1]],
      };
    },
  },
});
const { skapa, vidSkal } = spelare(bana), tryck: Styrning = { ...STILLA, formaga: 1 };

test('ett kapitel kan ha egna regler utan att varld.ts känner till dem', async () => {
  Object.assign(lage, { tryck: 0, tand: false, lyft: false });
  const v = await skapa(), liten = v.typer.findIndex((k) => k.storlek === 'liten') as 0 | 1, stor = (1 - liten) as 0 | 1, bara = (i: number, s: Styrning) => (i ? [STILLA, s] : [s, STILLA]) as [Styrning, Styrning];
  v.auto[0] = v.auto[1] = false;
  // Hyllan finns inte förrän någon har skällt.
  stall(v, liten, 5, -5, 0);
  stall(v, stor, -8, 0, 0);
  for (let n = 0; n < 20; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar[liten].y).toBeLessThan(0.1);
  stall(v, liten, 1, -5, 0);
  for (let n = 0; n < 5; n++) v.steg([STILLA, STILLA]);
  v.steg(bara(liten, tryck));
  expect(lage.tand).toBe(true);
  expect(v.handelser.map((h) => h.typ)).toContain('skog:tand');
  v.steg([STILLA, STILLA]);
  expect(v.under(liten)).toBeCloseTo(0, 1);
  stall(v, liten, 5, -5, 1.2);
  for (let n = 0; n < 40; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar[liten].y).toBeCloseTo(1, 1);
  // Vid spaken gör knappen något eget, och skäller inte.
  stall(v, liten, -5, -4, 0);
  for (let n = 0; n < 5; n++) v.steg([STILLA, STILLA]);
  const skall = v.hundar[liten].antalFormaga;
  v.steg(bara(liten, tryck));
  expect([lage.tryck, v.hundar[liten].antalFormaga - skall]).toEqual([1, 0]);
  expect(v.runt()).toContainEqual([-5, -5, 1]);
});

test('kapitlet kan flytta hundarna själv, men inte genom väggar', async () => {
  Object.assign(lage, { tryck: 0, tand: false, lyft: true });
  const v = await skapa(), stor = v.typer.findIndex((k) => k.storlek === 'stor');
  stall(v, stor as 0 | 1, 0, -17, 0);
  for (let n = 0; n < 90; n++) v.steg([0, 1].map((i) => (i === stor ? { ...STILLA, z: -1 } : STILLA)) as [Styrning, Styrning]);
  expect(v.hundar[stor].y).toBeGreaterThan(1.5);
  expect(v.hundar[stor].z).toBeGreaterThan(-19.5);
  lage.lyft = false;
});

test('det som är löst sparas och finns kvar', async () => {
  Object.assign(lage, { tryck: 0, tand: false, lyft: false });
  expect(lostaFore(bana, 0)).toEqual([]);
  expect(lostaFore(bana, 1)).toEqual(['ljuset']);
  const v = await skapa(vidSkal(1, lostaFore(bana, 1)));
  expect(lage.tand).toBe(true);
  expect(v.sparning().losta).toEqual(['ljuset']);
});
