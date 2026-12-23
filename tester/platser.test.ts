import { expect, test } from 'vitest';
import { Platser } from '../src/regler/platser';

test('bara två telefoner släpps in, även medan de väljer hund', () => {
  const p = new Platser();
  expect(p.anmal('a').typ).toBe('valj');
  expect(p.anmal('b').typ).toBe('valj');
  expect(p.anmal('c').typ).toBe('fullt');
  p.lamna('b');
  expect(p.anmal('c').typ).toBe('valj');
});

test('två telefoner kan inte ta samma hund', () => {
  const p = new Platser();
  p.anmal('a');
  p.anmal('b');
  expect(p.valj('a', 0)).toBe(true);
  expect(p.valj('b', 0)).toBe(false);
  expect(p.valj('b', 1)).toBe(true);
  expect(p.valj('c', 0)).toBe(false);
});

test('en tappad telefon får tillbaka sin hund, också efter att spelskärmen laddats om', () => {
  const p = new Platser();
  p.anmal('a');
  p.valj('a', 1);
  p.lamna('a');
  expect(p.anmal('a')).toEqual({ typ: 'plats', hund: 1 });
  const q = new Platser();
  q.franText(p.tillText());
  expect(q.anmal('a')).toEqual({ typ: 'plats', hund: 1 });
  // En sparning från den tid då man valde nivå fungerar också.
  const r = new Platser();
  r.franText('[null,{"nyckel":"a","niva":"liten"}]');
  expect(r.anmal('a')).toEqual({ typ: 'plats', hund: 1 });
  q.franText('{trasigt');
  expect(q.lediga()).toEqual([true, false]);
});

test('en släppt hund kan tas av en ny telefon', () => {
  const p = new Platser();
  for (const [n, h] of [['a', 0], ['b', 1]] as const) { p.anmal(n); p.valj(n, h); }
  expect(p.anmal('c').typ).toBe('fullt');
  p.slapp(0);
  expect(p.anmal('c').typ).toBe('valj');
  expect(p.valj('c', 0)).toBe(true);
});

test('en ny telefon får ta över en hund som har tappat sin telefon, men ingen annan', () => {
  const p = new Platser();
  for (const [n, h] of [['a', 0], ['b', 1]] as const) { p.anmal(n); p.valj(n, h); }
  const borta = [false, true];
  expect(p.anmal('c', borta).typ).toBe('valj');
  expect(p.lediga(borta)).toEqual([false, true]);
  expect(p.anmal('d', borta).typ).toBe('fullt');
  // Den tappade hinner tillbaka före valet: då är det fullt igen.
  expect(p.anmal('b')).toMatchObject({ typ: 'plats', hund: 1 });
  expect(p.anmal('c').typ).toBe('fullt');
});

test('en telefon som kommer tillbaka får samma hund igen om den är ledig, annars väljer den som alla andra', () => {
  const p = new Platser();
  for (const [n, h] of [['a', 0], ['b', 1]] as const) { p.anmal(n); p.valj(n, h); }
  p.slapp(1);
  expect(p.anmal('b')).toEqual({ typ: 'plats', hund: 1 });
  // En annan hann före.
  p.slapp(1);
  p.anmal('c');
  p.valj('c', 1);
  expect(p.anmal('b').typ).toBe('fullt');
  p.slapp(0);
  expect(p.anmal('b').typ).toBe('valj');
  expect(p.valj('b', 0)).toBe(true);
});

test('en hund som någon styr med tangenterna kan ingen telefon ta', () => {
  const p = new Platser();
  let tangenter = true;
  p.upptagen = (i) => i === 1 && tangenter;
  expect(p.lediga()).toEqual([true, false]);
  expect(p.anmal('a').typ).toBe('valj');
  expect(p.valj('a', 1)).toBe(false);
  expect(p.valj('a', 0)).toBe(true);
  expect(p.anmal('b').typ).toBe('fullt');
  tangenter = false;
  expect(p.anmal('b').typ).toBe('valj');
  expect(p.valj('b', 1)).toBe(true);
});
