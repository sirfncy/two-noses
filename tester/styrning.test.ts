import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { STILLA, StyrMottagare, Vaxel, type StyrPaket } from '../src/regler/styrning';

const paket = (nr: number, d: Partial<{ s: string; x: number; z: number; hopp: number; f: number; h: 0 | 1 }> = {}): StyrPaket => [d.s ?? 'a', nr, d.x ?? 0, d.z ?? 0, d.hopp ?? 0, d.f ?? 0, d.h ?? 0, 0];
const ny = () => {
  const m = new StyrMottagare();
  m.borja('a');
  return m;
};

test('dåligt nät: vart tionde paket tappas och kontakten bryts i 5 sekunder, men inget tryck försvinner', () => {
  const m = ny();
  let hopp = 0, formaga = 0, fickHopp = 0, fickFormaga = 0, stegIAvbrott = 0;
  for (let nr = 1; nr <= 900; nr++) { // 30 sekunder, 30 paket per sekund
    const t = nr / 30;
    if (nr < 880 && nr % 7 === 0) hopp++;
    if (nr < 880 && nr % 11 === 0) formaga++;
    const avbrott = t > 10 && t < 15;
    if (nr % 10 !== 0 && !avbrott) m.ta(paket(nr, { x: 1, hopp, f: formaga, h: 1 }), t);
    const s = m.las(t);
    fickHopp += s.hopp;
    fickFormaga += s.formaga;
    if (t > 10 + INST.nat.stannaEfter + 0.1 && avbrott) {
      expect(s.x).toBe(0);
      expect(s.hallerFormaga).toBe(false);
      stegIAvbrott++;
    }
  }
  expect(stegIAvbrott).toBeGreaterThan(100);
  expect(fickHopp).toBe(hopp);
  expect(fickFormaga).toBe(formaga);
});

test('gamla och dubbla paket ändrar ingenting', () => {
  const m = ny();
  expect(m.ta(paket(5, { x: 1, hopp: 2 }), 1)).toBe(true);
  expect(m.ta(paket(4, { x: -1, hopp: 1 }), 1)).toBe(false);
  expect(m.ta(paket(5, { x: -1, hopp: 9 }), 1)).toBe(false);
  expect(m.las(1)).toMatchObject({ x: 1, hopp: 2 });
  expect(m.las(1).hopp).toBe(0);
});

test('samma session fortsätter räkna efter återanslutning, en ny börjar från noll', () => {
  const m = ny();
  m.ta(paket(50, { hopp: 7 }), 1);
  m.las(1);
  m.borja('a');
  m.ta(paket(51, { hopp: 8 }), 9);
  expect(m.las(9).hopp).toBe(1);
  m.borja('b');
  expect(m.ta(paket(99, { s: 'a', hopp: 9 }), 10)).toBe(false);
  expect(m.ta(paket(1, { s: 'b', hopp: 1 }), 10)).toBe(true);
  expect(m.las(10).hopp).toBe(1);
});

test('på Liten tass fäster ett tryck och nästa släpper, och tryck som kommer tätt räknas som ett', () => {
  const q = new Vaxel(), kor = (sekunder: number, tryck = false) => { let r = false; for (let n = 0; n < Math.round(sekunder / INST.steg); n++) r = q.las(true, { ...STILLA, formaga: tryck && !n ? 1 : 0 }); return r; };
  const { paus, langst, dubbel } = INST.vaxel;
  expect(kor(0.5)).toBe(false);
  expect(kor(paus + 0.4, true)).toBe(true);
  expect(kor(0.1, true)).toBe(false);
  // Ett dubbeltryck som släpper tar inte tag igen.
  expect(kor(dubbel, true)).toBe(false);
  // Den som trycker om och om igen håller i hela tiden, men inte hur länge som helst.
  expect(kor(0.2, true)).toBe(true);
  let halls = 0;
  while (kor(0.25, true) && halls < 60) halls += 0.25;
  expect(halls).toBeGreaterThan(langst - 1);
  expect(halls).toBeLessThan(langst + 1);
});
test('på Stor tass gäller bara om knappen är nere', () => {
  const q = new Vaxel();
  expect(q.las(false, { ...STILLA, formaga: 1, hallerFormaga: true })).toBe(true);
  expect(q.las(false, STILLA)).toBe(false);
});
