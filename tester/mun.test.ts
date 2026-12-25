import { expect, test } from 'vitest';
import { tomBana } from '../src/regler/bana';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Tillagg } from '../src/regler/tillagg';
import { spelare, stall } from './spela';

/** Ett rep med lösa änden vid (0, 0) som går till en krok vid (3, 0), ett handtag för svansen vid (-6, 0) och en tråd att bita av vid (0, -8). */
let bitna = 0;
const bana = tomBana({
  id: 'prov', namn: 'Prov', nr: 'Prov', bredd: 30, zMin: -30, zMax: 10, block: [{ x: 0, topp: 0, z: -10, b: 30, h: 2, d: 40, typ: 'mark' }], skalar: [{ x: 9, y: 0, z: 8, scen: 0 }],
  egna: {
    pussel: [],
    skapa: (v): Tillagg => ({
      grepp: () => [{ id: 'repet', x: 0, z: 0, r: -4.2, mun: [3, 0] }, { id: 'handtaget', x: -9, z: 0, r: -3 }],
      handling: (h, i) => (v.typer[i].formaga === 'skall' && Math.hypot(h.x, h.z + 8) < 1.5 ? { typ: 'egen', id: 'traden', bett: { x: 0, z: -8 } } : null),
      gor: () => void bitna++,
    }),
  },
});
const { skapa } = spelare(bana), hall: Styrning = { ...STILLA, formaga: 1, hallerFormaga: true };

test('med munnen vänder hunden nosen mot det den drar i, med svansen rumpan', async () => {
  const v = await skapa(), stor = v.typer.findIndex((k) => k.formaga === 'klibb') as 0 | 1, h = v.hundar[stor], steg = (s: Styrning, n = 40) => { for (let i = 0; i < n; i++) v.steg(stor ? [STILLA, { ...s, formaga: i ? 0 : s.formaga }] : [{ ...s, formaga: i ? 0 : s.formaga }, STILLA]); };
  v.auto[0] = v.auto[1] = false;
  stall(v, stor, -0.4, 0, 0);
  steg(STILLA, 5);
  steg(hall, 1);
  expect(v.handelser.find((q) => q.typ === 'klibb')?.nr).toBe(2);
  steg({ ...hall, formaga: 0 });
  expect([h.fast, h.mun]).toEqual(['repet', true]);
  expect(Math.sin(h.vinkel)).toBeGreaterThan(0.98); // mot kroken, åt höger
  steg(STILLA, 2);
  expect([h.fast, h.mun]).toEqual(['', false]);
  // Repet når den bara när den står vid änden.
  stall(v, stor, 2.6, 0, 0);
  steg({ ...hall, formaga: 0 }, 3);
  expect(h.fast).toBe('');
  stall(v, stor, -7.5, 0, 0);
  steg({ ...hall, formaga: 0 });
  expect([h.fast, h.mun]).toEqual(['handtaget', false]);
  expect(Math.sin(h.vinkel)).toBeGreaterThan(0.98); // bort från handtaget, som sitter åt vänster
});

test('den som biter vänder sig mot saken och skäller inte', async () => {
  const v = await skapa(), liten = v.typer.findIndex((k) => k.formaga === 'skall') as 0 | 1, h = v.hundar[liten], tryck: Styrning = { ...STILLA, formaga: 1 };
  v.auto[0] = v.auto[1] = false;
  bitna = 0;
  stall(v, liten, 1.2, -8, 0);
  for (let i = 0; i < 5; i++) v.steg([STILLA, STILLA]);
  const skall = h.antalFormaga;
  v.steg(liten ? [STILLA, tryck] : [tryck, STILLA]);
  expect([bitna, h.antalBett, h.antalFormaga - skall]).toEqual([1, 1, 0]);
  expect(v.handelser.map((q) => q.typ)).toContain('bett');
  expect(Math.sin(h.vinkel)).toBeLessThan(-0.98);
});
